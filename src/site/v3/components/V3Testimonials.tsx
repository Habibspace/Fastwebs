// Client-facing v3 Testimonials components (Milestone 3C):
// - core.testimonials/signature-quote: Single monumental display quote with attribution and optional portrait
// - core.testimonials/editorial-voices: Repeatable multi-voice reflections structured with fine hairlines

import { hasV3MediaSource } from "../blueprint";
import { serviceIndexLabel } from "../contentDefaults";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3, MediaAssetV3 } from "../types";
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

function hasRenderableMedia(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return hasV3MediaSource(value as MediaAssetV3);
}

export function V3Testimonials({ section, variant, context }: V3SectionRenderProps) {
  const { doc } = context;
  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const showItemNumbers = section.options?.showItemNumbers !== false;
  const showPortrait = section.options?.showPortrait !== false;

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
