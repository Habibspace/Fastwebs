import React from "react";
import { Link } from "react-router-dom";
import { Platform_TemplateCard } from "@/ui/components/Platform_TemplateCard";
import { PUBLIC_TEMPLATE_CATALOG } from "@/templates/catalogMeta";
import { getTemplateNicheLabel } from "@/site/catalogue";
import { CARD_THUMB_HEIGHT, TemplateThumbnail } from "@/site/TemplatePreview";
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
            <Link key={t.id} to={`/templates/${t.id}`} className="block">
              <Platform_TemplateCard
                className="cursor-pointer transition-transform hover:-translate-y-1"
                category={getTemplateNicheLabel(t)}
                name={t.name}
                media={
                  <TemplateThumbnail
                    id={t.id}
                    bleed
                    height={CARD_THUMB_HEIGHT}
                    thumbnailUrl={t.thumbnailUrl}
                    thumbnailWidth={t.thumbnailWidth}
                    thumbnailHeight={t.thumbnailHeight}
                    priority={index < 3}
                  />
                }
              />
            </Link>
          ))}
        </div>
      </div>
    </SiteLayout>
  );
}
