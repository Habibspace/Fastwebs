import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { canvasDropIndex, type DropBox } from "./canvasReorder";

export function useCanvasReorder(
  ids: readonly string[],
  sourceId: string,
  scale: number,
  onDrop: (index: number) => void,
) {
  const [line, setLine] = useState<number | null>(null);
  const session = useRef<{
    pointer: number;
    start: number;
    y: number;
    active: boolean;
    index: number;
    el: HTMLElement;
  } | null>(null);
  const raf = useRef(0);
  const latest = useRef({ ids, sourceId, scale, onDrop });
  useEffect(() => {
    latest.current = { ids, sourceId, scale, onDrop };
  });
  const key = JSON.stringify(ids);

  const cancel = () => {
    const s = session.current;
    session.current = null;
    cancelAnimationFrame(raf.current);
    if (typeof document !== "undefined") {
      delete document.body.dataset.v3Dragging;
    }
    if (s?.el.hasPointerCapture(s.pointer)) s.el.releasePointerCapture(s.pointer);
    setLine(null);
  };

  const boxes = (): DropBox[] => {
    const wrappers = Array.from(document.querySelectorAll<HTMLElement>("[data-v3-section-wrapper]"));
    return latest.current.ids.flatMap((id) => {
      const w = wrappers.find((el) => el.getAttribute("data-v3-section-wrapper") === id);
      const r = (
        w?.querySelector<HTMLElement>("[data-v3-section-id]") ?? w?.firstElementChild
      )?.getBoundingClientRect();
      return r && r.height > 0 ? [{ id, top: r.top, bottom: r.bottom }] : [];
    });
  };

  const update = () => {
    const s = session.current;
    if (!s?.active) return;
    const all = boxes();
    if (all.length !== latest.current.ids.length) {
      cancel();
      return;
    }
    const rest = all.filter((b) => b.id !== latest.current.sourceId);
    if (!rest.length) return;
    s.index = canvasDropIndex(all, latest.current.sourceId, s.y);
    const edge = rest[s.index]?.top ?? rest[rest.length - 1].bottom;
    setLine(edge + window.scrollY);
  };

  const tick = () => {
    const s = session.current;
    if (!s?.active) return;
    // Scroll the iframe for phone mode; the same-origin outer main for auto-height previews.
    const frame = window.frameElement;
    const main = frame?.closest("main");
    const edge = 48;
    if (document.documentElement.scrollHeight > window.innerHeight + 2) {
      if (s.y < edge) window.scrollBy(0, -12);
      else if (s.y > window.innerHeight - edge) window.scrollBy(0, 12);
    } else if (main && frame) {
      const screenY = frame.getBoundingClientRect().top + s.y * latest.current.scale;
      const r = main.getBoundingClientRect();
      const delta = screenY < r.top + edge ? -12 : screenY > r.bottom - edge ? 12 : 0;
      if (delta) {
        const before = frame.getBoundingClientRect().top;
        main.scrollTop += delta;
        s.y += (before - frame.getBoundingClientRect().top) / latest.current.scale;
      }
    }
    update();
    if (session.current?.active) raf.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancel();
    };
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", cancel);
      const s = session.current;
      session.current = null;
      cancelAnimationFrame(raf.current);
      if (typeof document !== "undefined") {
        delete document.body.dataset.v3Dragging;
      }
      if (s?.el.hasPointerCapture(s.pointer)) s.el.releasePointerCapture(s.pointer);
      setLine(null);
    };
  }, [key, sourceId, scale]);

  return {
    line,
    handleProps: {
      onPointerDown(e: ReactPointerEvent<HTMLButtonElement>) {
        if (e.button !== 0 || !e.isPrimary || latest.current.ids.length < 2) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        session.current = {
          pointer: e.pointerId,
          start: e.clientY,
          y: e.clientY,
          active: false,
          index: -1,
          el: e.currentTarget,
        };
      },
      onPointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
        const s = session.current;
        if (!s || s.pointer !== e.pointerId) return;
        s.y = e.clientY;
        if (!s.active && Math.abs(s.y - s.start) * latest.current.scale >= 5) {
          s.active = true;
          if (typeof document !== "undefined") {
            document.body.dataset.v3Dragging = "true";
          }
          raf.current = requestAnimationFrame(tick);
        }
        update();
      },
      onPointerUp(e: ReactPointerEvent<HTMLButtonElement>) {
        const s = session.current;
        if (!s || s.pointer !== e.pointerId) return;
        s.y = e.clientY;
        update();
        const index = session.current?.active ? session.current.index : -1;
        cancel();
        if (index >= 0 && index !== latest.current.ids.indexOf(latest.current.sourceId)) {
          latest.current.onDrop(index);
        }
      },
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
    },
  };
}
