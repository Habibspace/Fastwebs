// A whole site as a visitor sees it: the home page, or one of the template's static pages with the same
// header and footer around it. Shared by the template frame and the public concept page, so both render alike.

import { SiteRenderer, type SiteLinkTarget, type VisitorThemeControl } from "./render";
import { SitePage } from "./SitePage";
import { layoutPageDocument, websitePage } from "./document";
import { BOTTOM_SECTION_TYPE, TOP_SECTION_TYPE } from "./registry";
import type { SiteDocument, SiteViewport } from "./types";

export function SiteView({
  doc,
  page,
  viewport = "desktop",
  onLink,
  visitorTheme,
}: {
  /** The document to show. The page has already applied the visitor's light/dark choice to it. */
  doc: SiteDocument;
  /** A static page name (e.g. "privacy"); the home page when absent or unknown. */
  page?: string;
  /** "mobile" swaps in the phone layouts and its action bar. Static pages always use the responsive layout. */
  viewport?: SiteViewport;
  onLink?: (target: SiteLinkTarget) => void;
  /** The visitor's light/dark switch in the header. Omitted where no switch should appear (the editor preview). */
  visitorTheme?: VisitorThemeControl;
}) {
  // A layout page: its own sections between the website's header and footer, drawn by the shared renderer.
  const layout = page ? layoutPageDocument(doc, page) : undefined;
  if (layout) {
    return <SiteRenderer doc={layout} viewport={viewport} onLink={onLink} visitorTheme={visitorTheme} />;
  }
  // The page as the website has it: its own edited text, or the template's copy.
  const pageContent = page ? websitePage(doc, page) : undefined;
  if (pageContent) {
    // Same header and footer as the home page, with the template's page content between them.
    const headerOnly: SiteDocument = { ...doc, sections: doc.sections.filter((s) => s.type === TOP_SECTION_TYPE) };
    const footerOnly: SiteDocument = { ...doc, sections: doc.sections.filter((s) => s.type === BOTTOM_SECTION_TYPE) };
    return (
      <>
        <SiteRenderer doc={headerOnly} onLink={onLink} visitorTheme={visitorTheme} />
        <SitePage doc={doc} content={pageContent} />
        <SiteRenderer doc={footerOnly} onLink={onLink} />
      </>
    );
  }
  return <SiteRenderer doc={doc} viewport={viewport} onLink={onLink} visitorTheme={visitorTheme} />;
}
