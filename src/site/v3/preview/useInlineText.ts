import { useEffect, useRef, type RefObject } from "react";
import type { WebsiteDocumentV3 } from "../types";
import { normalizeCanvasScale } from "./canvasScale";
import {
  resolveInlineFieldPath,
  resolveInlineText,
  type InlineTextChange,
  type InlineTextTarget,
} from "./inlineText";

function parseRgba(color: string): [number, number, number, number] | null {
  const m =
    /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+%?))?\s*\)$/i.exec(
      color,
    );
  if (!m) return null;
  const r = Number(m[1]);
  const g = Number(m[2]);
  const b = Number(m[3]);
  let a = 1;
  if (m[4] !== undefined) {
    a = m[4].endsWith("%") ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]);
  }
  if (![r, g, b, a].every(Number.isFinite)) return null;
  return [r, g, b, Math.max(0, Math.min(1, a))];
}

function relativeLuminance(rgb: [number, number, number]): number {
  const linear = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function resolveOverlayBackground(element: HTMLElement, textColor: string): string {
  let cur: HTMLElement | null = element;
  while (cur) {
    const bg = getComputedStyle(cur).backgroundColor;
    const parsed = parseRgba(bg);
    if (parsed && parsed[3] >= 0.85) {
      return `rgb(${Math.round(parsed[0])}, ${Math.round(parsed[1])}, ${Math.round(parsed[2])})`;
    }
    if (cur.hasAttribute("data-v3-website-id")) break;
    cur = cur.parentElement;
  }
  const textRgba = parseRgba(textColor);
  const textLum = textRgba
    ? relativeLuminance([textRgba[0], textRgba[1], textRgba[2]])
    : 0;
  return textLum > 0.5 ? "#141311" : "#ffffff";
}

function getVisibleBounds(scale: number): {
  top: number;
  bottom: number;
  left: number;
  right: number;
} {
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  const frame = window.frameElement;
  const main = frame?.closest("main");
  if (
    main &&
    frame &&
    document.documentElement.scrollHeight <= window.innerHeight + 2
  ) {
    const mainRect = main.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    return {
      top: Math.max(0, (mainRect.top - frameRect.top) / scale),
      bottom: Math.min(vh, (mainRect.bottom - frameRect.top) / scale),
      left: 0,
      right: vw,
    };
  }
  return { top: 0, bottom: vh, left: 0, right: vw };
}

function isEditableVisibleScalar(
  element: HTMLElement,
  target: InlineTextTarget,
): boolean {
  if (element.childElementCount > 0) return false;
  if (element.parentElement?.closest("[data-v3-field]")) return false;
  const visibleText = element.textContent ?? "";
  if (visibleText === target.value) return true;
  if (
    target.field === "items" &&
    target.itemField === "quote" &&
    visibleText === `“${target.value}”`
  ) {
    return true;
  }
  return false;
}

export function useInlineText(
  root: RefObject<HTMLDivElement | null>,
  doc: WebsiteDocumentV3 | null,
  pageId: string,
  enabled: boolean,
  canvasScale: number,
  onChange: (change: InlineTextChange) => void,
) {
  const latest = useRef({ doc, pageId, enabled, canvasScale, onChange });
  const activeCheckRef = useRef<(() => void) | null>(null);
  const repositionRef = useRef<(() => void) | null>(null);
  const hasDoc = Boolean(doc);

  useEffect(() => {
    latest.current = { doc, pageId, enabled, canvasScale, onChange };
    activeCheckRef.current?.();
    repositionRef.current?.();
  });

  useEffect(() => {
    const host = root.current;
    if (!enabled || !host || !hasDoc) return;

    let close: ((save: boolean) => void) | null = null;

    const start = (event: MouseEvent) => {
      if (close || !(event.target instanceof Element)) return;
      const element = event.target.closest<HTMLElement>("[data-v3-field]");
      if (
        !element ||
        !host.contains(element) ||
        element.closest("a,button,input,textarea,select,[contenteditable=true]") ||
        element.querySelector("a,button,input,textarea,select,img,svg")
      ) {
        return;
      }

      const section =
        element.closest("[data-v3-section-id]") ??
        element.closest("[data-v3-section-wrapper]");
      const sectionId =
        section?.getAttribute("data-v3-section-id") ??
        section?.getAttribute("data-v3-section-wrapper");
      const current = latest.current;
      if (!sectionId || !current.doc || !current.enabled) return;

      const target = resolveInlineFieldPath(
        current.doc,
        current.pageId,
        sectionId,
        element.getAttribute("data-v3-field") ?? "",
      );
      if (!target || !isEditableVisibleScalar(element, target)) return;

      event.preventDefault();
      event.stopPropagation();

      const startDesignWidth =
        document.documentElement.clientWidth || window.innerWidth;
      const css = getComputedStyle(element);
      const bg = resolveOverlayBackground(element, css.color);
      const input = document.createElement(target.multiline ? "textarea" : "input");
      if (input instanceof HTMLInputElement) input.type = "text";
      input.value = target.value;
      input.maxLength = target.maxLength;
      input.setAttribute("aria-label", "Edit website text");
      input.setAttribute("data-v3-inline-editor", "true");
      Object.assign(input.style, {
        position: "fixed",
        zIndex: "2147483000",
        boxSizing: "border-box",
        margin: "0",
        padding: "0",
        border: "0",
        borderRadius: "2px",
        outline: "2px solid #2563eb",
        background: bg,
        color: css.color,
        caretColor: css.color,
        font: css.font,
        letterSpacing: css.letterSpacing,
        textAlign: css.textAlign,
        lineHeight: css.lineHeight,
        textTransform: css.textTransform,
        resize: "none",
        overflow: target.multiline ? "hidden" : "visible",
        minWidth: "0",
        maxWidth: "none",
        boxShadow: "0 2px 12px #0002",
      });

      const isMac =
        typeof navigator !== "undefined" &&
        /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
      const hint = document.createElement("div");
      hint.setAttribute("aria-hidden", "true");
      hint.setAttribute("data-v3-inline-hint", "true");
      hint.textContent = target.multiline
        ? `${isMac ? "⌘" : "Ctrl+"}Enter to save · Esc to cancel`
        : "Enter to save · Esc to cancel";
      Object.assign(hint.style, {
        position: "fixed",
        zIndex: "2147483001",
        pointerEvents: "none",
        fontFamily: "system-ui, sans-serif",
        fontSize: "11px",
        fontWeight: "500",
        lineHeight: "1.3",
        whiteSpace: "nowrap",
        padding: "3px 8px",
        borderRadius: "6px",
        background: "#171717",
        color: "#ffffff",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.18)",
        transformOrigin: "top left",
      });

      const position = () => {
        if (!element.isConnected) {
          close?.(false);
          return;
        }
        const curWidth =
          document.documentElement.clientWidth || window.innerWidth;
        if (Math.abs(curWidth - startDesignWidth) > 2) {
          close?.(false);
          return;
        }

        const scale = normalizeCanvasScale(latest.current.canvasScale);
        const invScale = 1 / scale;
        const vis = getVisibleBounds(scale);
        const rect = element.getBoundingClientRect();
        const width = Math.max(24, rect.width);

        Object.assign(input.style, {
          left: `${rect.left}px`,
          top: `${rect.top}px`,
          width: `${width}px`,
        });

        if (target.multiline && input instanceof HTMLTextAreaElement) {
          input.style.height = "auto";
          const maxHeight = Math.max(
            Math.max(24, rect.height),
            vis.bottom - rect.top - 32 * invScale,
          );
          const nextHeight = Math.min(
            Math.max(rect.height, input.scrollHeight, 24),
            maxHeight,
          );
          input.style.height = `${nextHeight}px`;
          input.style.overflowY =
            input.scrollHeight > maxHeight + 1 ? "auto" : "hidden";
        } else {
          input.style.height = `${Math.max(24, rect.height)}px`;
        }

        hint.style.transform = `scale(${invScale})`;
        const inputRect = input.getBoundingClientRect();
        const hintRect = hint.getBoundingClientRect();
        const gap = 4 * invScale;
        const pad = 4 * invScale;
        const hintW = hintRect.width || 180 * invScale;
        const hintH = hintRect.height || 22 * invScale;

        let hintTop = inputRect.bottom + gap;
        if (hintTop + hintH > vis.bottom - pad) {
          const above = inputRect.top - hintH - gap;
          hintTop =
            above >= vis.top + pad
              ? above
              : Math.max(vis.top + pad, vis.bottom - hintH - pad);
        }
        const hintLeft = Math.min(
          Math.max(vis.left + pad, inputRect.left),
          Math.max(vis.left + pad, vis.right - hintW - pad),
        );

        hint.style.left = `${hintLeft}px`;
        hint.style.top = `${hintTop}px`;
      };

      let finished = false;
      let composing = false;
      const observer = new ResizeObserver(position);
      const mutation = new MutationObserver(() => activeCheckRef.current?.());

      const finish = (save: boolean) => {
        if (finished) return;
        finished = true;
        const rawValue = input.value;
        const value = rawValue.replace(/\r\n?/g, "\n");
        close = null;
        activeCheckRef.current = null;
        repositionRef.current = null;
        observer.disconnect();
        mutation.disconnect();
        window.removeEventListener("scroll", position, true);
        window.removeEventListener("resize", position);
        input.remove();
        hint.remove();
        const now = latest.current;
        if (
          save &&
          now.enabled &&
          now.pageId === target.pageId &&
          value !== target.value &&
          value.length <= target.maxLength &&
          (target.multiline || !/\n/.test(value))
        ) {
          const {
            pageId: pId,
            sectionId: sId,
            field,
            itemId,
            itemField,
            variant,
          } = target;
          now.onChange({
            pageId: pId,
            sectionId: sId,
            field,
            itemId,
            itemField,
            variant,
            previous: target.value,
            value,
          });
        }
      };

      close = finish;
      repositionRef.current = position;
      activeCheckRef.current = () => {
        const now = latest.current;
        const next = now.doc && resolveInlineText(now.doc, target);
        if (
          !now.enabled ||
          now.pageId !== target.pageId ||
          !next ||
          next.variant !== target.variant ||
          next.value !== target.value ||
          !element.isConnected
        ) {
          finish(false);
        }
      };

      input.addEventListener("compositionstart", () => {
        composing = true;
      });
      input.addEventListener("compositionend", () => {
        composing = false;
        position();
      });
      input.addEventListener("input", position);
      input.addEventListener("keydown", (e) => {
        if (!(e instanceof KeyboardEvent)) return;
        e.stopPropagation();
        if (e.isComposing || composing) return;
        if (e.key === "Escape") {
          e.preventDefault();
          finish(false);
        } else if (
          e.key === "Enter" &&
          (!target.multiline || e.ctrlKey || e.metaKey)
        ) {
          e.preventDefault();
          finish(true);
        }
      });
      input.addEventListener("blur", () => finish(true));

      document.body.append(input, hint);
      position();
      observer.observe(element);
      observer.observe(hint);
      mutation.observe(host, {
        childList: true,
        subtree: true,
        characterData: true,
      });
      window.addEventListener("scroll", position, true);
      window.addEventListener("resize", position);
      input.focus({ preventScroll: true });
      input.select();
    };

    host.addEventListener("dblclick", start, true);
    return () => {
      close?.(false);
      host.removeEventListener("dblclick", start, true);
    };
  }, [root, enabled, pageId, hasDoc]);
}
