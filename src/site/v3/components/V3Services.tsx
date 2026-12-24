// Client-facing v3 Services components:
// - core.services/cards: Editorial ruled architectural grid with tabular indices and optional cross-links
// - core.services/list: Asymmetric 2-column intro + ruled service rows

import { optionalDisplayText, serviceIndexLabel } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Link } from "./V3Link";
import { renderEditorialServicesVariant } from "./V3ServicesEditorial";
import { V3ServicesShowcase } from "./V3ServicesShowcase";
import { V3ServicesCategoryShowcase } from "./V3ServicesCategoryShowcase";

function readListItems(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) && typeof entry === "object" && !Array.isArray(entry) && typeof (entry as { id?: unknown }).id === "string",
  );
}

function gridColsClass(columns: unknown): string {
  switch (Number(columns)) {
    case 2:
      return "md:grid-cols-2";
    case 4:
      return "md:grid-cols-2 lg:grid-cols-4";
    case 3:
    default:
      return "md:grid-cols-2 lg:grid-cols-3";
  }
}

export function V3Services(props: V3SectionRenderProps) {
  const { section, variant, context } = props;
  if (variant.id === "showcase-carousel") {
    return <V3ServicesShowcase {...props} />;
  }
  if (variant.id === "category-showcase") {
    return <V3ServicesCategoryShowcase {...props} />;
  }
  if (variant.id === "editorial-index" || variant.id === "visual-portfolio") {
    return renderEditorialServicesVariant(props);
  }

  const { doc, page, interactive, onNavigate } = context;

  const rawEyebrow = typeof section.data.eyebrow === "string" ? section.data.eyebrow : "";
  const eyebrow = rawEyebrow ? interpolateBrandTokens(rawEyebrow, doc.brand) : "";
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const showItemNumbers = section.options?.showItemNumbers !== false;
  const rawHeading = typeof section.data.heading === "string" ? section.data.heading : "";
  const heading = interpolateBrandTokens(rawHeading, doc.brand);
  const rawIntro = typeof section.data.intro === "string" ? section.data.intro : "";
  const intro = rawIntro ? interpolateBrandTokens(rawIntro, doc.brand) : "";
  const items = readListItems(section.data.items);

  if (variant.id === "list") {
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
        <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-12">
          <div className="lg:col-span-4">
            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="whitespace-pre-line text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.12] tracking-[-0.015em]"
            >
              {heading}
            </h2>
            {intro ? (
              <p
                data-v3-field="intro"
                className="mt-4 max-w-[38ch] whitespace-pre-line text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base"
              >
                {intro}
              </p>
            ) : null}
          </div>

          <div className="lg:col-span-8">
            <ul className="divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)]">
              {items.map((item, idx) => {
                const title = typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
                const description =
                  typeof item.description === "string" ? interpolateBrandTokens(item.description, doc.brand) : "";
                    const indexText = interpolateBrandTokens(serviceIndexLabel(item.indexLabel, idx), doc.brand);
                    return (
                  <li
                    key={item.id}
                    data-v3-item-id={item.id}
                    className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-12 sm:gap-6 sm:py-7"
                  >
                    <div className="flex items-baseline gap-4 sm:col-span-5">
                      {showItemNumbers && indexText.trim() ? (
                        <span
                          data-v3-field={`items[${idx}].indexLabel`}
                          className="tabular-nums text-xs font-medium tracking-[0.12em] text-[var(--v3-accent)]"
                        >
                          {indexText}
                        </span>
                      ) : null}
                      <h3
                        data-v3-field={`items[${idx}].title`}
                        style={{ fontFamily: "var(--v3-font-display)" }}
                        className="whitespace-pre-line text-lg font-medium leading-snug text-[var(--v3-text)]"
                      >
                        {title}
                      </h3>
                    </div>
                    <p
                      data-v3-field={`items[${idx}].description`}
                      className="whitespace-pre-line text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:col-span-7"
                    >
                      {description}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>
    );
  }

  // core.services/cards — Editorial ruled grid
  const columnsClass = gridColsClass(section.options?.columns);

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
        <div className="max-w-2xl">
          {showEyebrow ? (
            <div className="mb-3 flex items-center gap-3">
              {showEyebrowRule ? (
                <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-6 bg-[var(--v3-accent)]" aria-hidden="true" />
              ) : null}
              <p
                data-v3-field="eyebrow"
                className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </p>
            </div>
          ) : null}
          <h2
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className="whitespace-pre-line text-[clamp(1.85rem,3.2vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.02em]"
          >
            {heading}
          </h2>
        </div>

        <div className={`mt-12 grid grid-cols-1 gap-x-10 gap-y-11 sm:mt-14 ${columnsClass}`}>
          {items.map((item, idx) => {
            const title = typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
            const description =
              typeof item.description === "string" ? interpolateBrandTokens(item.description, doc.brand) : "";
            const indexText = interpolateBrandTokens(serviceIndexLabel(item.indexLabel, idx), doc.brand);
            const linkLabel = interpolateBrandTokens(
              optionalDisplayText(item.linkLabel, "Learn more"),
              doc.brand,
            );
            const linkTarget = item.link as LinkTargetV3 | undefined;

            return (
              <article
                key={item.id}
                data-v3-item-id={item.id}
                className="flex flex-col justify-between border-t border-[var(--v3-border-strong)] pt-6"
              >
                <div>
                  {showItemNumbers && indexText.trim() ? (
                    <div className="mb-4 flex items-center justify-between">
                      <span
                        data-v3-field={`items[${idx}].indexLabel`}
                        className="tabular-nums text-xs font-medium tracking-[0.14em] text-[var(--v3-accent)]"
                      >
                        {indexText}
                      </span>
                    </div>
                  ) : null}

                  <h3
                    data-v3-field={`items[${idx}].title`}
                    style={{ fontFamily: "var(--v3-font-display)" }}
                    className="whitespace-pre-line text-xl font-medium leading-snug tracking-[-0.01em] text-[var(--v3-text)]"
                  >
                    {title}
                  </h3>

                  <p
                    data-v3-field={`items[${idx}].description`}
                    className="mt-3 whitespace-pre-line text-sm leading-[1.7] text-[var(--v3-text-muted)]"
                  >
                    {description}
                  </p>
                </div>

                {linkTarget && linkTarget.value.trim() && linkLabel.trim() ? (
                  <div className="mt-5">
                    <V3Link
                      target={linkTarget}
                      doc={doc}
                      currentPageId={page.id}
                      interactive={interactive}
                      onNavigate={onNavigate}
                      dataField={`items[${idx}].link`}
                      className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text)] underline decoration-[var(--v3-border-strong)] underline-offset-6 transition-colors hover:text-[var(--v3-accent)] hover:decoration-[var(--v3-accent)]"
                    >
                      <span data-v3-field={`items[${idx}].linkLabel`}>{linkLabel}</span>
                      <span aria-hidden="true">-&gt;</span>
                    </V3Link>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
