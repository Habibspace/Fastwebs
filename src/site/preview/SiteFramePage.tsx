// /site-frame/:templateId[/:page]: a V3 template site on its own, as a 1280px desktop viewport.
// Used by the template viewer (which adds ?visitor=1) and by template cards.
// Header and footer links that leave this frame are reported to the page that embeds it.

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import "../../templates";
import { WebsiteCanvasSkeleton } from "@/components/LoadingSkeletons";
import { BRAND_NAME_PARAM, brandDetailsFromParams, normalizeBrandName, type BrandValues } from "../personalize";
import { useVisitorTheme } from "../useVisitorTheme";
import { visitorScope } from "../visitorTheme";
import {
  applyBrandValuesToV3Document,
  createV3TemplateCopyDocument,
  getV3BlueprintEntry,
  type ResolvedV3Destination,
  type WebsiteDocumentV3,
} from "../v3";
import { PREVIEW_DESIGN_WIDTH, type FrameBrandMessage } from "./protocol";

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

export default function SiteFramePage() {
  const { templateId = "", page } = useParams();
  const candidateV3 = useMemo(() => getV3BlueprintEntry(templateId), [templateId]);
  const validV3 = Boolean(candidateV3?.valid && candidateV3.available);
  const v3Entry = validV3 ? candidateV3 : undefined;

  const baseV3 = useMemo<WebsiteDocumentV3 | null>(
    () => (validV3 && v3Entry ? createV3TemplateCopyDocument(v3Entry.blueprint) : null),
    [v3Entry, validV3],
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

  useEffect(() => {
    if (!embedded) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const data = e.data as Partial<FrameBrandMessage> | undefined;
      if (data?.type === "site:frame-brand" && typeof data.name === "string") setBrand({ name: data.name, ...data.details });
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

  if (!docV3) return null;

  const activePageId = resolveV3PageId(docV3, page);
  const renderedV3 =
    visitor.theme && docV3.design.theme !== visitor.theme
      ? { ...docV3, design: { ...docV3.design, theme: visitor.theme } }
      : docV3;

  const handleV3Navigate = (dest: ResolvedV3Destination) => {
    if (!embedded) return;
    if (dest.kind === "page") {
      window.parent.postMessage(
        {
          type: "site:frame-link",
          target: { page: dest.pageId === docV3.homePageId ? undefined : dest.pageId },
        },
        window.location.origin,
      );
    } else if (dest.kind === "section") {
      const samePage = dest.pageId === activePageId;
      window.parent.postMessage(
        {
          type: "site:frame-link",
          target: samePage
            ? { section: dest.sectionId }
            : {
                page: dest.pageId === docV3.homePageId ? undefined : dest.pageId,
                section: dest.sectionId,
              },
        },
        window.location.origin,
      );
    }
  };

  return (
    <div ref={rootRef} style={{ width: PREVIEW_DESIGN_WIDTH }}>
      <Suspense fallback={<WebsiteCanvasSkeleton />}>
        <FrameContentMounted key={frameKey} onMounted={handleV3Mounted} />
        <LazyV3WebsiteRenderer
          doc={renderedV3}
          pageId={activePageId}
          interactive
          autoHeight
          onNavigate={handleV3Navigate}
        />
      </Suspense>
    </div>
  );
}
