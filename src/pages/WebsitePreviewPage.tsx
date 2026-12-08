// /websites/:websiteId/preview  The authenticated user's saved cloud website, read-only.

import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FeatherSend } from "@subframe/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Loader, Primitives_Badge, Primitives_Button } from "@/ui";
import { getCatalogTemplate } from "@/templates/registry";
import { loadCloudWebsite, type CloudLoadOutcome } from "@/site/editor/cloudWebsites";
import { useAuth } from "@/auth/useAuth";
import { supabaseWebsiteAdapter } from "@/auth/supabaseWebsites";
import { buildSignInUrl } from "@/auth/redirectSafety";
import { ShareDraftDialog } from "./ShareDraftDialog";

const LazyV3WebsiteRenderer = lazy(() =>
  import("@/site/v3/V3WebsiteRenderer").then((m) => ({ default: m.V3WebsiteRenderer })),
);

export default function WebsitePreviewPage() {
  const { websiteId = "" } = useParams();
  const { user } = useAuth();
  const userId = user?.id ?? "";

  if (!userId) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-surface-page" aria-busy="true">
        <Loader size="small" />
      </div>
    );
  }

  return <CloudWebsitePreview key={`${userId}:${websiteId}`} userId={userId} websiteId={websiteId} />;
}

function CloudWebsitePreview({ userId, websiteId }: { userId: string; websiteId: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [reloadNonce, setReloadNonce] = useState(0);
  const [loaded, setLoaded] = useState<CloudLoadOutcome | null>(null);
  const [v3PageId, setV3PageId] = useState<string>("");
  const [pendingSectionId, setPendingSectionId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    let active = true;
    loadCloudWebsite(supabaseWebsiteAdapter, userId, websiteId).then((res) => {
      if (!active) return;
      setLoaded(res);
      if (res.kind === "ok") {
        setV3PageId(res.site.doc.homePageId);
      }
    });
    return () => {
      active = false;
    };
  }, [userId, websiteId, reloadNonce]);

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

  if (!loaded) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-surface-page text-web-small text-text-muted" aria-busy="true">
        <Loader size="small" />
        <span>Loading preview…</span>
      </div>
    );
  }

  if (loaded.kind !== "ok") {
    return (
      <Unavailable
        kind={loaded.kind}
        message={loaded.kind === "auth" || loaded.kind === "error" ? loaded.message : undefined}
        onRetry={
          loaded.kind === "error"
            ? () => {
                setLoaded(null);
                setReloadNonce((n) => n + 1);
              }
            : undefined
        }
        onSignIn={
          loaded.kind === "auth"
            ? () => navigate(buildSignInUrl(location.pathname, location.search, location.hash))
            : undefined
        }
      />
    );
  }

  const doc = loaded.site.doc;
  const activePageId = doc.pages.some((p) => p.id === v3PageId) ? v3PageId : doc.homePageId;
  const templateMeta = getCatalogTemplate(doc.provenance.blueprintId);
  const category = doc.provenance.industryCategory || templateMeta?.category || "Website";
  const siteName = doc.brand.name.trim() || templateMeta?.name || "Untitled site";
  const editorTargetId = websiteId || doc.websiteId;

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      {/* Floating Preview Toolbar */}
      <div className="sticky top-0 z-50 flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-solid border-border-subtle bg-surface-page/95 px-6 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.06)] backdrop-blur-md mobile:px-4">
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
  kind,
  message,
  onRetry,
  onSignIn,
}: {
  kind: "missing" | "invalid" | "auth" | "error";
  message?: string;
  onRetry?: () => void;
  onSignIn?: () => void;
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
        {kind === "auth"
          ? "Session expired"
          : kind === "error"
            ? "Could not load preview"
            : "This website can't be previewed"}
      </span>
      <span className="max-w-[460px] text-web-body font-web-body text-text-secondary">
        {message ?? "It may have been removed, or your account doesn't have access to it."}
      </span>
      <div className="flex items-center gap-4">
        {onRetry ? (
          <Primitives_Button variant="primary" size="small" onClick={onRetry}>
            Retry
          </Primitives_Button>
        ) : null}
        {onSignIn ? (
          <Primitives_Button variant="primary" size="small" onClick={onSignIn}>
            Sign in again
          </Primitives_Button>
        ) : null}
        <Link to="/dashboard" className="text-web-small font-web-small text-text-link hover:underline">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
