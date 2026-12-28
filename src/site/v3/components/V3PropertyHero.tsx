import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3Media } from "./V3Media";
import { V3Link } from "./V3Link";
import type { LinkTargetV3, ListItemV3 } from "../types";

export function V3PropertyHero({section, context}: V3SectionRenderProps) {
  const {doc, page, interactive, onNavigate} = context;
  const data = section.data;
  const t = (value: unknown) => typeof value === "string" ? interpolateBrandTokens(value, doc.brand) : "";
  const link = (target: unknown) => target && typeof target === "object" ? target as LinkTargetV3 : undefined;
  const chips = Array.isArray(data.items) ? data.items as ListItemV3[] : [];
  return (
    <section id={section.id} data-v3-section-id={section.id} data-v3-section-type={section.type}
      data-v3-section-variant={section.variant} data-v3-role="body" className="w-full bg-[var(--v3-bg)] py-5 text-[var(--v3-text)] sm:py-7">
      <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] gap-5 px-4 sm:px-7 md:grid-cols-[1.04fr_1fr] md:items-center lg:gap-10 lg:px-10">
        <V3Media media={data.media} fieldKey="media" loading="eager" fetchPriority="high" sizes="(min-width:768px) 49vw, 100vw"
          className="order-2 aspect-[1.12] rounded-2xl md:order-none" />
        <div className="min-w-0">
          <h1 data-v3-field="heading" className="max-w-[13ch] whitespace-pre-line text-[clamp(2.45rem,5.2vw,5.35rem)] leading-[.98] tracking-[-.068em]"
            style={{fontFamily:"var(--v3-font-display)"}}>{t(data.heading)}</h1>
          <p data-v3-field="body" className="mt-3 max-w-[48ch] text-sm text-[var(--v3-text-muted)] lg:mt-4 lg:text-base">{t(data.body)}</p>
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Explore options">
            {chips.map((item, i) => <V3Link key={item.id} target={link(item.link)} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate}
              dataField={`items[${i}].title`} className="inline-flex min-h-10 items-center rounded-full border border-[var(--v3-border)] px-3 text-xs font-medium hover:bg-[var(--v3-surface-muted)]">{t(item.title)}</V3Link>)}
          </div>
          {section.options?.showFeature !== false && <div className="mt-5 grid min-h-32 grid-cols-[1.4fr_1fr] overflow-hidden rounded-2xl bg-[#1b1615] text-white lg:mt-7">
            <div className="flex flex-col justify-center p-4 lg:p-6">
              <p data-v3-field="featureEyebrow" className="mb-2 text-[10px] uppercase tracking-[.16em] text-white/70">{t(data.featureEyebrow)}</p>
              <p data-v3-field="featureTitle" className="text-lg leading-tight lg:text-2xl">{t(data.featureTitle)}</p>
              <V3Link target={link(data.featureLink)} doc={doc} currentPageId={page.id} interactive={interactive} onNavigate={onNavigate}
                dataField="featureLabel" className="mt-2 w-fit text-xs underline underline-offset-4">{t(data.featureLabel)}</V3Link>
            </div>
            <V3Media media={data.featureMedia} fieldKey="featureMedia" className="h-full w-full" sizes="(min-width:768px) 20vw, 40vw" />
          </div>}
        </div>
      </div>
    </section>
  );
}
