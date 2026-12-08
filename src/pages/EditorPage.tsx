// /editor/:websiteId. Loads one saved V3 website from Supabase cloud storage
// before mounting the unified V3 editor with serialized optimistic-concurrency autosave.

import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { Loader, Primitives_Button } from "@/ui";
import {
  loadCloudWebsite,
  saveCloudWebsite,
  type CloudLoadOutcome,
} from "@/site/editor/cloudWebsites";
import { useAuth } from "@/auth/useAuth";
import { supabaseWebsiteAdapter } from "@/auth/supabaseWebsites";
import { buildSignInUrl } from "@/auth/redirectSafety";
import { WebsiteRecoveryScreen } from "./WebsiteRecoveryScreen";

const LazyV3WebsiteEditor = lazy(() =>
  import("@/site/editor/v3/V3WebsiteEditor").then((m) => ({ default: m.V3WebsiteEditor })),
);

function LoadingEditor() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-surface-page text-web-small text-text-muted" aria-busy="true">
      <Loader size="small" />
      <span>Loading editor…</span>
    </div>
  );
}

function EditorErrorState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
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
      <h1 className="text-web-heading-3 font-web-heading-3 text-text-primary">{title}</h1>
      <p className="max-w-[460px] text-web-body font-web-body text-text-secondary">{message}</p>
      <div className="flex items-center gap-3">
        <Primitives_Button variant="primary" size="small" onClick={onAction}>
          {actionLabel}
        </Primitives_Button>
        <Link to="/dashboard" className="text-web-small font-web-small text-text-link hover:underline">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}

export default function EditorPage() {
  const { websiteId = "" } = useParams();
  const { user } = useAuth();
  const userId = user?.id ?? "";

  if (!userId) return <LoadingEditor />;
  return <CloudEditorView key={`${userId}:${websiteId}`} userId={userId} websiteId={websiteId} />;
}

function CloudEditorView({ userId, websiteId }: { userId: string; websiteId: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const notice = (location.state as { notice?: string } | null)?.notice;
  const [reloadNonce, setReloadNonce] = useState(0);
  const [loaded, setLoaded] = useState<CloudLoadOutcome | null>(null);

  useEffect(() => {
    let active = true;
    setLoaded(null);
    loadCloudWebsite(supabaseWebsiteAdapter, userId, websiteId).then((res) => {
      if (!active) return;
      setLoaded(res);
    });
    return () => {
      active = false;
    };
  }, [userId, websiteId, reloadNonce]);

  if (!loaded) return <LoadingEditor />;

  switch (loaded.kind) {
    case "ok": {
      const { site } = loaded;
      return (
        <Suspense fallback={<LoadingEditor />}>
          <LazyV3WebsiteEditor
            key={`${userId}:${site.id}:${site.revision}:${reloadNonce}`}
            createInitialDoc={() => site.doc}
            persistence={{
              websiteId: site.id,
              savedAt: new Date(site.updatedAt),
              revision: site.revision,
              save: (doc, expectedRevision) =>
                saveCloudWebsite(supabaseWebsiteAdapter, userId, site.id, doc, expectedRevision),
              onReloadLatest: () => setReloadNonce((n) => n + 1),
            }}
            notice={notice}
          />
        </Suspense>
      );
    }
    case "missing":
      return <WebsiteRecoveryScreen variant="not-found" websiteId={websiteId} />;
    case "invalid":
      return <WebsiteRecoveryScreen variant="invalid" websiteId={websiteId} raw={loaded.raw} />;
    case "auth":
      return (
        <EditorErrorState
          title="Session expired"
          message={loaded.message}
          actionLabel="Sign in again"
          onAction={() =>
            navigate(buildSignInUrl(location.pathname, location.search, location.hash))
          }
        />
      );
    case "error":
      return (
        <EditorErrorState
          title="Could not load website"
          message={loaded.message}
          actionLabel="Retry"
          onAction={() => setReloadNonce((n) => n + 1)}
        />
      );
  }
}
