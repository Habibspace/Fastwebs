// Editorial & Visual Services compositions (Milestone 3B):
// - core.services/editorial-index: Full-width 12-column horizontal typographic directory with
//   oversized display service titles, tabular index numerals, fine rules, and optional links.
// - core.services/visual-portfolio: Photography-led service showcase supporting curated
//   editorial gallery grid and featured lead + secondary grid layouts.

import { optionalDisplayText, serviceIndexLabel } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { gridMediaSizes, V3_MEDIA_SIZES } from "../mediaSizes";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

function readListItems(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

function portfolioGridCols(count: number): string {
  if (count <= 1) return "grid-cols-1 max-w-2xl";
  if (count === 2 || count === 4) return "grid-cols-1 md:grid-cols-2";
  return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
}

function portfolioGridSizes(count: number): string {
  if (count <= 1) {
    return "(min-width: 768px) 672px, (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)";
  }
  if (count === 2 || count === 4) {
    return gridMediaSizes(2, 2);
  }
  return gridMediaSizes(3, 2);
}

export function renderEditorialServicesVariant({
  section,
  variant,
  context,
}: V3SectionRenderProps): React.JSX.Element | null {
  const { doc, page, interactive, onNavigate } = context;

  const rawEyebrow = typeof section.data.eyebrow === "string" ? section.data.eyebrow : "";
  const eyebrow = rawEyebrow ? interpolateBrandTokens(rawEyebrow, doc.brand) : "";
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const rawHeading = typeof section.data.heading === "string" ? section.data.heading : "";
  const heading = interpolateBrandTokens(rawHeading, doc.brand);
  const rawIntro = typeof section.data.intro === "string" ? section.data.intro : "";
  const intro = rawIntro ? interpolateBrandTokens(rawIntro, doc.brand) : "";
  const items = readListItems(section.data.items);

  if (variant.id === "editorial-index") {
    const showNumbers = section.options?.showNumbers !== false;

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
          {/* Full-width Editorial Header Band */}
          <div className="grid grid-cols-1 gap-6 pb-10 sm:pb-12 lg:grid-cols-12 lg:items-end lg:gap-10">
            <div className="lg:col-span-7">
              {showEyebrow ? (
                <div className="mb-4 flex items-center gap-3">
                  {showEyebrowRule ? (
                    <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
                  ) : null}
                  <p
                    data-v3-field="eyebrow"
                    className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
                  >
                    {eyebrow}
                  </p>
                </div>
              ) : null}

              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="max-w-[20ch] whitespace-pre-line text-[clamp(2rem,3.8vw,3.35rem)] font-normal leading-[1.08] tracking-[-0.022em] text-[var(--v3-text)]"
              >
                {heading}
              </h2>
            </div>

            {intro ? (
              <div className="lg:col-span-5 lg:flex lg:justify-end">
                <p
                  data-v3-field="intro"
                  className="max-w-[44ch] whitespace-pre-line text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base"
                >
                  {intro}
                </p>
              </div>
            ) : null}
          </div>

          {/* Horizontal Typographic Ledger */}
          <ul className="divide-y divide-[var(--v3-border-strong)] border-y border-[var(--v3-border-strong)]">
            {items.map((item, idx) => {
              const title =
                typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
              const description =
                typeof item.description === "string"
                  ? interpolateBrandTokens(item.description, doc.brand)
                  : "";
              const indexText = interpolateBrandTokens(
                serviceIndexLabel(item.indexLabel, idx),
                doc.brand,
              );
              const linkLabel = interpolateBrandTokens(
                optionalDisplayText(item.linkLabel, "Explore"),
                doc.brand,
              );
              const linkTarget = item.link as LinkTargetV3 | undefined;
              const hasLink = Boolean(linkTarget && linkTarget.value.trim() && linkLabel.trim());

              return (
                <li
                  key={item.id}
                  data-v3-item-id={item.id}
                  className="grid grid-cols-1 gap-4 py-7 sm:py-9 lg:grid-cols-12 lg:items-baseline lg:gap-8"
                >
                  {showNumbers ? (
                    <div className="lg:col-span-1">
                      {indexText.trim() ? (
                        <span
                          data-v3-field={`items[${idx}].indexLabel`}
                          className="tabular-nums text-xs font-medium tracking-[0.16em] text-[var(--v3-accent)]"
                        >
                          {indexText}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className={showNumbers ? "lg:col-span-5" : "lg:col-span-6"}>
                    <h3
                      data-v3-field={`items[${idx}].title`}
                      style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                      className="whitespace-pre-line text-[clamp(1.45rem,2.55vw,2.25rem)] font-medium leading-[1.12] tracking-[-0.018em] text-[var(--v3-text)]"
                    >
                      {title}
                    </h3>
                  </div>

                  <div className={hasLink ? "lg:col-span-4" : "lg:col-span-6"}>
                    <p
                      data-v3-field={`items[${idx}].description`}
                      className="max-w-[46ch] whitespace-pre-line text-sm leading-[1.68] text-[var(--v3-text-muted)] sm:text-[15px]"
                    >
                      {description}
                    </p>
                  </div>

                  {hasLink && linkTarget ? (
                    <div className="pt-1 lg:col-span-2 lg:flex lg:justify-end lg:pt-0">
                      <V3Link
                        target={linkTarget}
                        doc={doc}
                        currentPageId={page.id}
                        interactive={interactive}
                        onNavigate={onNavigate}
                        dataField={`items[${idx}].link`}
                        className="inline-flex items-center gap-2 whitespace-nowrap text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text)] underline decoration-[var(--v3-border-strong)] underline-offset-8 transition-colors hover:text-[var(--v3-accent)] hover:decoration-[var(--v3-accent)]"
                      >
                        <span data-v3-field={`items[${idx}].linkLabel`}>{linkLabel}</span>
                        <span aria-hidden="true">-&gt;</span>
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

  if (variant.id === "visual-portfolio") {
    const isAsymmetricLead = section.options?.layoutStyle === "asymmetric-lead";
    const isLandscape = section.options?.aspectRatio === "landscape";
    const showItemNumbers = section.options?.showItemNumbers !== false;
    const itemAspectClass = isLandscape ? "aspect-[4/3]" : "aspect-[4/5]";
    const defaultPortfolioLinkLabel = interpolateBrandTokens(
      optionalDisplayText(section.data.itemLinkLabel, "View Service"),
      doc.brand,
    );

    const leadItem = isAsymmetricLead && items.length > 0 ? items[0] : null;
    const leadIndexText = leadItem
      ? interpolateBrandTokens(serviceIndexLabel(leadItem.indexLabel, 0), doc.brand)
      : "";
    const leadLinkLabel = leadItem
      ? interpolateBrandTokens(
          optionalDisplayText(leadItem.linkLabel, defaultPortfolioLinkLabel),
          doc.brand,
        )
      : "";
    const gridItems = leadItem ? items.slice(1) : items;
    const gridIndexOffset = leadItem ? 1 : 0;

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
          {/* Editorial Header Band */}
          <div className="mb-10 grid grid-cols-1 gap-6 border-b border-[var(--v3-border)] pb-8 sm:mb-14 lg:grid-cols-12 lg:items-end lg:gap-10">
            <div className="lg:col-span-7">
              {showEyebrow ? (
                <div className="mb-4 flex items-center gap-3">
                  {showEyebrowRule ? (
                    <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
                  ) : null}
                  <p
                    data-v3-field="eyebrow"
                    className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
                  >
                    {eyebrow}
                  </p>
                </div>
              ) : null}

              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="max-w-[20ch] whitespace-pre-line text-[clamp(2rem,3.6vw,3.15rem)] font-normal leading-[1.09] tracking-[-0.022em] text-[var(--v3-text)]"
              >
                {heading}
              </h2>
            </div>

            {intro ? (
              <div className="lg:col-span-5 lg:flex lg:justify-end">
                <p
                  data-v3-field="intro"
                  className="max-w-[44ch] whitespace-pre-line text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base"
                >
                  {intro}
                </p>
              </div>
            ) : null}
          </div>

          {/* Optional Featured Lead Row */}
          {leadItem ? (
            <article
              data-v3-item-id={leadItem.id}
              className="group mb-12 grid grid-cols-1 gap-8 border-b border-[var(--v3-border)] pb-12 lg:grid-cols-12 lg:items-center lg:gap-12"
            >
              <div className="lg:col-span-7">
                <V3Media
                  media={leadItem.image}
                  fieldKey="items[0].image"
                  loading="lazy"
                  sizes={V3_MEDIA_SIZES.sevenTwelfths}
                  className={`${isLandscape ? "aspect-[4/3]" : "aspect-[5/4]"} w-full border border-[var(--v3-border)]`}
                  imgClassName="transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </div>

              <div className="lg:col-span-5">
                {showItemNumbers && leadIndexText.trim() ? (
                  <span
                    data-v3-field="items[0].indexLabel"
                    className="mb-3 block tabular-nums text-xs font-medium uppercase tracking-[0.16em] text-[var(--v3-accent)]"
                  >
                    {leadIndexText}
                  </span>
                ) : null}

                <h3
                  data-v3-field="items[0].title"
                  style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                  className="whitespace-pre-line text-[clamp(1.65rem,2.6vw,2.35rem)] font-medium leading-[1.12] tracking-[-0.018em] text-[var(--v3-text)]"
                >
                  {typeof leadItem.title === "string"
                    ? interpolateBrandTokens(leadItem.title, doc.brand)
                    : ""}
                </h3>

                <p
                  data-v3-field="items[0].description"
                  className="mt-4 max-w-[44ch] whitespace-pre-line text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base"
                >
                  {typeof leadItem.description === "string"
                    ? interpolateBrandTokens(leadItem.description, doc.brand)
                    : ""}
                </p>

                {typeof leadItem.meta === "string" && leadItem.meta.trim() ? (
                  <p
                    data-v3-field="items[0].meta"
                    className="mt-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text-muted)]"
                  >
                    {interpolateBrandTokens(leadItem.meta, doc.brand)}
                  </p>
                ) : null}

                {leadItem.link && (leadItem.link as LinkTargetV3).value?.trim() && leadLinkLabel.trim() ? (
                  <div className="mt-6">
                    <V3Link
                      target={leadItem.link as LinkTargetV3}
                      doc={doc}
                      currentPageId={page.id}
                      interactive={interactive}
                      onNavigate={onNavigate}
                      dataField="items[0].link"
                      className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text)] underline decoration-[var(--v3-border-strong)] underline-offset-8 transition-colors hover:text-[var(--v3-accent)] hover:decoration-[var(--v3-accent)]"
                    >
                      <span
                        data-v3-field={
                          typeof leadItem.linkLabel === "string" ? "items[0].linkLabel" : "itemLinkLabel"
                        }
                      >
                        {leadLinkLabel}
                      </span>
                      <span aria-hidden="true">-&gt;</span>
                    </V3Link>
                  </div>
                ) : null}
              </div>
            </article>
          ) : null}

          {/* Curated Visual Grid */}
          {gridItems.length > 0 ? (
            <div className={`grid gap-x-8 gap-y-12 ${portfolioGridCols(gridItems.length)}`}>
              {gridItems.map((item, offsetIdx) => {
                const realIdx = offsetIdx + gridIndexOffset;
                const title =
                  typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
                const description =
                  typeof item.description === "string"
                    ? interpolateBrandTokens(item.description, doc.brand)
                    : "";
                const meta =
                  typeof item.meta === "string" ? interpolateBrandTokens(item.meta, doc.brand) : "";
                const indexText = interpolateBrandTokens(
                  serviceIndexLabel(item.indexLabel, realIdx),
                  doc.brand,
                );
                const itemLinkLabel = interpolateBrandTokens(
                  optionalDisplayText(item.linkLabel, defaultPortfolioLinkLabel),
                  doc.brand,
                );
                const linkTarget = item.link as LinkTargetV3 | undefined;

                return (
                  <article
                    key={item.id}
                    data-v3-item-id={item.id}
                    className="group flex flex-col"
                  >
                    <V3Media
                      media={item.image}
                      fieldKey={`items[${realIdx}].image`}
                      loading="lazy"
                      sizes={portfolioGridSizes(gridItems.length)}
                      className={`${itemAspectClass} w-full border border-[var(--v3-border)]`}
                      imgClassName="transition-transform duration-500 group-hover:scale-[1.02]"
                    />

                    <div className="mt-5 flex flex-1 flex-col justify-between border-t border-[var(--v3-border)] pt-4">
                      <div>
                        <div className="flex items-baseline justify-between gap-4">
                          <h3
                            data-v3-field={`items[${realIdx}].title`}
                            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                            className="whitespace-pre-line text-xl font-medium leading-snug tracking-[-0.012em] text-[var(--v3-text)] sm:text-[1.35rem]"
                          >
                            {title}
                          </h3>
                          {showItemNumbers && indexText.trim() ? (
                            <span
                              data-v3-field={`items[${realIdx}].indexLabel`}
                              className="shrink-0 tabular-nums text-[11px] font-medium tracking-[0.14em] text-[var(--v3-accent)]"
                            >
                              {indexText}
                            </span>
                          ) : null}
                        </div>

                        <p
                          data-v3-field={`items[${realIdx}].description`}
                          className="mt-2.5 whitespace-pre-line text-sm leading-[1.68] text-[var(--v3-text-muted)]"
                        >
                          {description}
                        </p>

                        {meta.trim() ? (
                          <p
                            data-v3-field={`items[${realIdx}].meta`}
                            className="mt-2 text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text-muted)]"
                          >
                            {meta}
                          </p>
                        ) : null}
                      </div>

                      {linkTarget && linkTarget.value.trim() && itemLinkLabel.trim() ? (
                        <div className="mt-5">
                          <V3Link
                            target={linkTarget}
                            doc={doc}
                            currentPageId={page.id}
                            interactive={interactive}
                            onNavigate={onNavigate}
                            dataField={`items[${realIdx}].link`}
                            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text)] underline decoration-[var(--v3-border-strong)] underline-offset-6 transition-colors hover:text-[var(--v3-accent)] hover:decoration-[var(--v3-accent)]"
                          >
                            <span data-v3-field={`items[${realIdx}].linkLabel`}>{itemLinkLabel}</span>
                            <span aria-hidden="true">-&gt;</span>
                          </V3Link>
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return null;
}
