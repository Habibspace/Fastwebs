// Reusable Fastwebs brand mark backed by the finalized SVG assets in /public/brand/.
// Renders the exact vector artwork without recreation, distortion, or clipping.

import React from "react";

export type BrandLogoVariant = "full" | "icon" | "responsive";
export type BrandLogoTone = "black" | "white" | "auto";
export type BrandLogoSize = "xs" | "sm" | "md" | "lg";

export interface BrandLogoProps {
  /** "full": symbol + wordmark; "icon": standalone symbol; "responsive": full on desktop/tablet, icon on mobile. */
  variant?: BrandLogoVariant;
  /** "black" on light backgrounds, "white" on dark backgrounds, "auto" switches with .dark / .theme-dark ancestors. */
  tone?: BrandLogoTone;
  /** Consistent visual height preset preserving natural SVG aspect ratios. */
  size?: BrandLogoSize;
  /** Accessible alt text (use "" when wrapped inside a link/button that already carries an aria-label). */
  alt?: string;
  className?: string;
}

const FULL_BLACK_DIMENSIONS = { width: 2320, height: 453 };
const FULL_WHITE_DIMENSIONS = { width: 2320, height: 522 };
const ICON_DIMENSIONS = { width: 724, height: 453 };

// Lock visual width of the full lockup across black (2320x453) and white (2320x522) assets so they match optically.
const SIZE_CLASSES: Record<
  BrandLogoSize,
  {
    fullBlack: string;
    fullWhite: string;
    icon: string;
  }
> = {
  xs: {
    fullBlack: "h-[18px] w-auto aspect-[2320/453]",
    fullWhite: "h-[20.74px] w-auto aspect-[2320/522]",
    icon: "h-[18px] w-auto aspect-[724/453]",
  },
  sm: {
    fullBlack: "h-[20px] w-auto aspect-[2320/453]",
    fullWhite: "h-[23.05px] w-auto aspect-[2320/522]",
    icon: "h-[20px] w-auto aspect-[724/453]",
  },
  md: {
    fullBlack: "h-[22px] mobile:h-[20px] w-auto aspect-[2320/453]",
    fullWhite: "h-[25.35px] mobile:h-[23.05px] w-auto aspect-[2320/522]",
    icon: "h-[22px] mobile:h-[20px] w-auto aspect-[724/453]",
  },
  lg: {
    fullBlack: "h-[26px] mobile:h-[22px] w-auto aspect-[2320/453]",
    fullWhite: "h-[29.96px] mobile:h-[25.35px] w-auto aspect-[2320/522]",
    icon: "h-[26px] mobile:h-[22px] w-auto aspect-[724/453]",
  },
};

function BrandLogoAsset({
  kind,
  tone,
  size,
  alt,
  visibilityClass = "",
}: {
  kind: "full" | "icon";
  tone: BrandLogoTone;
  size: BrandLogoSize;
  alt: string;
  visibilityClass?: string;
}) {
  const baseClass = "shrink-0 select-none object-contain";
  const sizes = SIZE_CLASSES[size];

  if (kind === "icon") {
    if (tone === "black") {
      return (
        <img
          src="/brand/logo-icon.black.svg"
          width={ICON_DIMENSIONS.width}
          height={ICON_DIMENSIONS.height}
          alt={alt}
          draggable={false}
          className={`${baseClass} ${sizes.icon} ${visibilityClass || "block"}`}
        />
      );
    }
    if (tone === "white") {
      return (
        <img
          src="/brand/logo-icon.white.svg"
          width={ICON_DIMENSIONS.width}
          height={ICON_DIMENSIONS.height}
          alt={alt}
          draggable={false}
          className={`${baseClass} ${sizes.icon} ${visibilityClass || "block"}`}
        />
      );
    }
    return (
      <>
        <img
          src="/brand/logo-icon.black.svg"
          width={ICON_DIMENSIONS.width}
          height={ICON_DIMENSIONS.height}
          alt={alt}
          draggable={false}
          className={`${baseClass} ${sizes.icon} ${visibilityClass ? `${visibilityClass} ` : ""}block dark:hidden [.theme-dark_&]:hidden`}
        />
        <img
          src="/brand/logo-icon.white.svg"
          width={ICON_DIMENSIONS.width}
          height={ICON_DIMENSIONS.height}
          alt={alt}
          aria-hidden={alt === "" ? true : undefined}
          draggable={false}
          className={`${baseClass} ${sizes.icon} hidden dark:block [.theme-dark_&]:block ${visibilityClass}`}
        />
      </>
    );
  }

  if (tone === "black") {
    return (
      <img
        src="/brand/logo-text.black.svg"
        width={FULL_BLACK_DIMENSIONS.width}
        height={FULL_BLACK_DIMENSIONS.height}
        alt={alt}
        draggable={false}
        className={`${baseClass} ${sizes.fullBlack} ${visibilityClass || "block"}`}
      />
    );
  }
  if (tone === "white") {
    return (
      <img
        src="/brand/logo-text.white.svg"
        width={FULL_WHITE_DIMENSIONS.width}
        height={FULL_WHITE_DIMENSIONS.height}
        alt={alt}
        draggable={false}
        className={`${baseClass} ${sizes.fullWhite} ${visibilityClass || "block"}`}
      />
    );
  }

  return (
    <>
      <img
        src="/brand/logo-text.black.svg"
        width={FULL_BLACK_DIMENSIONS.width}
        height={FULL_BLACK_DIMENSIONS.height}
        alt={alt}
        draggable={false}
        className={`${baseClass} ${sizes.fullBlack} ${visibilityClass ? `${visibilityClass} ` : ""}block dark:hidden [.theme-dark_&]:hidden`}
      />
      <img
        src="/brand/logo-text.white.svg"
        width={FULL_WHITE_DIMENSIONS.width}
        height={FULL_WHITE_DIMENSIONS.height}
        alt={alt}
        draggable={false}
        className={`${baseClass} ${sizes.fullWhite} hidden dark:block [.theme-dark_&]:block ${visibilityClass}`}
      />
    </>
  );
}

export function BrandLogo({
  variant = "full",
  tone = "auto",
  size = "md",
  alt = "Fastwebs",
  className = "",
}: BrandLogoProps) {
  if (variant === "responsive") {
    return (
      <span className={`inline-flex shrink-0 items-center ${className}`}>
        <span className="inline-flex items-center mobile:hidden">
          <BrandLogoAsset kind="full" tone={tone} size={size} alt={alt} />
        </span>
        <span className="hidden items-center mobile:inline-flex">
          <BrandLogoAsset kind="icon" tone={tone} size={size} alt={alt} />
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex shrink-0 items-center ${className}`}>
      <BrandLogoAsset kind={variant} tone={tone} size={size} alt={alt} />
    </span>
  );
}
