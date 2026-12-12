import { useLayoutEffect, useRef, useState } from "react";
import type { WebsiteDocumentV3 } from "../types";
import { normalizeCanvasScale } from "./canvasScale";
import {
  contextualAnchor,
  findVisibleFieldElement,
  getVisibleBounds,
} from "./contextualGeometry";
import {
  resolveDecorationTarget,
  type DecorationAction,
  type DecorationOptionKey,
} from "./decorationControls";

const btnClass =
  "inline-flex h-8 min-h-[32px] shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-35";

const surfaceClass =
  "border border-solid border-neutral-200 bg-white text-neutral-900 shadow-[0_2px_8px_rgba(0,0,0,0.07)]";

function EyeOffGlyph() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

export function V3DecorationToolbar({
  doc,
  pageId,
  sectionId,
  fieldKey,
  canvasScale = 1,
  onAction,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  sectionId: string;
  fieldKey: string;
  canvasScale?: number;
  onAction: (action: DecorationAction, optionKey: DecorationOptionKey) => void;
}) {
  const scale = normalizeCanvasScale(canvasScale);
  const invScale = 1 / scale;
  const target = resolveDecorationTarget(doc, { pageId, sectionId, fieldKey });
  const visibleTarget = Boolean(target && target.visible);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const [posState, setPosState] = useState<{
    scopeKey: string;
    left: number;
    top: number;
    scrollX: number;
    scrollY: number;
  } | null>(null);

  const scopeKey = `${pageId}:${sectionId}:${fieldKey}:${scale}`;

  useLayoutEffect(() => {
    if (!visibleTarget) return;
    let raf = 0;

    const update = () => {
      const el = findVisibleFieldElement(sectionId, fieldKey);
      if (!el) {
        setPosState(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const visible = getVisibleBounds(scale);
      const barW = toolbarRef.current?.offsetWidth ?? 96;
      const barH = toolbarRef.current?.offsetHeight ?? 40;
      const sectionToolbar = document.querySelector<HTMLElement>('[data-v3-canvas-toolbar="true"]');
      const avoidRect = sectionToolbar ? sectionToolbar.getBoundingClientRect() : null;
      const anchor = contextualAnchor(rect, visible, scale, barW, barH, {
        align: "left",
        gap: 6,
        pad: 6,
        avoidRect,
        minTargetWidth: 4,
        minTargetHeight: 1,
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
    const el = findVisibleFieldElement(sectionId, fieldKey);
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
  }, [doc, pageId, sectionId, fieldKey, scale, scopeKey, visibleTarget]);

  if (!target || !visibleTarget || !posState || posState.scopeKey !== scopeKey) {
    return null;
  }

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
        data-v3-decoration-toolbar="true"
        role="group"
        aria-label={`${target.label} actions`}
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
          title="Hide line"
          aria-label="Hide line"
          onClick={() => onAction("hide", target.optionKey)}
        >
          <EyeOffGlyph />
          <span>Hide line</span>
        </button>
      </div>
    </div>
  );
}
