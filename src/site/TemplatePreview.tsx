// Template previews. Each site is rendered in its own /site-frame iframe: a real 1280px
// viewport, so its breakpoints never follow the window width (same approach as the editor
// preview). The frame is then scaled to fit the space it's shown in.

import React, { useCallback, useEffect, useRef, useState } from "react";
import { PREVIEW_DESIGN_WIDTH, type FrameBrandMessage } from "./preview/protocol";
import type { BrandDetails } from "./personalize";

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

/** Track whether a preview card has entered near-viewport range so offscreen iframes stay unmounted. */
function useNearViewport<T extends HTMLElement>(ref: React.RefObject<T | null>, rootMargin = "320px 0px") {
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (near) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin, near]);
  return near;
}

/** Height of the site inside a frame, reported by /site-frame. Only accepts reports from that frame. */
function useFrameHeight(frame: React.RefObject<HTMLIFrameElement | null>, resetKey?: string) {
  const [state, setState] = useState<{ height: number; measured: boolean; key?: string }>({
    height: FRAME_DEFAULT_HEIGHT,
    measured: false,
    key: resetKey,
  });

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const data = e.data as { type?: string; height?: number } | undefined;
      if (data?.type === "site:frame-height" && typeof data.height === "number" && data.height > 0) {
        setState({ height: data.height, measured: true, key: resetKey });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame, resetKey]);

  if (state.key !== resetKey) {
    return { height: FRAME_DEFAULT_HEIGHT, measured: false };
  }
  return { height: state.height, measured: state.measured };
}

/**
 * The full published site, scaled to the full width of its container. The page scrolls normally.
 * `page` shows a site page (e.g. "privacy") instead of the home page. `anchor` scrolls to a section
 * once the site has loaded. Header and footer links are sent to `onNavigate`.
 */
