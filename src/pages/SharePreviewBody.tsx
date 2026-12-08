// The one share panel used everywhere a preview is shared: the template page's "Share preview" (a link to the template)
// and the editor's and dashboard's "Share preview" (a frozen snapshot of the website's edits). The layout, the message
// choices and the buttons are identical in all three places; only the link differs, and an optional note under it.
// Nothing is sent from here.

import { useState, type ReactNode } from "react";
import { FeatherCheck, FeatherCopy, FeatherExternalLink } from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Primitives_Button } from "@/ui";
import { OUTREACH_MESSAGES, OUTREACH_TONES, outreachText, type OutreachTone } from "@/site/outreach";
import { useCopyToClipboard } from "./useCopyToClipboard";

const fieldClass =
  "w-full rounded-lg border border-solid border-border-subtle bg-surface-page px-3 text-web-body font-web-body text-text-primary outline-none transition-colors placeholder:text-text-muted hover:border-border-strong focus:border-border-brand focus-visible:ring-2 focus-visible:ring-focus-ring";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";

export function SharePreviewBody({
  link,
  linkError,
  linkLabel = "Preview link",
  linkMeta,
  heading = "Your preview is ready",
  emptyLinkText = "Preparing the link…",
  topSlot,
  bottomSlot,
  note,
  onCopied,
  onClose,
}: {
  /** The address to share. null while it is still being prepared or none created yet. */
  link: string | null;
  /** Set when the link could not be made; the message cannot be copied then. */
  linkError?: string;
  /** Label shown above the shareable link input. */
  linkLabel?: ReactNode;
  /** Optional metadata/callout displayed beside or beneath the link label. */
  linkMeta?: ReactNode;
  /** Panel heading text. */
  heading?: string;
  /** Input placeholder/value when link is null and no error is set. */
  emptyLinkText?: string;
  /** Optional controls rendered above the preview link (used by hosted snapshot sharing). */
  topSlot?: ReactNode;
  /** Optional section rendered below the outreach action bar (used for preview history). */
  bottomSlot?: ReactNode;
  /** Optional line under the link (used only where the link is a frozen snapshot). */
  note?: ReactNode;
  /** Called when the freelancer copies the link or the message. */
  onCopied?: () => void;
  onClose: () => void;
}) {
  // Message 1 is the default; nothing is marked as recommended, so every message is an equal choice.
  const [tone, setTone] = useState<OutreachTone>(OUTREACH_MESSAGES[0].tone);
  const [selectedId, setSelectedId] = useState(OUTREACH_MESSAGES[0].id);
  // null = the chosen message as written; once the person edits it, their text is kept.
  const [draft, setDraft] = useState<string | null>(null);
  const { copied, failed, copy } = useCopyToClipboard<"message" | "link">();

  const ready = link !== null && !linkError;
  const selected = OUTREACH_MESSAGES.find((m) => m.id === selectedId) ?? OUTREACH_MESSAGES[0];
  const message = draft ?? outreachText(selected, link ?? "");
  const visible = OUTREACH_MESSAGES.filter((m) => m.tone === tone);

  const chooseMessage = (id: string) => {
    setSelectedId(id);
    setDraft(null);
  };

  const chooseTone = (next: OutreachTone) => {
    setTone(next);
    // Keep the message on screen inside the group the freelancer is looking at.
    if (selected.tone !== next) chooseMessage(OUTREACH_MESSAGES.find((m) => m.tone === next)!.id);
  };

  const copyAndRecord = (what: "message" | "link", text: string) => {
    onCopied?.();
    void copy(what, text);
  };

  return (
    <div className="flex w-full flex-col gap-5 p-6 mobile:p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-web-heading-4 font-web-heading-4 text-text-primary">{heading}</span>
        <BrandLogo variant="icon" tone="auto" size="xs" alt="Fastwebs" />
      </div>

      {topSlot}

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-web-small font-web-small text-text-secondary">{linkLabel}</span>
          {linkMeta}
        </div>
        {linkError ? (
          <span role="alert" className="text-web-small font-web-small text-text-secondary">
            {linkError}
          </span>
        ) : (
          <div className="flex items-center gap-2">
            <input
              readOnly
              aria-label="Preview link"
              value={link ?? emptyLinkText}
              onFocus={(e) => {
                if (link) e.currentTarget.select();
              }}
              className={`h-10 min-w-0 flex-1 truncate ${fieldClass}`}
            />
            <Primitives_Button
              variant="outline"
              size="medium"
              icon={copied === "link" ? <FeatherCheck /> : <FeatherCopy />}
              disabled={!ready}
              onClick={() => {
                if (link) copyAndRecord("link", link);
              }}
            >
              {copied === "link" ? "Copied" : "Copy link"}
            </Primitives_Button>
          </div>
        )}
        {note ? <div className="flex flex-col gap-1 text-web-small font-web-small text-text-muted">{note}</div> : null}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-web-small font-web-small text-text-secondary">Your message</span>
          {draft !== null ? (
            <button
              type="button"
              onClick={() => setDraft(null)}
              className={`text-web-small font-web-small text-text-link underline-offset-2 hover:underline ${focusRing}`}
            >
              Reset to suggested wording
            </button>
          ) : null}
        </div>

        <div role="group" aria-label="Message style" className="flex flex-wrap gap-2">
          {OUTREACH_TONES.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tone === t.id}
              onClick={() => chooseTone(t.id)}
              className={`h-8 rounded-full border border-solid px-3 text-web-small font-web-small transition-colors ${focusRing} ${
                tone === t.id
                  ? "border-border-strong bg-surface-subtle text-text-primary"
                  : "border-border-subtle text-text-secondary hover:border-border-strong hover:text-text-primary"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex gap-3 mobile:flex-col">
          <textarea
            aria-label="Message to your client"
            rows={9}
            value={message}
            onChange={(e) => setDraft(e.target.value)}
            className={`min-w-0 flex-1 resize-y rounded-2xl rounded-tl-sm bg-surface-subtle px-4 py-3 leading-relaxed ${fieldClass}`}
          />

          <div
            role="radiogroup"
            aria-label="Other messages in this style"
            className="flex w-40 flex-none flex-col gap-2 mobile:w-full mobile:flex-row mobile:flex-wrap"
          >
            {visible.map((m) => {
              const active = m.id === selected.id;
              const number = OUTREACH_MESSAGES.indexOf(m) + 1;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`Message ${number}`}
                  onClick={() => chooseMessage(m.id)}
                  className={`flex flex-col items-start gap-1 rounded-xl border border-solid px-3 py-2.5 text-left transition-colors mobile:min-w-[7.5rem] ${focusRing} ${
                    active ? "border-border-brand bg-surface-subtle" : "border-border-subtle bg-surface-page hover:border-border-strong"
                  }`}
                >
                  <span className="text-web-small font-web-small text-text-primary">Message {number}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {ready && link ? (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 text-web-small font-web-small text-text-link underline-offset-2 hover:underline ${focusRing}`}
          >
            Open preview
            <FeatherExternalLink />
          </a>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2 mobile:w-full mobile:flex-col-reverse mobile:items-stretch">
          <Primitives_Button variant="ghost" size="medium" onClick={onClose}>
            Done
          </Primitives_Button>
          <Primitives_Button
            variant="primary"
            size="medium"
            icon={copied === "message" ? <FeatherCheck /> : <FeatherCopy />}
            disabled={!ready}
            onClick={() => copyAndRecord("message", message)}
          >
            {copied === "message" ? "Message copied" : "Copy message"}
          </Primitives_Button>
        </div>
      </div>

      {/* Announced to screen readers; the buttons above change label for everyone else. */}
      <span className="sr-only" role="status" aria-live="polite">
        {copied === "message" ? "Message copied to the clipboard." : copied === "link" ? "Link copied to the clipboard." : ""}
      </span>
      {failed ? (
        <span role="alert" className="text-web-small font-web-small text-text-secondary">
          Your browser blocked copying. Select the text and copy it yourself.
        </span>
      ) : null}

      {bottomSlot}
    </div>
  );
}
