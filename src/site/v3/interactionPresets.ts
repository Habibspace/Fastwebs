// Bounded, schema-owned interaction choices. No arbitrary CSS or user-script configuration.
import type { LayoutOptionDefV3, SectionOptionsV3 } from "./types";

export const LIGHTBOX_OPTIONS = [
  { key: "lightbox", label: "Open photos in lightbox", kind: "boolean", defaultValue: false },
  { key: "galleryTransition", label: "Lightbox transition", kind: "select", defaultValue: "instant", choices: [
    { value: "instant", label: "Instant" },
    { value: "fade", label: "Soft dissolve" },
    { value: "slide", label: "Editorial slide" },
  ] },
] as const satisfies readonly LayoutOptionDefV3[];

export const PHOTO_HOVER_OPTION = {
  key: "photoHover", label: "Photo interaction", kind: "select", defaultValue: "original",
  choices: [
    { value: "original", label: "Template default" },
    { value: "zoom", label: "Refined image zoom" },
    { value: "reveal", label: "Editorial caption reveal" },
    { value: "swap", label: "Alternate photograph" },
  ],
} as const satisfies LayoutOptionDefV3;

export const SCROLL_PHOTO_OPTION = {
  key: "scrollPhoto", label: "Scroll-linked photograph (desktop/tablet)", kind: "select", defaultValue: "original",
  choices: [
    { value: "original", label: "Template default" },
    { value: "drift", label: "Gentle vertical parallax" },
    { value: "focus", label: "Slow focus-in" },
  ],
} as const satisfies LayoutOptionDefV3;

export const STORY_LAYOUT_OPTION = {
  key: "storyLayout", label: "Process storytelling", kind: "select", defaultValue: "original",
  choices: [
    { value: "original", label: "Template default" },
    { value: "sticky-steps", label: "Sticky photograph and scroll chapters" },
  ],
} as const satisfies LayoutOptionDefV3;

export type PhotoHoverV3 = "zoom" | "reveal" | "swap";
export type ScrollPhotoV3 = "drift" | "focus";
export type GalleryTransitionV3 = "instant" | "fade" | "slide";

export function photoHoverPreset(options?: SectionOptionsV3): PhotoHoverV3 | undefined {
  const value = options?.photoHover;
  return value === "zoom" || value === "reveal" || value === "swap" ? value : undefined;
}
export function scrollPhotoPreset(options?: SectionOptionsV3): ScrollPhotoV3 | undefined {
  const value = options?.scrollPhoto;
  return value === "drift" || value === "focus" ? value : undefined;
}
export function galleryTransitionPreset(options?: SectionOptionsV3): GalleryTransitionV3 {
  return options?.galleryTransition === "fade" || options?.galleryTransition === "slide" ? options.galleryTransition : "instant";
}
