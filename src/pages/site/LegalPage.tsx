import React from "react";
import { SiteLayout } from "./SiteLayout";

export interface LegalSection {
  heading: string;
  body: string[];
}

interface LegalPageProps {
  title: string;
  sections: LegalSection[];
}

// Shared layout for Privacy and Terms. Copy is a draft pending legal review.
export function LegalPage({ title, sections }: LegalPageProps) {
  return (
    <SiteLayout>
      <article className="flex w-full max-w-[760px] flex-col gap-8 px-6 py-20 mobile:px-4 mobile:py-12">
        <div className="flex flex-col gap-3">
          <span className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
            {title}
          </span>
          <span className="text-web-small font-web-small text-text-muted">
            Draft. Requires legal review before launch.
          </span>
        </div>
        {sections.map((s) => (
          <section key={s.heading} className="flex flex-col gap-3">
            <span className="text-web-heading-3 font-web-heading-3 text-text-primary">{s.heading}</span>
            {s.body.map((p, i) => (
              <p key={i} className="text-web-body font-web-body text-text-secondary">
                {p}
              </p>
            ))}
          </section>
        ))}
      </article>
    </SiteLayout>
  );
}
