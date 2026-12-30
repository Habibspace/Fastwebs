import type { MediaAssetV3, MediaDeviceV3, MediaDeviceOverrideV3 } from "./types";

export const MEDIA_DEVICES = ["desktop", "tablet", "mobile"] as const;
export const MEDIA_FITS = ["cover", "contain"] as const;
export const MEDIA_RATIOS = ["square", "portrait", "landscape", "wide"] as const;
export const MEDIA_ASPECT_RATIOS = { square: "1 / 1", portrait: "4 / 5", landscape: "4 / 3", wide: "16 / 9" } as const;

/** Same real viewport breakpoints as the V3 responsive canvas (640/1024). */
export function mediaDeviceAtWidth(width: number): MediaDeviceV3 {
  return width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";
}

/** An absent override always inherits the authored original, never another device's crop. */
export function resolveDeviceMedia(asset: MediaAssetV3, device: MediaDeviceV3) {
  const override = asset.responsive?.[device];
  return {
    url: override?.url || asset.url,
    alt: asset.alt,
    focalPoint: override?.focalPoint ?? asset.focalPoint,
    fit: override?.fit,
    ratio: override?.ratio,
  };
}

/** A reset removes only the requested device, keeping other overrides intact. */
export function updateDeviceMedia(asset: MediaAssetV3, device: MediaDeviceV3, override: MediaDeviceOverrideV3 | undefined): MediaAssetV3 {
  const responsive = { ...asset.responsive };
  if (override && Object.values(override).some(v => v !== undefined && v !== "")) {
    responsive[device] = Object.fromEntries(Object.entries(override).filter(([,v]) => v !== undefined && v !== ""));
  } else delete responsive[device];
  const { responsive: _previous, ...base } = asset;
  return Object.keys(responsive).length ? { ...base, responsive } : base;
}
