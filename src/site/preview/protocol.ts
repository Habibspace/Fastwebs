// Viewport constants and postMessage protocol shared by template preview iframes (/site-frame)
// and the V3 website editor preview frame.

import type { BrandDetails } from "../personalize";

/** Width the preview is designed at. Matches the published desktop layout. */
export const PREVIEW_DESIGN_WIDTH = 1280;

/** Tablet preview: an 820px-wide viewport. It is above the phone breakpoint, so it uses the responsive desktop layout. */
export const PREVIEW_TABLET_WIDTH = 820;

/** Phone preview: a 390x780 screen (iPhone-class), so mobile media queries and sticky bars behave like a real phone. */
export const PREVIEW_MOBILE_WIDTH = 390;
export const PREVIEW_MOBILE_HEIGHT = 780;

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

/** Separate local scrolling from routing, even if a cross-page link targets Home. */
export type FrameLinkMessage = {
  type: "site:frame-link";
} & (
  | { action: "scroll"; section: string; motionOff: boolean }
  | { action: "navigate"; target: { page?: string; section?: string } }
);

export interface FrameReadyMessage {
  type: "site:frame-ready";
}

/** Opt-in for the interactive viewer; standalone frames do not wait on a parent. */
export const FRAME_PARENT_LAYOUT_PARAM = "parentLayout";

export interface FrameLayoutReadyMessage {
  type: "site:frame-layout-ready";
}
