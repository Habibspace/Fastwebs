// Template previews.
// - SiteFrame renders a full interactive template at the container width, scaling up above the desktop design width for dedicated viewer routes.
// - TemplateThumbnail renders pre-rendered WebP screenshots inside catalogue cards with CSS hover scrolling,
//   priority loading for initially visible cards, lazy loading offscreen, and zero live website iframes.

import { preferredScrollBehavior } from "./scrollBehavior";
import { VisitorMomentum } from "./VisitorMomentum";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { WebsiteCanvasSkeleton } from "@/components/LoadingSkeletons";
import {
  FRAME_PARENT_LAYOUT_PARAM,
  PREVIEW_DESIGN_WIDTH,
  type FrameBrandMessage,
  type FrameLayoutReadyMessage,
  type FrameLinkMessage,
} from "./preview/protocol";
import type { BrandDetails } from "./personalize";
import { resolveResponsiveThumbnailSrcSet } from "../templates/thumbnailMedia";

export interface SiteLinkTarget {
  page?: string;
  section?: string;
}

const FRAME_DEFAULT_HEIGHT = 800;

/** Height of a template card's preview. Fixed, so cards keep their size as the window changes width. */
export const CARD_THUMB_HEIGHT = 224;

/** Current width of an element, kept up to date. */
function useElementWidth<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/**
 * Keep a frame showing the given business name, with no reload. The name is sent whenever it changes and again
 * when the frame says it is ready (it may not have been listening yet). An empty name shows the template as designed.
 */
function useFrameBrand(frame: React.RefObject<HTMLIFrameElement | null>, name: string, details: BrandDetails = {}) {
  // Name and details travel as one value; the key changes whenever either does.
  const key = JSON.stringify([name, details]);
  const latest = useRef(key);
  const send = useCallback(
    (value: string) => {
      const [sentName, sentDetails] = JSON.parse(value) as [string, BrandDetails];
      const message: FrameBrandMessage = { type: "site:frame-brand", name: sentName, details: sentDetails };
      frame.current?.contentWindow?.postMessage(message, window.location.origin);
    },
    [frame],
  );
  useEffect(() => {
    latest.current = key;
    send(key);
  }, [key, send]);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if ((e.data as { type?: string } | undefined)?.type === "site:frame-ready") send(latest.current);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame, send]);
}

/** Height of the site inside a frame, reported by /site-frame. Only accepts reports from that frame. */
function useFrameHeight(frame: React.RefObject<HTMLIFrameElement | null>) {
  const [state, setState] = useState({ height: FRAME_DEFAULT_HEIGHT, measured: false });

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const data = e.data as { type?: string; height?: number } | undefined;
      if (data?.type === "site:frame-height" && typeof data.height === "number" && Number.isFinite(data.height) && data.height > 0) {
        setState({ height: data.height, measured: true });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame]);

  return state;
}

/**
 * The full published site, scaled to the full width of its container. The page scrolls normally.
 * `page` shows a site page (e.g. "privacy") instead of the home page. `anchor` scrolls to a section
 * once the site has loaded. Header and footer links are sent to `onNavigate`.
 */
interface SiteFrameProps {
  id: string;
  page?: string;
  anchor?: string;
  /** Business name to show in place of the template's own. Empty shows the template as designed. */
  brandName?: string;
  /** Contact details to show as well. */
  details?: BrandDetails;
  /** Show the visitor's light/dark switch in the site's header. Only the template viewer asks for it. */
  visitorTheme?: boolean;
  /** Viewport-dependent experiences scroll inside the real iframe, not the outer document. */
  viewport?: boolean;
  onNavigate?: (target: SiteLinkTarget) => void;
}

export function SiteFrame(props: SiteFrameProps) {
  const src = srcPath(props.id, props.page, props.visitorTheme, props.viewport);
  return <SiteFrameContent key={src} {...props} src={src} />;
}

