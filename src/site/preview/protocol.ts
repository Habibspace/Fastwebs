// Messages between the editor and the site preview iframe (/site-preview).
// The iframe renders at a fixed desktop width, so its media queries match the published site.

import type { BrandDetails } from "../personalize";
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
  /** The template page being shown (its name, e.g. "privacy"), or null for the home page. */
  page: string | null;
}

/**
 * Template frame (/site-frame), which shows a template's own starter site. The page that embeds it sends the
 * business name to show; the frame says when it is listening so a name sent before that is not lost.
 * An empty name shows the template as designed.
 */
export interface FrameBrandMessage {
  type: "site:frame-brand";
  name: string;
  /** Contact details to show as well. Absent or empty ones keep the template's own. */
  details?: BrandDetails;
}
export interface FrameReadyMessage {
  type: "site:frame-ready";
}

/** Preview -> editor. */
export type PreviewOutMessage =
  | { type: "site:ready" }
  | { type: "site:height"; height: number }
  | { type: "site:select"; sectionId: string; fieldKey: string | null };

export function isPreviewOut(data: unknown): data is PreviewOutMessage {
  return typeof data === "object" && data !== null && String((data as { type?: unknown }).type).startsWith("site:");
}
