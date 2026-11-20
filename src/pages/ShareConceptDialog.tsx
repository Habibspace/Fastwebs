// "Send template concept": a link to the original template with the business name, and a message to send with it.
// It shows the template, not the freelancer's edits (those are shared with "Share preview", see ShareDraftDialog).
// The link is real and stateless (see src/site/share.ts): it opens the template with the business name, for anyone.
// The full message comes first; the other messages in the same style sit beside it as tiles. Nothing is sent from here.

import { useRef, useState } from "react";
import { FeatherCheck, FeatherCopy, FeatherExternalLink } from "@subframe/core";
import { Dialog, Primitives_Button } from "@/ui";
import { normalizeBrandName, type BrandDetails } from "@/site/personalize";
import { buildDocument, TEMPLATE_COPY_WEBSITE_ID } from "@/site/defaults";
import { previewUrl } from "@/site/share";
import { browserStore } from "@/site/editor/websiteStorage";
import { markConceptSent } from "@/site/editor/siteStatus";
import { OUTREACH_MESSAGES, OUTREACH_TONES, RECOMMENDED_MESSAGE_ID, outreachText, type OutreachTone } from "@/site/outreach";
import type { TemplateMeta } from "@/site/template";
import { useCopyToClipboard } from "./useCopyToClipboard";

const fieldClass =
  "w-full rounded-lg border border-solid border-border-subtle bg-surface-page px-3 text-web-body font-web-body text-text-primary outline-none transition-colors placeholder:text-text-muted hover:border-border-strong focus:border-border-brand focus-visible:ring-2 focus-visible:ring-focus-ring";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";

export function ShareConceptDialog({
  open,
  onOpenChange,
  template,
  initialName,
  initialDetails = {},
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: TemplateMeta;
  /** The business name already entered, if any. */
  initialName: string;
  /** The contact details already entered on the landing page, if any. They go into the link. */
  initialDetails?: BrandDetails;
}) {
  const content = useRef<HTMLDivElement | null>(null);
  return (
    // Above the viewer's sticky toolbar (z-50), so the whole page is dimmed behind the panel.
    <Dialog open={open} onOpenChange={onOpenChange} title="Send template concept" className="z-[100]">
      <Dialog.Content
        ref={content}
        // Focus the panel itself, not a button: on a short screen a button would scroll the panel past its header.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          content.current?.focus({ preventScroll: true });
        }}
        className="w-[720px] max-w-[calc(100vw-2rem)] gap-0 rounded-2xl border-border-subtle bg-surface-page p-0 shadow-overlay"
      >
        {/* Mounted only while open, so each opening starts from the current name. */}
        <ShareBody template={template} initialName={initialName} details={initialDetails} onClose={() => onOpenChange(false)} />
      </Dialog.Content>
    </Dialog>
  );
}

function ShareBody({
  template,
  initialName,
  details,
  onClose,
}: {
  template: TemplateMeta;
  initialName: string;
  details: BrandDetails;
  onClose: () => void;
}) {
  const origin = window.location.origin;
  // The business name is the one already shown on the site, so it is not asked for again.
  const name = initialName;
  // Where the site has no name of its own, the template's name is what the client sees, and what the dashboard matches.
  const shownName = normalizeBrandName(name) || buildDocument(template.id, TEMPLATE_COPY_WEBSITE_ID).brand.name;
  const [tone, setTone] = useState<OutreachTone>("curious");
  const [selectedId, setSelectedId] = useState(RECOMMENDED_MESSAGE_ID);
  // null = the chosen message as written; once the person edits it, their text is kept.
  const [draft, setDraft] = useState<string | null>(null);
  const { copied, failed, copy } = useCopyToClipboard<"message" | "link">();

  const link = previewUrl(origin, template.id, { name, ...details });

  // Copying a message or link is what sends the demo, so it marks the concept as sent on the dashboard.
  const copyAndRecord = (what: "message" | "link", text: string) => {
    markConceptSent(browserStore(), template.id, shownName);
    void copy(what, text);
  };

  const selected = OUTREACH_MESSAGES.find((m) => m.id === selectedId) ?? OUTREACH_MESSAGES[0];
  const message = draft ?? outreachText(selected, link);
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

  return (
    <div className="flex w-full flex-col gap-5 p-6 mobile:p-4">
      <span className="text-web-heading-4 font-web-heading-4 text-text-primary">Your preview is ready</span>

      <div className="flex flex-col gap-1.5">
        <span className="text-web-small font-web-small text-text-secondary">Preview link</span>
        <div className="flex items-center gap-2">
          <input
            readOnly
            aria-label="Preview link"
            value={link}
            onFocus={(e) => e.currentTarget.select()}
            className={`h-10 min-w-0 flex-1 truncate ${fieldClass}`}
          />
          <Primitives_Button
            variant="outline"
            size="medium"
            icon={copied === "link" ? <FeatherCheck /> : <FeatherCopy />}
            onClick={() => copyAndRecord("link", link)}
          >
            {copied === "link" ? "Copied" : "Copy link"}
          </Primitives_Button>
        </div>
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
                  aria-label={m.recommended ? `Message ${number}, recommended` : `Message ${number}`}
                  onClick={() => chooseMessage(m.id)}
                  className={`flex flex-col items-start gap-1 rounded-xl border border-solid px-3 py-2.5 text-left transition-colors mobile:min-w-[7.5rem] ${focusRing} ${
                    active ? "border-border-brand bg-surface-subtle" : "border-border-subtle bg-surface-page hover:border-border-strong"
                  }`}
                >
                  <span className="text-web-small font-web-small text-text-primary">Message {number}</span>
                  {m.recommended ? (
                    <span className="rounded-full bg-surface-brand-subtle px-2 py-px text-web-small font-web-small text-text-primary">
                      Recommended
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 text-web-small font-web-small text-text-link underline-offset-2 hover:underline ${focusRing}`}
        >
          Open preview
          <FeatherExternalLink />
        </a>
        <div className="flex items-center gap-2 mobile:w-full mobile:flex-col-reverse mobile:items-stretch">
          <Primitives_Button variant="ghost" size="medium" onClick={onClose}>
            Done
          </Primitives_Button>
          <Primitives_Button
            variant="primary"
            size="medium"
            icon={copied === "message" ? <FeatherCheck /> : <FeatherCopy />}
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
    </div>
  );
}
