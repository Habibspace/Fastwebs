// Client-facing v3 Testimonials components:
// - core.testimonials/signature-quote: Single monumental display quote with attribution and optional portrait
// - core.testimonials/editorial-voices: Repeatable multi-voice reflections structured with fine hairlines
// - core.testimonials/review-grid: Centered heading with hairline-ruled review grid and optional star ratings

import { hasV3MediaSource } from "../blueprint";
import { serviceIndexLabel } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3, MediaAssetV3 } from "../types";
import { V3Media } from "./V3Media";
import { V3TestimonialsFeaturedCard } from "./V3TestimonialsFeaturedCard";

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

function hasRenderableMedia(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return hasV3MediaSource(value as MediaAssetV3);
}

function parseStarRating(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^[1-5]$/.test(trimmed)) return Number(trimmed);
  }
  return null;
}

const REVIEW_GRIDS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
};

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`h-3.5 w-3.5 shrink-0 ${
        filled ? "text-[var(--v3-accent)]" : "text-[var(--v3-border-strong)] opacity-55"
      }`}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? undefined : "1.4"}
    >
      <path d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.51L10 14.42l-4.94 2.6.94-5.51-4-3.9 5.53-.8L10 1.8z" />
    </svg>
  );
}

export function V3Testimonials(props: V3SectionRenderProps) {
  if (props.variant.id === "featured-card") {
    return <V3TestimonialsFeaturedCard {...props} />;
  }
  const { section, variant, context } = props;
  const { doc } = context;
  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const showItemNumbers = section.options?.showItemNumbers !== false;
  const showPortrait = section.options?.showPortrait !== false;

  if (variant.id === "review-grid") {
    const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
    const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
    const showIntro = section.options?.showIntro !== false && Boolean(intro.trim());
    const showRatings = section.options?.showRatings !== false;
    const showReviewPortrait = section.options?.showPortrait === true;
    const showRole = section.options?.showRole !== false;
    const showNumbers = section.options?.showItemNumbers === true;

    const items = readItems(section.data.items);
    const requestedCols = section.options?.columns === 3 ? 3 : 2;
    const cols = Math.max(1, Math.min(items.length || 1, requestedCols));
    const gridClass = REVIEW_GRIDS[cols] ?? REVIEW_GRIDS[2];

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
            {showEyebrow ? (
              <p
                data-v3-field="eyebrow"
                className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </p>
            ) : null}
            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="whitespace-pre-line break-words text-[clamp(2rem,3.8vw,3.2rem)] font-normal leading-[1.08] tracking-[-0.022em]"
            >
              {heading}
            </h2>
            {showIntro ? (
              <p
                data-v3-field="intro"
                className="mx-auto mt-4 max-w-[54ch] whitespace-pre-line break-words text-base leading-[1.7] text-[var(--v3-text-muted)]"
              >
                {intro}
              </p>
            ) : null}
          </div>

          <div className={`mt-12 grid gap-x-10 gap-y-12 sm:mt-16 lg:gap-x-14 lg:gap-y-14 ${gridClass}`}>
            {items.map((item, idx) => {
              const quote = typeof item.quote === "string" ? interpolateBrandTokens(item.quote, doc.brand) : "";
              const author = typeof item.author === "string" ? interpolateBrandTokens(item.author, doc.brand) : "";
              const role = typeof item.role === "string" ? interpolateBrandTokens(item.role, doc.brand) : "";
              const indexText = interpolateBrandTokens(serviceIndexLabel(item.indexLabel, idx), doc.brand);
              const rating = showRatings ? parseStarRating(item.rating) : null;
              const hasAuthorPortrait = showReviewPortrait && hasRenderableMedia(item.portrait);
              const hasTopMeta = rating !== null || (showNumbers && Boolean(indexText.trim()));

              return (
                <article
                  key={item.id}
                  data-v3-item-id={item.id}
                  className="flex min-w-0 flex-col justify-between border-t border-[var(--v3-border-strong)] pt-6 sm:pt-8"
                >
                  <div>
                    {hasTopMeta ? (
                      <div className="mb-4 flex items-center justify-between gap-3">
                        {rating !== null ? (
                          <div
                            role="img"
                            aria-label={`${rating} out of 5 stars`}
                            data-v3-field={`items[${idx}].rating`}
                            data-v3-rating={rating}
                            className="inline-flex items-center gap-1"
                          >
                            {Array.from({ length: 5 }, (_, starIdx) => (
                              <StarIcon key={starIdx} filled={starIdx < rating} />
                            ))}
                          </div>
                        ) : (
                          <span />
                        )}
                        {showNumbers && indexText.trim() ? (
                          <span
                            data-v3-field={`items[${idx}].indexLabel`}
                            className="text-xs tabular-nums tracking-[0.15em] text-[var(--v3-text-muted)]"
                          >
                            {indexText}
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    <blockquote
                      data-v3-field={`items[${idx}].quote`}
                      style={{ fontFamily: "var(--v3-font-display)" }}
                      className="whitespace-pre-line break-words text-[clamp(1.2rem,1.65vw,1.45rem)] font-normal leading-[1.52] tracking-[-0.01em] text-[var(--v3-text)]"
                    >
                      “{quote}”
                    </blockquote>
                  </div>

                  <footer className="mt-7 flex items-center gap-3.5">
                    {hasAuthorPortrait ? (
                      <V3Media
                        media={item.portrait}
                        fieldKey={`items[${idx}].portrait`}
                        loading="lazy"
                        sizes="44px"
                        className="h-11 w-11 shrink-0 border border-[var(--v3-border)]"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p
                        data-v3-field={`items[${idx}].author`}
                        className="break-words text-sm font-medium text-[var(--v3-text)]"
                      >
                        {author}
                      </p>
                      {showRole && role.trim() ? (
                        <p
                          data-v3-field={`items[${idx}].role`}
                          className="mt-0.5 whitespace-pre-line break-words text-xs tracking-[0.02em] text-[var(--v3-text-muted)]"
                        >
                          {role}
                        </p>
                      ) : null}
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (variant.id === "editorial-voices") {
    const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
    const items = readItems(section.data.items);
    const cols = Math.min(3, Math.max(2, Number(section.options?.columns ?? 2)));
    const gridClass =
      cols === 3
        ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
        : "grid-cols-1 md:grid-cols-2";

    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        style={{ paddingBlock: "var(--v3-section-py)" }}
        className="w-full bg-[var(--v3-surface)] text-[var(--v3-text)]"
      >
        <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
          <div className="mb-10 max-w-2xl sm:mb-14">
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
              className="whitespace-pre-line text-[clamp(2rem,3.6vw,3.15rem)] font-normal leading-[1.09] tracking-[-0.022em]"
            >
              {heading}
            </h2>
          </div>

          <div className={`grid gap-x-10 gap-y-12 lg:gap-x-12 ${gridClass}`}>
            {items.map((item, idx) => {
              const quote = typeof item.quote === "string" ? interpolateBrandTokens(item.quote, doc.brand) : "";
              const author = typeof item.author === "string" ? interpolateBrandTokens(item.author, doc.brand) : "";
              const role = typeof item.role === "string" ? interpolateBrandTokens(item.role, doc.brand) : "";
              const indexText = interpolateBrandTokens(
                serviceIndexLabel(item.indexLabel, idx),
                doc.brand,
              );
              const hasPortrait = showPortrait && hasRenderableMedia(item.portrait);

              return (
                <article
                  key={item.id}
                  data-v3-item-id={item.id}
                  className="flex flex-col justify-between border-t border-[var(--v3-border-strong)] pt-6 sm:pt-8"
                >
                  <div>
                    {showItemNumbers && indexText.trim() ? (
                      <div className="mb-5 flex items-center justify-between text-xs tabular-nums tracking-[0.15em] text-[var(--v3-text-muted)]">
                        <span data-v3-field={`items[${idx}].indexLabel`}>{indexText}</span>
                      </div>
                    ) : null}

                    <blockquote
                      data-v3-field={`items[${idx}].quote`}
                      style={{ fontFamily: "var(--v3-font-display)" }}
                      className="text-[clamp(1.22rem,1.75vw,1.5rem)] font-normal leading-[1.48] tracking-[-0.01em] text-[var(--v3-text)] whitespace-pre-line"
                    >
                      “{quote}”
                    </blockquote>
                  </div>

                  <footer className="mt-8 flex items-center gap-3.5 border-t border-[var(--v3-border)] pt-4">
                    {hasPortrait ? (
                      <V3Media
                        media={item.portrait}
                        fieldKey={`items[${idx}].portrait`}
                        loading="lazy"
                        sizes="48px"
                        className="h-12 w-12 shrink-0 border border-[var(--v3-border)]"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p
                        data-v3-field={`items[${idx}].author`}
                        className="text-sm font-medium text-[var(--v3-text)]"
                      >
                        {author}
                      </p>
                      {role.trim() ? (
                        <p
                          data-v3-field={`items[${idx}].role`}
                          className="mt-0.5 whitespace-pre-line text-xs tracking-[0.02em] text-[var(--v3-text-muted)]"
                        >
                          {role}
                        </p>
                      ) : null}
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // core.testimonials/signature-quote
  const centered = section.options?.align === "center";
  const quote = interpolateBrandTokens(readText(section.data, "quote"), doc.brand);
  const author = interpolateBrandTokens(readText(section.data, "author"), doc.brand);
  const role = interpolateBrandTokens(readText(section.data, "role"), doc.brand);
  const hasPortrait = showPortrait && hasRenderableMedia(section.data.portrait);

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
        <div
          className={`flex flex-col ${
            centered ? "mx-auto max-w-4xl items-center text-center" : "max-w-4xl items-start text-left"
          }`}
        >
          {showEyebrow ? (
            <div className={`mb-6 flex items-center gap-3 ${centered ? "justify-center" : ""}`}>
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

          <span
            aria-hidden="true"
            style={{ fontFamily: "var(--v3-font-display)" }}
            className="mb-2 block text-5xl leading-none text-[var(--v3-accent)] opacity-70 sm:text-6xl"
          >
            “
          </span>

          <blockquote
            data-v3-field="quote"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className="max-w-[34ch] text-[clamp(1.65rem,3.35vw,2.95rem)] font-normal leading-[1.22] tracking-[-0.02em] text-[var(--v3-text)] whitespace-pre-line"
          >
            {quote}
          </blockquote>

          <footer
            className={`mt-10 flex w-full items-center gap-4 border-t border-[var(--v3-border)] pt-6 ${
              centered ? "justify-center" : "justify-start"
            }`}
          >
            {hasPortrait ? (
              <V3Media
                media={section.data.portrait}
                fieldKey="portrait"
                loading="lazy"
                sizes="56px"
                className="h-14 w-14 shrink-0 border border-[var(--v3-border)]"
              />
            ) : null}
            <div className={centered ? "text-left" : ""}>
              <p data-v3-field="author" className="text-sm font-medium tracking-[0.01em] text-[var(--v3-text)]">
                {author}
              </p>
              {role.trim() ? (
                <p data-v3-field="role" className="mt-0.5 whitespace-pre-line text-xs tracking-[0.03em] text-[var(--v3-text-muted)]">
                  {role}
                </p>
              ) : null}
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
}
