// Visible save state for the open website. Reflects only confirmed writes.

import type { SaveStatus as Status } from "./autosaveController";

const timeFormat: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

export function SaveStatusLabel({ status, onRetry }: { status: Status; onRetry: () => void }) {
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
  return (
    <span role="alert" title={status.message} className="flex items-center gap-2 text-web-small font-web-small text-text-error whitespace-nowrap">
      Not saved — <button type="button" onClick={onRetry} className="underline hover:opacity-80">Retry</button>
    </span>
  );
}
