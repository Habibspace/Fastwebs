// Isolated responsive iframe host for editing WebsiteDocumentV3.
// Desktop and Tablet render at fixed design widths and scale proportionally to fit the column;
// Mobile renders inside a 390x780 phone shell so sticky mobile bars and scrolling behave naturally.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  PREVIEW_DESIGN_WIDTH,
  PREVIEW_MOBILE_HEIGHT,
  PREVIEW_MOBILE_WIDTH,
  PREVIEW_TABLET_WIDTH,
} from "../../preview/protocol";
import { WebsiteCanvasSkeleton } from "@/components/LoadingSkeletons";
import type { SiteViewport } from "../../sharedTypes";
import type { WebsiteDocumentV3 } from "../../v3";
import { parseContentFitReport, type ContentFitIssue } from "../../v3/preview/contentFit";
import { defaultV3Registry } from "../../v3/starterSchemas";
import { validateCanvasReorder } from "../../v3/preview/canvasReorder";
import { validateCanvasSectionAction, type CanvasAction } from "../../v3/preview/canvasActions";
import {
  parseButtonOpen,
  type ButtonAddress,
  type ButtonOpenTab,
} from "../../v3/preview/buttonVariations";
import {
  parseDecorationActionMessage,
  type DecorationActionMessage,
} from "../../v3/preview/decorationControls";
import {
  parseMediaActionMessage,
  type InlineMediaTarget,
  type MediaAction,
} from "../../v3/preview/inlineMedia";
import { parseInlineTextMessage, type InlineTextChange } from "../../v3/preview/inlineText";
import {
  buildPreviewStateMessage,
  evaluateReadyHandshake,
  type PreviewState,
} from "../../v3/preview/previewStateSync";

const BEZEL = 10;
const SHELL_W = PREVIEW_MOBILE_WIDTH + BEZEL * 2;
const SHELL_H = PREVIEW_MOBILE_HEIGHT + BEZEL * 2;
const MIN_PHONE_SCALE = 0.6;

interface V3PreviewFrameProps {
  doc: WebsiteDocumentV3;
  pageId: string;
  viewport: SiteViewport;
  selectable?: boolean;
  selectedSectionId?: string | null;
  selectedFieldKey?: string | null;
  selectedButtonSlotId?: string | null;
  onSelectSection?: (
    sectionId: string | null,
    fieldKey: string | null,
    buttonSlotId?: string | null,
  ) => void;
  onSectionAction?: (pageId: string, sectionId: string, action: CanvasAction) => void;
  onSectionReorder?: (pageId: string, sectionId: string, index: number) => void;
  onInlineTextChange?: (change: InlineTextChange) => void;
  onInlineTextError?: (reason: string) => void;
  onMediaAction?: (action: MediaAction, target: InlineMediaTarget) => void;
  onButtonOpen?: (address: ButtonAddress, tab: ButtonOpenTab) => void;
  onDecorationAction?: (message: DecorationActionMessage) => void;
  onPageChange: (pageId: string) => void;
}

