// Reusable product catalogue component (core.gallery/product-catalogue).
// Supports two display modes via section.options.layout:
// - "carousel": 4-card single-row editorial preview with category filter chips, sort, and prev/next pagination.
// - "grid": full catalogue with live search, category pills, in-stock toggle, sort, and 2/3/4 column switcher.
// All save/bookmark and Quick View interactions are strictly client-side / preview-only (no checkout backend).

import { photoHoverPreset } from "../interactionPresets";
import { useMemo, useState } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3, ListItemV3 } from "../types";
import { V3Link } from "./V3Link";
import { V3Dialog } from "./V3Dialog";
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

function parsePrice(raw: unknown): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  if (typeof raw !== "string") return 0;
  const numeric = Number(raw.replace(/[^0-9.]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
}

function itemInStock(item: ListItemV3): boolean {
  const raw = typeof item.availability === "string" ? item.availability.toLowerCase() : "";
  if (!raw) return true;
  if (raw.includes("wait") || raw.includes("made") || raw.includes("out")) return false;
  return true;
}

function strField(item: ListItemV3, key: string): string {
  const val = item[key];
  return typeof val === "string" ? val : "";
}

export function V3GalleryCatalogue({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const layout = section.options?.layout === "grid" ? "grid" : "carousel";
  const items = readItems(section.data.items);

  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
  const footerCtaLabel = interpolateBrandTokens(readText(section.data, "footerCtaLabel"), doc.brand);
  const footerCtaLink = asLinkTarget(section.data.footerCtaLink);
  const enquiryLink = asLinkTarget(section.data.enquiryLink);

  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"default" | "priceAsc" | "priceDesc" | "name">("default");
  const [gridCols, setGridCols] = useState<2 | 3 | 4>(layout === "grid" ? 3 : 4);
  const [pageStart, setPageStart] = useState(0);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [quickView, setQuickView] = useState<{ index: number; opener: HTMLElement } | null>(null);
  const quickViewIdx = quickView?.index ?? null;

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const cat = strField(item, "category").trim();
      if (!cat) continue;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return [
      { id: "all", label: "All", count: items.length },
      ...Array.from(counts.entries()).map(([label, count]) => ({
        id: label.toLowerCase(),
        label,
        count,
      })),
    ];
  }, [items]);

  const filteredWithIndex = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = items
      .map((item, sourceIdx) => ({ item, sourceIdx }))
      .filter(({ item }) => {
        const cat = strField(item, "category").trim().toLowerCase();
        if (activeCategory !== "all" && cat !== activeCategory) return false;
        if (inStockOnly && !itemInStock(item)) return false;
        if (query) {
          const hay = [
            strField(item, "title"),
            strField(item, "category"),
            strField(item, "specs"),
            strField(item, "materials"),
            strField(item, "designer"),
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      });

    if (sortBy === "priceAsc") {
      return [...list].sort((a, b) => parsePrice(a.item.price) - parsePrice(b.item.price));
    }
    if (sortBy === "priceDesc") {
      return [...list].sort((a, b) => parsePrice(b.item.price) - parsePrice(a.item.price));
    }
    if (sortBy === "name") {
      return [...list].sort((a, b) => strField(a.item, "title").localeCompare(strField(b.item, "title")));
    }
    return list;
  }, [items, activeCategory, inStockOnly, searchQuery, sortBy]);

  const pageSize = 4;
  const visibleEntries =
    layout === "carousel"
      ? filteredWithIndex.slice(pageStart, pageStart + pageSize)
      : filteredWithIndex;
  const totalPages = Math.max(1, Math.ceil(filteredWithIndex.length / pageSize));
  const currentPage = Math.floor(pageStart / pageSize) + 1;

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]));
  };

  const quickViewItem = quickViewIdx !== null ? items[quickViewIdx] : undefined;

  const gridClass =
    layout === "carousel"
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      : gridCols === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : gridCols === 4
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className="w-full border-t border-[var(--v3-border)] bg-[var(--v3-bg)] py-12 text-[var(--v3-text)] sm:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-12">
        {/* Heading Row */}
        {(heading.trim() || intro.trim()) ? (
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--v3-border)] pb-6 md:flex-row md:items-end">
            {heading.trim() ? (
              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)" }}
                className="text-[clamp(2rem,4vw,3.25rem)] font-medium tracking-tight text-[var(--v3-text)]"
              >
                {heading}
              </h2>
            ) : null}
            {intro.trim() ? (
              <p
                data-v3-field="intro"
                className="max-w-md text-sm leading-relaxed text-[var(--v3-text-muted)] sm:text-base md:text-right"
              >
                {intro}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Filter & Toolbar Row */}
        <div className="mt-6 flex flex-col gap-4 border-b border-[var(--v3-border)] pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Product categories" className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button" aria-pressed={active}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setPageStart(0);
                  }}
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className={`cursor-pointer border px-3 py-1.5 text-xs uppercase tracking-[0.14em] transition-colors sm:text-sm ${
                    active
                      ? "border-[var(--v3-primary)] bg-[var(--v3-primary)] text-[var(--v3-on-primary)]"
                      : "border-[var(--v3-border-strong)] bg-transparent text-[var(--v3-text)] hover:border-[var(--v3-primary)] hover:text-[var(--v3-primary)]"
                  }`}
                >
                  {cat.label} ({cat.count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {layout === "grid" ? (
              <>
                <label className="relative flex items-center">
                  <svg className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--v3-text-muted)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search pieces..."
                    aria-label="Search pieces"
                    className="w-44 border border-[var(--v3-border-strong)] bg-[var(--v3-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--v3-text)] placeholder:text-[var(--v3-text-muted)] focus:border-[var(--v3-primary)] focus:outline-none sm:w-52 sm:text-sm"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setInStockOnly((v) => !v)}
                  aria-pressed={inStockOnly}
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className={`cursor-pointer border px-3 py-1.5 text-xs uppercase tracking-[0.14em] transition-colors ${
                    inStockOnly
                      ? "border-[var(--v3-primary)] bg-[var(--v3-primary)]/10 text-[var(--v3-primary)]"
                      : "border-[var(--v3-border-strong)] text-[var(--v3-text-muted)] hover:text-[var(--v3-text)]"
                  }`}
                >
                  In stock only
                </button>

                <div className="hidden items-center border border-[var(--v3-border-strong)] sm:inline-flex" role="group" aria-label="Grid columns">
                  {([2, 3, 4] as const).map((cols) => (
                    <button
                      key={cols}
                      type="button"
                      onClick={() => setGridCols(cols)}
                      aria-pressed={gridCols === cols}
                      className={`cursor-pointer px-2.5 py-1.5 text-xs transition-colors ${
                        gridCols === cols
                          ? "bg-[var(--v3-text)] text-[var(--v3-bg)]"
                          : "text-[var(--v3-text-muted)] hover:text-[var(--v3-text)]"
                      }`}
                    >
                      <svg className="mr-1 inline h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                        <rect x="3" y="3" width="7" height="7" />
                        <rect x="14" y="3" width="7" height="7" />
                        <rect x="3" y="14" width="7" height="7" />
                        <rect x="14" y="14" width="7" height="7" />
                      </svg>
                      {cols}
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as typeof sortBy);
                setPageStart(0);
              }}
              aria-label="Sort catalogue"
              style={{ fontFamily: "var(--v3-font-condensed)" }}
              className="cursor-pointer border border-[var(--v3-border-strong)] bg-[var(--v3-surface)] px-3 py-1.5 text-xs uppercase tracking-[0.14em] text-[var(--v3-text)] focus:border-[var(--v3-primary)] focus:outline-none sm:text-sm"
            >
              <option value="default">Sort: Featured</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
              <option value="name">Alphabetical</option>
            </select>

            {savedIds.length > 0 ? (
              <span
                style={{ fontFamily: "var(--v3-font-condensed)" }}
                className="text-xs uppercase tracking-[0.14em] text-[var(--v3-primary)]"
              >
                Saved ({savedIds.length})
              </span>
            ) : null}
          </div>
        </div>

        {/* Product Grid */}
        {visibleEntries.length === 0 ? (
          <div className="py-16 text-center text-sm text-[var(--v3-text-muted)]">
            No pieces match the current filter.
          </div>
        ) : (
          <div className={`mt-8 grid gap-6 sm:gap-7 ${gridClass}`}>
            {visibleEntries.map(({ item, sourceIdx }) => {
              const title = interpolateBrandTokens(strField(item, "title"), doc.brand);
              const number = strField(item, "number");
              const category = strField(item, "category");
              const specs = strField(item, "specs");
              const price = strField(item, "price");
              const availability = strField(item, "availability");
              const isSaved = savedIds.includes(item.id);
              const inStock = itemInStock(item);

              return (
                <article
                  key={item.id}
                  data-v3-item-id={item.id}
                  className="group flex flex-col border border-[var(--v3-border)] bg-[var(--v3-bg)] transition-colors hover:border-[var(--v3-text)]/40"
                >
                  <div className="relative">
                    <V3Media
                      media={item.image}
                      photoHover={photoHoverPreset(section.options)} alternateMedia={item.alternateImage} revealCaption={specs || title} interactivePhoto={interactive} decorativePhotoMotion={context.decorativeMotion}
                      fieldKey={`items[${sourceIdx}].image`}
                      loading="lazy"
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      className="aspect-[4/5] w-full bg-[var(--v3-surface-muted)]"
                    />
                    <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
                      {number.trim() ? (
                        <span
                          style={{ fontFamily: "var(--v3-font-condensed)" }}
                          className="bg-[var(--v3-bg)]/90 px-2 py-0.5 text-[11px] uppercase tracking-[0.14em] text-[var(--v3-text)] backdrop-blur-xs"
                        >
                          {number}
                        </span>
                      ) : null}
                      {!inStock ? (
                        <span
                          style={{ fontFamily: "var(--v3-font-condensed)" }}
                          className="bg-[var(--v3-primary)] px-2 py-0.5 text-[11px] uppercase tracking-[0.14em] text-[var(--v3-on-primary)]"
                        >
                          Waitlist
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSave(item.id)}
                      aria-label={isSaved ? `Remove ${title} from saved list` : `Save ${title}`}
                      aria-pressed={isSaved}
                      className={`absolute top-3 right-3 inline-flex h-8 w-8 cursor-pointer items-center justify-center border transition-colors ${
                        isSaved
                          ? "border-[var(--v3-primary)] bg-[var(--v3-primary)] text-[var(--v3-on-primary)]"
                          : "border-[var(--v3-border)] bg-[var(--v3-bg)]/90 text-[var(--v3-text)] hover:border-[var(--v3-primary)] hover:text-[var(--v3-primary)]"
                      }`}
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                      </svg>
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div
                        style={{ fontFamily: "var(--v3-font-condensed)" }}
                        className="mb-1 flex items-center justify-between text-xs uppercase tracking-[0.14em] text-[var(--v3-text-muted)]"
                      >
                        <span data-v3-field={`items[${sourceIdx}].category`}>{category}</span>
                        {availability.trim() ? <span>{availability}</span> : null}
                      </div>
                      <h3
                        data-v3-field={`items[${sourceIdx}].title`}
                        style={{ fontFamily: "var(--v3-font-serif)" }}
                        className="text-lg font-medium leading-snug text-[var(--v3-text)] sm:text-xl"
                      >
                        {title}
                      </h3>
                      {specs.trim() ? (
                        <p
                          data-v3-field={`items[${sourceIdx}].specs`}
                          className="mt-1 text-xs text-[var(--v3-text-muted)] sm:text-sm"
                        >
                          {specs}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--v3-border)] pt-3.5">
                      <span
                        data-v3-field={`items[${sourceIdx}].price`}
                        style={{ fontFamily: "var(--v3-font-condensed)" }}
                        className="text-base tracking-wider text-[var(--v3-text)] tabular-nums sm:text-lg"
                      >
                        {price}
                      </span>
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={`Quick view ${title}`}
                        onClick={event => { if (interactive) setQuickView({ index: sourceIdx, opener: event.currentTarget }); }}
                        style={{ fontFamily: "var(--v3-font-condensed)" }}
                        className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--v3-border-strong)] px-3 py-1.5 text-xs uppercase tracking-[0.14em] text-[var(--v3-text)] transition-colors hover:border-[var(--v3-primary)] hover:bg-[var(--v3-primary)] hover:text-[var(--v3-on-primary)]"
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                        <span>Quick view</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Carousel Pagination */}
        {layout === "carousel" && totalPages > 1 ? (
          <div className="mt-8 flex items-center justify-between border-t border-[var(--v3-border)] pt-5">
            <span
              style={{ fontFamily: "var(--v3-font-condensed)" }}
              className="text-sm uppercase tracking-[0.16em] text-[var(--v3-text-muted)] tabular-nums"
            >
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPageStart((prev) => Math.max(0, prev - pageSize))}
                disabled={pageStart === 0}
                aria-label="Previous pieces"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-[var(--v3-border-strong)] text-[var(--v3-text)] transition-colors hover:border-[var(--v3-primary)] hover:text-[var(--v3-primary)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M11 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() =>
                  setPageStart((prev) => (prev + pageSize < filteredWithIndex.length ? prev + pageSize : prev))
                }
                disabled={pageStart + pageSize >= filteredWithIndex.length}
                aria-label="Next pieces"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-[var(--v3-border-strong)] text-[var(--v3-text)] transition-colors hover:border-[var(--v3-primary)] hover:text-[var(--v3-primary)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        ) : null}

        {/* Optional Footer CTA Button */}
        {footerCtaLabel.trim() && footerCtaLink ? (
          <div className="mt-10 border-t border-[var(--v3-primary)]/20 pt-8 text-center">
            <V3Link
              target={footerCtaLink}
              doc={doc}
              currentPageId={page.id}
              interactive={interactive}
              onNavigate={onNavigate}
              dataField="footerCtaLink"
              className="inline-block border border-[var(--v3-primary)] px-6 py-2.5 text-base uppercase tracking-[0.16em] text-[var(--v3-primary)] transition-colors hover:border-[var(--v3-text)] hover:text-[var(--v3-text)] sm:text-lg"
            >
              <span data-v3-field="footerCtaLabel" style={{ fontFamily: "var(--v3-font-condensed)" }}>
                {footerCtaLabel}
              </span>
            </V3Link>
          </div>
        ) : null}
      </div>

      {/* Demo-only Quick View Modal */}
      {interactive && quickViewItem && quickViewIdx !== null ? (
        <V3Dialog label={strField(quickViewItem, "title") || "Product quick view"}
          opener={quickView?.opener} onClose={() => setQuickView(null)} className="v3-quick-view">
          <div className="relative grid w-full grid-cols-1 border border-[var(--v3-border-strong)] bg-[var(--v3-bg)] text-[var(--v3-text)] md:grid-cols-12">
            <button
              type="button"
              onClick={() => setQuickView(null)}
              aria-label="Close quick view" data-v3-dialog-close
              className="absolute top-3 right-3 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-[var(--v3-border)] bg-[var(--v3-bg)]/95 text-[var(--v3-text)] hover:border-[var(--v3-primary)] hover:text-[var(--v3-primary)]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>

            <div className="md:col-span-6">
              <V3Media
                media={quickViewItem.image}
                fieldKey={`items[${quickViewIdx}].image`}
                loading="eager"
                sizes="(min-width: 768px) 440px, 95vw"
                className="aspect-[4/5] h-full w-full bg-[var(--v3-surface-muted)]"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
              <div>
                <p
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="text-xs uppercase tracking-[0.2em] text-[var(--v3-primary)]"
                >
                  {strField(quickViewItem, "number")} {strField(quickViewItem, "category")}
                </p>
                <h3
                  style={{ fontFamily: "var(--v3-font-serif)" }}
                  className="mt-1.5 text-2xl font-medium text-[var(--v3-text)] sm:text-3xl"
                >
                  {strField(quickViewItem, "title")}
                </h3>
                <p
                  style={{ fontFamily: "var(--v3-font-condensed)" }}
                  className="mt-2 text-2xl tracking-wider text-[var(--v3-primary)] tabular-nums"
                >
                  {strField(quickViewItem, "price")}
                </p>
                {strField(quickViewItem, "description").trim() ? (
                  <p className="mt-4 text-sm leading-relaxed text-[var(--v3-text-muted)]">
                    {strField(quickViewItem, "description")}
                  </p>
                ) : null}

                <dl className="mt-6 space-y-2 border-t border-[var(--v3-border)] pt-4 text-xs sm:text-sm">
                  {strField(quickViewItem, "dimensions") ? (
                    <div className="flex justify-between gap-4 border-b border-[var(--v3-border)] pb-2">
                      <dt style={{ fontFamily: "var(--v3-font-condensed)" }} className="uppercase tracking-wider text-[var(--v3-text-muted)]">
                        Dimensions
                      </dt>
                      <dd className="text-right font-medium">{strField(quickViewItem, "dimensions")}</dd>
                    </div>
                  ) : null}
                  {strField(quickViewItem, "materials") ? (
                    <div className="flex justify-between gap-4 border-b border-[var(--v3-border)] pb-2">
                      <dt style={{ fontFamily: "var(--v3-font-condensed)" }} className="uppercase tracking-wider text-[var(--v3-text-muted)]">
                        Materials
                      </dt>
                      <dd className="text-right">{strField(quickViewItem, "materials")}</dd>
                    </div>
                  ) : null}
                  {strField(quickViewItem, "finish") ? (
                    <div className="flex justify-between gap-4 border-b border-[var(--v3-border)] pb-2">
                      <dt style={{ fontFamily: "var(--v3-font-condensed)" }} className="uppercase tracking-wider text-[var(--v3-text-muted)]">
                        Finish
                      </dt>
                      <dd className="text-right">{strField(quickViewItem, "finish")}</dd>
                    </div>
                  ) : null}
                  {strField(quickViewItem, "designer") ? (
                    <div className="flex justify-between gap-4 border-b border-[var(--v3-border)] pb-2">
                      <dt style={{ fontFamily: "var(--v3-font-condensed)" }} className="uppercase tracking-wider text-[var(--v3-text-muted)]">
                        Designer
                      </dt>
                      <dd className="text-right">{strField(quickViewItem, "designer")}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => toggleSave(quickViewItem.id)}
                    style={{ fontFamily: "var(--v3-font-condensed)" }}
                    className={`flex-1 cursor-pointer border px-4 py-2.5 text-sm uppercase tracking-[0.16em] transition-colors ${
                      savedIds.includes(quickViewItem.id)
                        ? "border-[var(--v3-primary)] bg-[var(--v3-primary)] text-[var(--v3-on-primary)]"
                        : "border-[var(--v3-primary)] text-[var(--v3-primary)] hover:bg-[var(--v3-primary)] hover:text-[var(--v3-on-primary)]"
                    }`}
                  >
                    {savedIds.includes(quickViewItem.id) ? "Saved in preview" : "Save piece"}
                  </button>
                  {enquiryLink ? (
                    <V3Link
                      target={enquiryLink}
                      doc={doc}
                      currentPageId={page.id}
                      interactive={interactive}
                      onNavigate={onNavigate}
                      onAfterClick={() => setQuickView(null)}
                      className="flex-1 bg-[var(--v3-text)] px-4 py-2.5 text-center text-sm uppercase tracking-[0.16em] text-[var(--v3-bg)] transition-colors hover:bg-[var(--v3-primary)] hover:text-[var(--v3-on-primary)]"
                    >
                      <span style={{ fontFamily: "var(--v3-font-condensed)" }}>Enquire about piece</span>
                    </V3Link>
                  ) : null}
                </div>
                <p className="text-[11px] text-[var(--v3-text-muted)]">
                  Preview catalogue only — no live checkout or payment is connected.
                </p>
              </div>
            </div>
          </div>
        </V3Dialog>
      ) : null}
    </section>
  );
}
