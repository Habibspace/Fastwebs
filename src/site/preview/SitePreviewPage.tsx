// /site-preview: the editor's live preview, rendered inside an iframe.
// The iframe is a real 1280px-wide viewport, so breakpoints match the published site
// no matter how wide the editor's sidebars are. The editor scales the frame to fit.

import { useEffect, useRef, useState } from "react";
import { SiteRenderer } from "../render";
import type { SiteDocument } from "../types";
import { useVisitorTheme } from "../useVisitorTheme";
import { effectiveTheme, websiteScope, withVisitorTheme } from "../visitorTheme";
import { PREVIEW_DESIGN_WIDTH, type PreviewStateMessage } from "./protocol";

export default function SitePreviewPage() {
  const [state, setState] = useState<PreviewStateMessage | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Receive editor state. Only accept messages from the same origin.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data as PreviewStateMessage | undefined;
      if (data?.type === "site:state") setState(data);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "site:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Report content height so the editor can size the frame and scroll the column.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const report = () =>
      window.parent.postMessage({ type: "site:height", height: Math.ceil(el.getBoundingClientRect().height) }, window.location.origin);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
  }, [state]);

  // A phone has no visible scrollbar.
  const isMobile = state?.viewport === "mobile";
  useEffect(() => {
    document.documentElement.style.scrollbarWidth = isMobile ? "none" : "";
  }, [isMobile]);

  const stateDoc = state?.doc as SiteDocument | undefined;
  const visitor = useVisitorTheme(stateDoc ? websiteScope(stateDoc.websiteId) : null);

  if (!state) return null;

  const onSelect = state.selectable
    ? (sectionId: string, fieldKey: string | null) =>
        window.parent.postMessage({ type: "site:select", sectionId, fieldKey }, window.location.origin)
    : undefined;

  // The visitor's light/dark switch, as on the published site. Kept outside the document: it only changes how it is shown.
  const doc = state.doc as SiteDocument;
  const current = effectiveTheme(doc, visitor.theme);
  const visitorTheme = { theme: current, onToggle: () => visitor.toggle(current) };

  return (
    <div ref={rootRef} style={{ width: state.viewport === "desktop" ? PREVIEW_DESIGN_WIDTH : "100%" }}>
      <SiteRenderer
        doc={withVisitorTheme(doc, visitor.theme)}
        visitorTheme={visitorTheme}
        viewport={state.viewport}
        onSelect={onSelect}
        selectedSectionId={state.sectionId}
        selectedFieldKey={state.fieldKey}
      />
    </div>
  );
}