export function V3PreviewFrame({
  doc,
  pageId,
  viewport,
  selectable = false,
  selectedSectionId = null,
  selectedFieldKey = null,
  selectedButtonSlotId = null,
  onSelectSection,
  onSectionAction,
  onSectionReorder,
  onInlineTextChange,
  onInlineTextError,
  onMediaAction,
  onButtonOpen,
  onDecorationAction,
  onPageChange,
}: V3PreviewFrameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(PREVIEW_DESIGN_WIDTH);
  const [height, setHeight] = useState(860);
  const [availH, setAvailH] = useState(SHELL_H);
  const [frameReady, setFrameReady] = useState(false);
  const [fitReport, setFitReport] = useState<{ pageId: string; issues: ContentFitIssue[] } | null>(null);
  const fitIssues = fitReport?.pageId === pageId ? fitReport.issues : [];
  const lastSentRef = useRef<PreviewState | null>(null);
  const transportReadyRef = useRef(false);
  const lastReceiverIdRef = useRef<string | null>(null);
  const attachFrame = useCallback((node: HTMLIFrameElement | null) => {
    if (frameRef.current === node) return;
    frameRef.current = node;
    transportReadyRef.current = false;
    lastSentRef.current = null;
    lastReceiverIdRef.current = null;
    if (node) {
      setFrameReady(false);
      setFitReport(null);
    }
  }, []);
  const mobile = viewport === "mobile";
  const designWidth = viewport === "tablet" ? PREVIEW_TABLET_WIDTH : PREVIEW_DESIGN_WIDTH;
  const scale = mobile
    ? Math.max(Math.min(1, width / SHELL_W, availH / SHELL_H), MIN_PHONE_SCALE)
    : viewport === "tablet"
      ? Math.min(1, Math.max(width / designWidth, 0.25))
      : Math.max(width / designWidth, 0.25);

  const latestRef = useRef<PreviewState>({
    doc,
    pageId,
    autoHeight: !mobile,
    selectable,
    canvasScale: scale,
    selectedSectionId,
    selectedFieldKey,
    selectedButtonSlotId,
  });
  const onPageChangeRef = useRef(onPageChange);
  const onSelectSectionRef = useRef(onSelectSection);
  const onSectionActionRef = useRef(onSectionAction);
  const onSectionReorderRef = useRef(onSectionReorder);
  const onInlineTextChangeRef = useRef(onInlineTextChange);
  const onInlineTextErrorRef = useRef(onInlineTextError);
  const onMediaActionRef = useRef(onMediaAction);
  const onButtonOpenRef = useRef(onButtonOpen);
  const onDecorationActionRef = useRef(onDecorationAction);

  useEffect(() => {
    latestRef.current = {
      doc,
      pageId,
      autoHeight: !mobile,
      selectable,
      canvasScale: scale,
      selectedSectionId,
      selectedFieldKey,
      selectedButtonSlotId,
    };
    onPageChangeRef.current = onPageChange;
    onSelectSectionRef.current = onSelectSection;
    onSectionActionRef.current = onSectionAction;
    onSectionReorderRef.current = onSectionReorder;
    onInlineTextChangeRef.current = onInlineTextChange;
    onInlineTextErrorRef.current = onInlineTextError;
    onMediaActionRef.current = onMediaAction;
    onButtonOpenRef.current = onButtonOpen;
    onDecorationActionRef.current = onDecorationAction;
  });

  const postState = useCallback(() => {
    const target = frameRef.current?.contentWindow;
    if (!target || !transportReadyRef.current) return;
    const nextState = latestRef.current;
    const message = buildPreviewStateMessage(nextState, lastSentRef.current);
    if (!message) return;
    target.postMessage(message, window.location.origin);
    lastSentRef.current = nextState;
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const main = el.closest("main");
    const update = () => {
      setWidth(el.clientWidth);
      if (main) {
        const top = el.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
        setAvailH(main.clientHeight - top - 16);
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (main) observer.observe(main);
    return () => observer.disconnect();
  }, [mobile]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      const data = e.data as {
        type?: string;
        height?: unknown;
        pageId?: unknown;
        sectionId?: unknown;
        fieldKey?: unknown;
        buttonSlotId?: unknown;
        action?: unknown;
      } | null;
      if (!data || typeof data.type !== "string") return;

      if (data.type === "v3-preview:ready") {
        const decision = evaluateReadyHandshake(
          (data as { receiverId?: unknown }).receiverId,
          lastReceiverIdRef.current,
        );
        transportReadyRef.current = true;
        if (decision.shouldResetSync) {
          lastReceiverIdRef.current = decision.nextReceiverId;
          lastSentRef.current = null;
        }
        postState();
      } else if (data.type === "v3-preview:rendered") {
        setFrameReady(true);
      } else if (data.type === "v3-preview:height" && typeof data.height === "number" && Number.isFinite(data.height)) {
        setHeight(Math.max(400, data.height));
        setFrameReady(true);
      } else if (data.type === "v3-preview:content-fit") {
        const current = latestRef.current;
        const ids = new Set([
          current.doc.chrome.header.id, current.doc.chrome.footer.id,
          ...(current.doc.pages.find(page => page.id === current.pageId)?.sections.map(section => section.id) ?? []),
        ]);
        const issues = parseContentFitReport(data, current.pageId, ids);
        if (issues) setFitReport({ pageId: current.pageId, issues });
      } else if (data.type === "v3-preview:page-changed" && typeof data.pageId === "string") {
        onPageChangeRef.current(data.pageId);
      } else if (
        data.type === "v3-preview:select" &&
        (typeof data.sectionId === "string" || data.sectionId === null)
      ) {
        const fieldKey =
          data.sectionId && typeof data.fieldKey === "string" ? data.fieldKey : null;
        const buttonSlotId =
          data.sectionId && typeof data.buttonSlotId === "string" ? data.buttonSlotId : null;
        onSelectSectionRef.current?.(data.sectionId, fieldKey, buttonSlotId);
      } else if (data.type === "v3-preview:section-reorder") {
        const drop = validateCanvasReorder(data, latestRef.current);
        if (drop) onSectionReorderRef.current?.(drop.pageId, drop.sectionId, drop.index);
      } else if (data.type === "v3-preview:inline-text") {
        const change = parseInlineTextMessage(data, latestRef.current);
        if (change) {
          onInlineTextChangeRef.current?.(change);
        } else if (latestRef.current.selectable && data.pageId === latestRef.current.pageId) {
          onInlineTextErrorRef.current?.(
            "That text change could not be applied (it may exceed the limit or include disallowed line breaks).",
          );
        }
      } else if (data.type === "v3-preview:inline-text-rejected") {
        const reason = (data as { reason?: unknown }).reason;
        if (
          latestRef.current.selectable &&
          data.pageId === latestRef.current.pageId &&
          typeof reason === "string" &&
          reason.trim()
        ) {
          onInlineTextErrorRef.current?.(reason);
        }
      } else if (data.type === "v3-preview:media-action") {
        const mediaAction = parseMediaActionMessage(data, latestRef.current);
        if (mediaAction) onMediaActionRef.current?.(mediaAction.action, mediaAction.target);
      } else if (data.type === "v3-preview:button-open") {
        const opened = parseButtonOpen(data, latestRef.current);
        if (opened) onButtonOpenRef.current?.(opened.address, opened.tab);
      } else if (data.type === "v3-preview:decoration-action") {
        const decorationAction = parseDecorationActionMessage(
          data,
          latestRef.current,
          latestRef.current.doc,
        );
        if (decorationAction) onDecorationActionRef.current?.(decorationAction);
      } else {
        const sectionAction = validateCanvasSectionAction(data, latestRef.current);
        if (sectionAction) {
          onSectionActionRef.current?.(sectionAction.pageId, sectionAction.sectionId, sectionAction.action);
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [postState]);

  useEffect(() => {
    postState();
  }, [
    doc,
    pageId,
    mobile,
    selectable,
    scale,
    selectedSectionId,
    selectedFieldKey,
    selectedButtonSlotId,
    postState,
  ]);

  const src = "/v3-frame?editor=1&autoHeight=1";
  const fitNotice = frameReady && fitIssues.length > 0 ? (
    <div role="status" className="mb-2 w-full rounded-lg border border-solid border-border-strong bg-surface-page p-3 text-[12px] leading-relaxed text-text-secondary">
      <span className="block font-medium text-text-primary">Some text may not fit this preview width.</span>
      <span>Shorten the copy, adjust typography, or try a layout with more space.</span>
      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
        {fitIssues.map(issue => {
          const section = [doc.chrome.header, doc.chrome.footer,
            ...(doc.pages.find(page => page.id === pageId)?.sections ?? [])].find(s => s.id === issue.sectionId);
          const variant = section && defaultV3Registry.getVariant(section.type, section.variant);
          const label = variant?.fields.find(field => field.key === issue.fieldKey)?.label ??
            issue.fieldKey.replace(/([a-z])([A-Z])/g, "$1 $2");
          return <li key={`${issue.sectionId}:${issue.fieldKey}`}>
            {selectable && onSelectSection && !issue.fieldKey.startsWith("button:") ? (
              <button type="button" className="text-text-link underline-offset-2 hover:underline"
                onClick={() => onSelectSection(issue.sectionId, issue.fieldKey)}>
                {variant?.label ?? issue.sectionId}: {label}
              </button>
            ) : <span>{variant?.label ?? issue.sectionId}: {label}</span>}
          </li>;
        })}
      </ul>
    </div>
  ) : null;

  if (mobile) {
    return (
      <>
      {fitNotice}
      <div ref={wrapRef} className="flex w-full justify-center" style={{ height: SHELL_H * scale }}>
        <div style={{ width: SHELL_W * scale, height: SHELL_H * scale }}>
          <div
            className="relative rounded-[44px] bg-neutral-900 shadow-xl"
            style={{
              width: SHELL_W,
              height: SHELL_H,
              padding: BEZEL,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            {!frameReady && (
              <div
                className="pointer-events-none absolute z-10 overflow-hidden rounded-[34px] bg-surface-page"
                style={{ inset: BEZEL }}
              >
                <WebsiteCanvasSkeleton />
              </div>
            )}
            <iframe
              ref={attachFrame}
              title="Mobile website preview"
              src={src}
              className="block rounded-[34px] border-0 bg-surface-page"
              style={{ width: PREVIEW_MOBILE_WIDTH, height: PREVIEW_MOBILE_HEIGHT }}
            />
          </div>
        </div>
      </div>
      </>
    );
  }

  const shownWidth = designWidth * scale;

  return (
    <>
    {fitNotice}
    <div ref={wrapRef} className="relative w-full overflow-hidden" style={{ height: height * scale }}>
      {!frameReady ? (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden bg-surface-page">
          <WebsiteCanvasSkeleton />
        </div>
      ) : null}
      <div className="overflow-hidden" style={{ width: shownWidth, margin: "0 auto", height: height * scale }}>
        <iframe
          ref={attachFrame}
          title={viewport === "tablet" ? "Tablet website preview" : "Website preview"}
          src={src}
          className={`block border-0 bg-surface-page transition-opacity duration-150 ${
            frameReady ? "opacity-100" : "opacity-0"
          }`}
          style={{
            width: designWidth,
            height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        />
      </div>
    </div>
    </>
  );
}
