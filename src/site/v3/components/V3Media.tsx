// Centralized safe media frame for v3 websites.
// Uses resolveV3MediaUrl for direct/public/data URLs and useResolvedCloudMediaUrl
// for private `storage://website-media/...` references with automatic expired-URL refresh.

import type { PhotoHoverV3, ScrollPhotoV3 } from "../interactionPresets";
import { useContext, useEffect, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { MEDIA_ASPECT_RATIOS, resolveDeviceMedia } from "../artDirection";
import { useMediaDevice } from "./useMediaDevice";
import { hasV3MediaSource, resolveV3MediaUrl } from "../blueprint";
import { isCloudMediaUrl } from "../mediaRef";
import type { CuratedImageMask } from "../composition";
import { interpolateBrandTokens } from "../theme";
import type { MediaAssetV3, MediaDeviceOverrideV3 } from "../types";
import { resolveResponsiveSrcSet } from "../responsiveMedia";
import { useResolvedCloudMediaUrl } from "./useV3Media";

import { V3MediaBrandContext } from "./V3MediaBrandContext";

export interface V3MediaProps {
  media: unknown;
  className?: string;
  imgClassName?: string;
  /** Optional curated mask; never alters the image source, alt text or focal point. */
  compositionMask?: CuratedImageMask;
  /** Only intrinsic image plates may change their aspect ratio. */
  responsiveFrame?: boolean;
  /** Paired/composited canvases and hotspot coordinates keep authored framing. */
  disableArtDirection?: boolean;
  motion?: "subtle-zoom";
  loading?: "eager" | "lazy";
  sizes?: string;
  fetchPriority?: "high" | "low" | "auto";
  fieldKey?: string;
  /** For composited layers whose transparency must not be covered by a placeholder. */
  decorativeLayer?: boolean;
  entranceAttrs?: Record<string, string> | undefined;
  scrollEffect?: ScrollPhotoV3;
  fitMode?: "contain";
  activateLabel?: string;
  onActivate?: (event: MouseEvent<HTMLButtonElement>, alternate?: boolean) => void;
  photoHover?: PhotoHoverV3;
  alternateMedia?: unknown;
  revealCaption?: string;
  interactivePhoto?: boolean;
  decorativePhotoMotion?: boolean;
  /** Internal optional frame adornment; ordinary media render exactly as before. */
  presentation?: MediaPresentation;
  onImageSize?: (size: { width: number; height: number } | null) => void;
}

interface MediaPresentation {
  treatment?: "zoom" | "reveal";
  onEnter?: (event: PointerEvent<HTMLDivElement>) => void;
  onLeave?: () => void;
  overlay?: ReactNode;
  primaryHidden?: boolean;
}
function asMediaAsset(value: unknown): MediaAssetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.url !== "string" || typeof obj.alt !== "string") return undefined;
  const fp = obj.focalPoint as Record<string, unknown> | undefined;
  return {
    url: obj.url,
    alt: obj.alt,
    ...(obj.responsive && typeof obj.responsive === "object" ? { responsive: obj.responsive as MediaAssetV3["responsive"] } : {}),
    ...(fp && typeof fp.x === "number" && typeof fp.y === "number"
      ? { focalPoint: { x: fp.x, y: fp.y } }
      : {}),
  };
}

export function V3Media(props: V3MediaProps) {
  if (props.photoHover && props.interactivePhoto && !props.disableArtDirection && !props.decorativeLayer) return <InteractivePhoto {...props} />;
  const asset = asMediaAsset(props.media);
  if (asset?.responsive && !props.disableArtDirection) return <DirectedMedia {...props} asset={asset} />;
  return <MediaFrame {...props} asset={asset} />;
}