export function SiteFrame({
  id,
  page,
  anchor,
  brandName = "",
  details,
  visitorTheme = false,
  onNavigate,
}: {
  id: string;
  page?: string;
  anchor?: string;
  /** Business name to show in place of the template's own. Empty shows the template as designed. */
  brandName?: string;
  /** Contact details to show as well. */
  details?: BrandDetails;
  /** Show the visitor's light/dark switch in the site's header. Only the template viewer asks for it. */
  visitorTheme?: boolean;
  onNavigate?: (target: SiteLinkTarget) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const width = useElementWidth(wrap);
  const { height } = useFrameHeight(frame, srcPath(id, page, visitorTheme));
  useFrameBrand(frame, brandName, details);
  const [loaded, setLoaded] = useState(false);
  const scale = width / PREVIEW_DESIGN_WIDTH;
  const src = `${page ? `/site-frame/${encodeURIComponent(id)}/${encodeURIComponent(page)}` : `/site-frame/${encodeURIComponent(id)}`}${visitorTheme ? "?visitor=1" : ""}`;

  // Links inside the frame come here. Sections on this page scroll; anything else navigates.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const data = e.data as { type?: string; target?: SiteLinkTarget } | undefined;
      if (data?.type !== "site:frame-link" || !data.target) return;
      const { target } = data;
      if (!target.page && !page && target.section) {
        scrollToSection(frame.current, wrap.current, target.section, scale);
      } else {
        onNavigate?.(target);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [page, onNavigate, scale]);

  // A new address means a new document: wait for it to load before scrolling inside it.
  useEffect(() => setLoaded(false), [src]);

  // After a link from another page, land on the requested section. The page grows as the frame
  // reports its height, so this runs again when the height changes (a short page would clamp the scroll).
  useEffect(() => {
    if (!loaded || !anchor || scale === 0) return;
    scrollToSection(frame.current, wrap.current, anchor, scale, "auto");
  }, [loaded, page, anchor, scale, height]);

  return (
    <div ref={wrap} className="w-full overflow-hidden" style={{ height: height * scale }}>
      <iframe
        ref={frame}
        key={src}
        title="Website preview"
        src={src}
        onLoad={() => setLoaded(true)}
        className="block border-0"
        style={{
          width: PREVIEW_DESIGN_WIDTH,
          height,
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
  behavior: ScrollBehavior = "smooth",
) {
  const escaped = typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(sectionId) : sectionId;
  const section = frame?.contentDocument?.querySelector<HTMLElement>(
    `[data-section-id="${escaped}"], [data-v3-section-id="${escaped}"]`,
  );
  if (!section || !wrap) return;
  const top = wrap.getBoundingClientRect().top + window.scrollY + section.getBoundingClientRect().top * scale;
  window.scrollTo({ top: Math.max(0, top - 80), behavior });
}

function hasAnyDetails(details?: BrandDetails): boolean {
  if (!details) return false;
  return Boolean(details.phone || details.email || details.linkedin || details.instagram || details.facebook);
}

/**
 * Template card preview: renders the live home page for any available V3 template inside a scaled,
 * near-viewport lazy iframe that smoothly scrolls to the bottom on hover. An optional `thumbnailUrl` serves
 * strictly as a loading placeholder or failure fallback until the live page is ready.
 */
export function TemplateThumbnail({
  id,
  aspect = 16 / 10,
  height,
  bleed = false,
  brandName = "",
  details,
  thumbnailUrl,
}: {
  id: string;
  aspect?: number;
  /** A fixed height in pixels. Set it on cards so their size stays the same at every screen width. */
  height?: number;
  /** Card media: run edge to edge across the card's padding, flush with its top and sides. */
  bleed?: boolean;
  /** Business name to show in place of the template's own. Empty shows the template as designed. */
  brandName?: string;
  /** Contact details to show as well. */
  details?: BrandDetails;
  /** Optional static preview image shown only while the live preview loads or if it fails. */
  thumbnailUrl?: string;
}) {
  return (
    <LiveIframeThumbnail
      key={id}
      id={id}
      aspect={aspect}
      height={height}
      bleed={bleed}
      brandName={brandName}
      details={details}
      thumbnailUrl={thumbnailUrl}
    />
  );
}

function srcPath(id: string, page?: string, visitorTheme?: boolean): string {
  const base = page ? `/site-frame/${encodeURIComponent(id)}/${encodeURIComponent(page)}` : `/site-frame/${encodeURIComponent(id)}`;
  return `${base}${visitorTheme ? "?visitor=1" : ""}`;
}

function LiveIframeThumbnail({
  id,
  aspect,
  height,
  bleed,
  brandName,
  details,
  thumbnailUrl,
}: {
  id: string;
  aspect: number;
  height?: number;
  bleed: boolean;
  brandName: string;
  details?: BrandDetails;
  thumbnailUrl?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const nearViewport = useNearViewport(box);
  const width = useElementWidth(box);
  const { height: contentHeight, measured } = useFrameHeight(frame, id);
  useFrameBrand(frame, brandName, details);
  const [iframeFailed, setIframeFailed] = useState(false);

  const scale = width / PREVIEW_DESIGN_WIDTH;
  const scaledHeight = contentHeight * scale;
  const viewHeight = height ?? (width > 0 ? width / aspect : CARD_THUMB_HEIGHT);
  const travel = Math.max(0, scaledHeight - viewHeight);

  const frameReady = measured && !iframeFailed && width > 0;
  const showPlaceholder = Boolean(thumbnailUrl) && !brandName && !hasAnyDetails(details) && !frameReady;

  return (
    <div
      ref={box}
      aria-hidden
      className={
        bleed
          ? "group relative -ml-4 -mt-4 w-[calc(100%+2rem)] overflow-hidden rounded-t-[7px] border-b border-solid border-border-subtle bg-surface-subtle"
          : "group relative w-full overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-subtle"
      }
      style={height ? { height } : { aspectRatio: String(aspect) }}
    >
      {showPlaceholder && thumbnailUrl ? (
        <img
          src={thumbnailUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      <div
        className="pointer-events-none absolute left-0 top-0 w-full transition-transform duration-700 ease-in-out group-hover:duration-[7000ms] group-hover:[transform:translateY(var(--travel))] motion-reduce:transition-none motion-reduce:group-hover:[transform:none]"
        style={{ height: scaledHeight, ["--travel" as string]: `-${travel}px` }}
      >
        {nearViewport && width > 0 ? (
          <iframe
            ref={frame}
            tabIndex={-1}
            title=""
            loading="lazy"
            src={`/site-frame/${encodeURIComponent(id)}`}
            onError={() => setIframeFailed(true)}
            className={`pointer-events-none block border-0 transition-opacity duration-300 ${
              frameReady ? "opacity-100" : "opacity-0"
            }`}
            style={{
              width: PREVIEW_DESIGN_WIDTH,
              height: contentHeight,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
