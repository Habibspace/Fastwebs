// /site-frame/:templateId[/:page]: a published template site on its own, as a 1280px desktop viewport.
// Used by the template viewer (which adds ?visitor=1, so the header shows the visitor's light/dark switch) and by
// the template cards (no switch, and no visitor preference is read). Header and footer links that leave this
// frame are reported to the page that embeds it.
//
// The embedding page can personalize what the frame shows: it sends a business name (FrameBrandMessage) and the
// frame renders the template's own document with that name. Nothing is saved, and an empty name shows the
// template as designed. A name in the address (?name=) is the starting value for a frame opened on its own.

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import type { SiteLinkTarget } from "../render";
import { SiteView } from "../SiteView";
import { TEMPLATE_COPY_WEBSITE_ID, buildDocument, isTemplateId } from "../defaults";
import { BRAND_NAME_PARAM, brandDetailsFromParams, normalizeBrandName, withBrand, type BrandValues } from "../personalize";
import type { SiteDocument } from "../types";
import { useVisitorTheme } from "../useVisitorTheme";
import { effectiveTheme, visitorScope, withVisitorTheme } from "../visitorTheme";
import { PREVIEW_DESIGN_WIDTH, type FrameBrandMessage } from "./protocol";

export default function SiteFramePage() {
  const { templateId = "", page } = useParams();
  const validTemplate = isTemplateId(templateId);
  const base = useMemo<SiteDocument | null>(
    () => (validTemplate ? buildDocument(templateId, TEMPLATE_COPY_WEBSITE_ID) : null),
    [templateId, validTemplate],
  );
  const [brand, setBrand] = useState<BrandValues>(() => {
    const params = new URLSearchParams(window.location.search);
    return { name: params.get(BRAND_NAME_PARAM) ?? "", ...brandDetailsFromParams(params) };
  });
  // Read once from the address: the template viewer's frame asks for the visitor's switch with ?visitor=1.
  const [visitorIsRequested] = useState(() => new URLSearchParams(window.location.search).get("visitor") === "1");
  const rootRef = useRef<HTMLDivElement>(null);
  const embedded = typeof window !== "undefined" && window.parent !== window;

  // Receive the business name from the embedding page, and say when this frame is listening.
  useEffect(() => {
    if (!embedded) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const data = e.data as Partial<FrameBrandMessage> | undefined;
      if (data?.type === "site:frame-brand" && typeof data.name === "string") setBrand({ name: data.name, ...data.details });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "site:frame-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, [embedded]);

  // Report the site's height to the page that embeds it, so the frame can be sized to fit.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !embedded) return;
    const report = () =>
      window.parent.postMessage(
        { type: "site:frame-height", height: Math.ceil(el.getBoundingClientRect().height) },
        window.location.origin,
      );
    report();
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
  }, [base, page, embedded]);

  // The visitor's light/dark switch: only when the viewer asked for it, and per concept (see visitorTheme.ts).
  const visitorEnabled = visitorIsRequested;
  const scope = visitorEnabled && validTemplate ? visitorScope(templateId, normalizeBrandName(brand.name)) : null;
  const visitor = useVisitorTheme(scope);

  const doc = useMemo(() => (base ? withBrand(base, brand) : null), [base, brand]);
  if (!doc) return null;

  // Links that leave this frame (another section of the home page, or another page) go to the parent.
  const onLink = (target: SiteLinkTarget) => {
    if (embedded) {
      window.parent.postMessage({ type: "site:frame-link", target }, window.location.origin);
    }
  };

  const current = effectiveTheme(doc, visitor.theme);
  const visitorTheme = scope ? { theme: current, onToggle: () => visitor.toggle(current) } : undefined;

  return (
    <div ref={rootRef} style={{ width: PREVIEW_DESIGN_WIDTH }}>
      <SiteView doc={withVisitorTheme(doc, visitor.theme)} page={page} onLink={onLink} visitorTheme={visitorTheme} />
    </div>
  );
}
