import type { EditorialEntranceV3, ElementMotionRecipeV3, ElementMotionSlotV3 } from "./types";

// Progressive enhancement only: both legacy sections and marked elements start visible.
const TARGET_SELECTOR = "[data-v3-entrance-id]:is([data-v3-entrance], [data-v3-element-entrance])";
const RUNNING = "data-v3-entrance-running";
const stopNothing = () => {};

export function elementEntranceAttrs(sectionId: string, slot: ElementMotionSlotV3, recipe?: ElementMotionRecipeV3, choreography?: EditorialEntranceV3) {
  const effect = recipe?.[slot];
  if (!effect) return undefined;
  return {
    "data-v3-element-entrance": effect,
    "data-v3-entrance-id": `${sectionId}:${slot}`,
    ...(choreography ? { "data-v3-editorial-sequence": choreography, "data-v3-entrance-slot": slot } : {}),
  };
}

export function observeV3Entrances(root: HTMLElement, seen: Set<string>): () => void {
  const view = root.ownerDocument.defaultView;
  if (!view || typeof view.IntersectionObserver !== "function") return stopNothing;
  const preference = view.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (!preference || preference.matches) return stopNothing;

  const targets = new Map<HTMLElement, { id: string; effect: HTMLElement }>();
  for (const el of root.querySelectorAll<HTMLElement>(TARGET_SELECTOR)) {
    const id = el.getAttribute("data-v3-entrance-id");
    if (!id || seen.has(id)) continue;
    // In a marked grid, observe the first card rather than consuming the entrance
    // when only the section heading is initially visible. Still one target per section.
    const anchor = el.getAttribute("data-v3-entrance") === "stagger"
      ? el.querySelector<HTMLElement>("[data-v3-stagger-observe]")
      : null;
    targets.set(anchor ?? el, { id, effect: el });
  }
  if (!targets.size) return stopNothing;

  const sampled = new Set<HTMLElement>();
  const pending = new Set(targets.keys());
  let stopped = false;
  const observer = new view.IntersectionObserver((entries) => {
    if (stopped) return;
    for (const entry of entries) {
      const anchor = entry.target as HTMLElement;
      const target = targets.get(anchor);
      if (!target || !pending.has(anchor)) continue;
      const { id, effect } = target;
      const firstSample = !sampled.has(anchor);
      sampled.add(anchor);
      if (!entry.isIntersecting) continue;

      seen.add(id);
      pending.delete(anchor);
      observer.unobserve(anchor);
      // Initial viewport content, including the hero, stays static.
      if (!firstSample && !effect.contains(root.ownerDocument.activeElement)) {
        effect.setAttribute(RUNNING, "");
      }
    }
  });

  function onFocus(event: FocusEvent) {
    for (const [anchor, { id, effect }] of targets) {
      if (!effect.contains(event.target as Node | null)) continue;
      seen.add(id);
      if (pending.delete(anchor)) observer.unobserve(anchor);
      effect.removeAttribute(RUNNING);
    }
  }

  function onAnimationEnd(event: AnimationEvent) {
    const element = event.target as HTMLElement | null;
    if (!element?.closest || !/^fw-v3-/.test(event.animationName)) return;
    const effect = element.closest<HTMLElement>(`[${RUNNING}]`);
    if (!effect || !root.contains(effect)) return;
    if (effect.getAttribute("data-v3-entrance") === "stagger") {
      const items = effect.querySelectorAll<HTMLElement>("[data-v3-stagger-item]");
      if (element !== items[items.length - 1]) return;
    } else if (element !== effect && element !== effect.firstElementChild) return;
    effect.removeAttribute(RUNNING);
  }

  function onPreferenceChange() {
    if (preference?.matches) stop();
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    observer.disconnect();
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("animationend", onAnimationEnd);
    preference?.removeEventListener?.("change", onPreferenceChange);
    for (const { effect } of targets.values()) effect.removeAttribute(RUNNING);
  }

  root.addEventListener("focusin", onFocus);
  root.addEventListener("animationend", onAnimationEnd);
  preference.addEventListener?.("change", onPreferenceChange);
  for (const el of pending) observer.observe(el);
  return stop;
}
