import { resolveV3LinkTarget } from "../blueprint";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3 } from "../types";
import { V3Link } from "./V3Link";

const FEATURED_POSITIONS = ["first", "second", "third", "fourth"];
const PACKAGE_GRIDS = [
  "grid-cols-1",
  "grid-cols-1 md:grid-cols-2",
  "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
];

export function V3Pricing({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const text = (value: unknown) =>
    typeof value === "string" ? interpolateBrandTokens(value, doc.brand) : "";
  const eyebrow = text(section.data.eyebrow);
  const intro = text(section.data.description);
  const items = Array.isArray(section.data.items) ? section.data.items : [];
  const columns = section.options?.columns;
  const count = Math.min(items.length, columns === 2 || columns === 4 ? columns : 3);
  const highlight = FEATURED_POSITIONS.indexOf(String(section.options?.highlightPackage ?? "second"));
  const showFeatures = section.options?.showFeatures !== false;
  const showBadges = section.options?.showBadges !== false;

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "var(--v3-section-py)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          {section.options?.showEyebrow !== false && eyebrow.trim() ? (
            <p data-v3-field="eyebrow" className="mb-4 text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]">
              {eyebrow}
            </p>
          ) : null}
          <h2
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className="whitespace-pre-line break-words text-[clamp(1.875rem,4vw,3rem)] font-medium leading-[1.08] tracking-[-0.025em]"
          >
            {text(section.data.heading)}
          </h2>
          {section.options?.showIntro !== false && intro.trim() ? (
            <p data-v3-field="description" className="mx-auto mt-5 max-w-[54ch] whitespace-pre-line break-words leading-[1.7] text-[var(--v3-text-muted)]">
              {intro}
            </p>
          ) : null}
        </div>

        <ul role="list" className={"mt-10 grid gap-4 lg:mt-14 " + PACKAGE_GRIDS[Math.max(0, count - 1)]}>
          {items.map((item, index) => {
            const featured = index === highlight;
            const field = "items[" + index + "].";
            const suffix = text(item.priceSuffix);
            const description = text(item.description);
            const badge = text(item.badge);
            const features = showFeatures
              ? text(item.features).split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean)
              : [];
            const ctaLabel = text(item.ctaLabel).trim();
            const ctaLink = item.ctaLink as LinkTargetV3 | undefined;
            const hasCta = Boolean(ctaLabel && resolveV3LinkTarget(ctaLink, doc, page.id));
            const panel = featured
              ? "border-[var(--v3-primary)] bg-[var(--v3-primary)] text-[var(--v3-on-primary)]"
              : "border-[var(--v3-border)] bg-[var(--v3-surface)]";
            const muted = featured ? "" : " text-[var(--v3-text-muted)]";
            const ctaClass = featured
              ? "border-[var(--v3-on-primary)] hover:bg-[var(--v3-on-primary)] hover:text-[var(--v3-primary)] focus-visible:outline-[var(--v3-on-primary)]"
              : "border-[var(--v3-border-strong)] hover:border-[var(--v3-text)] hover:bg-[var(--v3-surface-muted)] focus-visible:outline-[var(--v3-accent)]";

            return (
              <li
                key={item.id}
                data-v3-item-id={item.id}
                data-v3-pricing-featured={featured ? "true" : undefined}
                className={"flex min-w-0 flex-col border p-6 sm:p-7 xl:p-8 " + panel}
              >
                {showBadges && badge.trim() ? (
                  <p data-v3-field={field + "badge"} className="mb-3 break-words text-xs font-medium uppercase tracking-[0.12em]">
                    {badge}
                  </p>
                ) : null}
                <h3 data-v3-field={field + "title"} className="break-words text-lg font-medium">
                  {text(item.title)}
                </h3>
                <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span
                    data-v3-field={field + "price"}
                    style={{ fontFamily: "var(--v3-font-display)" }}
                    className="min-w-0 break-words text-[clamp(2rem,3vw,3rem)] font-medium leading-none tracking-[-0.035em]"
                  >
                    {text(item.price)}
                  </span>
                  {suffix.trim() ? (
                    <span data-v3-field={field + "priceSuffix"} className={"min-w-0 break-words text-sm" + muted}>{suffix}</span>
                  ) : null}
                </p>
                {description.trim() ? (
                  <p data-v3-field={field + "description"} className={"mt-4 whitespace-pre-line break-words text-sm leading-relaxed" + muted}>
                    {description}
                  </p>
                ) : null}
                {features.length > 0 ? (
                  <ul role="list" data-v3-field={field + "features"} className={"mt-6 grid gap-2.5 text-sm leading-relaxed" + muted}>
                    {features.map((feature, i) => (
                      <li key={i} className="flex items-baseline gap-2.5">
                        <span aria-hidden="true" className="shrink-0 text-xs">✓</span>
                        <span className="min-w-0 break-words">{feature}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {hasCta ? (
                  <div className="mt-auto pt-7">
                    <V3Link
                      target={ctaLink}
                      doc={doc}
                      currentPageId={page.id}
                      interactive={interactive}
                      onNavigate={onNavigate}
                      dataField={field + "ctaLabel"}
                      className={"inline-flex min-h-11 max-w-full items-center justify-center break-words border px-4 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 " + ctaClass}
                    >
                      <span className="min-w-0 break-words">{ctaLabel}</span>
                    </V3Link>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
