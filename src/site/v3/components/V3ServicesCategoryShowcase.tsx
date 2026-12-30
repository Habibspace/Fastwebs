// Reusable interactive numbered serif category directory with sticky preview card
// (core.services/category-showcase). Works cleanly in both live preview and Build Mode.

import { nextTabIndex } from "../rovingTabs";
import { useState } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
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

function asLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) {
    return undefined;
  }
  return obj as unknown as LinkTargetV3;
}

export function V3ServicesCategoryShowcase({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const items = readItems(section.data.items);
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;
  const activeItem = items[safeIndex];

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const badgePrefix = interpolateBrandTokens(readText(section.data, "badgePrefix"), doc.brand) || "ARCHIVE";
  const ctaLabel = interpolateBrandTokens(readText(section.data, "ctaLabel"), doc.brand) || "Explore";

  const activeTitle = activeItem && typeof activeItem.title === "string" ? interpolateBrandTokens(activeItem.title, doc.brand) : "";
  const activeIndexLabel = activeItem && typeof activeItem.indexLabel === "string" ? activeItem.indexLabel : String(safeIndex + 1).padStart(2, "0");
  const activeSubtitle = activeItem && typeof activeItem.featuredSubtitle === "string" ? interpolateBrandTokens(activeItem.featuredSubtitle, doc.brand) : "";
  const activeFeaturedTitle = activeItem && typeof activeItem.featuredTitle === "string" ? interpolateBrandTokens(activeItem.featuredTitle, doc.brand) : activeTitle;
  const activePrice = activeItem && typeof activeItem.priceLabel === "string" ? activeItem.priceLabel : "";
  const activeLink = activeItem ? asLinkTarget(activeItem.link) : undefined;

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className="w-full border-t border-[var(--v3-border)] bg-[var(--v3-bg)] py-14 text-[var(--v3-text)] sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-12">
        <div className="mb-8 flex flex-col justify-between gap-3 border-b border-[var(--v3-border)] pb-6 md:flex-row md:items-end">
          <div>
            {eyebrow.trim() ? (
              <p
                data-v3-field="eyebrow"
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="mb-2 text-sm uppercase tracking-[0.2em] text-[var(--v3-primary)]"
              >
                {eyebrow}
              </p>
            ) : null}
            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)" }}
              className="text-[clamp(2rem,4vw,3.25rem)] font-medium tracking-tight text-[var(--v3-text)]"
            >
              {heading}
            </h2>
          </div>
          {items.length > 0 ? (
            <p
              style={{ fontFamily: "var(--v3-font-condensed)" }}
              className="text-sm uppercase tracking-[0.16em] text-[var(--v3-text-muted)]"
            >
              {String(items.length).padStart(2, "0")} Categories
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Numbered Serif Directory */}
          <div role={interactive ? "tablist" : undefined} aria-label={interactive ? "Service categories" : undefined} aria-orientation={interactive ? "vertical" : undefined} className="divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)] lg:col-span-6">
            {items.map((item, idx) => {
              const isSelected = idx === safeIndex;
              const title = typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
              const indexLabel = typeof item.indexLabel === "string" && item.indexLabel.trim()
                ? item.indexLabel
                : String(idx + 1).padStart(2, "0");
              const countLabel = typeof item.countLabel === "string" ? item.countLabel : "";

              return (
                <button
                  key={item.id}
                  type="button"
                  data-v3-item-id={item.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  id={interactive ? `${section.id}-tab-${idx}` : undefined}
                  role={interactive ? "tab" : undefined} aria-selected={interactive ? isSelected : undefined}
                  aria-controls={interactive ? `${section.id}-category-panel` : undefined}
                  aria-pressed={!interactive ? isSelected : undefined}
                  tabIndex={interactive ? (isSelected ? 0 : -1) : undefined}
                  onKeyDown={interactive ? event => {
                    const next = nextTabIndex(event.key, idx, items.length, true);
                    if (next === undefined) return;
                    event.preventDefault(); setActiveIndex(next); event.currentTarget.ownerDocument.getElementById(`${section.id}-tab-${next}`)?.focus();
                  } : undefined}
                  className="group flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left transition-colors sm:py-4"
                >
                  <div className="flex min-w-0 items-baseline gap-4 sm:gap-6">
                    <span
                      data-v3-field={`items[${idx}].indexLabel`}
                      style={{ fontFamily: "var(--v3-font-condensed)" }}
                      className={`shrink-0 text-xs tracking-widest tabular-nums transition-colors sm:text-sm ${
                        isSelected ? "text-[var(--v3-primary)]" : "text-[var(--v3-text-muted)]"
                      }`}
                    >
                      {indexLabel}
                    </span>
                    <span
                      data-v3-field={`items[${idx}].title`}
                      style={{ fontFamily: "var(--v3-font-serif)" }}
                      className={`truncate text-2xl font-light tracking-tight transition-colors sm:text-3xl md:text-4xl lg:text-[40px] ${
                        isSelected
                          ? "text-[var(--v3-primary)]"
                          : "text-[var(--v3-text)] group-hover:text-[var(--v3-primary)]"
                      }`}
                    >
                      {title}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {countLabel.trim() ? (
                      <span
                        data-v3-field={`items[${idx}].countLabel`}
                        style={{ fontFamily: "var(--v3-font-condensed)" }}
                        className={`text-xs tracking-wider tabular-nums transition-colors sm:text-sm ${
                          isSelected ? "text-[var(--v3-primary)]" : "text-[var(--v3-text-muted)]"
                        }`}
                      >
                        [{countLabel}]
                      </span>
                    ) : null}
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className={`h-4 w-4 transition-all duration-200 sm:h-5 sm:w-5 ${
                        isSelected
                          ? "translate-x-0.5 -translate-y-0.5 text-[var(--v3-primary)] opacity-100"
                          : "text-[var(--v3-text-muted)] opacity-0 group-hover:opacity-70"
                      }`}
                    >
                      <path d="M7 17 17 7M7 7h10v10" />
                    </svg>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Sticky Preview Card */}
          {activeItem ? (
            <div id={interactive ? `${section.id}-category-panel` : undefined} role={interactive ? "tabpanel" : undefined} aria-labelledby={interactive ? `${section.id}-tab-${safeIndex}` : undefined} className="lg:sticky lg:top-24 lg:col-span-6">
              <div className="border border-[var(--v3-border)] bg-[var(--v3-surface)] p-4 shadow-[0_12px_36px_rgba(0,0,0,0.06)] sm:p-6 lg:p-7">
                <div className="relative">
                  <V3Media
                    media={activeItem.image}
                    fieldKey={`items[${safeIndex}].image`}
                    loading="lazy"
                    sizes="(min-width: 1024px) 46vw, 100vw"
                    className="aspect-[4/3] w-full bg-[var(--v3-surface-muted)] sm:aspect-[16/10]"
                  />
                  <div
                    style={{ fontFamily: "var(--v3-font-condensed)" }}
                    className="pointer-events-none absolute top-3 right-3 bg-[#1A1A1A]/85 px-2.5 py-1 text-[11px] uppercase tracking-widest text-white backdrop-blur-sm"
                  >
                    {badgePrefix} / {activeIndexLabel}
                  </div>
                </div>

                <div className="mt-5 flex flex-col justify-between gap-4 border-t border-[var(--v3-border)] pt-4 sm:mt-6 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p
                      style={{ fontFamily: "var(--v3-font-condensed)" }}
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--v3-primary)]"
                    >
                      {activeTitle}
                      {activePrice.trim() ? ` · ${activePrice}` : ""}
                    </p>
                    <h3
                      data-v3-field={`items[${safeIndex}].featuredTitle`}
                      style={{ fontFamily: "var(--v3-font-serif)" }}
                      className="mt-0.5 text-lg font-normal text-[var(--v3-text)] sm:text-xl"
                    >
                      {activeFeaturedTitle}
                    </h3>
                    {activeSubtitle.trim() ? (
                      <p
                        data-v3-field={`items[${safeIndex}].featuredSubtitle`}
                        className="mt-1 line-clamp-2 text-xs text-[var(--v3-text-muted)] sm:text-sm"
                      >
                        {activeSubtitle}
                      </p>
                    ) : null}
                  </div>

                  {activeLink ? (
                    <V3Link
                      target={activeLink}
                      doc={doc}
                      currentPageId={page.id}
                      interactive={interactive}
                      onNavigate={onNavigate}
                      className="inline-flex shrink-0 items-center justify-center gap-2 bg-[var(--v3-primary)] px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-[var(--v3-on-primary)] transition-colors hover:bg-[var(--v3-text)] sm:text-sm"
                    >
                      <span style={{ fontFamily: "var(--v3-font-condensed)" }}>
                        {ctaLabel} {activeTitle}
                      </span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M7 17 17 7M7 7h10v10" />
                      </svg>
                    </V3Link>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
