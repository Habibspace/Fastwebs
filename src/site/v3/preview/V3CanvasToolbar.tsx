import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { defaultV3Registry } from "../starterSchemas";
import { MAX_SECTIONS_PER_PAGE_V3, type WebsiteDocumentV3 } from "../types";
import type { CanvasAction } from "./canvasActions";
import { canvasUnits, normalizeCanvasScale } from "./canvasScale";
import { useCanvasReorder } from "./useCanvasReorder";

export type { CanvasAction };

type Glyph = "edit" | "layout" | "style" | "up" | "down" | "copy" | "more" | "plus" | "trash" | "grip";

const paths: Record<Glyph, ReactNode> = {
  edit: <><path d="m15 5 4 4M4 20l4-1L20 7l-4-4L4 15z" /></>,
  layout: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M10 9v11" /></>,
  style: (
    <>
      <path d="M12 2a10 10 0 0 0-1 19.95c1.5.14 2.5-.9 2.5-2.2 0-.6-.25-1.15-.6-1.55-.35-.4-.5-.95-.35-1.5.2-.65.85-1.2 1.7-1.2h2.25A5.5 5.5 0 0 0 22 10c0-4.42-4.48-8-10-8Z" />
      <circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="11" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="17" cy="12.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  up: <path d="M12 19V5m-6 6 6-6 6 6" />,
  down: <path d="M12 5v14m-6-6 6 6 6-6" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></>,
  grip: <>{[6, 12, 18].flatMap((y) => [9, 15].map((x) => <circle key={`${x}:${y}`} cx={x} cy={y} r="1.5" fill="currentColor" stroke="none" />))}</>,
};

function Icon({ name }: { name: Glyph }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

const button =
  "inline-flex h-9 min-h-[36px] min-w-[36px] shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-30 disabled:cursor-not-allowed";
const pillButton =
  "inline-flex h-7 min-h-[28px] min-w-[36px] shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-30 disabled:cursor-not-allowed";
const surface =
  "border border-solid border-neutral-200 bg-white text-neutral-900 shadow-[0_2px_8px_rgba(0,0,0,0.07)]";

export function V3CanvasToolbar({
  doc,
  pageId,
  sectionId,
  canvasScale = 1,
  onAction,
  onReorder,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  sectionId: string;
  canvasScale?: number;
  onAction: (action: CanvasAction) => void;
  onReorder: (index: number) => void;
}) {
  const scale = normalizeCanvasScale(canvasScale);
  const [position, setPosition] = useState<{
    top: number;
    sectionTop: number;
    placedBelow: boolean;
    left: number;
    right: number;
    bottom: number;
    width: number;
    barWidth: number;
    viewportWidth: number;
    rootBottom: number;
    visibleTop: number;
    visibleBottom: number;
  } | null>(null);
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const sections = doc.pages.find((p) => p.id === pageId)?.sections ?? [];
  const index = sections.findIndex((s) => s.id === sectionId);
  const section =
    index >= 0
      ? sections[index]
      : [doc.chrome.header, doc.chrome.footer].find((s) => s.id === sectionId);

  const reorder = useCanvasReorder(
    sections.map((s) => s.id),
    sectionId,
    scale,
    onReorder,
  );

  useLayoutEffect(() => {
    let raf = 0;
    const u = (n: number) => canvasUnits(n, scale);
    const find = () => {
      const wrapper = Array.from(document.querySelectorAll<HTMLElement>("[data-v3-section-wrapper]"))
        .find((el) => el.getAttribute("data-v3-section-wrapper") === sectionId);
      return (
        wrapper?.querySelector<HTMLElement>("[data-v3-section-id]") ??
        (wrapper?.firstElementChild as HTMLElement | null) ??
        undefined
      );
    };
    const update = () => {
      const r = find()?.getBoundingClientRect();
      if (!r || r.width < u(20) || r.height <= 0) {
        setPosition(null);
        return;
      }
      const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
      const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
      const rootRect = document.querySelector<HTMLElement>("[data-v3-website-id]")?.getBoundingClientRect();
      const rootBottom = rootRect
        ? rootRect.bottom + window.scrollY
        : document.documentElement.scrollHeight;
      const isScrollableViewport = rootBottom > viewportHeight + 2;
      const visibleTop = isScrollableViewport ? window.scrollY + u(2) : u(2);
      const visibleBottom = isScrollableViewport ? window.scrollY + viewportHeight : rootBottom;

      const measuredBarH = toolbarRef.current?.offsetHeight
        ? u(toolbarRef.current.offsetHeight)
        : u(46);
      const topClearance = measuredBarH + u(2);

      const left = Math.max(u(4), r.left + window.scrollX);
      const right = Math.min(viewportWidth - u(4), r.right + window.scrollX);
      const y = r.top + window.scrollY;
      const bottom = Math.min(r.bottom + window.scrollY, rootBottom);
      const maxTop = Math.max(u(2), Math.min(rootBottom, visibleBottom) - measuredBarH - u(4));

      const isCompactHeader = section?.type === "core.header" || bottom - y <= u(180);
      const fitsAbove = y - topClearance >= visibleTop - 0.5;
      const belowTop = bottom + u(4);
      const fitsBelow = belowTop <= maxTop + 0.5;

      let top: number;
      let placedBelow = false;
      if (fitsAbove) {
        top = y - topClearance;
      } else if (isCompactHeader && fitsBelow) {
        top = belowTop;
        placedBelow = true;
      } else {
        const minTop =
          y < visibleTop && bottom > visibleTop + measuredBarH + u(8) ? visibleTop : Math.max(u(2), y);
        const desiredTop = Math.max(visibleTop, y - topClearance);
        top = Math.min(Math.max(desiredTop, minTop > y ? minTop : desiredTop), maxTop);
      }

      const next = {
        top,
        sectionTop: y,
        placedBelow,
        left,
        right,
        bottom,
        width: Math.max(0, right - left),
        barWidth: toolbarRef.current?.offsetWidth ?? 320,
        viewportWidth,
        rootBottom,
        visibleTop,
        visibleBottom,
      };
      setPosition((old) =>
        old && Object.keys(next).every((k) => old[k as keyof typeof next] === next[k as keyof typeof next])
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
    const target = find();
    if (target) observer.observe(target);
    if (toolbarRef.current) observer.observe(toolbarRef.current);
    observer.observe(document.body);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [doc, pageId, sectionId, scale, section?.type]);

  useEffect(() => {
    if (!menu && !confirm) return;
    const onPointerDown = (e: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setMenu(false);
        setConfirm(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setMenu(false);
        setConfirm(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menu, confirm]);

  if (!section || !position) return null;

  const screenWidth = position.width * scale;
  if (screenWidth < 20) return null;

  const u = (n: number) => canvasUnits(n, scale);
  const compact = screenWidth < 340;
  const invScale = 1 / scale;

  const act = (action: CanvasAction) => {
    setMenu(false);
    setConfirm(false);
    onAction(action);
  };
  const iconButton = (glyph: Glyph, labelText: string, action: CanvasAction, disabled = false) => (
    <button type="button" className={button} title={labelText} aria-label={labelText} disabled={disabled} onClick={() => act(action)}>
      <Icon name={glyph} />
    </button>
  );
  const label =
    defaultV3Registry.getComponent(section.type)?.label ??
    section.type.split(".").pop()?.replace(/[-_]/g, " ") ??
    "Section";

  const spaceBelow = position.visibleBottom - position.top;
  const spaceAbove = position.top - position.visibleTop;
  const openMenuUpward = spaceBelow < u(190) && spaceAbove > u(190);
  const menuMaxWidth = Math.max(160, Math.floor(screenWidth - 8));
  const hasLabelRoom = screenWidth >= 340 && screenWidth - position.barWidth >= 110;
  const atSectionLimit = sections.length >= MAX_SECTIONS_PER_PAGE_V3;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[10000]"
      style={{ fontFamily: "system-ui,sans-serif" }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {hasLabelRoom && position.sectionTop >= position.visibleTop + u(24) ? (
        <div
          className="pointer-events-none absolute"
          style={{ left: position.left, top: position.sectionTop }}
        >
          <span
            className="block whitespace-nowrap rounded-t-md bg-[#2563eb] px-2 py-1 text-xs font-medium leading-4 text-white"
            style={{
              transform: `translateY(-100%) scale(${invScale})`,
              transformOrigin: "bottom left",
            }}
          >
            {label}
          </span>
        </div>
      ) : hasLabelRoom && position.placedBelow ? (
        <div
          className="pointer-events-none absolute"
          style={{ left: position.left, top: position.bottom }}
        >
          <span
            className="block whitespace-nowrap rounded-b-md bg-[#2563eb] px-2 py-1 text-xs font-medium leading-4 text-white"
            style={{
              transform: `scale(${invScale})`,
              transformOrigin: "top left",
            }}
          >
            {label}
          </span>
        </div>
      ) : hasLabelRoom &&
        position.sectionTop >= position.visibleTop - u(6) &&
        position.bottom - position.sectionTop >= u(48) ? (
        <div
          className="pointer-events-none absolute"
          style={{ left: position.left, top: position.sectionTop }}
        >
          <span
            className="block whitespace-nowrap rounded-b-md bg-[#2563eb] px-2 py-1 text-xs font-medium leading-4 text-white"
            style={{
              transform: `scale(${invScale})`,
              transformOrigin: "top left",
            }}
          >
            {label}
          </span>
        </div>
      ) : null}
      <div
        className="absolute flex items-start justify-end"
        style={{
          top: position.top,
          left: position.left,
          right: Math.max(u(4), position.viewportWidth - position.right),
        }}
      >
        <div
          ref={toolbarRef}
          data-v3-canvas-toolbar="true"
          className={`pointer-events-auto relative flex flex-wrap items-center gap-0.5 rounded-xl p-1 ${surface}`}
          style={{
            maxWidth: `${Math.max(120, Math.floor(screenWidth))}px`,
            transform: `scale(${invScale})`,
            transformOrigin: "top right",
          }}
          role="group"
          aria-label={`${label} section actions`}
        >
          <button type="button" className={button} onClick={() => act("content")} title="Edit content" aria-label="Edit content">
            <Icon name="edit" />
            {screenWidth >= 440 ? "Edit" : null}
          </button>
          {!compact ? (
            <>
              {iconButton("layout", "Change layout", "layout")}
              {iconButton("style", "Section style", "style")}
            </>
          ) : null}
          {index >= 0 ? (
            <>
              {!compact ? <span className="mx-1 h-5 w-px bg-neutral-200" aria-hidden="true" /> : null}
              {iconButton("up", "Move up", "up", index === 0)}
              {iconButton("down", "Move down", "down", index === sections.length - 1)}
              {!compact ? iconButton("copy", "Duplicate section", "duplicate") : null}
            </>
          ) : null}
          {index >= 0 || compact ? (
            <button
              type="button"
              className={button}
              aria-label="More section actions"
              title="More actions"
              aria-expanded={menu}
              onClick={() => {
                setMenu((v) => !v);
                setConfirm(false);
              }}
            >
              <Icon name="more" />
            </button>
          ) : null}
          {menu ? (
            <div
              className={`absolute right-0 w-56 rounded-xl p-1 ${surface} ${
                openMenuUpward ? "bottom-full mb-2" : "top-full mt-2"
              }`}
              style={{ maxWidth: `${menuMaxWidth}px` }}
            >
              {confirm ? (
                <div className="space-y-2 p-2 text-xs" role="alertdialog" aria-label="Delete section">
                  <p>Delete this section? You can undo this.</p>
                  <div className="flex gap-2">
                    <button type="button" className="rounded-md bg-red-600 px-3 py-2 text-white" onClick={() => act("delete")}>
                      Delete
                    </button>
                    <button type="button" className={button} onClick={() => setConfirm(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {compact ? (
                    <>
                      <button type="button" className={`${button} w-full justify-start`} onClick={() => act("layout")}>
                        <Icon name="layout" /> Change layout
                      </button>
                      <button type="button" className={`${button} w-full justify-start`} onClick={() => act("style")}>
                        <Icon name="style" /> Section style
                      </button>
                    </>
                  ) : null}
                  {index >= 0 ? (
                    <>
                      {compact ? (
                        <button type="button" className={`${button} w-full justify-start`} onClick={() => act("duplicate")}>
                          <Icon name="copy" /> Duplicate section
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className={`${button} w-full justify-start`}
                        disabled={atSectionLimit}
                        onClick={() => act("add-before")}
                      >
                        <Icon name="plus" /> Add section above
                      </button>
                      <button
                        type="button"
                        className={`${button} w-full justify-start`}
                        disabled={atSectionLimit}
                        onClick={() => act("add-after")}
                      >
                        <Icon name="plus" /> Add section below
                      </button>
                      <button type="button" className={`${button} w-full justify-start text-red-600`} onClick={() => setConfirm(true)}>
                        <Icon name="trash" /> Delete section
                      </button>
                    </>
                  ) : null}
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>
      {index >= 0 ? (
        <div
          className="absolute flex justify-center"
          style={{
            top: Math.min(position.bottom, Math.max(u(20), position.rootBottom - u(19))),
            left: position.left,
            width: position.width,
          }}
        >
          <div
            role="group"
            aria-label="Section reorder and insertion"
            className={`pointer-events-auto flex items-center gap-0.5 rounded-lg p-0.5 ${surface}`}
            style={{
              transform: `translateY(-50%) scale(${invScale})`,
              transformOrigin: "center",
            }}
          >
            <button
              type="button"
              title="Drag to reorder section"
              aria-label="Drag to reorder section; use Move up or Move down for keyboard reordering"
              disabled={sections.length < 2}
              className={`${pillButton} touch-none cursor-grab active:cursor-grabbing`}
              {...reorder.handleProps}
            >
              <Icon name="grip" />
            </button>
            <span className="h-4 w-px bg-neutral-200" aria-hidden="true" />
            <button
              type="button"
              title="Add section below"
              aria-label="Add section below"
              className={pillButton}
              disabled={atSectionLimit}
              onClick={() => act("add-after")}
            >
              <Icon name="plus" />
            </button>
          </div>
        </div>
      ) : null}
      {reorder.line !== null ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bg-[#2563eb]"
          style={{
            top: Math.min(reorder.line, Math.max(0, position.rootBottom - u(3))),
            left: position.left,
            width: position.width,
            height: u(3),
          }}
        />
      ) : null}
    </div>
  );
}
