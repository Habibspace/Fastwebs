// Pure orchestration for opening the hosted client preview share dialog.
// Separated from React state so initial auto-creation, save-flush gating,
// existing-preview preservation, and error handling can be deterministically tested.

import {
  createHostedPreview,
  derivePreviewSlug,
  listHostedPreviews,
  type HostedPreviewAdapter,
  type WebsitePreviewSummary,
} from "./hostedPreview";
import type { WebsiteDocumentV3 } from "./v3";

export type HostedShareInitOutcome =
  | { kind: "aborted" }
  | {
      kind: "ready";
      previews: WebsitePreviewSummary[];
      selectedId: string | null;
      autoCreated: boolean;
      createError: string | null;
    }
  | {
      kind: "list-error";
      message: string;
    };

/**
 * Resolve the initial state when opening Share preview for a cloud website:
 * - Lists existing previews first.
 * - If any preview already exists (active or previously shared/revoked), selects the latest
 *   active preview if one exists and never automatically creates a new frozen version.
 * - If zero hosted previews exist for this website, optionally waits for `ensureSaved()`
 *   to flush pending edits and creates the first frozen preview once using the brand slug.
 */
export async function runInitialHostedShareFlow(params: {
  adapter: HostedPreviewAdapter;
  userId: string;
  doc: WebsiteDocumentV3;
  ensureSaved?: () => Promise<{ ok: true } | { ok: false; message: string }>;
  canContinue?: () => boolean;
  claimAutoCreate?: () => boolean;
  onAutoCreateStart?: () => void;
}): Promise<HostedShareInitOutcome> {
  const {
    adapter,
    userId,
    doc,
    ensureSaved,
    canContinue = () => true,
    claimAutoCreate = () => true,
    onAutoCreateStart,
  } = params;

  const listRes = await listHostedPreviews(adapter, userId, doc.websiteId);
  if (!canContinue()) {
    return { kind: "aborted" };
  }
  if (!listRes.ok) {
    return { kind: "list-error", message: listRes.message };
  }

  if (listRes.previews.length > 0) {
    const latestActive = listRes.previews.find((p) => p.active) ?? null;
    return {
      kind: "ready",
      previews: listRes.previews,
      selectedId: latestActive?.id ?? null,
      autoCreated: false,
      createError: null,
    };
  }

  if (!claimAutoCreate()) {
    return {
      kind: "ready",
      previews: [],
      selectedId: null,
      autoCreated: false,
      createError: null,
    };
  }

  onAutoCreateStart?.();

  if (ensureSaved) {
    const saved = await ensureSaved();
    if (!saved.ok) {
      return {
        kind: "ready",
        previews: [],
        selectedId: null,
        autoCreated: false,
        createError: saved.message,
      };
    }
  }

  const defaultSlug = derivePreviewSlug(doc.brand.name);
  const created = await createHostedPreview(adapter, userId, {
    websiteId: doc.websiteId,
    slug: defaultSlug,
    doc,
  });

  if (!created.ok) {
    return {
      kind: "ready",
      previews: [],
      selectedId: null,
      autoCreated: false,
      createError: created.message,
    };
  }

  return {
    kind: "ready",
    previews: [created.preview],
    selectedId: created.preview.id,
    autoCreated: true,
    createError: null,
  };
}
