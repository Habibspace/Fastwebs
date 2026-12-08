// "Share preview" in the editor and on the dashboard: a link to the website as it is saved now, with all its edits.
// The link carries a frozen snapshot (see src/site/snapshot.ts). Anyone with it can view that snapshot; it cannot be
// updated or revoked remotely. Changes made later need a new link. The panel itself is SharePreviewBody, the same one the
// template page uses, so the content is identical; only the link and the note under it differ. Nothing is sent from here.

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/ui";
import { makeSnapshot } from "@/site/snapshot";
import { draftUrl, isPrivateOrigin } from "@/site/share";
import { normalizeBrandName } from "@/site/personalize";
import { getTemplateDefaultBrandName } from "@/templates/registry";
import { browserStore } from "@/site/editor/websiteStorage";
import { blobToSnapshotDataUrl } from "@/site/editor/imageUpload";
import { markConceptSent } from "@/site/editor/siteStatus";
import { useAuth } from "@/auth/useAuth";
import { supabaseMediaManager } from "@/auth/supabaseMedia";
import { collectCloudMediaUris, type WebsiteDocumentV3 } from "@/site/v3";
import { SharePreviewBody } from "./SharePreviewBody";

export function ShareDraftDialog({
  open,
  onOpenChange,
  doc,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The website as it is now. Copied into the link when the dialog opens; later edits do not change the link. */
  doc: WebsiteDocumentV3;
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
        className="w-[720px] max-w-[calc(100vw-2rem)] gap-0 rounded-2xl border-border-subtle bg-surface-page p-0 shadow-overlay"
      >
        {/* Mounted only while open, so each opening makes a new snapshot of the website as it is then. */}
        <DraftBody doc={doc} onClose={() => onOpenChange(false)} />
      </Dialog.Content>
    </Dialog>
  );
}

function DraftBody({ doc, onClose }: { doc: WebsiteDocumentV3; onClose: () => void }) {
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState<{ url: string | null; error?: string }>({ url: null });
  const local = isPrivateOrigin(window.location.origin);
  const userId = user?.id ?? null;

  useEffect(() => {
    let live = true;
    async function buildSnapshot() {
      let targetDoc = doc;
      if (collectCloudMediaUris(doc).length > 0) {
        const prepared = await supabaseMediaManager.prepareSnapshotDoc(
          doc,
          blobToSnapshotDataUrl,
          userId,
        );
        if (!live) return;
        if (!prepared.ok) {
          setSnapshot({ url: null, error: prepared.message });
          return;
        }
        targetDoc = prepared.doc;
      }

      const result = await makeSnapshot(targetDoc, new Date().toISOString());
      if (!live) return;
      setSnapshot(
        result.ok
          ? { url: draftUrl(window.location.origin, result.fragment) }
          : { url: null, error: result.reason },
      );
    }

    void buildSnapshot();
    return () => {
      live = false;
    };
  }, [doc, userId]);

  // Sending a message for this website marks it as sent on the dashboard, the same as the template page does.
  const recordSent = () => {
    const templateKey = doc.provenance.blueprintId;
    const shownName =
      normalizeBrandName(doc.brand.name) ||
      getTemplateDefaultBrandName(templateKey) ||
      templateKey;
    markConceptSent(browserStore(), templateKey, shownName, new Date(), user?.id);
  };

  const note = (
    <>
      <span>
        This link opens your website as it is saved now, with all your edits. It is a frozen copy: it can't be updated later,
        and it can't be revoked. For changes made after this, create a new link.
      </span>
      {local ? <span>This address works only on this computer. A client can open the link once the site is online.</span> : null}
    </>
  );

  return (
    <SharePreviewBody
      link={snapshot.url}
      linkError={snapshot.error}
      note={note}
      onCopied={recordSent}
      onClose={onClose}
    />
  );
}
