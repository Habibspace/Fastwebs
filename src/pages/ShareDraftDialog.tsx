// "Share preview": a link to the website as it is saved now, with all its edits.
// The link carries a frozen snapshot (see src/site/snapshot.ts). Anyone with it can view that snapshot; it cannot be
// updated or revoked remotely. Changes made later need a new link. Nothing is sent from here.

import { useEffect, useRef, useState } from "react";
import { FeatherCheck, FeatherCopy, FeatherExternalLink } from "@subframe/core";
import { Dialog, Primitives_Button } from "@/ui";
import { makeSnapshot } from "@/site/snapshot";
import { isPrivateOrigin } from "@/site/share";
import type { SiteDocument } from "@/site/types";
import { useCopyToClipboard } from "./useCopyToClipboard";

const fieldClass =
  "w-full rounded-lg border border-solid border-border-subtle bg-surface-page px-3 text-web-body font-web-body text-text-primary outline-none transition-colors hover:border-border-strong focus:border-border-brand focus-visible:ring-2 focus-visible:ring-focus-ring";
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";

type Link = { kind: "preparing" } | { kind: "ready"; url: string } | { kind: "error"; reason: string };

export function ShareDraftDialog({
  open,
  onOpenChange,
  doc,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The website as it is now. Copied into the link when the dialog opens; later edits do not change the link. */
  doc: SiteDocument;
}) {
  const content = useRef<HTMLDivElement | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Share preview" className="z-[100]">
      <Dialog.Content
        ref={content}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          content.current?.focus({ preventScroll: true });
        }}
        className="w-[640px] max-w-[calc(100vw-2rem)] gap-0 rounded-2xl border-border-subtle bg-surface-page p-0 shadow-overlay"
      >
        {/* Mounted only while open, so each opening makes a new snapshot of the website as it is then. */}
        <DraftBody doc={doc} onClose={() => onOpenChange(false)} />
      </Dialog.Content>
    </Dialog>
  );
}

function DraftBody({ doc, onClose }: { doc: SiteDocument; onClose: () => void }) {
  const [link, setLink] = useState<Link>({ kind: "preparing" });
  const { copied, failed, copy } = useCopyToClipboard<"link">();
  const local = isPrivateOrigin(window.location.origin);

  useEffect(() => {
    let live = true;
    makeSnapshot(doc, new Date().toISOString()).then((result) => {
      if (!live) return;
      setLink(result.ok ? { kind: "ready", url: `${window.location.origin}/draft#${result.fragment}` } : { kind: "error", reason: result.reason });
    });
    return () => {
      live = false;
    };
  }, [doc]);

  return (
    <div className="flex w-full flex-col gap-5 p-6 mobile:p-4">
      <span className="text-web-heading-4 font-web-heading-4 text-text-primary">Share a draft of your website</span>
      <span className="text-web-body font-web-body text-text-secondary">
        This link opens your website as it is saved now, with all your edits. Anyone with the link can view it. It is a
        frozen copy: it can't be updated later, and it can't be revoked. For changes made after this, create a new link.
      </span>

      {link.kind === "error" ? (
        <span role="alert" className="text-web-small font-web-small text-text-secondary">
          {link.reason}
        </span>
      ) : (
        <div className="flex flex-col gap-1.5">
          <span className="text-web-small font-web-small text-text-secondary">Draft link</span>
          <div className="flex items-center gap-2">
            <input
              readOnly
              aria-label="Draft link"
              value={link.kind === "ready" ? link.url : "Preparing the link…"}
              onFocus={(e) => e.currentTarget.select()}
              className={`h-10 min-w-0 flex-1 truncate ${fieldClass}`}
            />
            <Primitives_Button
              variant="outline"
              size="medium"
              icon={copied === "link" ? <FeatherCheck /> : <FeatherCopy />}
              disabled={link.kind !== "ready"}
              onClick={() => {
                if (link.kind === "ready") void copy("link", link.url);
              }}
            >
              {copied === "link" ? "Copied" : "Copy link"}
            </Primitives_Button>
          </div>
        </div>
      )}

      {local ? (
        <span className="text-web-small font-web-small text-text-muted">
          This address works only on this computer. A client can open the link once the site is online.
        </span>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {link.kind === "ready" ? (
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 text-web-small font-web-small text-text-link underline-offset-2 hover:underline ${focusRing}`}
          >
            Open draft
            <FeatherExternalLink />
          </a>
        ) : (
          <span />
        )}
        <Primitives_Button variant="ghost" size="medium" onClick={onClose}>
          Done
        </Primitives_Button>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {copied === "link" ? "Link copied to the clipboard." : ""}
      </span>
      {failed ? (
        <span role="alert" className="text-web-small font-web-small text-text-secondary">
          Your browser blocked copying. Select the link and copy it yourself.
        </span>
      ) : null}
    </div>
  );
}
