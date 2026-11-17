// Editor sidebar: drag-to-resize, collapse/expand, remembered between visits.
// Platform UI only; the website engine knows nothing about this.

import { useCallback, useEffect, useRef, useState } from "react";
import type React from "react";

export const SIDEBAR_DEFAULT = 380;
export const SIDEBAR_MIN = 280;
const SIDEBAR_MAX = 600;
/** Always leave this much room for the live preview. */
const PREVIEW_MIN = 360;
const KEY_STEP = 16;
const KEY_STEP_LARGE = 48;
const STORAGE_KEY = "fastwebs.editor.sidebar";
const NARROW_QUERY = "(max-width: 767px)"; // matches the `mobile:` variant

interface Stored {
  width: number;
  collapsed: boolean;
}

function readStored(): Stored {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const v = JSON.parse(raw) as Partial<Stored>;
      return {
        width: typeof v.width === "number" ? v.width : SIDEBAR_DEFAULT,
        collapsed: v.collapsed === true,
      };
    }
  } catch {
    /* storage unavailable or corrupt: fall back to defaults */
  }
  return { width: SIDEBAR_DEFAULT, collapsed: false };
}

export function useResizableSidebar() {
  const [stored] = useState(readStored);
  const [width, setWidth] = useState(stored.width);
  const [collapsed, setCollapsed] = useState(stored.collapsed);
  const [dragging, setDragging] = useState(false);
  const [windowWidth, setWindowWidth] = useState(() => window.innerWidth);
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW_QUERY).matches);

  const drag = useRef({ startX: 0, startWidth: 0 });

  // Track window size so the sidebar can never squeeze the preview out.
  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    const media = window.matchMedia(NARROW_QUERY);
    const onMedia = () => setNarrow(media.matches);
    window.addEventListener("resize", onResize);
    media.addEventListener("change", onMedia);
    return () => {
      window.removeEventListener("resize", onResize);
      media.removeEventListener("change", onMedia);
    };
  }, []);

  const max = Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, windowWidth - PREVIEW_MIN));
  const clamp = useCallback((w: number) => Math.min(max, Math.max(SIDEBAR_MIN, w)), [max]);
  const effectiveWidth = clamp(width);

  // Remember the layout (not while dragging, to avoid a write per pixel).
  useEffect(() => {
    if (dragging) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ width, collapsed }));
    } catch {
      /* preference only; ignore */
    }
  }, [width, collapsed, dragging]);

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startWidth: effectiveWidth };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragging) return;
    setWidth(clamp(drag.current.startWidth + e.clientX - drag.current.startX));
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDragging(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const step = e.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
    if (e.key === "ArrowLeft") setWidth(clamp(effectiveWidth - step));
    else if (e.key === "ArrowRight") setWidth(clamp(effectiveWidth + step));
    else if (e.key === "Home") setWidth(SIDEBAR_MIN);
    else if (e.key === "End") setWidth(max);
    else return;
    e.preventDefault();
  };

  return {
    /** Current sidebar width in px (already clamped). */
    width: effectiveWidth,
    min: SIDEBAR_MIN,
    max,
    /** Collapsing only applies on desktop; the stacked mobile layout always shows the panel. */
    collapsed: collapsed && !narrow,
    narrow,
    dragging,
    toggle: () => setCollapsed((c) => !c),
    reset: () => setWidth(SIDEBAR_DEFAULT),
    handleProps: { onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag, onKeyDown },
  };
}
