// /site-frame/:templateId[/:page]: a V3 template site on its own, at the viewport width supplied by the viewer.
// Used by the template viewer (which adds ?visitor=1) and by template cards.
// Header and footer links that leave this frame are reported to the page that embeds it.

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { WebsiteCanvasSkeleton } from "@/components/LoadingSkeletons";
import { BRAND_NAME_PARAM, brandDetailsFromParams, normalizeBrandName, type BrandValues } from "../personalize";
import { useVisitorTheme } from "../useVisitorTheme";
import { previewPath } from "../share";
import { visitorScope } from "../visitorTheme";
import {
  applyBrandValuesToV3Document,
  createV3TemplateCopyDocument,
  type ResolvedV3Destination,
  type WebsiteDocumentV3,
} from "../v3";
import { useTemplateBlueprint } from "../../templates/useTemplateBlueprint";
import { FRAME_PARENT_LAYOUT_PARAM, type FrameBrandMessage, type FrameLayoutReadyMessage, type FrameLinkMessage } from "./protocol";

const LazyV3WebsiteRenderer = lazy(() =>
  import("../v3/V3WebsiteRenderer").then((m) => ({ default: m.V3WebsiteRenderer })),
);

function resolveV3PageId(doc: WebsiteDocumentV3, pageParam: string | undefined): string {
  if (!pageParam) return doc.homePageId;
  const lower = pageParam.toLowerCase();
  const normalized = lower.replace(/^\/+/, "");
  const match = doc.pages.find(
    (p) => p.id.toLowerCase() === lower || p.slug.replace(/^\/+/, "").toLowerCase() === normalized,
  );
  return match?.id ?? doc.homePageId;
}

function FrameContentMounted({ onMounted }: { onMounted: () => void }) {
  useEffect(() => {
    onMounted();
  }, [onMounted]);
  return null;
}

