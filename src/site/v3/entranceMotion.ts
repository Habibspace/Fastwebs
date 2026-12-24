import type { ElementMotionRecipeV3, ElementMotionSlotV3 } from "./types";

// Progressive enhancement only: both legacy sections and marked elements start visible.
const TARGET_SELECTOR = "[data-v3-entrance-id]:is([data-v3-entrance], [data-v3-element-entrance])";
const RUNNING = "data-v3-entrance-running";
const stopNothing = () => {};

export function elementEntranceAttrs(sectionId: string, slot: ElementMotionSlotV3, recipe?: ElementMotionRecipeV3) {
  const effect = recipe?.[slot];
  if (!effect) return undefined;
  return {
    "data-v3-element-entrance": effect,
    "data-v3-entrance-id": `${sectionId}:${slot}`,
  };
}

/** CSS-only choreography for explicitly opted-in, visitor-facing arrivals. */
export function arrivalAttrs(effect?: ElementMotionRecipeV3[ElementMotionSlotV3], beat: 0 | 1 | 2 | 3 = 0) {
  return effect ? { "data-v3-arrival": effect, "data-v3-arrival-beat": beat } : undefined;
}

export function observeV3Entrances(root: HTMLElement, seen: Set<string>): () => void {
  const view = root.ownerDocument.defaultView;
  if (!view || typeof view.IntersectionObserver !== "function") return stopNothing;
  const preference = view.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (!preference || preference.matches) return stopNothing;

  const targets = new Map<HTMLElement, string>();
  for (const el of root.querySelectorAll<HTMLElement>(TARGET_SELECTOR)) {
    const id = el.getAttribute("data-v3-entrance-id");
    if (id && !seen.has(id)) targets.set(el, id);
  }
  if (!targets.size) return stopNothing;

  const sampled = new Set<HTMLElement>();
  const pending = new Set(targets.keys());
  let stopped = false;
  const observer = new view.IntersectionObserver((entries) => {
    if (stopped) return;
    for (const entry of entries) {
      const el = entry.target as HTMLElement;
      const id = targets.get(el);
      if (!id || !pending.has(el)) continue;
      const firstSample = !sampled.has(el);
      sampled.add(el);
      if (!entry.isIntersecting) continue;

      seen.add(id);
      pending.delete(el);
      observer.unobserve(el);
      // Initial viewport content, including the hero, stays static.
      if (!firstSample && !el.contains(root.ownerDocument.activeElement)) {
        el.setAttribute(RUNNING, "");
      }
    }
  });

  function onFocus(event: FocusEvent) {
    for (const [el, id] of targets) {
      if (!el.contains(event.target as Node | null)) continue;
      seen.add(id);
      if (pending.delete(el)) observer.unobserve(el);
      el.removeAttribute(RUNNING);
      break;
    }
  }

  function onPreferenceChange() {
    if (preference?.matches) stop();
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    observer.disconnect();
    root.removeEventListener("focusin", onFocus);
    preference?.removeEventListener?.("change", onPreferenceChange);
    for (const el of targets.keys()) el.removeAttribute(RUNNING);
  }

  root.addEventListener("focusin", onFocus);
  preference.addEventListener?.("change", onPreferenceChange);
  for (const el of pending) observer.observe(el);
  return stop;
}
