import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { WebsiteDocumentV3 } from "../types";
import { normalizeCanvasScale } from "./canvasScale";
import { contextualAnchor, getVisibleBounds } from "./contextualGeometry";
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

function isEditableVisibleScalar(
  element: HTMLElement,
  target: InlineTextTarget,
): boolean {
  if (element.childElementCount > 0) return false;
  const ancestorField = element.parentElement?.closest<HTMLElement>("[data-v3-field]");
  if (ancestorField) {
    const ancestorPath = ancestorField.getAttribute("data-v3-field") ?? "";
    const isLinkWrapper =
      ancestorField.tagName === "A" || /(?:^|\.)link$|Link$/.test(ancestorPath);
    if (!isLinkWrapper) return false;
  }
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

export function resolveEditableTextElement(
  element: HTMLElement | null,
  host: HTMLElement | null,
  doc: WebsiteDocumentV3 | null,
  pageId: string,
): InlineTextTarget | null {
  if (!element || !host || !doc || !host.contains(element)) return null;
  const fieldPath = element.getAttribute("data-v3-field") ?? "";
  const insideAnchor = element.closest("a");
  if (
    element.closest("button,[data-button-slot],input,textarea,select,[contenteditable=true]") ||
    element.querySelector("a,button,input,textarea,select,img,svg") ||
    (insideAnchor && insideAnchor === element)
  ) {
    return null;
  }
  const section =
    element.closest("[data-v3-section-id]") ??
    element.closest("[data-v3-section-wrapper]");
  const sectionId =
    section?.getAttribute("data-v3-section-id") ??
    section?.getAttribute("data-v3-section-wrapper");
  if (!sectionId) return null;

  const target = resolveInlineFieldPath(doc, pageId, sectionId, fieldPath);
  if (!target || !isEditableVisibleScalar(element, target)) return null;
  return target;
}

export function useInlineText(
  root: RefObject<HTMLDivElement | null>,
  doc: WebsiteDocumentV3 | null,
  pageId: string,
  enabled: boolean,
  canvasScale: number,
  onChange: (change: InlineTextChange) => void,
  onRejected?: (reason: string) => void,
): {
  isEditing: boolean;
  startElement: (element: HTMLElement) => boolean;
} {
  const latest = useRef({ doc, pageId, enabled, canvasScale, onChange, onRejected });
  const activeCheckRef = useRef<(() => void) | null>(null);
  const repositionRef = useRef<(() => void) | null>(null);
  const startElementRef = useRef<(element: HTMLElement) => boolean>(() => false);
  const closeRef = useRef<((save: boolean) => void) | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const hasDoc = Boolean(doc);

  useEffect(() => {
    latest.current = { doc, pageId, enabled, canvasScale, onChange, onRejected };
    activeCheckRef.current?.();
    repositionRef.current?.();
  });

  useEffect(() => {
    const host = root.current;
    if (!enabled || !host || !hasDoc) {
      closeRef.current?.(false);
      startElementRef.current = () => false;
      return;
    }

    const startElement = (element: HTMLElement): boolean => {
      if (closeRef.current) return false;
      const current = latest.current;
      if (!current.enabled || !current.doc) return false;

      const target = resolveEditableTextElement(
        element,
        host,
        current.doc,
        current.pageId,
      );
      if (!target) return false;

      const startDesignWidth =
        document.documentElement.clientWidth || window.innerWidth;
      const css = getComputedStyle(element);
      const bg = resolveOverlayBackground(element, css.color);
      const input = document.createElement(target.multiline ? "textarea" : "input");
      if (input instanceof HTMLInputElement) input.type = "text";
      input.value = target.value;
      input.maxLength = target.maxLength;
      const shortcutDesc = target.multiline
        ? "Press Ctrl+Enter or Cmd+Enter to save, Escape to cancel."
        : "Press Enter to save, Escape to cancel.";
      const actionDesc = target.globalField
        ? "Edit business information — updates across website."
        : "Edit website text.";
      input.setAttribute("aria-label", `${actionDesc} ${shortcutDesc}`);
      input.title = target.globalField
        ? "Edit business information — updates across website"
        : shortcutDesc;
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
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.07)",
      });

      const position = () => {
        if (!element.isConnected) {
          closeRef.current?.(false);
          return;
        }
        const curWidth =
          document.documentElement.clientWidth || window.innerWidth;
        if (Math.abs(curWidth - startDesignWidth) > 2) {
          closeRef.current?.(false);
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
            vis.bottom - rect.top - 8 * invScale,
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
        closeRef.current = null;
        activeCheckRef.current = null;
        repositionRef.current = null;
        observer.disconnect();
        mutation.disconnect();
        window.removeEventListener("scroll", position, true);
        window.removeEventListener("resize", position);
        input.remove();
        setIsEditing(false);
        const now = latest.current;
        if (save && now.enabled && now.pageId === target.pageId && value !== target.value) {
          if (value.length > target.maxLength) {
            now.onRejected?.(
              `Keep this field within ${target.maxLength.toLocaleString()} characters.`,
            );
            return;
          }
          if (!target.multiline && /\n/.test(value)) {
            now.onRejected?.("This field must stay on a single line.");
            return;
          }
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

      closeRef.current = finish;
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

      document.body.append(input);
      setIsEditing(true);
      position();
      observer.observe(element);
      mutation.observe(host, {
        childList: true,
        subtree: true,
        characterData: true,
      });
      window.addEventListener("scroll", position, true);
      window.addEventListener("resize", position);
      input.focus({ preventScroll: true });
      input.select();
      return true;
    };

    startElementRef.current = startElement;

    const onDoubleClick = (event: MouseEvent) => {
      if (closeRef.current || !(event.target instanceof Element)) return;
      const element = event.target.closest<HTMLElement>("[data-v3-field]");
      if (!element) return;
      if (startElement(element)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    host.addEventListener("dblclick", onDoubleClick, true);
    return () => {
      closeRef.current?.(false);
      startElementRef.current = () => false;
      host.removeEventListener("dblclick", onDoubleClick, true);
    };
  }, [root, enabled, pageId, hasDoc]);

  const startElement = useCallback((element: HTMLElement) => {
    return startElementRef.current(element);
  }, []);

  return { isEditing: enabled && hasDoc && isEditing, startElement };
}

export function useContextualAnchor(
  element: HTMLElement | null,
  enabled: boolean,
  canvasScale: number,
  width: number,
  height: number,
  depsKey: string,
): { left: number; top: number; scrollX: number; scrollY: number } | null {
  const [coords, setCoords] = useState<{
    scopeKey: string;
    left: number;
    top: number;
    scrollX: number;
    scrollY: number;
  } | null>(null);
  const scopeKey = `${depsKey}:${canvasScale}:${width}:${height}`;

  useEffect(() => {
    if (!enabled || !element || !element.isConnected) {
      return;
    }

    let raf = 0;
    const scale = normalizeCanvasScale(canvasScale);

    const update = () => {
      if (!element.isConnected) {
        setCoords(null);
        return;
      }
      const rect = element.getBoundingClientRect();
      const visible = getVisibleBounds(scale);
      const toolbarEl = document.querySelector<HTMLElement>('[data-v3-canvas-toolbar="true"]');
      const avoidRect = toolbarEl ? toolbarEl.getBoundingClientRect() : null;
      const anchor = contextualAnchor(rect, visible, scale, width, height, {
        align: "right",
        gap: 4,
        pad: 4,
        avoidRect,
      });
      if (!anchor) {
        setCoords(null);
        return;
      }
      const next = {
        scopeKey,
        left: anchor.left,
        top: anchor.top,
        scrollX: visible.scrollX,
        scrollY: visible.scrollY,
      };
      setCoords((prev) =>
        prev &&
        prev.scopeKey === next.scopeKey &&
        Math.abs(prev.left - next.left) < 0.25 &&
        Math.abs(prev.top - next.top) < 0.25 &&
        Math.abs(prev.scrollX - next.scrollX) < 0.25 &&
        Math.abs(prev.scrollY - next.scrollY) < 0.25
          ? prev
          : next,
      );
    };

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    raf = requestAnimationFrame(update);
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    observer.observe(document.body);
    const toolbarEl = document.querySelector<HTMLElement>('[data-v3-canvas-toolbar="true"]');
    if (toolbarEl) observer.observe(toolbarEl);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [element, enabled, canvasScale, width, height, scopeKey]);

  return enabled && element && coords?.scopeKey === scopeKey ? coords : null;
}
