// Reusable v3 Services variant: core.services/showcase-carousel
// Asymmetric editorial intro paired with vertical rounded photographic cards, unboxed metadata,
// horizontal scroll-snap on mobile, and accessible prev/next controls when more than 3 items exist.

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
  if (typeof obj.type !== "string" || typeof obj.value !== "string" || !obj.value.trim()) return undefined;
  return obj as unknown as LinkTargetV3;
}

const ASPECT_CLASSES = {
  portrait: "aspect-[3/4]",
  square: "aspect-square",
  landscape: "aspect-[4/3]",
} as const;

export function V3ServicesShowcase({ section, context }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
  const items = readItems(section.data.items);
  const showEyebrow = section.options?.showEyebrow === true && Boolean(eyebrow.trim());
  const showControls = section.options?.showControls !== false;
  const aspectKey =
    section.options?.aspectRatio === "square" || section.options?.aspectRatio === "landscape"
      ? section.options.aspectRatio
      : "portrait";
  const roundedCards = section.options?.cardRadius !== "square";

  const visibleCount = 3;
  const maxStart = Math.max(0, items.length - visibleCount);
  const canScroll = maxStart > 0;
  const [startIndex, setStartIndex] = useState(0);
  const safeStart = Math.min(startIndex, maxStart);
  const desktopItems = canScroll ? items.slice(safeStart, safeStart + visibleCount) : items;

  const canPrev = canScroll && safeStart > 0;
  const canNext = canScroll && safeStart < maxStart;

  const renderCard = (item: ListItemV3, originalIndex: number, isMobile: boolean) => {
    const title = interpolateBrandTokens(typeof item.title === "string" ? item.title : "", doc.brand);
    const meta = interpolateBrandTokens(typeof item.meta === "string" ? item.meta : "", doc.brand);
    const description = interpolateBrandTokens(typeof item.description === "string" ? item.description : "", doc.brand);
    const link = asLinkTarget(item.link);
    const radiusClass = roundedCards ? "rounded-[16px] sm:rounded-[18px]" : "rounded-none";

    const mediaBlock = (
      <div className={`w-full overflow-hidden bg-[var(--v3-surface)] ${ASPECT_CLASSES[aspectKey]} ${radiusClass}`}>
        <V3Media
          media={item.image}
          fieldKey={`items[${originalIndex}].image`}
          sizes={isMobile ? "44vw" : "(max-width: 1024px) 32vw, 24vw"}
          loading="lazy"
          className="h-full w-full"
          imgClassName="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );

    const textBlock = (
      <div className="mt-3.5 min-w-0">
        <h3
          data-v3-field={`items[${originalIndex}].title`}
          style={{ fontFamily: "var(--v3-font-display)" }}
          className="break-words text-[15px] font-medium leading-[1.35] text-[var(--v3-text)] sm:text-[16px]"
        >
          {title}
        </h3>
        {meta.trim() ? (
          <p
            data-v3-field={`items[${originalIndex}].meta`}
            className="mt-1 break-words text-[13px] leading-[1.4] text-[var(--v3-text-muted)]"
          >
            {meta}
          </p>
        ) : null}
        {description.trim() ? (
          <p
            data-v3-field={`items[${originalIndex}].description`}
            className="mt-1.5 line-clamp-2 break-words text-[13px] leading-[1.55] text-[var(--v3-text-muted)]"
          >
            {description}
          </p>
        ) : null}
      </div>
    );

    return (
      <article key={item.id} data-v3-item-id={item.id} className="group min-w-0">
        {link ? (
          <V3Link
            target={link}
            doc={doc}
            currentPageId={page.id}
            interactive={interactive}
            onNavigate={onNavigate}
            className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--v3-accent)]"
          >
            {mediaBlock}
            {textBlock}
          </V3Link>
        ) : (
          <>
            {mediaBlock}
            {textBlock}
          </>
        )}
      </article>
    );
  };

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
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.28fr)_minmax(0,0.72fr)] lg:items-start lg:gap-10 xl:gap-14">
          <div className="max-w-[300px]">
            {showEyebrow ? (
              <p
                data-v3-field="eyebrow"
                className="mb-3 text-xs font-medium tracking-[0.06em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </p>
            ) : null}
            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)" }}
              className="text-balance whitespace-pre-line break-words text-[clamp(2.125rem,3.6vw,3.15rem)] font-medium leading-[1.08] tracking-[-0.028em] text-[var(--v3-text)]"
            >
              {heading}
            </h2>
            {intro.trim() ? (
              <p
                data-v3-field="intro"
                className="mt-3.5 whitespace-pre-line break-words text-[14px] leading-[1.6] text-[var(--v3-text-muted)] sm:mt-4 sm:text-[15px]"
              >
                {intro}
              </p>
            ) : null}
          </div>

          <div className="min-w-0">
            {/* Desktop 3-card grid */}
            <div className="hidden gap-5 sm:grid sm:grid-cols-3 lg:gap-6">
              {desktopItems.map((item) => {
                const origIdx = items.findIndex((entry) => entry.id === item.id);
                return renderCard(item, origIdx >= 0 ? origIdx : 0, false);
              })}
            </div>

            {/* Mobile horizontal scroll-snap strip */}
            <div className="-mx-5 flex gap-3.5 overflow-x-auto px-5 pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:hidden">
              {items.map((item, idx) => (
                <div key={item.id} className="w-[44%] min-w-[152px] shrink-0 snap-start">
                  {renderCard(item, idx, true)}
                </div>
              ))}
            </div>

            {/* Carousel controls render only when there are scrollable cards */}
            {showControls && canScroll ? (
              <div className="mt-6 hidden items-center justify-end gap-2.5 sm:flex">
                <button
                  type="button"
                  aria-label="Previous items"
                  disabled={!canPrev}
                  onClick={() => setStartIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--v3-border-strong)] bg-transparent text-[var(--v3-text)] transition-colors hover:border-[var(--v3-text)] hover:bg-[var(--v3-surface)] disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)]"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label="Next items"
                  disabled={!canNext}
                  onClick={() => setStartIndex((i) => Math.min(maxStart, i + 1))}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-transparent bg-[var(--v3-primary)] text-[var(--v3-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)]"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
