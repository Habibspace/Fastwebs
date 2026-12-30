import { visibleViewport } from "./visibleViewport";

/** Unit-bounded progress through the visible viewport, independent of input device. */
export function scrollPhotoProgress(top: number, height: number, viewportTop: number, viewportHeight: number) {
  if (![top, height, viewportTop, viewportHeight].every(Number.isFinite) || height <= 0 || viewportHeight <= 0) return 0.5;
  return Math.max(0, Math.min(1, (viewportTop + viewportHeight - top) / (viewportHeight + height)));
}
export function scrollPhotoTransform(preset: string, progress: number, height: number) {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0.5;
  const h = Number.isFinite(height) ? Math.max(1, height) : 1;
  if (preset === "focus") return { shift: 0, scale: 1 + p * 0.08 };
  const extent = Math.min(18, h * 0.05);
  return { shift: (p * 2 - 1) * extent, scale: 1 + 2 * extent / h + 0.015 };
}

const PHOTO = "[data-v3-scroll-photo]";
const STORY = "[data-v3-scroll-story]";

/** One observer and one passive scroll subscription per opted-in page, only while
 * a plate/story is visible. Reads all geometry before writing compositor values.
 * Never changes scroll position, never runs in editor/reduced-motion/mobile. */
export function observeEditorialScroll(root: HTMLElement, autoHeight: boolean): () => void {
  const view = root.ownerDocument.defaultView;
  if (!view?.matchMedia || !view.IntersectionObserver) return () => {};
  const Observer = view.IntersectionObserver;
  const preference = view.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
  const findPhotos = () => [...root.querySelectorAll<HTMLElement>(PHOTO)];
  const findStories = () => [...root.querySelectorAll<HTMLElement>(STORY)].map(element => ({
    element, steps: [...element.querySelectorAll<HTMLElement>("[data-v3-story-step]")],
    panel: element.querySelector<HTMLElement>("[data-v3-story-panel]"),
  }));
  let photos = findPhotos(), stories = findStories();
  let targets = [...photos, ...stories.map(s => s.element)];
  if (!targets.length) return () => {};
  const active = new Set<Element>();
  const scroller = visibleViewport(view, autoHeight).scroller;
  let frame = 0, listening = false, observer: IntersectionObserver | undefined;
  const clearPhoto = (el: HTMLElement) => {
    el.removeAttribute("data-v3-scroll-active");
    el.style.removeProperty("--v3-scroll-shift");
    el.style.removeProperty("--v3-scroll-scale");
  };
  const clearStory = (story: typeof stories[number]) => {
    story.element.removeAttribute("data-v3-story-sticky-ready");
    story.steps.forEach(step => step.removeAttribute("data-v3-story-current"));
  };
  const draw = () => {
    frame = 0;
    if (!preference.matches) return;
    const viewport = visibleViewport(view, autoHeight);
    // Layout reads first. Off-screen nodes are never measured on a scroll frame.
    const photoUpdates = photos.filter(el => active.has(el)).map(el => {
      const r = el.getBoundingClientRect();
      const transform = scrollPhotoTransform(el.dataset.v3ScrollPhoto ?? "drift", scrollPhotoProgress(r.top, r.height, viewport.top, viewport.height), r.height);
      return { el, transform };
    });
    const center = viewport.top + viewport.height * 0.5;
    const storyUpdates = stories.filter(s => active.has(s.element)).map(story => {
      let current: HTMLElement | null = null;
      let nearest = Infinity;
      for (const step of story.steps) {
        const r = step.getBoundingClientRect();
        if (r.bottom < viewport.top || r.top > viewport.bottom) continue;
        const distance = Math.abs(r.top + r.height / 2 - center);
        if (distance < nearest) { nearest = distance; current = step; }
      }
      const panelHeight = story.panel?.getBoundingClientRect().height ?? Infinity;
      return { story, current, sticky: !autoHeight && view.innerWidth >= 1024 && panelHeight < viewport.height - 120 };
    });
    for (const { el, transform } of photoUpdates) {
      el.setAttribute("data-v3-scroll-active", "");
      el.style.setProperty("--v3-scroll-shift", `${transform.shift.toFixed(2)}px`);
      el.style.setProperty("--v3-scroll-scale", transform.scale.toFixed(4));
    }
    for (const { story, current, sticky } of storyUpdates) {
      story.element.toggleAttribute("data-v3-story-sticky-ready", sticky);
      for (const step of story.steps) step.toggleAttribute("data-v3-story-current", step === current);
    }
  };
  const queue = () => { if (!frame && preference.matches && active.size) frame = view.requestAnimationFrame(draw); };
  const listen = (enabled: boolean) => {
    if (enabled === listening) return;
    listening = enabled;
    if (enabled) {
      scroller.addEventListener("scroll", queue, { passive: true, capture: true });
      scroller.addEventListener("resize", queue, { passive: true });
      if (scroller !== view) view.addEventListener("resize", queue, { passive: true });
    } else {
      scroller.removeEventListener("scroll", queue, true);
      scroller.removeEventListener("resize", queue);
      if (scroller !== view) view.removeEventListener("resize", queue);
      if (frame) view.cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  function stop() {
    observer?.disconnect(); observer = undefined;
    active.clear(); listen(false);
    photos.forEach(clearPhoto); stories.forEach(clearStory);
  }
  function sync() {
    stop();
    if (!preference.matches) return;
    observer = new Observer(entries => {
      for (const e of entries) {
        if (e.isIntersecting) active.add(e.target);
        else {
          active.delete(e.target);
          const photo = photos.find(p => p === e.target);
          if (photo) clearPhoto(photo);
          const story = stories.find(s => s.element === e.target);
          if (story) clearStory(story);
        }
      }
      listen(active.size > 0); queue();
    });
    targets.forEach(el => observer?.observe(el));
  }
  // Filterable rails may replace their cards after the root render. Only one
  // child-list observer, only on configured pages, and only relevant target changes.
  const changes = typeof view.MutationObserver === "function" ? new view.MutationObserver(records => {
    if (!records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
      node.nodeType === 1 && ((node as Element).matches(`${PHOTO}, ${STORY}`) || (node as Element).querySelector(`${PHOTO}, ${STORY}`))))) return;
    const old = targets;
    photos = findPhotos(); stories = findStories(); targets = [...photos, ...stories.map(s => s.element)];
    old.filter(el => !targets.includes(el)).forEach(el => { observer?.unobserve(el); active.delete(el); clearPhoto(el); });
    targets.filter(el => !old.includes(el)).forEach(el => observer?.observe(el));
    listen(active.size > 0); queue();
  }) : undefined;
  changes?.observe(root, { childList: true, subtree: true });
  preference.addEventListener?.("change", sync); sync();
  return () => { changes?.disconnect(); stop(); preference.removeEventListener?.("change", sync); };
}