/** Optional photo treatment adds no wrapper or requests for untouched media. */
function InteractivePhoto({ photoHover, alternateMedia, revealCaption, decorativePhotoMotion, interactivePhoto: _interactive, ...props }: V3MediaProps) {
  const alternate = asMediaAsset(alternateMedia);
  const canSwap = photoHover === "swap" && hasV3MediaSource(alternate);
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [ready, setReady] = useState(false);
  const showAlternate = canSwap && (pinned || hovered);
  const alternateVisible = showAlternate && ready;
  const treatment = decorativePhotoMotion && (photoHover === "zoom" || photoHover === "reveal") ? photoHover : undefined;
  const onEnter = canSwap ? (event: PointerEvent<HTMLDivElement>) => {
    if (decorativePhotoMotion && event.pointerType === "mouse" &&
        event.currentTarget.ownerDocument.defaultView?.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) setHovered(true);
  } : undefined;
  const overlay = <>
    {showAlternate && <div className="v3-photo-alternate" data-animate={decorativePhotoMotion ? "" : undefined} data-visible={alternateVisible ? "" : undefined} aria-hidden={!alternateVisible}>
      <V3Media media={alternate} loading="eager" sizes={props.sizes} className="h-full w-full"
        onImageSize={size => setReady(Boolean(size))}/>
    </div>}
    {treatment === "reveal" && revealCaption?.trim() && <span className="v3-photo-reveal" aria-hidden="true"><span>{revealCaption}</span></span>}
    {canSwap && <button type="button" className="v3-photo-swap" aria-label={pinned ? "Show original photograph" : "Show alternate photograph"}
      aria-pressed={pinned} onClick={() => {
        setPinned(!pinned);
        if (pinned) { setHovered(false); setReady(false); }
      }}>{pinned ? "Original" : "Alternate"}</button>}
  </>;
  return <V3Media {...props} onActivate={props.onActivate ? event => props.onActivate?.(event, alternateVisible) : undefined}
    presentation={{ treatment, onEnter, onLeave: canSwap ? () => {setHovered(false); if (!pinned) setReady(false);} : undefined,
      overlay, primaryHidden: alternateVisible }} />;
}

function DirectedMedia(props: V3MediaProps & { asset: MediaAssetV3 }) {
  const device = useMediaDevice();
  const directed = resolveDeviceMedia(props.asset, device);
  const key = JSON.stringify([device, directed.url, props.asset.url]);
  const [failedKey, setFailedKey] = useState("");
  const useBase = failedKey === key || (!resolveV3MediaUrl(directed.url) && !isCloudMediaUrl(directed.url));
  const asset = useBase ? props.asset : directed;
  return <MediaFrame {...props} key={key + (useBase ? ":base" : "")} asset={asset}
    framing={directed} onUnavailable={!useBase && directed.url !== props.asset.url ? () => setFailedKey(key) : undefined} />;
}

