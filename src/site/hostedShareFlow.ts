// Pure orchestration for opening the hosted client preview share dialog.
// Flushes pending edits, lists existing previews, reuses the latest active snapshot
// only when both its slug and frozen document match the current saved website,
// and otherwise creates a new frozen snapshot once with the derived business slug.

import {
  areWebsiteDocumentsEqual,
  createHostedPreview,
  derivePreviewSlug,
  updateHostedPreview,
  getHostedPreviewDocument,
  listHostedPreviews,
  type HostedPreviewAdapter,
  type HostedPreviewOperation,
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
      updated: boolean;
    }
  | {
      kind: "error";
      message: string;
      previews: WebsitePreviewSummary[];
      operation?: HostedPreviewOperation;
    };

/**
 * Prepare the current shareable hosted preview link when opening Share preview:
 * 1. Load existing previews and verify lifecycle/claim guards (StrictMode safe).
 * 2. Flush pending edits via `ensureSaved()` if provided; abort cleanly on save failure.
 * 3. Derive `targetSlug` from the current document's brand name.
 * 4. Reuse the latest active preview when its document matches; otherwise replace its
 *    document in place, preserving the exact client URL. Create only when none is active.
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
    return { kind: "error", message: listRes.message, previews: [], operation: "list" };
  }

  if (!claimPrepare()) {
    return { kind: "aborted" };
  }

  if (ensureSaved) {
    let saved: { ok: true } | { ok: false; message: string };
    try {
      saved = await ensureSaved();
    } catch {
      if (!canContinue()) {
        return { kind: "aborted" };
      }
      return {
        kind: "error",
        message: "Unable to save your latest changes before sharing. Retry in a moment.",
        previews: listRes.previews,
        operation: "save",
      };
    }
    if (!canContinue()) {
      return { kind: "aborted" };
    }
    if (!saved.ok) {
      return {
        kind: "error",
        message: saved.message,
        previews: listRes.previews,
        operation: "save",
      };
    }
  }

  const targetSlug = derivePreviewSlug(doc.brand.name);
  const latestActive = listRes.previews.find((p) => p.active) ?? null;

  if (latestActive) {
    const docRes = await getHostedPreviewDocument(adapter, userId, latestActive.id);
    if (!canContinue()) {
      return { kind: "aborted" };
    }
    if (!docRes.ok) {
      return {
        kind: "error",
        message: docRes.message,
        previews: listRes.previews,
        operation: "inspect",
      };
    }
    if (areWebsiteDocumentsEqual(docRes.document, doc)) {
      return {
        kind: "ready",
        preview: latestActive,
        previews: listRes.previews,
        reused: true,
        updated: false,
      };
    }

    const refreshed = await updateHostedPreview(adapter, userId, latestActive.id, doc);
    if (!canContinue()) {
      return { kind: "aborted" };
    }
    if (!refreshed.ok) {
      return {
        kind: "error",
        message: refreshed.message,
        previews: listRes.previews,
        operation: "update",
      };
    }
    const nextPreviews = listRes.previews.map((preview) =>
      preview.id === refreshed.preview.id ? refreshed.preview : preview,
    );
    return {
      kind: "ready",
      preview: refreshed.preview,
      previews: nextPreviews,
      reused: false,
      updated: true,
    };
  }

  const created = await createHostedPreview(adapter, userId, {
    websiteId: doc.websiteId,
    slug: targetSlug,
    doc,
  });
  if (!canContinue()) {
    return { kind: "aborted" };
  }
  if (!created.ok) {
    return {
      kind: "error",
      message: created.message,
      previews: listRes.previews,
      operation: "create",
    };
  }

  return {
    kind: "ready",
    preview: created.preview,
    previews: [created.preview, ...listRes.previews],
    reused: false,
    updated: false,
  };
}
