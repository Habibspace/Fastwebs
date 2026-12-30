// Conservative responsive `sizes` descriptors matching V3 section layouts.
// Accounts for the `--v3-content-max` (80rem / 1280px) cap where applicable while
// avoiding underestimating resolution for `object-cover` portrait crops.

export const V3_MEDIA_SIZES = {
  full: "100vw",
  content:
    "(min-width: 1280px) 1184px, " +
    "(min-width: 1024px) calc(100vw - 96px), " +
    "(min-width: 640px) calc(100vw - 64px), " +
    "calc(100vw - 40px)",
  half:
    "(min-width: 1280px) 640px, " +
    "(min-width: 1024px) 50vw, " +
    "(min-width: 640px) calc(100vw - 64px), " +
    "calc(100vw - 40px)",
  fiveTwelfths:
    "(min-width: 1280px) 538px, " +
    "(min-width: 1024px) 42vw, " +
    "(min-width: 640px) calc(100vw - 64px), " +
    "calc(100vw - 40px)",
  sevenTwelfths:
    "(min-width: 1280px) 756px, " +
    "(min-width: 1024px) 59vw, " +
    "(min-width: 640px) calc(100vw - 64px), " +
    "calc(100vw - 40px)",
} as const;

export function gridMediaSizes(
  desktopColumns: number,
  tabletColumns = 2,
  tabletBreakpoint = 768,
): string {
  return [
    `(min-width: 1280px) ${Math.ceil(1280 / desktopColumns)}px`,
    `(min-width: 1024px) ${100 / desktopColumns}vw`,
    `(min-width: ${tabletBreakpoint}px) ${100 / tabletColumns}vw`,
    "(min-width: 640px) calc(100vw - 64px)",
    "calc(100vw - 40px)",
  ].join(", ");
}

export function mosaicMediaSizes(desktopSpan: number): string {
  return [
    `(min-width: 1280px) ${Math.ceil((1280 * desktopSpan) / 12)}px`,
    `(min-width: 768px) ${(100 * desktopSpan) / 12}vw`,
    "(min-width: 640px) calc(100vw - 64px)",
    "calc(100vw - 40px)",
  ].join(", ");
}

/** C1.3 arrangement-aware sizes keep original mosaic accounting when unset. */
export function editorialMosaicMediaSizes(layout: string, span: number, index: number, total: number): string {
  if (layout === "feature-grid") return index === 0 || (index === total - 1 && total % 2 === 0) ? V3_MEDIA_SIZES.content : gridMediaSizes(2, 2);
  if (layout === "staggered-grid") {
    if (index === total - 1 && total % 3 === 1) return "(min-width: 1280px) 760px, (min-width: 1024px) 66vw, (min-width: 768px) 100vw, calc(100vw - 40px)";
    if (total % 3 === 2 && index >= total - 2) return gridMediaSizes(2, 2);
    return gridMediaSizes(3, 2);
  }
  return mosaicMediaSizes(span);
}

export function editorialNarrativeMediaSizes(layout: string): string {
  if (layout === "photo-spread") return V3_MEDIA_SIZES.content;
  if (layout === "image-led") return "(min-width: 1280px) 820px, (min-width: 1024px) 64vw, (min-width: 768px) 50vw, calc(100vw - 40px)";
  if (layout === "copy-led") return "(min-width: 1280px) 490px, (min-width: 1024px) 40vw, (min-width: 768px) 50vw, calc(100vw - 40px)";
  return V3_MEDIA_SIZES.fiveTwelfths;
}
