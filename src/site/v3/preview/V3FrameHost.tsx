// Shared isolated iframe host for rendering WebsiteDocumentV3 inside the customer editor
// (/v3-frame) and dev preview workbenches (/__v3-preview/frame).
// Receives the active WebsiteDocumentV3 and selection state via same-origin postMessage,
// reports measured content height, and relays page switches / section selections back to parent.

import { useEffect, useRef, useState } from "react";
import { parseWebsiteDocumentV3 } from "../validate";
import type { WebsiteDocumentV3 } from "../types";
import { V3WebsiteRenderer } from "../V3WebsiteRenderer";
import { normalizeCanvasScale } from "./canvasScale";
import { useInlineText } from "./useInlineText";
import { V3CanvasToolbar } from "./V3CanvasToolbar";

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

export interface V3FrameHostProps {
  initialDoc?: WebsiteDocumentV3 | null;
}

export function V3FrameHost({ initialDoc = null }: V3FrameHostProps) {
  const [autoHeight, setAutoHeight] = useState<boolean>(() => resolveInitialAutoHeight());
  const [doc, setDoc] = useState<WebsiteDocumentV3 | null>(initialDoc);
  const [pageId, setPageId] = useState<string>(() => resolveInitialPageId(initialDoc));
  const [selectable, setSelectable] = useState(false);
  const [canvasScale, setCanvasScale] = useState(1);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [pendingSectionId, setPendingSectionId] = useState<string | null>(null);
  const rootMeasureRef = useRef<HTMLDivElement | null>(null);
  const latestPagesRef = useRef(doc?.pages ?? []);
  useEffect(() => {
    latestPagesRef.current = doc?.pages ?? [];
  });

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
      } | null;
      if (!payload || payload.type !== "v3-preview:state") return;

      let nextPages = latestPagesRef.current;
      if (payload.doc !== undefined) {
        const parsed = parseWebsiteDocumentV3(payload.doc);
        if (parsed.ok) {
          setDoc(parsed.doc);
          nextPages = parsed.doc.pages;
        }
      }
      if (typeof payload.pageId === "string" && payload.pageId.length > 0) {
        const pageExists = nextPages.some((p) => p.id === payload.pageId);
        if (pageExists) {
          setPageId((prev) => (prev === payload.pageId ? prev : payload.pageId!));
        }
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
    };

    window.addEventListener("message", onMessage);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: "v3-preview:ready" }, window.location.origin);
    }
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!autoHeight || typeof window === "undefined") return;
    if (!window.parent || window.parent === window) return;

    const reportHeight = () => {
      const measured = rootMeasureRef.current?.getBoundingClientRect().height ?? 0;
      const height = Math.max(400, Math.ceil(measured));
      window.parent.postMessage({ type: "v3-preview:height", height }, window.location.origin);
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
  }, [autoHeight, doc, pageId]);

  useEffect(() => {
    if (!pendingSectionId) return;
    const id = requestAnimationFrame(() => {
      const target = document.getElementById(pendingSectionId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      setPendingSectionId(null);
    });
    return () => cancelAnimationFrame(id);
  }, [pageId, pendingSectionId]);

  const handleNavigatePage = (nextPageId: string, sectionId?: string) => {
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
    ? (sectionId: string, fieldKey: string | null) => {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(
            { type: "v3-preview:select", sectionId, fieldKey },
            window.location.origin,
          );
        }
      }
    : undefined;

  const embedded = typeof window !== "undefined" && window.parent !== window;
  const editorMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("editor") === "1";

  useInlineText(
    rootMeasureRef,
    doc,
    pageId,
    selectable && embedded && editorMode,
    canvasScale,
    (change) => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: "v3-preview:inline-text", ...change },
          window.location.origin,
        );
      }
    },
  );

  if (!doc) {
    return (
      <div
        ref={rootMeasureRef}
        className="flex min-h-[400px] items-center justify-center bg-surface-page text-xs text-text-muted"
      />
    );
  }

  return (
    <>
      <div ref={rootMeasureRef}>
        <V3WebsiteRenderer
          doc={doc}
          pageId={pageId}
          interactive={!selectable}
          autoHeight={autoHeight}
          onNavigatePage={handleNavigatePage}
          selectable={selectable}
          selectedSectionId={selectedSectionId}
          selectedFieldKey={selectedFieldKey}
          onSelectSection={handleSelectSection}
        />
      </div>
      {selectable && selectedSectionId && window.parent !== window &&
        new URLSearchParams(window.location.search).get("editor") === "1" && (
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
    </>
  );
}
