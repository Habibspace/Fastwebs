// Serialized asynchronous autosave state machine with optimistic concurrency support.
//
// Guarantees:
// - Never issues overlapping writes (one in-flight request at a time).
// - Never reports "saved" until the cloud persistence promise resolves with ok: true.
// - Preserves unsaved edits in memory if saving fails.
// - Halts automatic retries on revision conflicts, auth expiry, or missing records.
// - Ignores stale async responses after dispose() (unmount or account switch).

export type AsyncSaveFailure =
  | "conflict"
  | "auth"
  | "not-found"
  | "network"
  | "invalid"
  | "unavailable";

export type AsyncSaveOutcome =
  | { ok: true; revision: number; updatedAt: string }
  | { ok: false; reason: AsyncSaveFailure; message: string; serverRevision?: number };

export type AsyncSaveStatus =
  | { kind: "saved"; at: Date; revision: number }
  | { kind: "saving" }
  | { kind: "error"; reason: AsyncSaveFailure; message: string; serverRevision?: number };

export interface AsyncAutosaveOptions<T> {
  save: (doc: T, expectedRevision: number) => Promise<AsyncSaveOutcome>;
  initial: { doc: T; savedAt: Date; revision: number };
  debounceMs?: number;
  retryDelaysMs?: number[];
  timers?: {
    setTimeout: (fn: () => void, ms: number) => unknown;
    clearTimeout: (handle: unknown) => void;
  };
}

export interface AsyncAutosaveController<T> {
  /** Returns the cleanup for this editor effect. */
  attachEditor(): () => Promise<void>;
  setLatest(doc: T): void;
  flush(): Promise<boolean>;
  retry(): Promise<boolean>;
  hasUnsaved(): boolean;
  getRevision(): number;
  stop(): void;
  dispose(): void;
  getStatus(): AsyncSaveStatus;
  subscribe(listener: () => void): () => void;
}

const DEFAULT_RETRY_DELAYS = [2000, 5000, 15000];

function isNonRetriable(reason: AsyncSaveFailure): boolean {
  return reason === "conflict" || reason === "auth" || reason === "not-found" || reason === "invalid";
}

export function createAsyncAutosaveController<T>(
  options: AsyncAutosaveOptions<T>,
): AsyncAutosaveController<T> {
  const debounceMs = options.debounceMs ?? 600;
  const retryDelays = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS;
  const timers = options.timers ?? {
    setTimeout: (fn, ms) => window.setTimeout(fn, ms),
    clearTimeout: (handle) => window.clearTimeout(handle as number),
  };

  let latest = options.initial.doc;
  let saved = options.initial.doc;
  let savedAt = options.initial.savedAt;
  let currentRevision = options.initial.revision;
  let status: AsyncSaveStatus = { kind: "saved", at: savedAt, revision: currentRevision };
  let timer: unknown = null;
  let attempts = 0;
  let disposed = false;
  let editorGeneration = 0;
  let inFlight: Promise<boolean> | null = null;
  let requestSeq = 0;
  const listeners = new Set<() => void>();

  const publish = (next: AsyncSaveStatus) => {
    if (disposed) return;
    status = next;
    listeners.forEach((listener) => listener());
  };

  const clearTimer = () => {
    if (timer !== null) {
      timers.clearTimeout(timer);
      timer = null;
    }
  };

  const scheduleDebounced = () => {
    if (disposed) return;
    clearTimer();
    if (status.kind !== "saving") publish({ kind: "saving" });
    timer = timers.setTimeout(() => {
      void runSave(true);
    }, debounceMs);
  };

  const runSave = async (scheduleRetry: boolean): Promise<boolean> => {
    if (disposed) return false;
    clearTimer();

    // Serialize writes: if a save is already running, wait for it, then re-evaluate latest.
    if (inFlight) {
      await inFlight;
      if (disposed) return false;
      if (latest === saved) return status.kind === "saved";
      // Wait for any conflict/non-retriable halt that just occurred.
      if (status.kind === "error" && isNonRetriable(status.reason)) {
        return false;
      }
      return runSave(scheduleRetry);
    }

    const target = latest;
    if (target === saved) {
      if (status.kind !== "saved") {
        publish({ kind: "saved", at: savedAt, revision: currentRevision });
      }
      return true;
    }

    if (status.kind !== "saving") {
      publish({ kind: "saving" });
    }

    const seq = ++requestSeq;
    const expectedRevision = currentRevision;

    const task = (async (): Promise<boolean> => {
      let outcome: AsyncSaveOutcome;
      try {
        outcome = await options.save(target, expectedRevision);
      } catch (err) {
        outcome = {
          ok: false,
          reason: "network",
          message: err instanceof Error && err.message ? err.message : "Unable to save changes.",
        };
      }

      if (disposed || seq !== requestSeq) {
        return false;
      }

      if (outcome.ok) {
        saved = target;
        currentRevision = outcome.revision;
        savedAt = new Date(outcome.updatedAt);
        attempts = 0;

        if (latest !== target) {
          // Newer edits arrived while saving: do NOT flash "Saved" before newer edits persist.
          scheduleDebounced();
          return false;
        }

        publish({ kind: "saved", at: savedAt, revision: currentRevision });
        return true;
      }

      publish({
        kind: "error",
        reason: outcome.reason,
        message: outcome.message,
        serverRevision: outcome.serverRevision,
      });

      if (scheduleRetry && !isNonRetriable(outcome.reason) && !disposed) {
        const delay = retryDelays[Math.min(attempts, retryDelays.length - 1)];
        attempts++;
        timer = timers.setTimeout(() => {
          void runSave(true);
        }, delay);
      }

      return false;
    })();

    inFlight = task;
    try {
      return await task;
    } finally {
      if (inFlight === task) {
        inFlight = null;
      }
    }
  };

  return {
    attachEditor() {
      const generation = ++editorGeneration;
      return async () => {
        // Strict Mode reattaches the same controller during effect replay.
        await Promise.resolve();
        while (!disposed && generation === editorGeneration) {
          if (status.kind === "error" && isNonRetriable(status.reason)) break;
          if (latest === saved && !inFlight) break;
          await runSave(false);
          // An acknowledged write can leave a newer document pending.
          if (status.kind === "error") break;
        }
        if (generation === editorGeneration) this.dispose();
      };
    },

    setLatest(doc) {
      if (disposed || doc === latest) return;
      latest = doc;

      if (status.kind === "error" && isNonRetriable(status.reason)) {
        // Keep unsaved edits in memory, but do not overwrite newer cloud revision or retry expired auth automatically.
        return;
      }

      if (doc === saved && !inFlight) {
        clearTimer();
        if (status.kind !== "saved") {
          publish({ kind: "saved", at: savedAt, revision: currentRevision });
        }
        return;
      }

      scheduleDebounced();
    },

    async flush() {
      if (disposed) return false;
      if (latest === saved && !inFlight) {
        clearTimer();
        return true;
      }
      if (status.kind === "error" && isNonRetriable(status.reason)) {
        return false;
      }
      return runSave(true);
    },

    async retry() {
      if (disposed) return false;
      attempts = 0;
      return runSave(true);
    },

    hasUnsaved() {
      return latest !== saved;
    },

    getRevision() {
      return currentRevision;
    },

    stop() {
      clearTimer();
    },

    dispose() {
      disposed = true;
      requestSeq++;
      clearTimer();
      listeners.clear();
    },

    getStatus() {
      return status;
    },

    subscribe(listener) {
      if (disposed) return () => {};
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
