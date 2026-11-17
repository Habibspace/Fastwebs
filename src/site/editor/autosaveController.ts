// Autosave state machine for one open website. Framework-free so it can be tested directly.
//
// - Starts from the document that was loaded; nothing is saved until the document changes.
// - Debounces edits, then saves the latest document (never a stale closure).
// - Reports "saved" only after the save function confirms the write.
// - Retries failures with backoff (2s, 5s, 15s, then every 15s) and supports manual retry.
// - flush() saves synchronously; the editor calls it when the page is hidden or unloading.

import type { SaveFailure } from "./websiteStorage";

export type SaveStatus =
  | { kind: "saved"; at: Date }
  | { kind: "saving" }
  | { kind: "error"; reason: SaveFailure; message: string };

export type SaveOutcome = { ok: true; updatedAt: string } | { ok: false; reason: SaveFailure; message: string };

export interface AutosaveOptions<T> {
  save: (doc: T) => SaveOutcome;
  initial: { doc: T; savedAt: Date };
  debounceMs?: number;
  retryDelaysMs?: number[];
  timers?: {
    setTimeout: (fn: () => void, ms: number) => unknown;
    clearTimeout: (handle: unknown) => void;
  };
}

export interface AutosaveController<T> {
  /** Tell the controller the latest document. Same reference is a no-op. */
  setLatest(doc: T): void;
  /** Save now if there is anything unsaved. Synchronous. */
  flush(): void;
  /** Save now, resetting the retry backoff. */
  retry(): void;
  hasUnsaved(): boolean;
  /** Cancel pending timers. The controller stays usable. */
  stop(): void;
  getStatus(): SaveStatus;
  subscribe(listener: () => void): () => void;
}

const DEFAULT_RETRY_DELAYS = [2000, 5000, 15000];

export function createAutosaveController<T>(options: AutosaveOptions<T>): AutosaveController<T> {
  const debounceMs = options.debounceMs ?? 600;
  const retryDelays = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS;
  const timers = options.timers ?? {
    setTimeout: (fn, ms) => window.setTimeout(fn, ms),
    clearTimeout: (handle) => window.clearTimeout(handle as number),
  };

  let latest = options.initial.doc;
  let saved = options.initial.doc;
  let savedAt = options.initial.savedAt;
  let status: SaveStatus = { kind: "saved", at: savedAt };
  let timer: unknown = null;
  let attempts = 0;
  const listeners = new Set<() => void>();

  const publish = (next: SaveStatus) => {
    status = next;
    listeners.forEach((l) => l());
  };

  const clearTimer = () => {
    if (timer !== null) {
      timers.clearTimeout(timer);
      timer = null;
    }
  };

  /** Save the latest document now. On failure, optionally schedule a retry. */
  const run = (scheduleRetry: boolean) => {
    clearTimer();
    const target = latest;
    if (target === saved) {
      if (status.kind !== "saved") publish({ kind: "saved", at: savedAt });
      return;
    }
    const outcome = options.save(target);
    if (outcome.ok) {
      saved = target;
      savedAt = new Date(outcome.updatedAt);
      attempts = 0;
      publish({ kind: "saved", at: savedAt });
      if (latest !== target) scheduleDebounced();
      return;
    }
    publish({ kind: "error", reason: outcome.reason, message: outcome.message });
    if (scheduleRetry) {
      const delay = retryDelays[Math.min(attempts, retryDelays.length - 1)];
      attempts++;
      timer = timers.setTimeout(() => run(true), delay);
    }
  };

  const scheduleDebounced = () => {
    clearTimer();
    if (status.kind !== "saving") publish({ kind: "saving" });
    timer = timers.setTimeout(() => run(true), debounceMs);
  };

  return {
    setLatest(doc) {
      if (doc === latest) return;
      latest = doc;
      if (doc === saved) {
        clearTimer();
        if (status.kind !== "saved") publish({ kind: "saved", at: savedAt });
        return;
      }
      scheduleDebounced();
    },
    flush() {
      if (latest === saved) {
        clearTimer();
        return;
      }
      run(true);
    },
    retry() {
      attempts = 0;
      run(true);
    },
    hasUnsaved() {
      return latest !== saved;
    },
    stop() {
      clearTimer();
    },
    getStatus() {
      return status;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
