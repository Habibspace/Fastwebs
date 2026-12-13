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
