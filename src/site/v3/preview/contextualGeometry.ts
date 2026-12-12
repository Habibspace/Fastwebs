import { canvasUnits, normalizeCanvasScale } from "./canvasScale";

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface VisibleBounds {
  top: number;
  bottom: number;
  left: number;
  right: number;
  scrollX: number;
  scrollY: number;
  rootBottom: number;
}

export interface ContextualAnchor {
  left: number;
  top: number;
  placement: "above" | "below" | "inside";
  flippedLeft: boolean;
}

export interface ContextualAnchorOptions {
  align?: "right" | "left" | "center";
  gap?: number;
  pad?: number;
  avoidRect?: RectLike | null;
  minTargetWidth?: number;
  minTargetHeight?: number;
}

export function rectsOverlap(a: RectLike, b: RectLike, margin = 0): boolean {
  return (
    a.left < b.right + margin &&
    a.right > b.left - margin &&
    a.top < b.bottom + margin &&
    a.bottom > b.top - margin
  );
}

/**
 * Computes screen-space-consistent overlay coordinates (in canvas CSS units, viewport-relative)
 * for an anchor box of `width` x `height` screen pixels near `rect`, staying inside `visible`
 * and avoiding `options.avoidRect` when possible. Returns null when the target is offscreen or too small.
 */
export function contextualAnchor(
  rect: RectLike,
  visible: Pick<VisibleBounds, "top" | "bottom" | "left" | "right">,
  scale: number,
  width: number,
  height: number,
  options?: ContextualAnchorOptions,
): ContextualAnchor | null {
  const safeScale = normalizeCanvasScale(scale);
  const minW = canvasUnits(options?.minTargetWidth ?? 12, safeScale);
  const minH = canvasUnits(options?.minTargetHeight ?? 12, safeScale);
  if (rect.width < minW || rect.height < minH) return null;
  if (
    rect.bottom <= visible.top ||
    rect.top >= visible.bottom ||
    rect.right <= visible.left ||
    rect.left >= visible.right
  ) {
    return null;
  }

  const w = canvasUnits(Math.max(1, width), safeScale);
  const h = canvasUnits(Math.max(1, height), safeScale);
  const gap = canvasUnits(options?.gap ?? 6, safeScale);
  const pad = canvasUnits(options?.pad ?? 6, safeScale);
  const align = options?.align ?? "right";

  const minLeft = visible.left + pad;
  const maxLeft = Math.max(minLeft, visible.right - w - pad);
  const desiredLeft =
    align === "left"
      ? rect.left
      : align === "center"
        ? (rect.left + rect.right - w) / 2
        : rect.right - w;
  const left = Math.min(Math.max(desiredLeft, minLeft), maxLeft);
  const flippedLeft = Math.abs(left - desiredLeft) > 0.5;

  const minTop = visible.top + pad;
  const maxTop = Math.max(minTop, visible.bottom - h - pad);

  const aboveTop = rect.top - h - gap;
  const belowTop = rect.bottom + gap;
  const insideTop = Math.min(Math.max(rect.top + pad, minTop), Math.max(minTop, Math.min(rect.bottom - h - pad, maxTop)));

  const avoid = options?.avoidRect ?? null;
  const avoidGap = canvasUnits(4, safeScale);

  const fitsVisible = (candTop: number) => candTop >= minTop - 0.5 && candTop + h <= visible.bottom - pad + 0.5;
  const hitsAvoid = (candLeft: number, candTop: number) =>
    avoid
      ? rectsOverlap(
          { left: candLeft, top: candTop, right: candLeft + w, bottom: candTop + h, width: w, height: h },
          avoid,
          avoidGap,
        )
      : false;

  const candidates: Array<{ top: number; placement: ContextualAnchor["placement"] }> = [
    { top: aboveTop, placement: "above" },
    { top: insideTop, placement: "inside" },
    { top: belowTop, placement: "below" },
  ];

  // If an avoidRect collides with insideTop (e.g. section toolbar overlapping top of a tall hero),
  // also offer just below the avoidRect while remaining inside the element or visible area.
  if (avoid) {
    const clearAvoidBelow = Math.min(Math.max(avoid.bottom + gap, minTop), maxTop);
    if (clearAvoidBelow <= rect.bottom - h - pad) {
      candidates.splice(2, 0, { top: clearAvoidBelow, placement: "inside" });
    }
  }

  for (const cand of candidates) {
    if (fitsVisible(cand.top) && !hitsAvoid(left, cand.top)) {
      return { left, top: cand.top, placement: cand.placement, flippedLeft };
    }
  }

  for (const cand of candidates) {
    if (fitsVisible(cand.top)) {
      return { left, top: cand.top, placement: cand.placement, flippedLeft };
    }
  }

  return {
    left,
    top: Math.min(Math.max(insideTop, minTop), maxTop),
    placement: "inside",
    flippedLeft,
  };
}

