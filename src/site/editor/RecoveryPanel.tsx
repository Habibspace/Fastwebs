// Shown instead of the editor when a saved website can't be opened safely. Presentational only:
// the page decides what each action does. Nothing here writes to storage.

import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { Primitives_Button } from "@/ui";

export type RecoveryVariant =
  | "invalid"
  | "legacy-unreadable"
  | "legacy-unsupported"
  | "unsupported"
  | "unavailable"
  | "not-found";

interface RecoveryPanelProps {
  variant: RecoveryVariant;
  websiteId?: string;
  /** Name of the template a fresh website would use, as shown in the template catalogue. */
  templateName: string;
  busy?: boolean;
  /** Shown when an action could not complete. Nothing was changed when this is set. */
  error?: string;
  /** Optional itemized explanation (for example conversion limitations on legacy-unsupported saves). */
  details?: string[];
  /** Optional raw JSON text preserved in browser storage so the user can export a backup file. */
  rawBackup?: string;
  onRecover?: () => void;
  onStartFresh?: () => void;
  onReload?: () => void;
}

const COPY: Record<RecoveryVariant, { title: string; body: string[] }> = {
  invalid: {
    title: "We couldn't safely open this website",
    body: [
      "Fastwebs couldn't safely load this saved website. Your saved data has been preserved. You can try to recover it or start a new website.",
      "Nothing has been changed or deleted. Trying to recover creates a new website from whatever can still be read, and some content may be missing. Starting a new website begins from the template's original copy.",
    ],
  },
  "legacy-unreadable": {
    title: "We couldn't safely open your earlier draft",
    body: [
      "Fastwebs couldn't safely load your earlier draft. Your saved data has been preserved in a recovery copy, and the original is unchanged. You can try to recover it or start a new website.",
      "Trying to recover creates a new website from whatever can still be read, and some content may be missing. Starting a new website begins from the template's original copy.",
    ],
  },
  "legacy-unsupported": {
    title: "This earlier website format can't open automatically",
    body: [
      "Fastwebs retired its earlier website format and moved to the current website engine. This saved site contains custom settings that could not be converted automatically.",
      "Your original saved data has been kept safely in browser storage and was not modified or deleted. Export a backup copy below, or start a new website from the template.",
    ],
  },
  unsupported: {
    title: "This website needs a newer version of Fastwebs",
    body: [
      "It was saved by a newer version of Fastwebs, so it can't be opened here without risking its content. Nothing has been changed.",
      "Open it in the newer version, or start a new website from the template.",
    ],
  },
  unavailable: {
    title: "Browser storage is unavailable",
    body: [
      "Fastwebs can't read saved websites in this browser right now. Allow site data for this address in your browser settings, then reload.",
    ],
  },
  "not-found": {
    title: "We couldn't find this website",
    body: ["No saved website matches this link. You can start a new website from the template instead."],
  },
};

function downloadRawBackup(raw: string, websiteId?: string) {
  const blob = new Blob([raw], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${websiteId || "fastwebs-backup"}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function RecoveryPanel({
  variant,
  websiteId,
  templateName,
  busy,
  error,
  details,
  rawBackup,
  onRecover,
  onStartFresh,
  onReload,
}: RecoveryPanelProps) {
  const copy = COPY[variant];
  const canRecover = variant === "invalid" || variant === "legacy-unreadable";
  const canStartFresh = variant !== "unavailable";

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-6 bg-surface-page p-6">
      <Link
        to="/"
        aria-label="Fastwebs"
        className="inline-flex items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <BrandLogo variant="full" tone="auto" size="md" alt="" />
      </Link>
      <section role="alert" className="flex w-full max-w-[560px] flex-col items-start gap-4 rounded-lg border border-solid border-border-subtle bg-surface-subtle p-6">
        <h1 className="text-web-heading-3 font-web-heading-3 text-text-primary">{copy.title}</h1>
        {copy.body.map((line) => (
          <p key={line} className="text-web-body font-web-body text-text-secondary">
            {line}
          </p>
        ))}
        {details && details.length > 0 ? (
          <ul className="flex w-full list-disc flex-col gap-1 pl-5 text-web-small font-web-small text-text-secondary">
            {details.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : null}
        {websiteId && variant !== "legacy-unreadable" ? (
          <p className="text-web-caption font-web-caption text-text-muted">Saved website ID: {websiteId}</p>
        ) : null}
        {error ? <p className="text-web-small font-web-small text-text-error">{error}</p> : null}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {rawBackup ? (
            <Primitives_Button
              variant="secondary"
              size="medium"
              disabled={busy}
              onClick={() => downloadRawBackup(rawBackup, websiteId)}
            >
              Download saved data (.json)
            </Primitives_Button>
          ) : null}
          {canRecover && onRecover ? (
            <Primitives_Button variant="secondary" size="medium" disabled={busy} onClick={onRecover}>
              Try to recover
            </Primitives_Button>
          ) : null}
          {canStartFresh && onStartFresh ? (
            <Primitives_Button variant="primary" size="medium" disabled={busy} onClick={onStartFresh}>
              Start a new {templateName} website
            </Primitives_Button>
          ) : null}
          {variant === "unavailable" && onReload ? (
            <Primitives_Button variant="secondary" size="medium" onClick={onReload}>
              Reload
            </Primitives_Button>
          ) : null}
          <Link to="/" className="text-web-small font-web-small text-text-muted underline hover:text-text-primary">
            Back to Fastwebs
          </Link>
        </div>
      </section>
    </div>
  );
}
