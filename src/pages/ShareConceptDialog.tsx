// "Share preview" on a template page: a link to the original template with the business name, and a message to send with it.
// It shows the template, not the freelancer's edits (those are shared with the editor's and dashboard's "Share preview",
// see ShareDraftDialog). The link is real and stateless (see src/site/share.ts): it opens the template with the business
// name, for anyone. The panel itself is SharePreviewBody, shared with ShareDraftDialog so the content is the same.

import { useRef } from "react";
import { Dialog } from "@/ui";
import { normalizeBrandName } from "@/site/personalize";
import { getTemplateDefaultBrandName } from "@/templates/registry";
import { previewUrl } from "@/site/share";
import { browserStore } from "@/site/editor/websiteStorage";
import { markConceptSent } from "@/site/editor/siteStatus";
import type { CatalogEntryMeta } from "@/site/catalogue";
import { useAuth } from "@/auth/useAuth";
import type { BrandDetails } from "@/site/personalize";
import { SharePreviewBody } from "./SharePreviewBody";

export function ShareConceptDialog({
  open,
  onOpenChange,
  template,
  initialName,
  details,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: CatalogEntryMeta;
  /** The business name already entered, if any. */
  initialName: string;
  /** Optional contact/social details carried from the template viewer query string. */
  details?: BrandDetails;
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
        <ShareBody template={template} initialName={initialName} details={details} onClose={() => onOpenChange(false)} />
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
  template: CatalogEntryMeta;
  initialName: string;
  details?: BrandDetails;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const origin = window.location.origin;
  const cleanName = normalizeBrandName(initialName);
  // Where the site has no name of its own, the template's name is what the client sees, and what the dashboard matches.
  const shownName = cleanName || getTemplateDefaultBrandName(template.id) || template.name;
  const brandInput = details && Object.keys(details).length > 0 ? { name: cleanName, ...details } : cleanName;
  const link = previewUrl(origin, template.id, brandInput);

  // Copying a message or link is what sends the demo; only record for an authenticated workspace when signed in.
  const recordSent = () => {
    if (user?.id) {
      markConceptSent(browserStore(), template.id, shownName, new Date(), user.id);
    }
  };

  return <SharePreviewBody link={link} onCopied={recordSent} onClose={onClose} />;
}
