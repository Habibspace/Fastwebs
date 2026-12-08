// /:brandSlug/preview?k=<token>  (and /preview?k=<token> in future subdomain mode)
// Anonymous hosted client preview page.
//
// Validates route slug + token, fetches the frozen V3 snapshot and short-lived signed media URLs
// from the `preview-snapshot` Edge Function, enforces noindex & no-referrer metadata, and renders
// using V3WebsiteRenderer + PreviewFooterNotice without exposing any editor or account controls.

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { Loader, Primitives_Button } from "@/ui";
import { fetchHostedPreviewSnapshot } from "@/auth/supabasePreviews";
import {
  formatHostedPreviewPath,
  hostedPreviewPageParam,
  parseHostedPreviewLocation,
  resolveHostedPreviewPageId,
  type HostedPreviewRoutingMode,
} from "@/site/hostedPreview";
import { createHostedPreviewMediaResolver } from "@/site/hostedPreviewMedia";
import { useVisitorTheme } from "@/site/useVisitorTheme";
import { websiteScope } from "@/site/visitorTheme";
import {
  resolveV3DesignVars,
  type ResolvedV3Destination,
  type WebsiteDocumentV3,
} from "@/site/v3";
import { V3MediaProvider } from "@/site/v3/components/V3MediaContext";
import { PreviewFooterNotice } from "./PreviewFooterNotice";

const LazyV3WebsiteRenderer = lazy(() =>
  import("@/site/v3/V3WebsiteRenderer").then((m) => ({ default: m.V3WebsiteRenderer })),
);

type ViewState =
  | { kind: "loading" }
  | {
      kind: "ready";
      doc: WebsiteDocumentV3;
      signedMediaUrls: Record<string, string>;
      mediaExpiresInSeconds: number;
    }
  | {
      kind: "error";
      errorKind: "not_found" | "revoked" | "unavailable";
      message: string;
    };

function usePreviewPrivacyMeta(title: string) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;

    const managed: Array<{ el: HTMLMetaElement; prevContent: string | null; created: boolean }> = [];
    const ensureMeta = (name: string, content: string) => {
      const existing = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (existing) {
        managed.push({ el: existing, prevContent: existing.getAttribute("content"), created: false });
        existing.setAttribute("content", content);
      } else {
        const meta = document.createElement("meta");
        meta.setAttribute("name", name);
        meta.setAttribute("content", content);
        document.head.appendChild(meta);
        managed.push({ el: meta, prevContent: null, created: true });
      }
    };

    ensureMeta("robots", "noindex, nofollow, noarchive");
    ensureMeta("referrer", "no-referrer");

    return () => {
      document.title = previousTitle;
      for (const entry of managed) {
        if (entry.created) {
          entry.el.remove();
        } else if (entry.prevContent !== null) {
          entry.el.setAttribute("content", entry.prevContent);
        } else {
          entry.el.removeAttribute("content");
        }
      }
    };
  }, [title]);
}

export default function HostedPreviewPage() {
  const location = useLocation();
  const parsed = useMemo(
    () =>
      parseHostedPreviewLocation({
        hostname: typeof window !== "undefined" ? window.location.hostname : "",
        pathname: location.pathname,
        search: location.search,
      }),
    [location.pathname, location.search],
  );

  if (!parsed.ok) {
    return <InvalidRouteView message={parsed.message} />;
  }

  return (
    <HostedPreviewLoader
      key={`${parsed.mode}:${parsed.slug}:${parsed.token}`}
      slug={parsed.slug}
      token={parsed.token}
      pageParam={parsed.page}
      mode={parsed.mode}
    />
  );
}

function InvalidRouteView({ message }: { message: string }) {
  usePreviewPrivacyMeta("Preview unavailable · Fastwebs");
  return <UnavailableHostedPreview errorKind="not_found" message={message} />;
}

