// Editor side of the live preview. Renders /site-preview in an iframe.
//   desktop: a 1280px viewport scaled to fit the column, so layout never depends on
//            the editor's sidebars and what you edit is what publishes.
//   mobile:  a real 390x780 phone screen in a device shell. The page scrolls inside
//            the phone (sticky header and action bar behave like on a device).

import { useEffect, useRef, useState } from "react";
import type { SiteDocument, SiteViewport } from "../types";
import {
  PREVIEW_DESIGN_WIDTH,
  PREVIEW_MOBILE_HEIGHT,
  PREVIEW_MOBILE_WIDTH,
  PREVIEW_TABLET_WIDTH,
  isPreviewOut,
  type PreviewStateMessage,
} from "./protocol";

const BEZEL = 10;
const SHELL_W = PREVIEW_MOBILE_WIDTH + BEZEL * 2;
const SHELL_H = PREVIEW_MOBILE_HEIGHT + BEZEL * 2;
const MIN_PHONE_SCALE = 0.6;

interface SitePreviewFrameProps {
  doc: SiteDocument;
  viewport: SiteViewport;
  /** Build Mode: clicks in the preview select sections and fields. */
  selectable: boolean;
  sectionId: string | null;
  fieldKey: string | null;
  onSelect: (sectionId: string, fieldKey: string | null) => void;
  /** The template page being shown, or null for the home page. */
  page: string | null;
  /** Bring this home-page section to the top of the column. A new object each time the editor asks again. */
  scrollTo?: { sectionId: string } | null;
}

export function SitePreviewFrame({ doc, viewport, selectable, sectionId, fieldKey, onSelect, page, scrollTo }: SitePreviewFrameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(PREVIEW_DESIGN_WIDTH);
  const [height, setHeight] = useState(800);
  const [availH, setAvailH] = useState(SHELL_H);
  const mobile = viewport === "mobile";

  // Latest state and handler, read by the message listener without re-subscribing.
  const latest = useRef<PreviewStateMessage>({ type: "site:state", doc, viewport, selectable, sectionId, fieldKey, page });
  latest.current = { type: "site:state", doc, viewport, selectable, sectionId, fieldKey, page };
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const post = () => {
    frameRef.current?.contentWindow?.postMessage(latest.current, window.location.origin);
  };

  // Bring a section to the top of the editor's column, the way a visitor's scroll would. On a phone the page
  // scrolls inside the device, so the section is scrolled into view there instead. False until the section is drawn.
  const scrollToSection = (sectionId: string): boolean => {
    const frame = frameRef.current;
    const target = frame?.contentDocument?.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(sectionId)}"]`);
    if (!frame || !target) return false;
    if (mobile) {
      target.scrollIntoView({ block: "start", behavior: "smooth" });
      return true;
    }
    const main = wrapRef.current?.closest("main");
    if (!main) return false;
    // The frame is scaled with a transform; its rendered width over its layout width is that scale.
    const frameRect = frame.getBoundingClientRect();
    const scale = frameRect.width / (frame.offsetWidth || 1);
    const top = frameRect.top - main.getBoundingClientRect().top + main.scrollTop + target.getBoundingClientRect().top * scale - 96;
    main.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    return true;
  };
  const scrollRef = useRef(scrollToSection);
  scrollRef.current = scrollToSection;

  // A section picked in the page switcher: the home page may still be drawing after a switch from another page,
  // so retry for a moment until the section is there.
  useEffect(() => {
    if (!scrollTo) return;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = () => {
      if (scrollRef.current(scrollTo.sectionId) || ++tries >= 20) return;
      timer = setTimeout(attempt, 50);
    };
    attempt();
    return () => clearTimeout(timer);
  }, [scrollTo]);

  // Track the column width (and, for the phone, the room left below the toolbar).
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

  // Messages from the preview: ready handshake, content height, selection.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      if (!isPreviewOut(e.data)) return;
      if (e.data.type === "site:ready") post();
      if (e.data.type === "site:height") setHeight(e.data.height);
      if (e.data.type === "site:select") onSelectRef.current(e.data.sectionId, e.data.fieldKey);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Push every state change to the preview.
  useEffect(() => {
    post();
  }, [doc, viewport, selectable, sectionId, fieldKey, page]);

  const src = `/site-preview?template=${doc.templateId}`;

  if (mobile) {
    const scale = Math.max(Math.min(1, width / SHELL_W, availH / SHELL_H), MIN_PHONE_SCALE);
    return (
      <div ref={wrapRef} className="flex w-full justify-center" style={{ height: SHELL_H * scale }}>
        <div style={{ width: SHELL_W * scale, height: SHELL_H * scale }}>
          <div
            className="rounded-[44px] bg-neutral-900 shadow-xl"
            style={{
              width: SHELL_W,
              height: SHELL_H,
              padding: BEZEL,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <iframe
              ref={frameRef}
              title="Mobile website preview"
              src={src}
              onLoad={post}
              className="block rounded-[34px] border-0 bg-surface-page"
              style={{ width: PREVIEW_MOBILE_WIDTH, height: PREVIEW_MOBILE_HEIGHT }}
            />
          </div>
        </div>
      </div>
    );
  }

  const designWidth = viewport === "tablet" ? PREVIEW_TABLET_WIDTH : PREVIEW_DESIGN_WIDTH;
  // A tablet is shown at its real width, centered, and only shrunk when the column is narrower.
  const scale = viewport === "tablet" ? Math.min(1, Math.max(width / designWidth, 0.25)) : Math.max(width / designWidth, 0.25);
  const shownWidth = designWidth * scale;

  return (
    <div ref={wrapRef} className="w-full overflow-hidden" style={{ height: height * scale }}>
     <div className="overflow-hidden" style={{ width: shownWidth, margin: "0 auto", height: height * scale }}>
      <iframe
        ref={frameRef}
        title={viewport === "tablet" ? "Tablet website preview" : "Website preview"}
        src={src}
        onLoad={post}
        className="block border-0 bg-surface-page"
        style={{
          width: designWidth,
          height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      />
     </div>
    </div>
  );
}
