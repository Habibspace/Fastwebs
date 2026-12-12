import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { WebsiteDocumentV3 } from "../types";
import { canvasUnits, normalizeCanvasScale } from "./canvasScale";
import {
  contextualAnchor,
  findVisibleFieldElement,
  getVisibleBounds,
} from "./contextualGeometry";
import { mediaAssetsEqual, resolveMediaPath, type MediaAction } from "./inlineMedia";

const btnClass =
  "inline-flex h-8 min-h-[32px] shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-35";

const surfaceClass =
  "border border-solid border-neutral-200 bg-white text-neutral-900 shadow-[0_2px_8px_rgba(0,0,0,0.07)]";

function ImageGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 15-5-5L5 20" />
    </svg>
  );
}

function CropGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M18 22V8a2 2 0 0 0-2-2H2" />
    </svg>
  );
}

function MoreGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </svg>
  );
}

export function V3MediaToolbar({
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
  onAction: (action: MediaAction, payload: {
    sectionId: string;
    field: string;
    itemId?: string;
    itemField?: string;
    variant: string;
  }) => void;
}) {
  const scale = normalizeCanvasScale(canvasScale);
  const invScale = 1 / scale;
  const target = resolveMediaPath(doc, pageId, sectionId, fieldKey);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const [posState, setPosState] = useState<{
    scopeKey: string;
    left: number;
    top: number;
    scrollX: number;
    scrollY: number;
    visibleTop: number;
    visibleBottom: number;
    screenWidth: number;
  } | null>(null);

  const hasTarget = Boolean(target);
  const scopeKey = `${pageId}:${sectionId}:${fieldKey}:${target?.variant ?? ""}:${scale}`;

  useLayoutEffect(() => {
    if (!hasTarget) return;
    let raf = 0;

    const update = () => {
      const el = findVisibleFieldElement(sectionId, fieldKey);
      if (!el) {
        setPosState(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const visible = getVisibleBounds(scale);
      const screenWidth = (visible.right - visible.left) * scale;
      const barW = toolbarRef.current?.offsetWidth ?? (screenWidth < 340 ? 116 : 210);
      const barH = toolbarRef.current?.offsetHeight ?? 40;
      const toolbarEl = document.querySelector<HTMLElement>('[data-v3-canvas-toolbar="true"]');
      const avoidRect = toolbarEl ? toolbarEl.getBoundingClientRect() : null;
      const anchor = contextualAnchor(rect, visible, scale, barW, barH, {
        align: "right",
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
        visibleTop: visible.top,
        visibleBottom: visible.bottom,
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
  }, [doc, pageId, sectionId, fieldKey, scale, scopeKey, hasTarget]);

  useEffect(() => {
    if (!menu && !confirmRemove) return;
    const onPointerDown = (e: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setMenu(false);
        setConfirmRemove(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setMenu(false);
        setConfirmRemove(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menu, confirmRemove]);

  if (!target || !posState || posState.scopeKey !== scopeKey) return null;

  const compact = posState.screenWidth < 340;
  const u = (n: number) => canvasUnits(n, scale);
  const openUpward =
    posState.visibleBottom - posState.top < u(180) &&
    posState.top - posState.visibleTop > u(180);
  const isCentered = mediaAssetsEqual(target.value, {
    ...target.value,
    focalPoint: { x: 0.5, y: 0.5 },
  });

  const emit = (action: MediaAction) => {
    setMenu(false);
    setConfirmRemove(false);
    onAction(action, {
      sectionId: target.sectionId,
      field: target.field,
      itemId: target.itemId,
      itemField: target.itemField,
      variant: target.variant,
    });
  };

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[10001]"
      style={{ fontFamily: "system-ui,sans-serif" }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={toolbarRef}
        data-v3-media-toolbar="true"
        role="group"
        aria-label={`${target.label} image actions`}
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
          title="Replace image"
          aria-label="Replace image"
          onClick={() => emit("replace")}
        >
          <ImageGlyph />
          {!compact ? <span>Replace</span> : null}
        </button>
        <button
          type="button"
          className={btnClass}
          title="Adjust framing"
          aria-label="Adjust framing"
          onClick={() => emit("adjust")}
        >
          <CropGlyph />
          {!compact ? <span>Adjust</span> : null}
        </button>
        <button
          type="button"
          className={btnClass}
          title="More image options"
          aria-label="More image options"
          aria-expanded={menu}
          onClick={() => {
            setMenu((v) => !v);
            setConfirmRemove(false);
          }}
        >
          <MoreGlyph />
        </button>

        {menu ? (
          <div
            className={`absolute right-0 w-48 rounded-xl p-1 ${surfaceClass} ${
              openUpward ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            {confirmRemove && target.removable ? (
              <div className="space-y-2 p-2 text-xs text-neutral-700" role="alertdialog" aria-label="Remove image">
                <p>Remove this image? You can undo this.</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                    onClick={() => emit("remove")}
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    className={btnClass}
                    onClick={() => setConfirmRemove(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className={`${btnClass} w-full justify-start`}
                  onClick={() => emit("alt")}
                >
                  Alt text
                </button>
                <button
                  type="button"
                  className={`${btnClass} w-full justify-start`}
                  disabled={isCentered}
                  onClick={() => emit("reset")}
                >
                  Reset positioning
                </button>
                {target.removable ? (
                  <button
                    type="button"
                    className={`${btnClass} w-full justify-start text-red-600 hover:text-red-700`}
                    onClick={() => setConfirmRemove(true)}
                  >
                    Remove image
                  </button>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
