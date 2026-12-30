import React, { useCallback, useEffect, useState } from "react";
import { useParams, Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { FeatherSend } from "@subframe/core";
import { getCatalogTemplate, listCatalogTemplates } from "@/templates/registry";
import { getTemplateNicheLabel } from "@/site/catalogue";
import { SiteFrame } from "@/site/TemplatePreview";
import { BRAND_NAME_PARAM, brandDetailsFromParams, brandQuery, normalizeBrandName } from "@/site/personalize";
import { BrandLogo } from "@/components/BrandLogo";
import { Primitives_Badge, Primitives_Button } from "@/ui";
import { preloadEditorModules } from "@/utils/preload";
import { ShareConceptDialog } from "./ShareConceptDialog";

interface TemplateViewerPageProps {
  templateId?: string;
}

export default function TemplateViewerPage({ templateId: propTemplateId }: TemplateViewerPageProps) {
  const params = useParams<{ templateId: string; page?: string }>();
  const id = propTemplateId || params.templateId || "smithdental";
  const template = getCatalogTemplate(id);
  const availableTemplates = listCatalogTemplates();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [shareOpen, setShareOpen] = useState(false);
  // The business name chosen on the landing page, if any. The preview shows it; Send and Customize carry it.
  const brandName = normalizeBrandName(searchParams.get(BRAND_NAME_PARAM));
  // Contact details the landing page added (phone, email, social profiles). Only the ones given are carried.
  const details = brandDetailsFromParams(searchParams);
  // Site pages (e.g. /templates/smithdental/privacy); the home page has no page segment.
  const page = params.page;
  const anchor = location.hash.replace("#", "") || undefined;

  useEffect(() => {
    if (!anchor) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }, [id, page, anchor]);

  // Links in the site: sections of a page, or another page of the site. The name stays with the address.
  const onNavigate = useCallback(
    (target: { section?: string; page?: string }) => {
      const hash = target.section ? `#${target.section}` : "";
      if (target.page) navigate(`/templates/${id}/${target.page}${location.search}${hash}`);
      else navigate(`/templates/${id}${location.search}${hash}`);
    },
    [id, navigate, location.search],
  );

  if (!template) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-surface-page p-6 gap-6">
        <span className="text-web-heading-2 font-web-heading-2 text-text-primary">
          Template Not Found
        </span>
        <span className="text-web-body font-web-body text-text-secondary max-w-md text-center">
          The requested template &quot;{id}&quot; does not exist. Choose one of our available templates below:
        </span>
        <div className="flex flex-wrap gap-4 justify-center">
          {availableTemplates.map((t) => (
            <Link key={t.id} to={`/templates/${t.id}`}>
              <Primitives_Button variant="outline">
                {t.name} ({getTemplateNicheLabel(t)})
              </Primitives_Button>
            </Link>
          ))}
        </div>
        <Link to="/" className="text-web-small text-brand-600 hover:underline pt-4">
          ← Back to Fastwebs Home
        </Link>
      </div>
    );
  }

  const viewport = Boolean(template.fullViewportPreview);

  return (
    <div className={`flex w-full flex-col bg-surface-page ${viewport ? "h-dvh overflow-hidden" : "min-h-screen"}`}>
      {/* Floating Preview Toolbar */}
      <div className="sticky top-0 z-50 flex w-full shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-solid border-border-subtle bg-surface-page/95 px-6 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.06)] backdrop-blur-md mobile:px-4">
        {/* Same top bar as the editor: Fastwebs | niche | brand */}
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/"
            aria-label="Fastwebs"
            className="inline-flex shrink-0 items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <BrandLogo variant="responsive" tone="auto" size="sm" alt="" />
          </Link>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <Primitives_Badge variant="brand" size="small">
            {getTemplateNicheLabel(template)}
          </Primitives_Badge>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          {/* The name the preview shows: the business name when one was entered, else the template's own */}
          <span className="min-w-0 truncate text-web-small font-web-small font-medium text-text-primary">
            {brandName || template.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {template.fullViewportPreview && <Link to={`/preview/${template.id}${page ? `/${page}` : ""}${location.search}${location.hash}`}
            className="rounded px-2 text-web-small text-text-primary underline underline-offset-4 focus-visible:outline">Full-screen preview</Link>}

          <Primitives_Button variant="outline" size="small" icon={<FeatherSend />} onClick={() => setShareOpen(true)}>
            Share preview
          </Primitives_Button>
          {/* Opens the same editor flow as before: a new website from this template, starting with the business name. */}
          <Link
            to={`/websites/new?template=${template.id}${brandQuery({ name: brandName, ...details }).replace(/^\?/, "&")}`}
            onMouseEnter={preloadEditorModules}
            onFocus={preloadEditorModules}
          >
            <Primitives_Button variant="primary" size="small">
              Customize
            </Primitives_Button>
          </Link>
        </div>
      </div>

      {/* Rendered from the shared site document, with a small gap below the toolbar */}
      <main className={`w-full flex-1 bg-surface-subtle px-4 pb-6 pt-4 mobile:px-2 mobile:pb-4 ${viewport ? "flex min-h-0 flex-col" : ""}`}>
        <div className={`w-full overflow-hidden rounded-lg bg-surface-page shadow-[0_1px_3px_rgba(0,0,0,0.08)] mobile:rounded-md ${viewport ? "min-h-0 flex-1" : ""}`}>
          {/* Interactive site preview with the visitor theme switch in its header */}
          <SiteFrame id={template.id} page={page} anchor={anchor} brandName={brandName} details={details} visitorTheme viewport={viewport} onNavigate={onNavigate} />
        </div>
      </main>

      {/* Mounted only while open, so nothing of it (including its hidden title) is in the page otherwise. */}
      {shareOpen ? (
        <ShareConceptDialog open onOpenChange={setShareOpen} template={template} initialName={brandName} details={details} />
      ) : null}
    </div>
  );
}

