// Client-facing v3 Articles & Journal component:
// - core.articles/editorial-grid: Filterable editorial grid with category pills, photographs,
//   article titles, publication dates, optional excerpts, and optional destination links.

import { useState } from "react";
import { optionalDisplayText } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { gridMediaSizes } from "../mediaSizes";
import { V3Link } from "./V3Link";
import { V3Media } from "./V3Media";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function readItems(value: unknown): ListItemV3[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

export function V3Articles({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);

  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const showIntro = section.options?.showIntro !== false && Boolean(intro.trim());
  const showFilter = section.options?.showFilter !== false;
  const cols = Math.min(3, Math.max(2, Number(section.options?.columns ?? 3)));
  const featureFirst = section.options?.featureFirst === true;
  const columnsClass = cols === 2 ? "md:grid-cols-2" : featureFirst ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-2 lg:grid-cols-3";

  const items = readItems(section.data.items);
  const indexed = items.map((item, realIdx) => ({ item, realIdx }));

  const categories: string[] = [];
  for (const { item } of indexed) {
    const cat = typeof item.category === "string" ? item.category.trim() : "";
    if (cat && !categories.includes(cat)) categories.push(cat);
  }

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const activeFilter =
    selectedCategory !== "All" && categories.includes(selectedCategory) ? selectedCategory : "All";
  const visible =
    activeFilter === "All"
      ? indexed
      : indexed.filter(
          ({ item }) => (typeof item.category === "string" ? item.category.trim() : "") === activeFilter,
        );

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
        {(showEyebrow || heading.trim() || showIntro || (showFilter && categories.length > 1)) ? (
          <div className="mb-10 flex flex-col gap-6 border-b border-[var(--v3-border)] pb-8 sm:mb-12 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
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

              {heading.trim() ? (
                <h2
                  data-v3-field="heading"
                  style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                  className="whitespace-pre-line text-[clamp(1.9rem,3.4vw,2.95rem)] font-medium leading-[1.09] tracking-[-0.02em]"
                >
                  {heading}
                </h2>
              ) : null}

              {showIntro ? (
                <p
                  data-v3-field="intro"
                  className="mt-4 max-w-[54ch] text-base leading-[1.68] text-[var(--v3-text-muted)] whitespace-pre-line"
                >
                  {intro}
                </p>
              ) : null}
            </div>

            {showFilter && categories.length > 1 ? (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter articles by category">
                {["All", ...categories].map((cat) => {
                  const isActive = activeFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={isActive}
                      data-v3-filter={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`inline-flex min-h-[38px] cursor-pointer items-center border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                        isActive
                          ? "border-[var(--v3-primary)] bg-[var(--v3-primary)] text-[var(--v3-on-primary)]"
                          : "border-[var(--v3-border-strong)] bg-transparent text-[var(--v3-text)] hover:border-[var(--v3-accent)] hover:text-[var(--v3-accent)]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={`grid grid-cols-1 gap-x-8 gap-y-12 ${columnsClass}`}>
          {visible.map(({ item, realIdx }, index) => {
            const featured = featureFirst && visible.length > 1 && index === 0;
            const lone = featureFirst && visible.length === 1;
            const category = typeof item.category === "string" ? item.category.trim() : "";
            const title =
              typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
            const date = typeof item.date === "string" ? item.date.trim() : "";
            const excerpt =
              typeof item.excerpt === "string" ? interpolateBrandTokens(item.excerpt, doc.brand) : "";
            const linkLabel = interpolateBrandTokens(
              optionalDisplayText(item.linkLabel, "Read Article"),
              doc.brand,
            );
            const linkTarget = item.link as LinkTargetV3 | undefined;

            return (
              <article
                key={item.id}
                data-v3-item-id={item.id}
                data-v3-category={category}
                data-v3-stagger-item={section.motion === "stagger" && index < 4 ? "" : undefined}
                data-v3-stagger-observe={section.motion === "stagger" && index === 0 ? "" : undefined}
                className={`group flex min-w-0 flex-col ${featured ? (cols === 3 ? "lg:col-span-2" : "md:col-span-2") : lone ? "md:col-span-2 lg:col-span-2" : ""}`}
              >
                <V3Media
                  media={item.image}
                  fieldKey={`items[${realIdx}].image`}
                  loading="lazy"
                  sizes={featured || lone
                    ? "(min-width: 1280px) 620px, (min-width: 1024px) 50vw, (min-width: 768px) 90vw, calc(100vw - 40px)"
                    : featureFirst && cols === 3
                      ? "(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 47vw, calc(100vw - 40px)"
                      : gridMediaSizes(cols === 2 ? 2 : 3, 2)}
                  className={`${featured ? "aspect-[4/3] lg:aspect-[2/1]" : featureFirst && cols === 3 && !lone ? "aspect-[4/3] lg:aspect-square" : "aspect-[4/3]"} w-full border border-[var(--v3-border)]`}
                  motion={featureFirst ? "subtle-zoom" : undefined}
                  imgClassName={featureFirst ? undefined : "transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"}
                />

                <div className="mt-5 flex flex-1 flex-col border-t border-[var(--v3-border)] pt-4">
                  <div className="flex items-baseline justify-between gap-4 text-[11px] font-medium uppercase tracking-[0.14em]">
                    <span data-v3-field={`items[${realIdx}].category`} className="text-[var(--v3-accent)]">
                      {category}
                    </span>
                    {date ? (
                      <span
                        data-v3-field={`items[${realIdx}].date`}
                        className="shrink-0 tabular-nums text-[var(--v3-text-muted)]"
                      >
                        {date}
                      </span>
                    ) : null}
                  </div>

                  <h3
                    data-v3-field={`items[${realIdx}].title`}
                    style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                    className="mt-3 whitespace-pre-line text-xl font-medium leading-snug tracking-[-0.012em] text-[var(--v3-text)] sm:text-[1.35rem]"
                  >
                    {title}
                  </h3>

                  {excerpt.trim() ? (
                    <p
                      data-v3-field={`items[${realIdx}].excerpt`}
                      className="mt-2.5 text-sm leading-[1.68] text-[var(--v3-text-muted)] whitespace-pre-line"
                    >
                      {excerpt}
                    </p>
                  ) : null}

                  {linkTarget && linkTarget.value.trim() && linkLabel.trim() ? (
                    <div className="mt-5 pt-1">
                      <V3Link
                        target={linkTarget}
                        doc={doc}
                        currentPageId={page.id}
                        interactive={interactive}
                        onNavigate={onNavigate}
                        dataField={`items[${realIdx}].link`}
                        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[var(--v3-text)] underline decoration-[var(--v3-border-strong)] underline-offset-6 transition-colors hover:text-[var(--v3-accent)] hover:decoration-[var(--v3-accent)]"
                      >
                        <span data-v3-field={`items[${realIdx}].linkLabel`}>{linkLabel}</span>
                        <span aria-hidden="true">-&gt;</span>
                      </V3Link>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