function FrameTerminalState({
  embedded,
  title,
  message,
  onRetry,
}: {
  embedded: boolean;
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !embedded) return;
    const report = () => {
      const height = Math.max(360, Math.ceil(el.getBoundingClientRect().height));
      window.parent.postMessage({ type: "site:frame-height", height }, window.location.origin);
    };
    report();
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
  }, [embedded]);

  return (
    <div
      ref={ref}
      role="alert"
      className="flex min-h-[360px] w-full flex-col items-center justify-center gap-3 bg-surface-page px-6 py-12 text-center"
    >
      <p className="text-web-heading-4 font-web-heading-4 text-text-primary">{title}</p>
      <p className="max-w-[440px] text-web-body font-web-body text-text-secondary">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center rounded-md bg-brand-600 px-3.5 py-2 text-web-small font-web-small font-medium text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export default function SiteFramePage() {
  const { templateId = "", page } = useParams();
  const blueprintState = useTemplateBlueprint(templateId);
  const validV3 = blueprintState.status === "ready";
  const v3Entry = blueprintState.status === "ready" ? blueprintState.entry : undefined;

  const baseV3 = useMemo<WebsiteDocumentV3 | null>(
    () => (v3Entry ? createV3TemplateCopyDocument(v3Entry.blueprint) : null),
    [v3Entry],
  );

  const [brand, setBrand] = useState<BrandValues>(() => {
    const params = new URLSearchParams(window.location.search);
    return { name: params.get(BRAND_NAME_PARAM) ?? "", ...brandDetailsFromParams(params) };
  });
  const [visitorIsRequested] = useState(() => new URLSearchParams(window.location.search).get("visitor") === "1");
  const frameKey = `${templateId}:${page ?? ""}`;
  const [mountedKey, setMountedKey] = useState<string | null>(null);
  const handleV3Mounted = useCallback(() => setMountedKey(frameKey), [frameKey]);
  const rootRef = useRef<HTMLDivElement>(null);
  const embedded = typeof window !== "undefined" && window.parent !== window;
  const [waitForParentLayout] = useState(() =>
    embedded && new URLSearchParams(window.location.search).get(FRAME_PARENT_LAYOUT_PARAM) === "1",
  );
  const [parentLayoutReady, setParentLayoutReady] = useState(false);
  const [viewport] = useState(() => embedded && new URLSearchParams(window.location.search).get("viewport") === "1");

  useEffect(() => {
    if (!embedded) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const data = e.data as Partial<FrameBrandMessage | FrameLayoutReadyMessage> | undefined;
      if (data?.type === "site:frame-brand" && typeof data.name === "string") setBrand({ name: data.name, ...data.details });
      if (data?.type === "site:frame-layout-ready") setParentLayoutReady(true);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "site:frame-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, [embedded]);

  const contentMounted = Boolean(baseV3) && mountedKey === frameKey;

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !embedded || !contentMounted) return;
    let cancelled = false;
    let lastHeight = 0;
    let rafId = 0;

    const report = () => {
      if (cancelled) return;
      const height = Math.ceil(Math.max(el.getBoundingClientRect().height, el.scrollHeight));
      if (height <= 0 || height === lastHeight) return;
      lastHeight = height;
      window.parent.postMessage({ type: "site:frame-height", height }, window.location.origin);
    };

    const scheduleReport = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(report);
    };

    report();
    const observer = new ResizeObserver(scheduleReport);
    observer.observe(el);

    el.addEventListener("load", scheduleReport, true);
    window.addEventListener("load", scheduleReport);

    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    if (fonts) {
      void fonts.ready.then(() => {
        if (!cancelled) scheduleReport();
      });
      fonts.addEventListener?.("loadingdone", scheduleReport);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      el.removeEventListener("load", scheduleReport, true);
      window.removeEventListener("load", scheduleReport);
      fonts?.removeEventListener?.("loadingdone", scheduleReport);
    };
  }, [contentMounted, baseV3, page, embedded]);

  const scope = visitorIsRequested && validV3 ? visitorScope(templateId, normalizeBrandName(brand.name)) : null;
  const visitor = useVisitorTheme(scope);

  const docV3 = useMemo(() => (baseV3 ? applyBrandValuesToV3Document(baseV3, brand) : null), [baseV3, brand]);

  if (blueprintState.status === "loading") {
    return embedded ? null : <WebsiteCanvasSkeleton />;
  }

  if (blueprintState.status === "error") {
    return (
      <FrameTerminalState
        embedded={embedded}
        title="Could not load template preview"
        message={blueprintState.message}
        onRetry={() => window.location.reload()}
      />
    );
  }

  if (!docV3) {
    return (
      <FrameTerminalState
        embedded={embedded}
        title="Template unavailable"
        message="This template could not be opened right now."
      />
    );
  }

  const activePageId = resolveV3PageId(docV3, page);
  const renderedV3 =
    visitor.theme && docV3.design.theme !== visitor.theme
      ? { ...docV3, design: { ...docV3.design, theme: visitor.theme } }
      : docV3;

  const handleV3Navigate = (dest: ResolvedV3Destination) => {
    if (!embedded || (dest.kind !== "page" && dest.kind !== "section")) return;
    const targetPage = dest.pageId === docV3.homePageId ? undefined : dest.pageId;
    const message: FrameLinkMessage = dest.kind === "section" && dest.pageId === activePageId
      ? { type: "site:frame-link", action: "scroll", section: dest.sectionId, motionOff: docV3.motion === "off" }
      : {
          type: "site:frame-link",
          action: "navigate",
          target: { page: targetPage, section: dest.kind === "section" ? dest.sectionId : undefined },
        };
    window.parent.postMessage(message, window.location.origin);
    // The outer viewer owns scrolling; also scrolling the frame can move the outer window.
    return true;
  };

  return (
    <div ref={rootRef}>
      <Suspense fallback={<WebsiteCanvasSkeleton />}>
        <FrameContentMounted key={frameKey} onMounted={handleV3Mounted} />
        <LazyV3WebsiteRenderer
          doc={renderedV3}
          pageId={activePageId}
          shareUrl={new URL(previewPath(templateId, brand, activePageId === docV3.homePageId ? undefined : activePageId), window.location.origin).href}
          interactive
          visitorEntrances={!waitForParentLayout || parentLayoutReady}
          autoHeight={!viewport}
          onNavigate={handleV3Navigate}
        />
      </Suspense>
    </div>
  );
}
