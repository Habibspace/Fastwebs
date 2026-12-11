// Brand identity renderer for V3 headers and footers.
// Supports text wordmark, uploaded/linked logo image, or both together,
// resolving private cloud media URIs with automatic refresh and safe text fallback.

import { useState, type ReactNode } from "react";
import { resolveV3MediaUrl } from "../blueprint";
import { isCloudMediaUrl } from "../mediaRef";
import type { BrandV3 } from "../types";
import { useResolvedCloudMediaUrl } from "./useV3Media";

export interface V3BusinessLogoProps {
  brand: BrandV3;
  renderName: () => ReactNode;
  className?: string;
  imgClassName?: string;
}

export function V3BusinessLogo({
  brand,
  renderName,
  className = "",
  imgClassName = "h-8 w-auto max-w-[160px] object-contain shrink-0",
}: V3BusinessLogoProps) {
  const logo = brand.logo;
  const directSrc = resolveV3MediaUrl(logo);
  const isCloud = !directSrc && isCloudMediaUrl(logo?.url);
  const cloud = useResolvedCloudMediaUrl(isCloud ? logo?.url : undefined);
  const src = directSrc || cloud.resolvedUrl;

  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [retriedSrc, setRetriedSrc] = useState<string | null>(null);

  const hasLogoUrl = Boolean(logo?.url?.trim());
  const mode = brand.logoMode ?? (hasLogoUrl ? "both" : "text");
  const canRenderImage = Boolean(src) && failedSrc !== src;
  const showImage = mode !== "text" && hasLogoUrl && canRenderImage;
  const showText = mode !== "image" || !showImage;

  return (
    <span className={`inline-flex min-w-0 items-center gap-2.5 ${className}`}>
      {showImage ? (
        <img
          data-v3-field="brand.logo"
          src={src}
          alt={showText ? logo?.alt ?? "" : logo?.alt?.trim() || brand.name}
          referrerPolicy="no-referrer"
          onError={() => {
            if (isCloud && retriedSrc !== src) {
              setRetriedSrc(src);
              cloud.refresh();
              return;
            }
            setFailedSrc(src);
          }}
          className={imgClassName}
        />
      ) : null}
      {showText ? renderName() : null}
    </span>
  );
}
