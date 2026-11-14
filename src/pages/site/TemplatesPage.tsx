import React from "react";
import { Link } from "react-router-dom";
import { Platform_TemplateCard } from "@/ui/components/Platform_TemplateCard";
import { Primitives_MediaFrame } from "@/ui/components/Primitives_MediaFrame";
import { FeatherImage } from "@subframe/core";
import { TEMPLATE_LIST } from "@/templates/registry";
import { SiteLayout } from "./SiteLayout";

// Main-website catalogue page. It only links to template pages and never renders them.
export default function TemplatesPage() {
  return (
    <SiteLayout>
      <div className="flex w-full max-w-[1200px] flex-col items-center gap-10 px-6 py-24 mobile:px-4 mobile:py-16">
        <div className="flex max-w-[760px] flex-col items-center gap-3 text-center">
          <span className="text-web-small font-web-small text-text-muted">Templates</span>
          <span className="text-web-heading-1 font-web-heading-1 text-text-primary">
            Choose an industry template
          </span>
          <span className="text-web-body font-web-body text-text-secondary">
            Each template is a complete starting site for its industry. Pick one, then personalize it in the editor.
          </span>
        </div>
        <div className="grid w-full grid-cols-3 gap-6 mobile:grid-cols-1">
          {TEMPLATE_LIST.map((t) => (
            <Link key={t.id} to={`/templates/${t.id}`} className="block">
              <Platform_TemplateCard
                category={t.category}
                name={t.name}
                media={
                  <Primitives_MediaFrame aspectRatio="16-9" corner="xl">
                    <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                  </Primitives_MediaFrame>
                }
              />
            </Link>
          ))}
        </div>
      </div>
    </SiteLayout>
  );
}
