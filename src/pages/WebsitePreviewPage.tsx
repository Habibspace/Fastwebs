// /websites/:websiteId/preview  The freelancer's own saved website, read-only, from this browser's storage.
//
// Reads only without modifying saved storage. Convertible legacy V2 records preview read-only via convertV2ToV3Document;
// unsupported legacy records direct the owner to the editor recovery/export flow.

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FeatherSend } from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Primitives_Badge, Primitives_Button } from "@/ui";
import { getCatalogTemplate } from "@/templates/registry";
import { convertV2ToV3Document } from "@/site/legacyToV3";
import { browserStore, loadWebsite, type LoadResult } from "@/site/editor/websiteStorage";
import { canAccountAccessLocalWebsite } from "@/site/editor/localAccountScope";
import { useAuth } from "@/auth/useAuth";
import type { WebsiteDocumentV3 } from "@/site/v3";
import { ShareDraftDialog } from "./ShareDraftDialog";

const LazyV3WebsiteRenderer = lazy(() =>
  import("@/site/v3/V3WebsiteRenderer").then((m) => ({ default: m.V3WebsiteRenderer })),
);

export default function WebsitePreviewPage() {
  const { websiteId = "" } = useParams();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const loaded = useMemo<LoadResult>(() => {
    const store = browserStore();
    if (!canAccountAccessLocalWebsite(store, websiteId, userId)) {
      return { kind: "missing" };
    }
    return loadWebsite(store, websiteId);
  }, [websiteId, userId]);
  const resolvedPreview = useMemo<{
    doc: WebsiteDocumentV3 | null;
    legacyUnsupported?: boolean;
  }>(() => {
    if (loaded.kind === "ok") return { doc: loaded.doc };
    if (loaded.kind === "legacy-v2") {
      const converted = convertV2ToV3Document(loaded.rawDoc, { createdAt: loaded.updatedAt });
      if (converted.ok) return { doc: converted.doc };
      return { doc: null, legacyUnsupported: true };
    }
    return { doc: null };
  }, [loaded]);

  const doc = resolvedPreview.doc;
  const [v3PageId, setV3PageId] = useState<string>(() => (doc ? doc.homePageId : ""));
  const [pendingSectionId, setPendingSectionId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (doc) setV3PageId(doc.homePageId);
  }, [doc]);

  useEffect(() => {
    if (!pendingSectionId) return;
    const raf = requestAnimationFrame(() => {
      const escaped =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(pendingSectionId)
          : pendingSectionId;
      document
        .querySelector<HTMLElement>(`[data-v3-section-id="${escaped}"]`)
        ?.scrollIntoView({ behavior: "smooth" });
      setPendingSectionId(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [v3PageId, pendingSectionId]);

  if (!doc) {
    return (
      <Unavailable
        websiteId={websiteId}
        legacyUnsupported={resolvedPreview.legacyUnsupported}
      />
    );
  }

  const activePageId = doc.pages.some((p) => p.id === v3PageId) ? v3PageId : doc.homePageId;
  const templateMeta = getCatalogTemplate(doc.provenance.blueprintId);
  const category = doc.provenance.industryCategory || templateMeta?.category || "Website";
  const siteName = doc.brand.name.trim() || templateMeta?.name || "Untitled site";
  const editorTargetId = websiteId || doc.websiteId;

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      {/* Floating Preview Toolbar */}
      <div className="sticky top-0 z-50 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-solid border-border-subtle bg-surface-page/95 px-6 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.06)] backdrop-blur-md mobile:px-4">
        {/* Same top bar as TemplateViewerPage & editor: Fastwebs | niche | brand */}
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/"
            aria-label="Fastwebs"
            className="inline-flex shrink-0 items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <BrandLogo variant="responsive" tone="auto" size="sm" alt="" />
          </Link>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <Primitives_Badge variant="brand" size="small">
            {category}
          </Primitives_Badge>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <span className="min-w-0 truncate text-web-small font-web-small font-medium text-text-primary">
            {siteName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Primitives_Button variant="outline" size="small" icon={<FeatherSend />} onClick={() => setShareOpen(true)}>
            Share preview
          </Primitives_Button>
          <Link to={`/editor/${editorTargetId}`}>
            <Primitives_Button variant="primary" size="small">
              Edit
            </Primitives_Button>
          </Link>
        </div>
      </div>

      {/* Rendered from the saved edited website document, framed consistently with TemplateViewerPage */}
      <main className="w-full flex-1 bg-surface-subtle px-4 pb-6 pt-4 mobile:px-2 mobile:pb-4">
        <div className="w-full overflow-hidden rounded-lg bg-surface-page shadow-[0_1px_3px_rgba(0,0,0,0.08)] mobile:rounded-md">
          <Suspense fallback={<div className="min-h-screen bg-surface-page" />}>
            <LazyV3WebsiteRenderer
              doc={doc}
              pageId={activePageId}
              interactive
              onNavigatePage={(nextPageId, sectionId) => {
                setV3PageId(nextPageId);
                if (sectionId) setPendingSectionId(sectionId);
              }}
            />
          </Suspense>
        </div>
      </main>

      {shareOpen ? (
        <ShareDraftDialog open onOpenChange={setShareOpen} doc={doc} />
      ) : null}
    </div>
  );
}

function Unavailable({
  websiteId,
  legacyUnsupported,
}: {
  websiteId: string;
  legacyUnsupported?: boolean;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center">
      <Link
        to="/"
        aria-label="Fastwebs"
        className="mb-1 inline-flex items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <BrandLogo variant="full" tone="auto" size="sm" alt="" />
      </Link>
      <span className="text-web-heading-3 font-web-heading-3 text-text-primary">
        {legacyUnsupported ? "Earlier website preview not supported" : "This website can't be previewed"}
      </span>
      <span className="max-w-[460px] text-web-body font-web-body text-text-secondary">
        {legacyUnsupported
          ? "This saved website uses an earlier format with settings that could not convert automatically. Open it in the editor to export your saved data."
          : "It may have been removed, or its saved copy can't be read in this browser."}
      </span>
      <div className="flex items-center gap-4">
        {legacyUnsupported && websiteId ? (
          <Link to={`/editor/${websiteId}`} className="text-web-small font-web-small text-text-link hover:underline">
            Open recovery & export
          </Link>
        ) : null}
        <Link to="/dashboard" className="text-web-small font-web-small text-text-link hover:underline">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
