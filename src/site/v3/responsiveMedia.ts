import { RESPONSIVE_ASSETS } from "./responsiveAssets.generated";

export function resolveResponsiveSrcSet(
  src: string | undefined,
): string | undefined {
  if (!src || (!src.startsWith("/v3-assets/") && !src.startsWith("/v3-demo/"))) {
    return undefined;
  }

  const candidates = Object.hasOwn(RESPONSIVE_ASSETS, src)
    ? RESPONSIVE_ASSETS[src]
    : undefined;

  if (!candidates?.length) {
    return undefined;
  }

  return candidates
    .map(({ url, width }) => `${url} ${width}w`)
    .join(", ");
}
