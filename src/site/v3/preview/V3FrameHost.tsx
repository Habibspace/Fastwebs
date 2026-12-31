// Shared isolated iframe host for rendering WebsiteDocumentV3 inside the customer editor
// (/v3-frame) and dev preview workbenches (/__v3-preview/frame).
// Receives the active WebsiteDocumentV3 and selection state via same-origin postMessage,
// reports measured content height, and relays page switches / section selections back to parent.

import { preferredScrollBehavior } from "../../scrollBehavior";
import { useEffect, useRef, useState, type RefObject } from "react";
import { resolveEffectivePageChrome } from "../blueprint";
import { parseWebsiteDocumentV3 } from "../validate";
import type { WebsiteDocumentV3 } from "../types";
import { V3WebsiteRenderer } from "../V3WebsiteRenderer";
import { resolveButtonTarget } from "./buttonVariations";
import { measureContentFit } from "./contentFit";
import { canvasUnits, normalizeCanvasScale } from "./canvasScale";
import { findVisibleFieldElement } from "./contextualGeometry";
import { parseDecorationFieldKey } from "./decorationControls";
import { globalTextField } from "./globalText";
import {
  resolveEditableTextElement,
  useContextualAnchor,
  useInlineText,
} from "./useInlineText";
import { V3ButtonToolbar } from "./V3ButtonToolbar";
import { V3CanvasToolbar } from "./V3CanvasToolbar";
import { V3DecorationToolbar } from "./V3DecorationToolbar";
import { V3MediaToolbar } from "./V3MediaToolbar";
import {
  createPreviewReceiverId,
  nextReportedPreviewHeight,
  resolveIncomingPageId,
} from "./previewStateSync";

function resolveInitialAutoHeight(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("studio") === "1" || params.get("autoHeight") === "1";
}

function resolveInitialPageId(initialDoc: WebsiteDocumentV3 | null): string {
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("page");
    if (param) return param;
  }
  return initialDoc?.homePageId ?? "page-home";
}

function V3TextPencilTrigger({
  rootMeasureRef,
  doc,
  pageId,
  sectionId,
  fieldKey,
  canvasScale,
  enabled,
  onStartEdit,
}: {
  rootMeasureRef: RefObject<HTMLDivElement | null>;
  doc: WebsiteDocumentV3;
  pageId: string;
  sectionId: string;
  fieldKey: string;
  canvasScale: number;
  enabled: boolean;
  onStartEdit: (element: HTMLElement) => boolean;
}) {
  const scopeKey = `${pageId}:${sectionId}:${fieldKey}`;
  const [resolved, setResolved] = useState<{
    scopeKey: string;
    el: HTMLElement | null;
  } | null>(null);
  const scale = normalizeCanvasScale(canvasScale);
  const invScale = 1 / scale;

  useEffect(() => {
    if (!enabled) return;
    const resolveEl = () => {
      const candidate = findVisibleFieldElement(sectionId, fieldKey);
      const editable = resolveEditableTextElement(
        candidate,
        rootMeasureRef.current,
        doc,
        pageId,
      );
      setResolved({ scopeKey, el: editable ? candidate : null });
    };
    const raf = requestAnimationFrame(resolveEl);
    return () => cancelAnimationFrame(raf);
  }, [enabled, doc, pageId, sectionId, fieldKey, scopeKey, rootMeasureRef]);

  const targetEl = enabled && resolved?.scopeKey === scopeKey ? resolved.el : null;

  const anchor = useContextualAnchor(
    targetEl,
    enabled && Boolean(targetEl),
    scale,
    26,
    26,
    scopeKey,
  );

  if (!enabled || !targetEl || !anchor) return null;

  const isGlobal = globalTextField(fieldKey) !== null;
  const editLabel = isGlobal
    ? "Edit business information — updates across website"
    : "Edit text";

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[10001]"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        data-v3-inline-pencil="true"
        aria-label={editLabel}
        title={editLabel}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onStartEdit(targetEl)}
        className="pointer-events-auto absolute flex h-[26px] w-[26px] items-center justify-center rounded-md bg-[#2563eb] text-white shadow-[0_2px_10px_rgba(0,0,0,0.18)] transition-colors hover:bg-[#1d4ed8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
        style={{
          left: anchor.left + anchor.scrollX,
          top: anchor.top + anchor.scrollY,
          transform: `scale(${invScale})`,
          transformOrigin: "top left",
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m15 5 4 4M4 20l4-1L20 7l-4-4L4 15z" />
        </svg>
      </button>
    </div>
  );
}

export interface V3FrameHostProps {
  initialDoc?: WebsiteDocumentV3 | null;
}

