// Centralized safe media frame for v3 websites.
// Uses resolveV3MediaUrl so malformed/unsafe URLs never reach <img src>,
// applies focalPoint CSS positioning, and shows an architectural fallback plate on error/missing images.

import { useState } from "react";
import { resolveV3MediaUrl } from "../blueprint";
import type { MediaAssetV3 } from "../types";

export interface V3MediaProps {
  media: unknown;
  className?: string;
  imgClassName?: string;
  loading?: "eager" | "lazy";
  fieldKey?: string;
}

function asMediaAsset(value: unknown): MediaAssetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.url !== "string" || typeof obj.alt !== "string") return undefined;
  const fp = obj.focalPoint as Record<string, unknown> | undefined;
  return {
    url: obj.url,
    alt: obj.alt,
    ...(fp && typeof fp.x === "number" && typeof fp.y === "number"
      ? { focalPoint: { x: fp.x, y: fp.y } }
      : {}),
  };
}

export function V3Media({
  media,
  className = "",
  imgClassName = "",
  loading = "eager",
  fieldKey,
}: V3MediaProps) {
  const asset = asMediaAsset(media);
  const src = resolveV3MediaUrl(asset);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const showFallback = !src || failedSrc === src;
  const rawX = asset?.focalPoint?.x ?? 0.5;
  const rawY = asset?.focalPoint?.y ?? 0.5;
  const focalX = rawX <= 1 ? rawX * 100 : Math.min(100, rawX);
  const focalY = rawY <= 1 ? rawY * 100 : Math.min(100, rawY);

  return (
    <div
      className={`relative overflow-hidden bg-[var(--v3-surface-muted)] ${className}`}
      data-v3-field={fieldKey}
    >
      {showFallback ? (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-2 border border-[var(--v3-border)] bg-[var(--v3-surface)] p-6 text-center text-[var(--v3-text-muted)]"
          role="img"
          aria-label={asset?.alt || "Architectural image placeholder"}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="16" />
            <path d="M3 16l5-5 4 4 3-3 6 6" />
            <circle cx="9" cy="9" r="1.5" />
          </svg>
          <span className="max-w-[26ch] text-xs tracking-wide opacity-80">
            {asset?.alt || "Image unavailable"}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={asset?.alt ?? ""}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          style={{ objectPosition: `${focalX}% ${focalY}%` }}
          className={`block h-full w-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  );
}
