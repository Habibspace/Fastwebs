import React from "react";
import { Link } from "react-router-dom";
import { Platform_TemplateCard } from "@/ui/components/Platform_TemplateCard";
import { TEMPLATE_LIST } from "@/templates/registry";
import { CARD_THUMB_HEIGHT, TemplateThumbnail } from "@/site/TemplatePreview";
import { cardLabels } from "@/site/catalogue";
import { SiteLayout } from "./SiteLayout";

// Main-website catalogue page. Cards show a scaled, non-interactive thumbnail of each template.
export default function TemplatesPage() {
  return (
    <SiteLayout>
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-10 px-6 py-24 mobile:px-4 mobile:py-16">
        <div className="flex max-w-[760px] flex-col items-center gap-3 text-center">
          <span className="text-web-small font-web-small text-text-muted">Templates</span>
          <span className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
            Choose an industry template
          </span>
          <span className="text-web-body font-web-body text-text-secondary">
            Each template is a complete starting site for its industry. Pick one, then personalize it in the editor.
          </span>
        </div>
        <div className="grid w-full grid-cols-3 gap-6 tablet:grid-cols-2 mobile:grid-cols-1">
          {TEMPLATE_LIST.map((t) => {
            const labels = cardLabels(t, TEMPLATE_LIST);
            return (
              <Link key={t.id} to={`/templates/${t.id}`} className="block">
                <Platform_TemplateCard
                  category={labels.secondary}
                  name={labels.primary}
                  media={<TemplateThumbnail id={t.id} bleed height={CARD_THUMB_HEIGHT} />}
                />
              </Link>
            );
          })}
        </div>
      </div>
    </SiteLayout>
  );
}