export function V3FrameHost({ initialDoc = null }: V3FrameHostProps) {
  const [receiverId] = useState<string>(createPreviewReceiverId);
  const [autoHeight, setAutoHeight] = useState<boolean>(() => resolveInitialAutoHeight());
  const [doc, setDoc] = useState<WebsiteDocumentV3 | null>(initialDoc);
  const [pageId, setPageId] = useState<string>(() => resolveInitialPageId(initialDoc));
  const [selectable, setSelectable] = useState(false);
  const [canvasScale, setCanvasScale] = useState(1);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [selectedButtonSlotId, setSelectedButtonSlotId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingSectionId, setPendingSectionId] = useState<string | null>(null);
  const rootMeasureRef = useRef<HTMLDivElement | null>(null);
  const latestPagesRef = useRef(doc?.pages ?? []);
  const latestPageIdRef = useRef(pageId);
  const latestHomePageIdRef = useRef(doc?.homePageId ?? null);
  const lastReportedHeightRef = useRef<number | null>(null);
  useEffect(() => {
    latestPagesRef.current = doc?.pages ?? [];
    latestPageIdRef.current = pageId;
    latestHomePageIdRef.current = doc?.homePageId ?? null;
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    const syncDragging = () => setIsDragging(document.body.dataset.v3Dragging === "true");
    syncDragging();
    const observer = new MutationObserver(syncDragging);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-v3-dragging"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (window.parent && window.parent !== window && event.source !== window.parent) return;

      const payload = event.data as {
        type?: string;
        doc?: unknown;
        pageId?: string;
        autoHeight?: boolean;
        selectable?: boolean;
        canvasScale?: unknown;
        selectedSectionId?: string | null;
        selectedFieldKey?: string | null;
        selectedButtonSlotId?: string | null;
      } | null;
      if (!payload || payload.type !== "v3-preview:state") return;

      let docUpdated = false;
      let nextPages = latestPagesRef.current;
      let fallbackHomePageId = latestHomePageIdRef.current;
      if (payload.doc !== undefined) {
        const parsed = parseWebsiteDocumentV3(payload.doc);
        if (!parsed.ok) return;
        setDoc(parsed.doc);
        nextPages = parsed.doc.pages;
        fallbackHomePageId = parsed.doc.homePageId;
        latestPagesRef.current = parsed.doc.pages;
        latestHomePageIdRef.current = parsed.doc.homePageId;
        docUpdated = true;
      }
      const nextPageId = resolveIncomingPageId({
        incomingPageId: payload.pageId,
        currentPageId: latestPageIdRef.current,
        pages: nextPages,
        fallbackHomePageId,
        docUpdated,
      });
      if (nextPageId && nextPageId !== latestPageIdRef.current) {
        latestPageIdRef.current = nextPageId;
        setPageId(nextPageId);
      }
      if (typeof payload.autoHeight === "boolean") {
        setAutoHeight(payload.autoHeight);
      }
      if (typeof payload.selectable === "boolean") {
        setSelectable(payload.selectable);
      }
      if ("canvasScale" in payload) {
        setCanvasScale(normalizeCanvasScale(payload.canvasScale));
      }
      if ("selectedSectionId" in payload) {
        setSelectedSectionId(
          typeof payload.selectedSectionId === "string" ? payload.selectedSectionId : null,
        );
      }
      if ("selectedFieldKey" in payload) {
        setSelectedFieldKey(
          typeof payload.selectedFieldKey === "string" ? payload.selectedFieldKey : null,
        );
      }
      if ("selectedButtonSlotId" in payload) {
        setSelectedButtonSlotId(
          typeof payload.selectedButtonSlotId === "string" ? payload.selectedButtonSlotId : null,
        );
      }
    };

    lastReportedHeightRef.current = null;
    window.addEventListener("message", onMessage);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        { type: "v3-preview:ready", receiverId },
        window.location.origin,
      );
    }
    return () => window.removeEventListener("message", onMessage);
  }, [receiverId]);

  const embedded = typeof window !== "undefined" && window.parent !== window;
  const editorMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("editor") === "1";
  const showEditorOverlays = selectable && embedded && editorMode;
  const headerVisible = Boolean(
    doc && resolveEffectivePageChrome(doc, pageId).header !== "hidden",
  );
  const headerSelected = Boolean(
    doc && showEditorOverlays && headerVisible && selectedSectionId === doc.chrome.header.id,
  );
  const topGutter = headerSelected ? canvasUnits(50, canvasScale) : 0;

  // Fixed-height phone frames do not send height reports. Acknowledge the first
  // committed document separately from the initial request for editor state.
  const phoneRendered = embedded && editorMode && !autoHeight && Boolean(doc);
  useEffect(() => {
    if (phoneRendered) {
      window.parent.postMessage({ type: "v3-preview:rendered" }, window.location.origin);
    }
  }, [phoneRendered]);

  useEffect(() => {
    if (!doc || !autoHeight || typeof window === "undefined") {
      lastReportedHeightRef.current = null;
      return;
    }
    if (!window.parent || window.parent === window) return;

    const reportHeight = () => {
      const measured = rootMeasureRef.current?.getBoundingClientRect().height ?? 0;
      const nextHeight = nextReportedPreviewHeight(measured, lastReportedHeightRef.current);
      if (nextHeight === null) return;
      lastReportedHeightRef.current = nextHeight;
      window.parent.postMessage({ type: "v3-preview:height", height: nextHeight }, window.location.origin);
    };

    reportHeight();
    const rafId = requestAnimationFrame(reportHeight);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && rootMeasureRef.current) {
      observer = new ResizeObserver(reportHeight);
      observer.observe(rootMeasureRef.current);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [autoHeight, doc, pageId, topGutter]);

  // One debounced read-only measurement per current editor page; unlike
  // visitor rendering, this reports user-copy layout issues to the editor.
  useEffect(() => {
    if (!doc || !embedded || !editorMode || !rootMeasureRef.current) return;
    const root = rootMeasureRef.current;
    let active = true;
    let timer = 0;
    let last = "";
    const measure = () => {
      if (!active) return;
      const issues = measureContentFit(root);
      const key = JSON.stringify(issues);
      if (key === last) return;
      last = key;
      window.parent.postMessage({ type: "v3-preview:content-fit", pageId, issues }, window.location.origin);
    };
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 240);
    };
    schedule();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    observer?.observe(root);
    window.addEventListener("resize", schedule);
    root.addEventListener("load", schedule, true);
    document.fonts?.addEventListener("loadingdone", schedule);
    return () => {
      active = false;
      window.clearTimeout(timer);
      observer?.disconnect();
      window.removeEventListener("resize", schedule);
      root.removeEventListener("load", schedule, true);
      document.fonts?.removeEventListener("loadingdone", schedule);
    };
  }, [doc, embedded, editorMode, pageId]);

  useEffect(() => {
    if (!pendingSectionId) return;
    const id = requestAnimationFrame(() => {
      const target = document.getElementById(pendingSectionId);
      if (target) {
        target.scrollIntoView({ behavior: preferredScrollBehavior(), block: "start" });
      }
      setPendingSectionId(null);
    });
    return () => cancelAnimationFrame(id);
  }, [pageId, pendingSectionId]);

  const handleNavigatePage = (nextPageId: string, sectionId?: string) => {
    latestPageIdRef.current = nextPageId;
    setPageId(nextPageId);
    if (sectionId) {
      setPendingSectionId(sectionId);
    }
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        { type: "v3-preview:page-changed", pageId: nextPageId },
        window.location.origin,
      );
    }
  };

  const handleSelectSection = selectable
    ? (sectionId: string, fieldKey: string | null, buttonSlotId?: string | null) => {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(
            {
              type: "v3-preview:select",
              sectionId,
              fieldKey,
              buttonSlotId: buttonSlotId ?? null,
            },
            window.location.origin,
          );
        }
      }
    : undefined;

  const { isEditing, startElement } = useInlineText(
    rootMeasureRef,
    doc,
    pageId,
    showEditorOverlays,
    canvasScale,
    (change) => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: "v3-preview:inline-text", ...change },
          window.location.origin,
        );
      }
    },
    (reason) => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: "v3-preview:inline-text-rejected", pageId, reason },
          window.location.origin,
        );
      }
    },
  );

  useEffect(() => {
    if (!showEditorOverlays || !selectedSectionId) return;
    const postDeselect = () => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: "v3-preview:select", sectionId: null, fieldKey: null, buttonSlotId: null },
          window.location.origin,
        );
      }
    };
    const onDocumentClick = (e: MouseEvent) => {
      if (isEditing || e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest?.(
          "[data-v3-section-wrapper], [data-v3-canvas-toolbar], [data-v3-media-toolbar], [data-v3-button-toolbar], [data-v3-decoration-toolbar], [data-v3-inline-pencil], [data-v3-inline-editor], [data-v3-role='mobile-action-bar']",
        )
      ) {
        return;
      }
      postDeselect();
    };
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || isEditing) return;
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          active.isContentEditable ||
          Boolean(active.closest?.("[data-v3-inline-editor], [role='alertdialog'], [role='dialog']")))
      ) {
        return;
      }
      postDeselect();
    };
    document.addEventListener("click", onDocumentClick);
    window.addEventListener("keydown", onWindowKeyDown);
    return () => {
      document.removeEventListener("click", onDocumentClick);
      window.removeEventListener("keydown", onWindowKeyDown);
    };
  }, [showEditorOverlays, selectedSectionId, isEditing]);

  if (!doc) {
    return (
      <div
        ref={rootMeasureRef}
        className="flex min-h-[400px] items-center justify-center bg-surface-page text-xs text-text-muted"
      />
    );
  }

  const activeButtonTarget =
    showEditorOverlays && selectedSectionId && selectedButtonSlotId
      ? resolveButtonTarget(doc, {
          pageId,
          sectionId: selectedSectionId,
          slotId: selectedButtonSlotId,
        })
      : null;
  const hasVisibleButton = Boolean(
    activeButtonTarget && activeButtonTarget.label.trim().length > 0,
  );
  const selectedDecorationKey = parseDecorationFieldKey(selectedFieldKey);

  return (
    <>
      <div
        ref={rootMeasureRef}
        style={topGutter > 0 ? { paddingTop: topGutter } : undefined}
        className={topGutter > 0 ? "bg-[#f5f5f4]" : undefined}
      >
        <V3WebsiteRenderer
          doc={doc}
          pageId={pageId}
          interactive={!selectable}
          autoHeight={autoHeight}
          onNavigatePage={handleNavigatePage}
          selectable={selectable}
          selectedSectionId={selectedSectionId}
          selectedFieldKey={selectedFieldKey}
          selectedButtonSlotId={selectedButtonSlotId}
          onSelectSection={handleSelectSection}
        />
      </div>
      {showEditorOverlays && selectedSectionId && (
        <V3CanvasToolbar
          key={`${pageId}:${selectedSectionId}`}
          doc={doc}
          pageId={pageId}
          sectionId={selectedSectionId}
          canvasScale={canvasScale}
          onAction={(action) =>
            window.parent.postMessage(
              { type: "v3-preview:section-action", pageId, sectionId: selectedSectionId, action },
              window.location.origin,
            )
          }
          onReorder={(index) =>
            window.parent.postMessage(
              { type: "v3-preview:section-reorder", pageId, sectionId: selectedSectionId, index },
              window.location.origin,
            )
          }
        />
      )}
      {showEditorOverlays && !isEditing && !isDragging && selectedSectionId ? (
        hasVisibleButton && selectedButtonSlotId ? (
          <V3ButtonToolbar
            key={`${pageId}:${selectedSectionId}:btn:${selectedButtonSlotId}`}
            doc={doc}
            pageId={pageId}
            sectionId={selectedSectionId}
            slotId={selectedButtonSlotId}
            canvasScale={canvasScale}
            onOpen={(tab) =>
              window.parent.postMessage(
                {
                  type: "v3-preview:button-open",
                  pageId,
                  sectionId: selectedSectionId,
                  slotId: selectedButtonSlotId,
                  tab,
                },
                window.location.origin,
              )
            }
          />
        ) : selectedDecorationKey && selectedFieldKey ? (
          <V3DecorationToolbar
            key={`${pageId}:${selectedSectionId}:deco:${selectedDecorationKey}`}
            doc={doc}
            pageId={pageId}
            sectionId={selectedSectionId}
            fieldKey={selectedFieldKey}
            canvasScale={canvasScale}
            onAction={(action, optionKey) =>
              window.parent.postMessage(
                {
                  type: "v3-preview:decoration-action",
                  pageId,
                  sectionId: selectedSectionId,
                  optionKey,
                  action,
                },
                window.location.origin,
              )
            }
          />
        ) : selectedFieldKey ? (
          <>
            <V3TextPencilTrigger
              rootMeasureRef={rootMeasureRef}
              doc={doc}
              pageId={pageId}
              sectionId={selectedSectionId}
              fieldKey={selectedFieldKey}
              canvasScale={canvasScale}
              enabled={showEditorOverlays && !isEditing && !isDragging}
              onStartEdit={startElement}
            />
            <V3MediaToolbar
              key={`${pageId}:${selectedSectionId}:${selectedFieldKey}`}
              doc={doc}
              pageId={pageId}
              sectionId={selectedSectionId}
              fieldKey={selectedFieldKey}
              canvasScale={canvasScale}
              onAction={(action, payload) =>
                window.parent.postMessage(
                  { type: "v3-preview:media-action", pageId, action, ...payload },
                  window.location.origin,
                )
              }
            />
          </>
        ) : null
      ) : null}
    </>
  );
}
