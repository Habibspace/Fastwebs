import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { defaultV3Registry } from "../starterSchemas";
import type { WebsiteDocumentV3 } from "../types";
import type { CanvasAction } from "./canvasActions";

export type { CanvasAction };

type Glyph = "edit" | "layout" | "style" | "up" | "down" | "copy" | "more" | "plus" | "trash";

const paths: Record<Glyph, ReactNode> = {
  edit: <><path d="m15 5 4 4M4 20l4-1L20 7l-4-4L4 15z" /></>,
  layout: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M10 9v11" /></>,
  style: <><circle cx="12" cy="12" r="9" /><path d="M12 3v18M5 6l14 12" /></>,
  up: <path d="M12 19V5m-6 6 6-6 6 6" />,
  down: <path d="M12 5v14m-6-6 6 6 6-6" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></>,
};

function Icon({ name }: { name: Glyph }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

const button =
  "inline-flex h-9 min-w-[36px] shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-30 disabled:cursor-not-allowed";
const surface =
  "border border-solid border-neutral-200 bg-white text-neutral-900 shadow-[0_4px_18px_rgba(0,0,0,0.12)]";

export function V3CanvasToolbar({
  doc,
  pageId,
  sectionId,
  onAction,
}: {
  doc: WebsiteDocumentV3;
  pageId: string;
  sectionId: string;
  onAction: (action: CanvasAction) => void;
}) {
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    right: number;
    bottom: number;
    width: number;
    viewportWidth: number;
    rootBottom: number;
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

  useLayoutEffect(() => {
    let raf = 0;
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
      if (!r || r.width < 20 || r.height <= 0) {
        setPosition(null);
        return;
      }
      const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
      const rootRect = document.querySelector<HTMLElement>("[data-v3-website-id]")?.getBoundingClientRect();
      const rootBottom = rootRect
        ? rootRect.bottom + window.scrollY
        : document.documentElement.scrollHeight;
      const left = Math.max(4, r.left + window.scrollX);
      const right = Math.min(viewportWidth - 4, r.right + window.scrollX);
      const y = r.top + window.scrollY;
      const bottom = Math.min(r.bottom + window.scrollY, rootBottom);
      const top = Math.min(
        Math.max(window.scrollY + 4, y - 46),
        Math.max(4, rootBottom - 44),
      );
      const next = {
        top,
        left,
        right,
        bottom,
        width: Math.max(0, right - left),
        viewportWidth,
        rootBottom,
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
    observer.observe(document.body);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [doc, pageId, sectionId]);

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

  if (!section || !position || position.width < 20) return null;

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
  const openMenuUpward = position.rootBottom - position.top < 190 && position.top > 190;
  const addTop = Math.min(Math.max(4, position.bottom - 34), Math.max(4, position.rootBottom - 36));

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[10000]"
      style={{ fontFamily: "system-ui,sans-serif" }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="absolute flex items-start justify-end"
        style={{
          top: position.top,
          left: position.left,
          right: Math.max(4, position.viewportWidth - position.right),
        }}
      >
        {position.width >= 620 ? (
          <span className="mr-auto mt-2 rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-700 shadow-sm">
            {label}
          </span>
        ) : null}
        <div
          ref={toolbarRef}
          className={`pointer-events-auto relative flex max-w-full flex-wrap items-center gap-0.5 rounded-xl p-1 ${surface}`}
          role="group"
          aria-label={`${label} section actions`}
        >
          <button type="button" className={button} onClick={() => act("content")} title="Edit content" aria-label="Edit content">
            <Icon name="edit" />
            {position.width >= 440 ? "Edit" : null}
          </button>
          {iconButton("layout", "Change layout", "layout")}
          {iconButton("style", "Section style", "style")}
          {index >= 0 ? (
            <>
              <span className="mx-1 h-5 w-px bg-neutral-200" aria-hidden="true" />
              {iconButton("up", "Move up", "up", index === 0)}
              {iconButton("down", "Move down", "down", index === sections.length - 1)}
              {iconButton("copy", "Duplicate section", "duplicate")}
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
            </>
          ) : null}
          {menu ? (
            <div
              className={`absolute right-0 w-56 max-w-[85vw] rounded-xl p-1 ${surface} ${
                openMenuUpward ? "bottom-full mb-2" : "top-full mt-2"
              }`}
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
                  <button type="button" className={`${button} w-full justify-start`} onClick={() => act("add-before")}>
                    <Icon name="plus" /> Add section above
                  </button>
                  <button type="button" className={`${button} w-full justify-start`} onClick={() => act("add-after")}>
                    <Icon name="plus" /> Add section below
                  </button>
                  <button type="button" className={`${button} w-full justify-start text-red-600`} onClick={() => setConfirm(true)}>
                    <Icon name="trash" /> Delete section
                  </button>
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>
      {index >= 0 ? (
        <div
          className="absolute flex justify-center"
          style={{ top: addTop, left: position.left, width: position.width }}
        >
          <button
            type="button"
            className={`pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${surface} hover:bg-neutral-100`}
            onClick={() => act("add-after")}
          >
            <Icon name="plus" /> Add section
          </button>
        </div>
      ) : null}
    </div>
  );
}
