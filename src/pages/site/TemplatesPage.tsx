import React from "react";
import { CatalogTemplateCard } from "@/templates/CatalogTemplateCard";
import { PUBLIC_TEMPLATE_CATALOG } from "@/templates/catalogMeta";
import { SiteLayout } from "./SiteLayout";

// Main-website catalogue page. Cards show optimized, pre-rendered WebP screenshots of each template.
export default function TemplatesPage() {
  const templates = PUBLIC_TEMPLATE_CATALOG;
  return (
    <SiteLayout>
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-10 px-6 py-24 mobile:px-4 mobile:py-16">
        <div className="flex max-w-[760px] flex-col items-center gap-3 text-center">
          <span className="text-web-eyebrow font-web-eyebrow text-center uppercase text-text-link">Templates</span>
          <span className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
            Choose your industry template
          </span>
          <span className="text-web-body font-web-body text-text-secondary">
            Each template is a complete starting site for its industry. Pick one, then personalize it in the editor.
          </span>
        </div>
        <div className="grid w-full grid-cols-3 gap-6 tablet:grid-cols-2 mobile:grid-cols-1">
          {templates.map((t, index) => (
            <CatalogTemplateCard key={t.id} template={t} priority={index < 3} />
          ))}
        </div>
      </div>
    </SiteLayout>
  );
}
