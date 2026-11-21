// /websites/:websiteId/preview  The freelancer's own saved website, read-only, from this browser's storage.
//
// Opened from the dashboard's Preview button. It reads the saved document for this website id, so every edit,
// theme change and section change shows, and a refresh loads the same document again. It never uses the registered
// template's default document. Nothing is written here. Links to share are made from the editor's Share preview
// (a frozen snapshot at /draft); this page is only for looking at the saved site.

import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { SiteView } from "@/site/SiteView";
import { browserStore, loadWebsite } from "@/site/editor/websiteStorage";
import { useIsPhone } from "@/site/useIsPhone";
import { useVisitorTheme } from "@/site/useVisitorTheme";
import { effectiveTheme, websiteScope, withVisitorTheme } from "@/site/visitorTheme";
import type { SiteLinkTarget } from "@/site/render";
import type { SiteDocument } from "@/site/types";

export default function WebsitePreviewPage() {
  const { websiteId = "" } = useParams();
  const navigate = useNavigate();
  const phone = useIsPhone();

  // Read once per website id. Storage is only read here, never written.
  const loaded = useMemo(() => loadWebsite(browserStore(), websiteId), [websiteId]);
  const doc: SiteDocument | null = loaded.kind === "ok" ? loaded.doc : null;

  // The visitor's light/dark choice, shared with this website's editor preview only (same scope as the editor).
  const visitor = useVisitorTheme(doc ? websiteScope(doc.websiteId) : null);

  if (!doc) return <Unavailable />;

  // Section links scroll within this page; page links are not part of the saved home page preview.
  const onLink = (target: SiteLinkTarget) => {
    if (target.section && !target.page) {
      document.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(target.section)}"]`)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const current = effectiveTheme(doc, visitor.theme);

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      <div className="flex w-full items-center justify-between gap-3 border-b border-solid border-border-subtle bg-surface-subtle px-4 py-2 text-web-small font-web-small text-text-secondary">
        <span>Preview of your saved website. Read-only.</span>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="whitespace-nowrap text-text-primary hover:underline"
        >
          Back to dashboard
        </button>
      </div>
      <SiteView
        doc={withVisitorTheme(doc, visitor.theme)}
        viewport={phone ? "mobile" : "desktop"}
        onLink={onLink}
        visitorTheme={{ theme: current, onToggle: () => visitor.toggle(current) }}
      />
    </div>
  );
}

function Unavailable() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center">
      <span className="text-web-heading-3 font-web-heading-3 text-text-primary">This website can&#39;t be previewed</span>
      <span className="max-w-[460px] text-web-body font-web-body text-text-secondary">
        It may have been removed, or its saved copy can&#39;t be read in this browser.
      </span>
      <Link to="/dashboard" className="text-web-small font-web-small text-text-link hover:underline">
        Back to dashboard
      </Link>
    </div>
  );
}
