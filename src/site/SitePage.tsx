// A static page owned by a template (for example the privacy policy). The layout is generic;
// the copy comes from the template's PageContent. Uses theme tokens, so it follows the site's theme.

import { resolveTokens } from "./document";
import type React from "react";
import { getBrandStyle, getThemeClass } from "./themes";
import type { PageContent } from "./template";
import type { SiteDocument } from "./types";

export function SitePage({ doc, content }: { doc: SiteDocument; content: PageContent }) {
  return (
    <div className={`${getThemeClass(doc)} flex w-full flex-col items-center bg-surface-page`} style={getBrandStyle(doc) as React.CSSProperties | undefined}>
      <article className="flex w-full max-w-[800px] flex-col items-start gap-6 px-16 pb-12 pt-24 mobile:px-4 mobile:pb-8 mobile:pt-12">
        {content.reviewNote && (
          <p role="note" className="w-full rounded-md border border-solid border-border-subtle bg-surface-subtle px-4 py-3 text-web-small font-web-small text-text-secondary">
            {content.reviewNote}
          </p>
        )}
        <span className="text-web-eyebrow font-web-eyebrow uppercase tracking-widest text-text-muted">{content.eyebrow}</span>
        <h1 className="text-web-heading-1 font-web-heading-1 text-text-primary mobile:text-web-heading-2 mobile:font-web-heading-2">
          {content.title}
        </h1>
        <p className="text-web-small font-web-small text-text-muted">Last updated: {content.lastUpdated}</p>
        <p className="text-web-body font-web-body text-text-secondary">{resolveTokens(content.intro, doc.brand)}</p>
      </article>
      <section className="flex w-full max-w-[800px] flex-col items-start gap-10 px-16 pb-24 mobile:gap-8 mobile:px-4 mobile:pb-12">
        {content.sections.map((s) => (
          <div key={s.heading} className="flex w-full flex-col items-start gap-3 border-t border-solid border-border-subtle pt-8">
            <h2 className="text-web-heading-3 font-web-heading-3 text-text-primary mobile:text-web-heading-4 mobile:font-web-heading-4">
              {resolveTokens(s.heading, doc.brand)}
            </h2>
            <p className="text-web-body font-web-body text-text-secondary">{resolveTokens(s.body, doc.brand)}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
