/** Resolve at the time of navigation so preference changes take effect immediately. */
export function preferredScrollBehavior(motionOff = false): ScrollBehavior {
  return motionOff || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    ? "instant"
    : "smooth";
}
