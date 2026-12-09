import { useLayoutEffect, useState } from "react";
import type { WebsiteDocumentV3 } from "../types";

export const CANVAS_ACTIONS = ["content", "layout", "style", "up", "down", "duplicate", "delete"] as const;
export type CanvasAction = (typeof CANVAS_ACTIONS)[number];

export function V3CanvasToolbar({ doc, pageId, sectionId, onAction }: {
  doc: WebsiteDocumentV3;
  pageId: string;
  sectionId: string;
  onAction: (action: CanvasAction) => void;
}) {
  const [position, setPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const sections = doc.pages.find(p => p.id === pageId)?.sections ?? [];
  const index = sections.findIndex(s => s.id === sectionId);
  const section = index >= 0 ? sections[index] :
    [doc.chrome.header, doc.chrome.footer].find(s => s.id === sectionId);

  useLayoutEffect(() => {
    let raf = 0;
    const wrapper = Array.from(document.querySelectorAll<HTMLElement>("[data-v3-section-wrapper]"))
      .find(el => el.getAttribute("data-v3-section-wrapper") === sectionId);
    // [data-v3-section-wrapper] uses display:contents; measure the rendered section box inside it.
    const target =
      wrapper?.querySelector<HTMLElement>("[data-v3-section-id]") ??
      (wrapper?.firstElementChild as HTMLElement | null) ??
      wrapper;
    const update = () => {
      if (!target?.isConnected) { setPosition(null); return; }
      const r = target.getBoundingClientRect();
      const width = Math.min(r.width - 16, 560, window.innerWidth - 16);
      if (r.width <= 16 || r.height <= 0 || width <= 0) { setPosition(null); return; }
      setPosition({ top: r.top + window.scrollY + 8,
        left: Math.max(8, Math.min(r.right + window.scrollX - width - 8, window.innerWidth - width - 8)), width });
    };
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    update();
    const observer = new ResizeObserver(schedule);
    if (target) observer.observe(target);
    observer.observe(document.body);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); window.removeEventListener("resize", schedule); window.removeEventListener("scroll", schedule, true); };
  }, [doc, pageId, sectionId]);

  if (!section || !position) return null;
  const button = "rounded px-2 py-2 text-sm font-medium hover:bg-neutral-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-35 disabled:cursor-not-allowed";
  const act = (action: CanvasAction) => { setConfirmDelete(false); onAction(action); };
  return (
    <div role="group" aria-label="Selected section actions"
      className="absolute z-[10000] flex flex-wrap items-center justify-end gap-1 rounded-lg bg-neutral-900 p-1 text-white shadow-lg"
      style={{ ...position, fontFamily: "system-ui, sans-serif" }}
      onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
      <button type="button" className={button} onClick={() => act("content")}>Content</button>
      <button type="button" className={button} onClick={() => act("layout")}>Layout</button>
      <button type="button" className={button} onClick={() => act("style")}>Style</button>
      {index >= 0 && <>
        <button type="button" className={button} aria-label="Move section up" title="Move up" disabled={index === 0} onClick={() => act("up")}>↑</button>
        <button type="button" className={button} aria-label="Move section down" title="Move down" disabled={index === sections.length - 1} onClick={() => act("down")}>↓</button>
        <button type="button" className={button} onClick={() => act("duplicate")}>Duplicate</button>
        <button type="button" className={button} onClick={() => setConfirmDelete(v => !v)}>Delete</button>
      </>}
      {confirmDelete && <div role="alertdialog" aria-label="Delete selected section" className="w-full rounded bg-neutral-800 p-2 text-sm">
        <p>Delete this section and its content? You can undo this.</p>
        <button type="button" className={button} onClick={() => act("delete")}>Confirm delete</button>
        <button type="button" className={button} onClick={() => setConfirmDelete(false)}>Cancel</button>
      </div>}
    </div>
  );
}