function HostedPreviewLoader({
  slug,
  token,
  pageParam,
  mode,
}: {
  slug: string;
  token: string;
  pageParam: string | undefined;
  mode: HostedPreviewRoutingMode;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [reloadNonce, setReloadNonce] = useState(0);
  const [view, setView] = useState<ViewState>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetchHostedPreviewSnapshot({
      slug,
      token,
      signal: controller.signal,
    }).then((outcome) => {
      if (!active) return;
      if (outcome.ok) {
        setView({
          kind: "ready",
          doc: outcome.doc,
          signedMediaUrls: outcome.signedMediaUrls,
          mediaExpiresInSeconds: outcome.mediaExpiresInSeconds,
        });
      } else {
        setView({
          kind: "error",
          errorKind: outcome.kind,
          message: outcome.message,
        });
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [slug, token, reloadNonce]);

  const readyDoc = view.kind === "ready" ? view.doc : null;
  const pageTitle = readyDoc
    ? `${readyDoc.brand.name.trim() || "Website"} · Preview`
    : view.kind === "error"
      ? "Preview unavailable · Fastwebs"
      : "Loading preview…";

  usePreviewPrivacyMeta(pageTitle);

  const visitor = useVisitorTheme(readyDoc ? websiteScope(readyDoc.websiteId) : null);

  const initialSignedMediaUrls = view.kind === "ready" ? view.signedMediaUrls : null;
  const mediaExpiresInSeconds = view.kind === "ready" ? view.mediaExpiresInSeconds : 900;

  const mediaResolver = useMemo(() => {
    if (!initialSignedMediaUrls) return null;
    return createHostedPreviewMediaResolver({
      initialSignedMediaUrls,
      expiresInSeconds: mediaExpiresInSeconds,
      refreshSnapshot: async () => {
        const refreshed = await fetchHostedPreviewSnapshot({ slug, token });
        if (!refreshed.ok) return refreshed;
        return {
          ok: true,
          signedMediaUrls: refreshed.signedMediaUrls,
          mediaExpiresInSeconds: refreshed.mediaExpiresInSeconds,
        };
      },
      onUnavailable: (kind, message) => {
        setView({ kind: "error", errorKind: kind, message });
      },
    });
  }, [initialSignedMediaUrls, mediaExpiresInSeconds, slug, token]);

  const activePageId = readyDoc ? resolveHostedPreviewPageId(readyDoc, pageParam) : "";

  useEffect(() => {
    if (!readyDoc) return;
    const section = location.hash.replace(/^#/, "");
    if (!section) return;
    const raf = requestAnimationFrame(() => {
      const escaped =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(section)
          : section;
      document
        .querySelector<HTMLElement>(`[data-v3-section-id="${escaped}"]`)
        ?.scrollIntoView({ behavior: "auto" });
    });
    return () => cancelAnimationFrame(raf);
  }, [location.hash, activePageId, readyDoc]);

  if (view.kind === "loading") {
    return (
      <div
        className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-surface-page text-web-small text-text-muted"
        aria-busy="true"
      >
        <Loader size="small" />
        <span>Loading preview…</span>
      </div>
    );
  }

  if (view.kind === "error" || !readyDoc) {
    const errorKind = view.kind === "error" ? view.errorKind : "not_found";
    const message =
      view.kind === "error"
        ? view.message
        : "This preview isn't available.";
    return (
      <UnavailableHostedPreview
        errorKind={errorKind}
        message={message}
        onRetry={
          errorKind === "unavailable"
            ? () => {
                setView({ kind: "loading" });
                setReloadNonce((n) => n + 1);
              }
            : undefined
        }
      />
    );
  }

  const currentTheme = visitor.theme ?? readyDoc.design.theme;
  const renderedV3 =
    currentTheme !== readyDoc.design.theme
      ? { ...readyDoc, design: { ...readyDoc.design, theme: currentTheme } }
      : readyDoc;
  const v3Design = resolveV3DesignVars(renderedV3.design);

  const handleV3Navigate = (dest: ResolvedV3Destination) => {
    if (dest.kind === "page") {
      const nextPage = hostedPreviewPageParam(readyDoc, dest.pageId);
      navigate(
        formatHostedPreviewPath({
          slug,
          token,
          page: nextPage,
          mode,
        }),
      );
      return;
    }

    if (dest.kind === "section") {
      if (dest.pageId === activePageId) {
        const escaped =
          typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape(dest.sectionId)
            : dest.sectionId;
        document
          .querySelector<HTMLElement>(`[data-v3-section-id="${escaped}"]`)
          ?.scrollIntoView({ behavior: "smooth" });
      } else {
        const nextPage = hostedPreviewPageParam(readyDoc, dest.pageId);
        navigate(
          formatHostedPreviewPath({
            slug,
            token,
            page: nextPage,
            sectionId: dest.sectionId,
            mode,
          }),
        );
      }
    }
  };

  return (
    <V3MediaProvider value={mediaResolver}>
      <div
        className="flex min-h-screen w-full flex-col"
        style={{ backgroundColor: v3Design.vars["--v3-bg"] }}
      >
        <Suspense
          fallback={
            <div
              className="min-h-screen w-full"
              style={{ backgroundColor: v3Design.vars["--v3-bg"] }}
            />
          }
        >
          <LazyV3WebsiteRenderer
            doc={renderedV3}
            pageId={activePageId}
            interactive
            onNavigate={handleV3Navigate}
          />
        </Suspense>
        <PreviewFooterNotice doc={renderedV3} />
      </div>
    </V3MediaProvider>
  );
}

function UnavailableHostedPreview({
  errorKind,
  message,
  onRetry,
}: {
  errorKind: "not_found" | "revoked" | "unavailable";
  message: string;
  onRetry?: () => void;
}) {
  const title =
    errorKind === "revoked"
      ? "This preview link is no longer active"
      : errorKind === "unavailable"
        ? "Could not load preview"
        : "This preview isn't available";

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center">
      <h1 className="text-web-heading-3 font-web-heading-3 text-text-primary">{title}</h1>
      <p className="max-w-[460px] text-web-body font-web-body text-text-secondary">{message}</p>
      {onRetry ? (
        <Primitives_Button variant="outline" size="small" onClick={onRetry}>
          Try again
        </Primitives_Button>
      ) : null}
      <Link
        to="/"
        aria-label="Fastwebs"
        className="mt-2 inline-flex items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <BrandLogo variant="full" tone="auto" size="sm" alt="" />
      </Link>
    </div>
  );
}
