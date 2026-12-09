// Pure orchestration for opening the hosted client preview share dialog.
// Flushes pending edits, lists existing previews, reuses the latest active snapshot
// only when both its slug and frozen document match the current saved website,
// and otherwise creates a new frozen snapshot once with the derived business slug.

import {
  areWebsiteDocumentsEqual,
  createHostedPreview,
  derivePreviewSlug,
  getHostedPreviewDocument,
  listHostedPreviews,
  type HostedPreviewAdapter,
  type WebsitePreviewSummary,
} from "./hostedPreview";
import type { WebsiteDocumentV3 } from "./v3";

export type HostedShareInitOutcome =
  | { kind: "aborted" }
  | {
      kind: "ready";
      preview: WebsitePreviewSummary;
      previews: WebsitePreviewSummary[];
      reused: boolean;
    }
  | {
      kind: "error";
      message: string;
      previews: WebsitePreviewSummary[];
    };

/**
 * Prepare the current shareable hosted preview link when opening Share preview:
 * 1. Load existing previews and verify lifecycle/claim guards (StrictMode safe).
 * 2. Flush pending edits via `ensureSaved()` if provided; abort cleanly on save failure.
 * 3. Derive `targetSlug` from the current document's brand name.
 * 4. Reuse the latest active preview only if both its slug matches `targetSlug` and its
 *    frozen document matches `doc`; otherwise create a new frozen snapshot once.
 */
export async function runInitialHostedShareFlow(params: {
  adapter: HostedPreviewAdapter;
  userId: string;
  doc: WebsiteDocumentV3;
  ensureSaved?: () => Promise<{ ok: true } | { ok: false; message: string }>;
  canContinue?: () => boolean;
  claimPrepare?: () => boolean;
}): Promise<HostedShareInitOutcome> {
  const {
    adapter,
    userId,
    doc,
    ensureSaved,
    canContinue = () => true,
    claimPrepare = () => true,
  } = params;

  const listRes = await listHostedPreviews(adapter, userId, doc.websiteId);
  if (!canContinue()) {
    return { kind: "aborted" };
  }
  if (!listRes.ok) {
    return { kind: "error", message: listRes.message, previews: [] };
  }

  if (!claimPrepare()) {
    return { kind: "aborted" };
  }

  if (ensureSaved) {
    const saved = await ensureSaved();
    if (!saved.ok) {
      return { kind: "error", message: saved.message, previews: listRes.previews };
    }
  }

  const targetSlug = derivePreviewSlug(doc.brand.name);
  const latestActive = listRes.previews.find((p) => p.active) ?? null;

  if (latestActive && latestActive.slug === targetSlug) {
    const docRes = await getHostedPreviewDocument(adapter, userId, latestActive.id);
    if (!docRes.ok) {
      return { kind: "error", message: docRes.message, previews: listRes.previews };
    }
    if (areWebsiteDocumentsEqual(docRes.document, doc)) {
      return {
        kind: "ready",
        preview: latestActive,
        previews: listRes.previews,
        reused: true,
      };
    }
  }

  const created = await createHostedPreview(adapter, userId, {
    websiteId: doc.websiteId,
    slug: targetSlug,
    doc,
  });

  if (!created.ok) {
    return { kind: "error", message: created.message, previews: listRes.previews };
  }

  return {
    kind: "ready",
    preview: created.preview,
    previews: [created.preview, ...listRes.previews],
    reused: false,
  };
}
