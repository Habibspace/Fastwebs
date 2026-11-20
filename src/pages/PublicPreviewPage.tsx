// /preview/:templateId[/:page]?name=…  The page a client opens from a shared link.
//
// It needs no account and reads nothing from this browser's storage: the address carries everything (the template
// and the business name), and the site is built from the template in memory, exactly as the template previews are.
// It is a concept, not a published website, and says so in a slim bar above the site.

import { useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { TEMPLATE_COPY_WEBSITE_ID, buildDocument, isTemplateId } from "@/site/defaults";
import { BRAND_NAME_PARAM, brandDetailsFromParams, normalizeBrandName, withBrand, type BrandValues } from "@/site/personalize";
import { previewPath } from "@/site/share";
import { SiteView } from "@/site/SiteView";
import { useVisitorTheme } from "@/site/useVisitorTheme";
import { useIsPhone } from "@/site/useIsPhone";
import { effectiveTheme, visitorScope, withVisitorTheme } from "@/site/visitorTheme";
import type { SiteLinkTarget } from "@/site/render";

function Unavailable() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center">
      <span className="text-web-heading-3 font-web-heading-3 text-text-primary">This preview isn&#39;t available</span>
      <span className="max-w-[460px] text-web-body font-web-body text-text-secondary">
        The link may be incomplete or out of date. Ask the person who sent it for a new one.
      </span>
      <Link to="/" className="text-web-small font-web-small text-text-link hover:underline">
        Fastwebs
      </Link>
    </div>
  );
}

export default function PublicPreviewPage() {
  const { templateId = "", page } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const phone = useIsPhone();

  const id = templateId.toLowerCase();
  const brandName = normalizeBrandName(params.get(BRAND_NAME_PARAM));
  // The name and any contact details the link carries. Keyed by its text so the site is rebuilt only when they change.
  const brand: BrandValues = { name: brandName, ...brandDetailsFromParams(params) };
  const brandKey = JSON.stringify(brand);
  const doc = useMemo(
    () => (isTemplateId(id) ? withBrand(buildDocument(id, TEMPLATE_COPY_WEBSITE_ID), JSON.parse(brandKey) as BrandValues) : null),
    [id, brandKey],
  );
  // The visitor's light/dark choice for this concept. Shared by every page of the concept and by the viewer.
  const visitor = useVisitorTheme(doc ? visitorScope(id, brandName) : null);

  useEffect(() => {
    const previous = document.title;
    document.title = brandName ? `${brandName} · Website concept` : "Website concept";
    return () => {
      document.title = previous;
    };
  }, [brandName]);

  // Land on the section named in the address (arriving from a link on another page of the site).
  useEffect(() => {
    const section = location.hash.replace("#", "");
    if (!section || page) return;
    document.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(section)}"]`)?.scrollIntoView({ behavior: "auto" });
  }, [location.hash, page, doc]);

  if (!doc) return <Unavailable />;

  const onLink = (target: SiteLinkTarget) => {
    if (target.page) {
      navigate(previewPath(id, brand, target.page));
    } else if (target.section) {
      if (page) {
        navigate(`${previewPath(id, brand)}#${target.section}`);
      } else {
        document
          .querySelector<HTMLElement>(`[data-section-id="${CSS.escape(target.section)}"]`)
          ?.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      <div className="flex w-full items-center justify-between gap-3 border-b border-solid border-border-subtle bg-surface-subtle px-4 py-2 text-web-small font-web-small text-text-secondary">
        <span>A website concept, not a live site.</span>
        <Link to="/" className="whitespace-nowrap text-text-primary hover:underline">
          Made with Fastwebs
        </Link>
      </div>
      <SiteView
        doc={withVisitorTheme(doc, visitor.theme)}
        page={page}
        viewport={phone ? "mobile" : "desktop"}
        onLink={onLink}
        visitorTheme={{
          theme: effectiveTheme(doc, visitor.theme),
          onToggle: () => visitor.toggle(effectiveTheme(doc, visitor.theme)),
        }}
      />
    </div>
  );
}
