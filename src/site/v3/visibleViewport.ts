// Map the real visible viewport into the website's own CSS coordinates.
// An auto-height template iframe is same-origin and may be scaled by its parent.
export function visibleViewport(view: Window, embeddedAutoHeight: boolean) {
  const local = { top: 0, bottom: view.innerHeight, height: view.innerHeight, scroller: view };
  if (!embeddedAutoHeight || view === view.parent) return local;
  try {
    const frame = view.frameElement;
    if (!frame || frame.tagName !== "IFRAME") return local;
    const rect = frame.getBoundingClientRect();
    const scale = rect.height / Math.max(1, frame.clientHeight);
    if (!Number.isFinite(scale) || scale <= 0) return local;
    const top = Math.max(0, -rect.top / scale);
    const bottom = Math.min(view.innerHeight, (view.parent.innerHeight - rect.top) / scale);
    return { top, bottom: Math.max(top, bottom), height: Math.max(0, bottom - top), scroller: view.parent };
  } catch {
    return local; // Cross-origin/unavailable parent: never access its document or fake a viewport.
  }
}