function SiteFrameContent({
  src,
  anchor,
  brandName = "",
  details,
  viewport = false,
  onNavigate,
}: SiteFrameProps & { src: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const handledTopRef = useRef(false);
  const handledAnchorRef = useRef<string | null>(null);
  const sentLayoutReadyRef = useRef(false);
  const width = useElementWidth(wrap);
  const { height, measured } = useFrameHeight(frame);
  useFrameBrand(frame, brandName, details);
  const scale = width === 0 ? 0 : viewport ? 1 : Math.max(1, width / PREVIEW_DESIGN_WIDTH);

  // Links inside the frame come here. Sections on this page scroll; anything else navigates.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const data = e.data as FrameLinkMessage | undefined;
      if (data?.type !== "site:frame-link") return;
      if (data.action === "scroll" && typeof data.section === "string") {
        scrollToSection(frame.current, wrap.current, data.section, scale, preferredScrollBehavior(data.motionOff === true), viewport);
      } else if (data.action === "navigate" && data.target) {
        onNavigate?.(data.target);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onNavigate, scale, viewport]);

  // Arm entrances only after the reported height is committed and startup scroll is applied.
  // A keyed frame gets its own measurements and handshake, including when revisiting a page.
  useEffect(() => {
    if (!measured || scale === 0) return;
    if (anchor) {
      if (handledAnchorRef.current !== anchor) {
        handledAnchorRef.current = anchor;
        scrollToSection(frame.current, wrap.current, anchor, scale, preferredScrollBehavior(false, "native"), viewport);
      }
    } else if (!handledTopRef.current) {
      handledTopRef.current = true;
      if (window.scrollY > 0) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }

    const target = frame.current?.contentWindow;
    if (target && !sentLayoutReadyRef.current) {
      sentLayoutReadyRef.current = true;
      const message: FrameLayoutReadyMessage = { type: "site:frame-layout-ready" };
      target.postMessage(message, window.location.origin);
    }
  }, [measured, anchor, scale, viewport]);

  const scaledHeight = scale > 0 ? height * scale : 0;
  const containerHeight = measured && scaledHeight > 0 ? scaledHeight : Math.max(scaledHeight, 680);

  return (
    <div ref={wrap} className="relative w-full overflow-hidden bg-surface-page" style={{ height: viewport ? "100%" : containerHeight }}>
      {!viewport && <VisitorMomentum frame={frame} />}
      {!measured ? (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden bg-surface-page">
          <WebsiteCanvasSkeleton />
        </div>
      ) : null}
      <iframe
        ref={frame}
        title="Website preview"
        src={src}
        className={`block border-0 bg-surface-page transition-opacity duration-150 motion-reduce:transition-none ${
          measured ? "opacity-100" : "opacity-0"
        }`}
        style={{
          width: "100%",
          maxWidth: viewport ? "none" : PREVIEW_DESIGN_WIDTH,
          height: viewport ? "100%" : height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      />
    </div>
  );
}

/** Scroll the page so a section of the framed site is at the top of the window. */
function scrollToSection(
  frame: HTMLIFrameElement | null,
  wrap: HTMLDivElement | null,
  sectionId: string,
  scale: number,
  behavior: ScrollBehavior,
  viewport = false,
) {
  const escaped = typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(sectionId) : sectionId;
  const section = frame?.contentDocument?.querySelector<HTMLElement>(
    `[data-section-id="${escaped}"], [data-v3-section-id="${escaped}"]`,
  );
  if (!section || !wrap) return;
  if (viewport) {
    // A viewport frame has its own native scroll offset and sticky layout.
    const win = frame?.contentWindow;
    if (win) win.scrollTo({ top: Math.max(0, win.scrollY + section.getBoundingClientRect().top), behavior });
    return;
  }
  const top = wrap.getBoundingClientRect().top + window.scrollY + section.getBoundingClientRect().top * scale;
  window.scrollTo({ top: Math.max(0, top - 80), behavior });
}

function srcPath(id: string, page?: string, visitorTheme?: boolean, viewport?: boolean): string {
  const base = page ? `/site-frame/${encodeURIComponent(id)}/${encodeURIComponent(page)}` : `/site-frame/${encodeURIComponent(id)}`;
  return `${base}?${FRAME_PARENT_LAYOUT_PARAM}=1${visitorTheme ? "&visitor=1" : ""}${viewport ? "&viewport=1" : ""}`;
}

// Remember missing thumbnail URLs for this session so filtering or navigating back never re-fetches 404s.
const failedThumbnailUrls = new Set<string>();
const failedResponsiveThumbnailUrls = new Set<string>();

/**
 * Lightweight template card preview using a pre-rendered full-page WebP screenshot.
 * Reserves container height to prevent layout shifts, shows a subtle shimmer placeholder while loading,
 * and scrolls smoothly vertically via GPU-composited CSS transform on hover.
 */
export function TemplateThumbnail({
  id,
  aspect = 16 / 10,
  height,
  bleed = false,
  thumbnailUrl,
  thumbnailWidth = 760,
  thumbnailHeight = 3200,
  priority = false,
  panOnHover = true,
  overlay,
  fallback,
}: {
  id: string;
  aspect?: number;
  /** A fixed height in pixels. Set it on cards so their size stays the same at every screen width. */
  height?: number;
  /** Card media: run edge to edge across the card's padding, flush with its top and sides. */
  bleed?: boolean;
  /** Pre-rendered full-page WebP screenshot URL. Defaults to `/template-thumbnails/<id>.webp`. */
  thumbnailUrl?: string;
  /** Intrinsic screenshot width in pixels to reserve image layout space cleanly. */
  thumbnailWidth?: number;
  /** Intrinsic screenshot height in pixels to reserve image layout space cleanly. */
  thumbnailHeight?: number;
  /** Prioritize loading for initially visible above-the-fold cards; lazy-load off-screen cards. */
  priority?: boolean;
  /** Keep the screenshot fixed when the card already offers a direct preview affordance. */
  panOnHover?: boolean;
  overlay?: React.ReactNode;
  /** Optional lightweight fallback visual rendered if the thumbnail asset fails to load. */
  fallback?: React.ReactNode;
}) {
  const src = thumbnailUrl || `/template-thumbnails/${encodeURIComponent(id)}.webp`;
  const imgRef = useRef<HTMLImageElement>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(() =>
    failedThumbnailUrls.has(src) ? src : null,
  );
  const [failedResponsiveSrc, setFailedResponsiveSrc] = useState<string | null>(() =>
    failedResponsiveThumbnailUrls.has(src) ? src : null,
  );

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  const responsiveDisabled = failedResponsiveSrc === src || failedResponsiveThumbnailUrls.has(src);
  const srcSet = !responsiveDisabled ? resolveResponsiveThumbnailSrcSet(src) : undefined;
  const loaded = loadedSrc === src;
  const failed = failedSrc === src || failedThumbnailUrls.has(src);
  const viewHeight = height ?? CARD_THUMB_HEIGHT;

  return (
    <div
      aria-hidden
      className={
        bleed
          ? "group relative -ml-4 -mt-4 w-[calc(100%+2rem)] overflow-hidden rounded-t-[7px] border-b border-solid border-border-subtle bg-surface-subtle"
          : "group relative w-full overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-subtle"
      }
      style={{
        ...(height ? { height } : { aspectRatio: String(aspect) }),
        ["--thumb-view-h" as string]: `${viewHeight}px`,
      }}
    >
      {!loaded && !failed ? (
        <div className="fw-skeleton pointer-events-none absolute inset-0" />
      ) : null}

      {!failed ? (
        <img
          ref={imgRef}
          src={src}
          srcSet={srcSet}
          sizes={
            srcSet
              ? "(max-width: 767px) calc(100vw - 34px), (max-width: 1023px) calc((100vw - 76px) / 2), min(366px, calc((100vw - 102px) / 3))"
              : undefined
          }
          alt=""
          width={thumbnailWidth}
          height={thumbnailHeight}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoadedSrc(src)}
          onError={() => {
            if (srcSet && !responsiveDisabled) {
              failedResponsiveThumbnailUrls.add(src);
              setFailedResponsiveSrc(src);
              return;
            }
            failedThumbnailUrls.add(src);
            setFailedSrc(src);
          }}
          className={`pointer-events-none block h-auto w-full duration-700 motion-reduce:transition-none ${
            panOnHover
              ? "will-change-transform transition-[transform,opacity] ease-in-out group-hover:duration-[7000ms] group-hover:[transform:translateY(min(0px,calc(-100%+var(--thumb-view-h,224px))))] motion-reduce:group-hover:[transform:none]"
              : "transition-opacity"
          } ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : fallback ? (
        fallback
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-surface-subtle px-4 text-center text-web-small text-text-muted">
          Preview unavailable
        </div>
      )}
      {overlay}
    </div>
  );
}