export function getVisibleBounds(scale: number): VisibleBounds {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { top: 0, bottom: 900, left: 0, right: 1440, scrollX: 0, scrollY: 0, rootBottom: 900 };
  }
  const safeScale = normalizeCanvasScale(scale);
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const rootEl = document.querySelector<HTMLElement>("[data-v3-website-id]");
  const rootRect = rootEl?.getBoundingClientRect();
  const rootBottom = rootRect ? rootRect.bottom + scrollY : document.documentElement.scrollHeight;

  const frame = window.frameElement;
  const main = frame?.closest("main");
  if (main && frame && document.documentElement.scrollHeight <= window.innerHeight + 2) {
    const mainRect = main.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    return {
      top: Math.max(0, (mainRect.top - frameRect.top) / safeScale),
      bottom: Math.min(vh, (mainRect.bottom - frameRect.top) / safeScale),
      left: 0,
      right: vw,
      scrollX,
      scrollY,
      rootBottom,
    };
  }
  return { top: 0, bottom: vh, left: 0, right: vw, scrollX, scrollY, rootBottom };
}

export function findSectionElement(sectionId: string, root?: ParentNode): HTMLElement | null {
  if (typeof document === "undefined" || !sectionId) return null;
  const scope = root ?? document;
  const wrappers = scope.querySelectorAll<HTMLElement>("[data-v3-section-wrapper]");
  for (const wrapper of wrappers) {
    if (wrapper.getAttribute("data-v3-section-wrapper") === sectionId) {
      return (
        wrapper.querySelector<HTMLElement>("[data-v3-section-id]") ??
        (wrapper.firstElementChild as HTMLElement | null) ??
        null
      );
    }
  }
  const sections = scope.querySelectorAll<HTMLElement>("[data-v3-section-id]");
  for (const sec of sections) {
    if (sec.getAttribute("data-v3-section-id") === sectionId) {
      return sec;
    }
  }
  return null;
}

export function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (typeof getComputedStyle === "function") {
    const css = getComputedStyle(el);
    if (css.display === "none" || css.visibility === "hidden" || Number(css.opacity) === 0) {
      return false;
    }
  }
  return true;
}

export function findFieldElements(sectionRoot: ParentNode, fieldKey: string): HTMLElement[] {
  if (!fieldKey) return [];
  if (fieldKey.startsWith("decoration.")) {
    const decoKey = fieldKey.slice("decoration.".length);
    if (!decoKey) return [];
    const candidates = sectionRoot.querySelectorAll<HTMLElement>("[data-v3-decoration]");
    const matches: HTMLElement[] = [];
    for (const el of candidates) {
      if (el.getAttribute("data-v3-decoration") === decoKey) {
        matches.push(el);
      }
    }
    return matches;
  }
  const candidates = sectionRoot.querySelectorAll<HTMLElement>("[data-v3-field]");
  const matches: HTMLElement[] = [];
  for (const el of candidates) {
    if (el.getAttribute("data-v3-field") === fieldKey) {
      matches.push(el);
    }
  }
  return matches;
}

export function findVisibleFieldElement(
  sectionId: string,
  fieldKey: string,
  root?: ParentNode,
): HTMLElement | null {
  if (typeof document === "undefined" || !fieldKey) return null;
  const sectionEl = root ?? findSectionElement(sectionId);
  if (!sectionEl) return null;
  const matches = findFieldElements(sectionEl, fieldKey);
  return matches.find(isElementVisible) ?? null;
}

export function findPreferredFieldElement(
  sectionEl: ParentNode,
  fieldKey: string,
): HTMLElement | null {
  const matches = findFieldElements(sectionEl, fieldKey);
  return matches.find(isElementVisible) ?? matches[0] ?? null;
}

export function findVisibleButtonElement(
  sectionId: string,
  slotId: string,
  root?: ParentNode,
): HTMLElement | null {
  if (typeof document === "undefined" || !sectionId || !slotId) return null;
  const sectionEl = root ?? findSectionElement(sectionId);
  if (!sectionEl) return null;
  const candidates = Array.from(sectionEl.querySelectorAll<HTMLElement>("[data-button-slot]")).filter(
    (el) => el.getAttribute("data-button-slot") === slotId,
  );
  return candidates.find(isElementVisible) ?? null;
}
