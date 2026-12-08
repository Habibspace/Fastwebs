// Visible save state for the open website. Reflects only confirmed writes.

import type { SaveStatus as SyncSaveStatus } from "./autosaveController";
import type { AsyncSaveStatus } from "./asyncAutosaveController";

export type VisibleSaveStatus = SyncSaveStatus | AsyncSaveStatus;

const timeFormat: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

export function SaveStatusLabel({
  status,
  onRetry,
  onReloadConflict,
  onSignIn,
}: {
  status: VisibleSaveStatus;
  onRetry: () => void;
  onReloadConflict?: () => void;
  onSignIn?: () => void;
}) {
  if (status.kind === "saving") {
    return (
      <span role="status" className="text-web-small font-web-small text-text-muted whitespace-nowrap">
        Saving…
      </span>
    );
  }
  if (status.kind === "saved") {
    return (
      <span role="status" className="text-web-small font-web-small text-text-muted whitespace-nowrap">
        Saved {status.at.toLocaleTimeString([], timeFormat)}
      </span>
    );
  }

  if (status.reason === "conflict") {
    return (
      <span
        role="alert"
        title={status.message}
        className="flex items-center gap-2 text-web-small font-web-small text-text-error whitespace-nowrap"
      >
        Newer version saved —{" "}
        {onReloadConflict ? (
          <button type="button" onClick={onReloadConflict} className="underline hover:opacity-80">
            Reload
          </button>
        ) : (
          "Reload page"
        )}
      </span>
    );
  }

  if (status.reason === "auth") {
    return (
      <span
        role="alert"
        title={status.message}
        className="flex items-center gap-2 text-web-small font-web-small text-text-error whitespace-nowrap"
      >
        Session expired —{" "}
        {onSignIn ? (
          <button type="button" onClick={onSignIn} className="underline hover:opacity-80">
            Sign in
          </button>
        ) : (
          "Sign in"
        )}
      </span>
    );
  }

  if (status.reason === "not-found") {
    return (
      <span
        role="alert"
        title={status.message}
        className="text-web-small font-web-small text-text-error whitespace-nowrap"
      >
        Website unavailable
      </span>
    );
  }

  return (
    <span
      role="alert"
      title={status.message}
      className="flex items-center gap-2 text-web-small font-web-small text-text-error whitespace-nowrap"
    >
      Not saved —{" "}
      <button type="button" onClick={onRetry} className="underline hover:opacity-80">
        Retry
      </button>
    </span>
  );
}
