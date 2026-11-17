// Messages between the editor and the site preview iframe (/site-preview).
// The iframe renders at a fixed desktop width, so its media queries match the published site.

import type { SiteDocument, SiteViewport } from "../types";

/** Width the preview is designed at. Matches the published desktop layout. */
export const PREVIEW_DESIGN_WIDTH = 1280;

/** Tablet preview: an 820px-wide viewport. It is above the phone breakpoint, so it uses the responsive desktop layout. */
export const PREVIEW_TABLET_WIDTH = 820;

/** Phone preview: a 390x780 screen (iPhone-class), so mobile media queries and sticky bars behave like a real phone. */
export const PREVIEW_MOBILE_WIDTH = 390;
export const PREVIEW_MOBILE_HEIGHT = 780;

/** Editor -> preview: full state. Sent on every change and after the preview says ready. */
export interface PreviewStateMessage {
  type: "site:state";
  doc: SiteDocument;
  viewport: SiteViewport;
  selectable: boolean;
  sectionId: string | null;
  fieldKey: string | null;
}

/** Preview -> editor. */
export type PreviewOutMessage =
  | { type: "site:ready" }
  | { type: "site:height"; height: number }
  | { type: "site:select"; sectionId: string; fieldKey: string | null };

export function isPreviewOut(data: unknown): data is PreviewOutMessage {
  return typeof data === "object" && data !== null && String((data as { type?: unknown }).type).startsWith("site:");
}
