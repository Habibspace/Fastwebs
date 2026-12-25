export type WebsiteScrollMode = "native" | "smooth";

/**
 * Resolve one navigation request, never wheel/touch momentum. Use native positioning
 * for initial anchors and restoration; use the browser's smooth animation for explicit anchors.
 */
export function preferredScrollBehavior(motionOff = false, mode: WebsiteScrollMode = "smooth"): ScrollBehavior {
  return mode === "native" || motionOff || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    ? "instant"
    : "smooth";
}
