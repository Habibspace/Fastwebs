// /site-frame/:templateId[/:page]: a published template site on its own, as a 1280px desktop viewport.
// Used by the template viewer and the template cards (inside an iframe). The theme switch lives in
// the site's own header, so the state stays inside this frame. Header and footer links that leave
// this frame are reported to the page that embeds it.

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { SiteRenderer, type SiteLinkTarget } from "../render";
import { TEMPLATE_COPY_WEBSITE_ID, buildDocument, isTemplateId } from "../defaults";
import { resolveTheme } from "../themes";
import { SitePage } from "../SitePage";
import { getSiteTemplate } from "../template";
import { BOTTOM_SECTION_TYPE, TOP_SECTION_TYPE } from "../registry";
import type { SiteDocument, SiteTheme } from "../types";
import { PREVIEW_DESIGN_WIDTH } from "./protocol";

export default function SiteFramePage() {
  const { templateId = "", page } = useParams();
  const validTemplate = isTemplateId(templateId);
  const base = useMemo<SiteDocument | null>(
    () => (validTemplate ? buildDocument(templateId, TEMPLATE_COPY_WEBSITE_ID) : null),
    [templateId, validTemplate],
  );
  const [theme, setTheme] = useState<SiteTheme | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const embedded = typeof window !== "undefined" && window.parent !== window;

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

  if (!base) return null;
  const doc: SiteDocument = theme ? { ...base, theme } : base;
  const onToggleTheme = () => setTheme(resolveTheme(doc) === "dark" ? "light" : "dark");

  // Links that leave this frame (another section of the home page, or another page) go to the parent.
  const onLink = (target: SiteLinkTarget) => {
    if (embedded) {
      window.parent.postMessage({ type: "site:frame-link", target }, window.location.origin);
    }
  };

  const pageContent = page ? getSiteTemplate(doc.templateId).pages[page] : undefined;
  if (pageContent) {
    // Same header and footer as the home page, with the template's page content between them.
    const headerOnly: SiteDocument = { ...doc, sections: doc.sections.filter((s) => s.type === TOP_SECTION_TYPE) };
    const footerOnly: SiteDocument = { ...doc, sections: doc.sections.filter((s) => s.type === BOTTOM_SECTION_TYPE) };
    return (
      <div ref={rootRef} style={{ width: PREVIEW_DESIGN_WIDTH }}>
        <SiteRenderer doc={headerOnly} onToggleTheme={onToggleTheme} onLink={onLink} />
        <SitePage doc={doc} content={pageContent} />
        <SiteRenderer doc={footerOnly} onLink={onLink} />
      </div>
    );
  }

  return (
    <div ref={rootRef} style={{ width: PREVIEW_DESIGN_WIDTH }}>
      <SiteRenderer doc={doc} onToggleTheme={onToggleTheme} onLink={onLink} />
    </div>
  );
}