function MediaFrame({
  asset,
  framing,
  responsiveFrame,
  onUnavailable,
  className = "",
  imgClassName = "",
  compositionMask,
  motion,
  loading = "lazy",
  sizes = "100vw",
  fetchPriority = "auto",
  fieldKey,
  decorativeLayer = false,
  onImageSize,
  fitMode, activateLabel, onActivate, scrollEffect, disableArtDirection, presentation, entranceAttrs,
}: V3MediaProps & { asset?: MediaAssetV3; framing?: MediaDeviceOverrideV3; onUnavailable?: () => void }) {
  const brand = useContext(V3MediaBrandContext);
  const alt = decorativeLayer ? "" : brand ? interpolateBrandTokens(asset?.alt ?? "", brand) : asset?.alt ?? "";
  const directSrc = resolveV3MediaUrl(asset);
  const isCloud = !directSrc && isCloudMediaUrl(asset?.url);
  const cloud = useResolvedCloudMediaUrl(isCloud ? asset?.url : undefined);
  const src = directSrc || cloud.resolvedUrl;
  useEffect(() => { if (isCloud && cloud.failed) onUnavailable?.(); }, [isCloud, cloud.failed, onUnavailable]);

  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [failedResponsiveSrc, setFailedResponsiveSrc] = useState<string | null>(null);
  const [retriedSrc, setRetriedSrc] = useState<string | null>(null);

  const srcSet =
    !isCloud && src !== failedResponsiveSrc
      ? resolveResponsiveSrcSet(src)
      : undefined;

  const zoom = motion === "subtle-zoom";
  const showFallback = !src || failedSrc === src;
  const rawX = asset?.focalPoint?.x ?? 0.5;
  const rawY = asset?.focalPoint?.y ?? 0.5;
  const focalX = rawX <= 1 ? rawX * 100 : Math.min(100, rawX);
  const focalY = rawY <= 1 ? rawY * 100 : Math.min(100, rawY);

  return (
    <div
      className={`relative overflow-hidden ${decorativeLayer ? "" : "bg-[var(--v3-surface-muted)] "}${className}${zoom ? " group/v3-media" : ""}`}
      aria-hidden={decorativeLayer || undefined}
      {...entranceAttrs}
      data-v3-field={fieldKey}
      data-v3-image-mask={compositionMask}
      data-v3-scroll-photo={!disableArtDirection && !decorativeLayer ? scrollEffect : undefined}
      data-v3-scroll-static={scrollEffect && (fitMode ?? framing?.fit) === "contain" ? "" : undefined}
      data-v3-photo-hover={presentation?.treatment}
      onPointerEnter={presentation?.onEnter} onPointerLeave={presentation?.onLeave}
      style={responsiveFrame && framing?.ratio ? { aspectRatio: MEDIA_ASPECT_RATIOS[framing.ratio] } : undefined}
    >
      {showFallback && decorativeLayer ? null : showFallback ? (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-2 border border-[var(--v3-border)] bg-[var(--v3-surface)] p-6 text-center text-[var(--v3-text-muted)]"
          role={asset && !alt ? undefined : "img"}
          aria-hidden={asset && !alt ? true : undefined}
          aria-label={asset && !alt ? undefined : alt || (cloud.loading ? "Loading image" : "Image placeholder")}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            aria-hidden="true"
            className={cloud.loading ? "animate-pulse opacity-60" : ""}
          >
            <rect x="3" y="4" width="18" height="16" />
            <path d="M3 16l5-5 4 4 3-3 6 6" />
            <circle cx="9" cy="9" r="1.5" />
          </svg>
          <span className="max-w-[26ch] text-xs tracking-wide opacity-80">
            {cloud.loading ? "Loading image…" : alt || "Image unavailable"}
          </span>
        </div>
      ) : (
        <img
          src={src}
          data-v3-motion-media=""
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={alt}
          aria-hidden={presentation?.primaryHidden || undefined}
          loading={loading}
          fetchPriority={fetchPriority}
          referrerPolicy="no-referrer"
          onLoad={onImageSize ? (event) => onImageSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight }) : undefined}
          onError={() => {
            onImageSize?.(null);
            if (srcSet && src) {
              setFailedResponsiveSrc(src);
              return;
            }
            if (isCloud && retriedSrc !== src) {
              setRetriedSrc(src);
              cloud.refresh();
              return;
            }
            if (onUnavailable) onUnavailable();
            else setFailedSrc(src);
          }}
          style={{ objectPosition: `${focalX}% ${focalY}%`, ...(fitMode || framing?.fit ? { objectFit: fitMode ?? framing?.fit } : {}) }}
          className={`block h-full w-full object-cover ${imgClassName}${zoom ? " motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover/v3-media:scale-[1.02]" : ""}`}
        />
      )}
      {presentation?.overlay}
      {onActivate && <button type="button" aria-label={activateLabel || "View photograph"} aria-haspopup="dialog" className="v3-photo-open" onClick={e => onActivate(e)}>
        <span aria-hidden="true" className="v3-photo-open-icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6"/></svg></span>
      </button>}
    </div>
  );
}
