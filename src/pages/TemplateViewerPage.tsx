import React, { useCallback } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { getTemplate, TEMPLATE_LIST } from "@/templates/registry";
import { SiteFrame } from "@/site/TemplatePreview";
import { Primitives_Badge, Primitives_Button } from "@/ui";

interface TemplateViewerPageProps {
  templateId?: string;
}

export default function TemplateViewerPage({ templateId: propTemplateId }: TemplateViewerPageProps) {
  const params = useParams<{ templateId: string; page?: string }>();
  const id = propTemplateId || params.templateId || "smithdental";
  const template = getTemplate(id);
  const navigate = useNavigate();
  const location = useLocation();
  // Site pages (e.g. /templates/smithdental/privacy); the home page has no page segment.
  const page = params.page;
  const anchor = page ? undefined : location.hash.replace("#", "") || undefined;
  // Links in the site: sections of the home page, or another page of the site.
  const onNavigate = useCallback(
    (target: { section?: string; page?: string }) => {
      if (target.page) navigate(`/templates/${id}/${target.page}`);
      else navigate(`/templates/${id}#${target.section}`);
    },
    [id, navigate],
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
          {TEMPLATE_LIST.map((t) => (
            <Link key={t.id} to={`/templates/${t.id}`}>
              <Primitives_Button variant="outline">
                {t.name} ({t.category})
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

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface-page">
      {/* Floating Preview Toolbar */}
      <div className="sticky top-0 z-50 flex w-full items-center justify-between border-b border-solid border-border-subtle bg-surface-page/95 px-6 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-web-heading-4 font-web-heading-4 text-text-primary hover:opacity-80 transition-opacity">
            Fastwebs
          </Link>
          <span className="h-5 w-px bg-border-subtle" aria-hidden />
          <Primitives_Badge variant="brand" size="small">
            {template.category}
          </Primitives_Badge>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick switcher to other templates */}
          <div className="hidden sm:flex items-center gap-1.5 mr-2">
            {TEMPLATE_LIST.map((t) => (
              <Link
                key={t.id}
                to={`/templates/${t.id}`}
                className={`text-web-caption px-2.5 py-1 rounded-md transition-colors ${
                  t.id === template.id
                    ? "bg-brand-50 text-brand-700 font-medium"
                    : "text-text-muted hover:text-text-secondary"
                }`}
              >
                {t.name}
              </Link>
            ))}
          </div>

          <Link to={`/websites/new?template=${template.id}`}>
            <Primitives_Button variant="primary" size="small">
              Use This Template
            </Primitives_Button>
          </Link>
        </div>
      </div>

      {/* Rendered from the shared site document */}
      <main className="w-full flex-1">
        {/* Full published site at desktop width, scaled to fit; visitors switch theme in its header */}
        <SiteFrame id={template.id} page={page} anchor={anchor} onNavigate={onNavigate} />
      </main>
    </div>
  );
}

