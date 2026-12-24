// Pairing policy for the reusable Depth Layer hero. Both canvases share the
// background's focal point. Custom confirmation is reset when either URL changes.
import type { SectionDataV3, SectionInstanceV3 } from "./types";

export const DEPTH_LAYER_VARIANT = "depth-layer";
export const DEPTH_BACKGROUND = "/v3-assets/heroes/depth-layer-courtyard.webp";
export const DEPTH_FOREGROUND = "/v3-assets/heroes/depth-layer-courtyard-cutout.webp";

export function isDepthLayer(section: Pick<SectionInstanceV3, "type" | "variant">): boolean {
  return section.type === "core.hero" && section.variant === DEPTH_LAYER_VARIANT;
}

function source(value: unknown): string {
  if (!value || typeof value !== "object" || !("url" in value)) return "";
  return typeof value.url === "string" ? value.url.trim() : "";
}

export function depthPairStatus(section: SectionInstanceV3): "approved" | "unconfirmed" | "missing" {
  const bg = source(section.data.media);
  const fg = source(section.data.foreground);
  if (!bg || !fg || bg === fg) return "missing";
  if (bg === DEPTH_BACKGROUND && fg === DEPTH_FOREGROUND) return "approved";
  // Never pair one stock half with a different custom image.
  const stock = [DEPTH_BACKGROUND, DEPTH_FOREGROUND];
  if (stock.includes(bg) || stock.includes(fg)) return "unconfirmed";
  return section.options?.confirmDepthPair === true ? "approved" : "unconfirmed";
}

export function withDepthSafeMediaEdit(section: SectionInstanceV3, data: SectionDataV3): SectionInstanceV3 {
  if (!isDepthLayer(section) || section.options?.confirmDepthPair !== true ||
      (source(section.data.media) === source(data.media) && source(section.data.foreground) === source(data.foreground))) {
    return { ...section, data };
  }
  // Match document normalization: an unconfirmed pair has no persisted approval.
  const { options, ...rest } = section;
  const resetOptions = { ...options };
  delete resetOptions.confirmDepthPair;
  return { ...rest, data, ...(Object.keys(resetOptions).length ? { options: resetOptions } : {}) };
}

export function sameDepthCanvasRatio(background: number | undefined, foreground: number | undefined): boolean {
  return !!background && !!foreground && Number.isFinite(background) && Number.isFinite(foreground) &&
    Math.abs(background / foreground - 1) < 0.005;
}
