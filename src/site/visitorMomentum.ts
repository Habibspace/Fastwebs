/** Wheel-only momentum on the real document scroller; no transformed or virtual viewport. */
const NATIVE_WHEEL = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [data-native-wheel]';
const NATIVE_PAGE = '[data-v3-motion-off], dialog[open], [aria-modal="true"]';
const SETTLE_MS = 58;

function localWheel(event: WheelEvent, doc: Document) {
  for (const node of event.composedPath()) {
    const el = node as Element;
    if (el === doc.body || el === doc.documentElement) break;
    if (el.nodeType !== 1) continue;
    if (el.matches(NATIVE_WHEEL)) return true;
    const style = doc.defaultView?.getComputedStyle(el);
    if (style && /^(auto|scroll|overlay)$/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
  }
  return false;
}

export function installVisitorMomentum(view: Window, frame?: HTMLIFrameElement | null): () => void {
  if (view !== view.top || !view.matchMedia || !view.requestAnimationFrame) return () => {};
  const doc = view.document;
  const eligible = view.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  if (!eligible.addEventListener) return () => {};
  let raf = 0, target = 0, rendered = 0, previous = 0;
  let inputDoc: Document | null = null;
  const stop = () => {
    if (raf) view.cancelAnimationFrame(raf);
    raf = 0;
  };

  const step = (now: number) => {
    raf = 0;
    // Browser keyboard, anchor, restoration and scrollbar movements always win.
    if (!eligible.matches || doc.hidden || Math.abs(view.scrollY - rendered) > 1) return;
    const dt = Math.min(34, Math.max(1, now - previous));
    previous = now;
    const gap = target - rendered;
    const done = Math.abs(gap) < 1;
    const next = done ? target : rendered + gap * (1 - Math.exp(-dt / SETTLE_MS));
    const pixel = Math.round(next);
    if (pixel !== Math.round(rendered)) view.scrollTo({ top: pixel, behavior: "instant" });
    rendered = next;
    if (!done) raf = view.requestAnimationFrame(step);
  };

  const wheel = (event: WheelEvent) => {
    const source = event.currentTarget as Document;
    const unit = event.deltaMode;
    if (!eligible.matches || event.defaultPrevented || !event.cancelable ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.buttons ||
        !Number.isFinite(event.deltaY) || Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        (view.visualViewport?.scale ?? 1) !== 1 ||
        doc.querySelector(NATIVE_PAGE) || inputDoc?.querySelector(NATIVE_PAGE) || localWheel(event, source)) {
      stop();
      return;
    }
    const root = doc.scrollingElement;
    if (!root) return;
    const height = view.innerHeight;
    const max = Math.max(0, root.scrollHeight - height);
    const y = Math.max(0, Math.min(max, view.scrollY));
    const delta = event.deltaY * (unit === 1 ? 16 : unit === 2 ? height : 1);
    if ((delta < 0 && y <= 0) || (delta > 0 && y >= max)) { stop(); return; }
    const continuing = raf && Math.abs(y - rendered) <= 1;
    const sameDirection = continuing && Math.sign(target - y) === Math.sign(delta);
    target = Math.max(0, y - height, Math.min(max, y + height, (sameDirection ? target : y) + delta));
    if (Math.round(target) === Math.round(y)) { stop(); return; }
    event.preventDefault();
    if (continuing) return;
    stop();
    rendered = y;
    previous = view.performance.now() - 16;
    raf = view.requestAnimationFrame(step);
  };

  const bind = (input: Document, add: boolean) => {
    if (add) {
      input.addEventListener("wheel", wheel, { passive: false });
      input.addEventListener("pointerdown", stop, true);
      input.addEventListener("keydown", stop, true);
      input.addEventListener("touchstart", stop, { passive: true, capture: true });
    } else {
      input.removeEventListener("wheel", wheel);
      input.removeEventListener("pointerdown", stop, true);
      input.removeEventListener("keydown", stop, true);
      input.removeEventListener("touchstart", stop, true);
    }
  };
  const connectFrame = () => {
    stop();
    if (inputDoc) bind(inputDoc, false);
    // In the auto-height viewer the frame doesn't scroll; wheel events still originate inside it.
    inputDoc = eligible.matches ? frame?.contentDocument ?? null : null;
    if (inputDoc) bind(inputDoc, true);
  };
  const sync = () => {
    stop();
    bind(doc, eligible.matches);
    connectFrame();
  };

  eligible.addEventListener("change", sync);
  doc.addEventListener("visibilitychange", stop);
  frame?.addEventListener("load", connectFrame);
  sync();
  return () => {
    stop();
    eligible.removeEventListener("change", sync);
    doc.removeEventListener("visibilitychange", stop);
    frame?.removeEventListener("load", connectFrame);
    bind(doc, false);
    if (inputDoc) bind(inputDoc, false);
  };
}
