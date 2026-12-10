import { useLayoutEffect, useRef, useState } from "react";
import type { WebsiteDocumentV3 } from "../types";
import { resolveButtonTarget, type ButtonOpenTab } from "./buttonVariations";
import { normalizeCanvasScale } from "./canvasScale";
import {
  contextualAnchor,
  findVisibleButtonElement,
  getVisibleBounds,
} from "./contextualGeometry";

const btnClass =
  "inline-flex h-8 min-h-[32px] shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-35";

const surfaceClass =
  "border border-solid border-neutral-200 bg-white text-neutral-900 shadow-[0_4px_18px_rgba(0,0,0,0.12)]";

function EditGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m15 5 4 4M4 20l4-1L20 7l-4-4L4 15z" />
    </svg>
  );
}

function LinkGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function PaletteGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
    </svg>
  );
}

export function V3ButtonToolbar({
  doc,
  pageId,
  sectionId,
  slotId,
  canvasScale = 1,
  onOpen,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  sectionId: string;
  slotId: string;
  canvasScale?: number;
  onOpen: (tab: ButtonOpenTab) => void;
}) {
  const scale = normalizeCanvasScale(canvasScale);
  const invScale = 1 / scale;
  const target = resolveButtonTarget(doc, { pageId, sectionId, slotId });
  const hasVisibleLabel = Boolean(target && target.label.trim().length > 0);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const [posState, setPosState] = useState<{
    scopeKey: string;
    left: number;
    top: number;
    scrollX: number;
    scrollY: number;
    screenWidth: number;
  } | null>(null);

  const scopeKey = `${pageId}:${sectionId}:${slotId}:${target?.variant.id ?? ""}:${scale}`;

  useLayoutEffect(() => {
    if (!hasVisibleLabel) return;
    let raf = 0;

    const update = () => {
      const el = findVisibleButtonElement(sectionId, slotId);
      if (!el) {
        setPosState(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const visible = getVisibleBounds(scale);
      const screenWidth = (visible.right - visible.left) * scale;
      const barW = toolbarRef.current?.offsetWidth ?? (screenWidth < 340 ? 114 : 218);
      const barH = toolbarRef.current?.offsetHeight ?? 40;
      const sectionToolbar = document.querySelector<HTMLElement>('[data-v3-canvas-toolbar="true"]');
      const avoidRect = sectionToolbar ? sectionToolbar.getBoundingClientRect() : null;
      const anchor = contextualAnchor(rect, visible, scale, barW, barH, {
        align: "left",
        gap: 6,
        pad: 6,
        avoidRect,
      });
      if (!anchor) {
        setPosState(null);
        return;
      }
      const next = {
        scopeKey,
        left: anchor.left,
        top: anchor.top,
        scrollX: visible.scrollX,
        scrollY: visible.scrollY,
        screenWidth,
      };
      setPosState((old) =>
        old &&
        old.scopeKey === next.scopeKey &&
        Math.abs(old.left - next.left) < 0.25 &&
        Math.abs(old.top - next.top) < 0.25 &&
        Math.abs(old.scrollX - next.scrollX) < 0.25 &&
        Math.abs(old.scrollY - next.scrollY) < 0.25
          ? old
          : next,
      );
    };

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    const observer = new ResizeObserver(schedule);
    const el = findVisibleButtonElement(sectionId, slotId);
    if (el) observer.observe(el);
    if (toolbarRef.current) observer.observe(toolbarRef.current);
    const sectionToolbar = document.querySelector<HTMLElement>('[data-v3-canvas-toolbar="true"]');
    if (sectionToolbar) observer.observe(sectionToolbar);
    observer.observe(document.body);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [doc, pageId, sectionId, slotId, scale, scopeKey, hasVisibleLabel]);

  if (!target || !hasVisibleLabel || !posState || posState.scopeKey !== scopeKey) {
    return null;
  }

  const compact = posState.screenWidth < 340;
  const canLink = target.slot.supports.includes("link");

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[10001]"
      style={{ fontFamily: "system-ui,sans-serif" }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={toolbarRef}
        data-v3-button-toolbar="true"
        role="group"
        aria-label={`${target.slot.label} actions`}
        className={`pointer-events-auto absolute flex items-center gap-0.5 rounded-xl p-1 ${surfaceClass}`}
        style={{
          left: posState.left + posState.scrollX,
          top: posState.top + posState.scrollY,
          transform: `scale(${invScale})`,
          transformOrigin: "top left",
        }}
      >
        <button
          type="button"
          className={btnClass}
          title="Edit button text"
          aria-label="Content"
          onClick={() => onOpen("content")}
        >
          <EditGlyph />
          {!compact ? <span>Content</span> : null}
        </button>
        {canLink ? (
          <button
            type="button"
            className={btnClass}
            title="Edit destination link"
            aria-label="Link"
            onClick={() => onOpen("link")}
          >
            <LinkGlyph />
            {!compact ? <span>Link</span> : null}
          </button>
        ) : null}
        <button
          type="button"
          className={btnClass}
          title="Edit button variations and design"
          aria-label="Design"
          onClick={() => onOpen("design")}
        >
          <PaletteGlyph />
          {!compact ? <span>Design</span> : null}
        </button>
      </div>
    </div>
  );
}
