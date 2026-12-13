import { TEMPLATE_THUMBNAIL_RESPONSIVE } from "./thumbnailResponsive.generated";

export function resolveResponsiveThumbnailSrcSet(
  src: string | undefined,
): string | undefined {
  if (!src || !src.startsWith("/template-thumbnails/")) {
    return undefined;
  }

  const candidates = Object.hasOwn(TEMPLATE_THUMBNAIL_RESPONSIVE, src)
    ? TEMPLATE_THUMBNAIL_RESPONSIVE[src]
    : undefined;

  if (!candidates?.length) {
    return undefined;
  }

  return candidates
    .map(({ url, width }) => `${url} ${width}w`)
    .join(", ");
}
