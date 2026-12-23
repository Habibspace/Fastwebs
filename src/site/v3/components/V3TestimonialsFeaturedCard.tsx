// Reusable v3 Testimonials variant: core.testimonials/featured-card
// Centered testimonial card carousel with adjacent peeking cards on desktop, smooth directional
// motion, side prev/next arrows, pagination dots, keyboard/swipe navigation, and single-item fallback.

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { hasV3MediaSource } from "../blueprint";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3, MediaAssetV3 } from "../types";
import { V3Media } from "./V3Media";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

function hasRenderableMedia(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return hasV3MediaSource(value as MediaAssetV3);
}

interface TestimonialSlide {
  id: string;
  quote: string;
  author: string;
  role: string;
  portrait?: unknown;
  fieldPrefix: string;
}

function readSlides(data: Record<string, unknown>, brand: V3SectionRenderProps["context"]["doc"]["brand"]): TestimonialSlide[] {
  if (Array.isArray(data.items) && data.items.length > 0) {
    const valid = data.items.filter(
      (entry): entry is ListItemV3 =>
        Boolean(entry) &&
        typeof entry === "object" &&
        !Array.isArray(entry) &&
        typeof (entry as { id?: unknown }).id === "string",
    );
    if (valid.length > 0) {
      return valid.map((item, idx) => ({
        id: item.id,
        quote: interpolateBrandTokens(typeof item.quote === "string" ? item.quote : "", brand),
        author: interpolateBrandTokens(typeof item.author === "string" ? item.author : "", brand),
        role: interpolateBrandTokens(typeof item.role === "string" ? item.role : "", brand),
        portrait: item.portrait,
        fieldPrefix: `items[${idx}].`,
      }));
    }
  }

  const singleQuote = interpolateBrandTokens(readText(data, "quote"), brand);
  if (!singleQuote.trim()) return [];
  return [
    {
      id: "testimonial-single",
      quote: singleQuote,
      author: interpolateBrandTokens(readText(data, "author"), brand),
      role: interpolateBrandTokens(readText(data, "role"), brand),
      portrait: data.portrait,
      fieldPrefix: "",
    },
  ];
}

function circularOffset(index: number, active: number, count: number): number {
  let diff = ((index - active) % count + count) % count;
  if (diff > Math.floor(count / 2)) {
    diff -= count;
  }
  return diff;
}

function TestimonialCard({
  slide,
  showPortrait,
  showQuoteMark,
  isCenter,
}: {
  slide: TestimonialSlide;
  showPortrait: boolean;
  showQuoteMark: boolean;
  isCenter: boolean;
}) {
  const renderPortrait = showPortrait && hasRenderableMedia(slide.portrait);
  const initials = slide.author
    .replace(/\([^)]*\)/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <figure
      className={`flex h-full w-full flex-col justify-between rounded-[22px] bg-[var(--v3-surface)] p-7 sm:rounded-[26px] sm:p-10 lg:p-12 transition-shadow duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isCenter ? "shadow-[0_18px_48px_-28px_rgba(18,22,28,0.22)]" : ""
      }`}
    >
      <div>
        {showQuoteMark ? (
          <span
            aria-hidden="true"
            className="block font-serif text-[46px] leading-[0.8] text-[var(--v3-accent)] sm:text-[54px]"
          >
            &ldquo;
          </span>
        ) : null}

        <blockquote
          data-v3-field={`${slide.fieldPrefix}quote`}
          className={`${showQuoteMark ? "mt-3 sm:mt-4" : ""} max-w-[58ch] whitespace-pre-line break-words text-[15px] leading-[1.65] text-[var(--v3-text)] sm:text-[18px] sm:leading-[1.6]`}
        >
          {slide.quote}
        </blockquote>
      </div>

      <figcaption className="mt-6 flex items-center gap-3.5 sm:mt-8 sm:gap-4">
        {renderPortrait ? (
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[var(--v3-surface-muted)] sm:h-12 sm:w-12">
            <V3Media
              media={slide.portrait}
              fieldKey={`${slide.fieldPrefix}portrait`}
              sizes="48px"
              loading="lazy"
              className="h-full w-full"
              imgClassName="object-top"
            />
          </div>
        ) : showPortrait && initials ? (
          <div
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--v3-primary)] text-[13px] font-semibold tracking-[0.02em] text-[var(--v3-on-primary)] sm:h-12 sm:w-12"
          >
            {initials}
          </div>
        ) : null}
        <div className="min-w-0">
          <p
            data-v3-field={`${slide.fieldPrefix}author`}
            style={{ fontFamily: "var(--v3-font-display)" }}
            className="truncate text-[14px] font-medium leading-[1.3] text-[var(--v3-text)] sm:text-[15px]"
          >
            {slide.author}
          </p>
          {slide.role.trim() ? (
            <p
              data-v3-field={`${slide.fieldPrefix}role`}
              className="mt-0.5 break-words text-[12px] leading-[1.4] text-[var(--v3-text-muted)] sm:text-[13px]"
            >
              {slide.role}
            </p>
          ) : null}
        </div>
      </figcaption>
    </figure>
  );
}

export function V3TestimonialsFeaturedCard({ section, context }: V3SectionRenderProps) {
  const { doc } = context;
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const slides = readSlides(section.data, doc.brand);
  const showHeading = section.options?.showHeading !== false && Boolean(heading.trim());
  const showPortrait = section.options?.showPortrait !== false;
  const showQuoteMark = section.options?.showQuoteMark !== false;
  const showArrows = section.options?.showArrows !== false;
  const showDots = section.options?.showDots !== false;

  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);

  if (slides.length === 0) return null;

  const count = slides.length;
  const safeActive = ((activeIndex % count) + count) % count;
  const isCarousel = count > 1;

  const goPrev = () => setActiveIndex((idx) => (idx - 1 + count) % count);
  const goNext = () => setActiveIndex((idx) => (idx + 1) % count);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isCarousel) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!isCarousel) return;
    pointerStartX.current = event.clientX;
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!isCarousel || pointerStartX.current === null) return;
    const delta = event.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) goNext();
    else goPrev();
  };

  const arrowBtnBaseClass =
    "h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--v3-border-strong)] bg-[var(--v3-bg)]/95 text-[var(--v3-text)] shadow-sm backdrop-blur-sm transition-colors duration-200 hover:border-[var(--v3-primary)] hover:bg-[var(--v3-primary)] hover:text-[var(--v3-on-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)]";

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "var(--v3-section-py)" }}
      className="w-full overflow-x-clip bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        {showHeading ? (
          <h2
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)" }}
            className={`mb-7 text-balance text-[clamp(2.125rem,3.6vw,3.15rem)] font-medium leading-[1.08] tracking-[-0.028em] text-[var(--v3-text)] sm:mb-10 ${
              isCarousel ? "mx-auto max-w-3xl text-center" : "max-w-3xl"
            }`}
          >
            {heading}
          </h2>
        ) : null}

        {!isCarousel ? (
          <div className="max-w-[760px]">
            <TestimonialCard
              slide={slides[0]}
              showPortrait={showPortrait}
              showQuoteMark={showQuoteMark}
              isCenter
            />
          </div>
        ) : (
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label={heading || "Client testimonials"}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              pointerStartX.current = null;
            }}
            className="relative select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--v3-accent)]"
          >
            {/* Side-by-side carousel stage: grid stacks all slides for smooth zero-jump height */}
            <div className="relative overflow-hidden py-4">
              <div className="grid grid-cols-1 items-stretch">
                {slides.map((slide, idx) => {
                  const offset = circularOffset(idx, safeActive, count);
                  const isCenter = offset === 0;
                  const isLeft = offset === -1;
                  const isRight = offset === 1;
                  const isVisibleSide = isLeft || isRight;

                  const translateClass = isCenter
                    ? "translate-x-0 scale-100 opacity-100 z-20"
                    : isLeft
                      ? "-translate-x-[calc(100%+1.5rem)] scale-[0.91] opacity-40 z-10 hover:opacity-65 cursor-pointer"
                      : isRight
                        ? "translate-x-[calc(100%+1.5rem)] scale-[0.91] opacity-40 z-10 hover:opacity-65 cursor-pointer"
                        : offset < 0
                          ? "-translate-x-[calc(200%+3rem)] scale-[0.84] opacity-0 pointer-events-none z-0"
                          : "translate-x-[calc(200%+3rem)] scale-[0.84] opacity-0 pointer-events-none z-0";

                  return (
                    <div
                      key={slide.id}
                      data-v3-item-id={slide.id}
                      aria-hidden={!isCenter}
                      onClick={isVisibleSide ? () => setActiveIndex(idx) : undefined}
                      style={{ gridArea: "1 / 1" }}
                      className={`mx-auto w-full max-w-[680px] transform-gpu transition-[transform,opacity] duration-[560ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:w-[74%] md:w-[68%] lg:w-[62%] ${translateClass}`}
                    >
                      <TestimonialCard
                        slide={slide}
                        showPortrait={showPortrait}
                        showQuoteMark={showQuoteMark}
                        isCenter={isCenter}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Left & right soft edge fades on desktop to keep focus on the center card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-16 bg-gradient-to-r from-[var(--v3-bg)] to-transparent sm:block lg:w-24"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-16 bg-gradient-to-l from-[var(--v3-bg)] to-transparent sm:block lg:w-24"
              />

              {/* Desktop / Tablet side arrows flanking the active middle card */}
              {showArrows ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous testimonial"
                    onClick={goPrev}
                    className={`${arrowBtnBaseClass} absolute top-1/2 left-1 z-30 hidden -translate-y-1/2 sm:inline-flex md:left-3 lg:left-6`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label="Next testimonial"
                    onClick={goNext}
                    className={`${arrowBtnBaseClass} absolute top-1/2 right-1 z-30 hidden -translate-y-1/2 sm:inline-flex md:right-3 lg:right-6`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>
                </>
              ) : null}
            </div>

            {/* Bottom controls: mobile arrows + accessible slide indicator dots */}
            {(showDots || showArrows) ? (
              <div className="mt-4 flex items-center justify-center gap-4 sm:mt-5">
                {showArrows ? (
                  <button
                    type="button"
                    aria-label="Previous testimonial"
                    onClick={goPrev}
                    className={`${arrowBtnBaseClass} inline-flex sm:hidden`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>
                ) : null}

                {showDots ? (
                  <div className="flex items-center gap-2" role="tablist" aria-label="Choose testimonial">
                    {slides.map((slide, idx) => {
                      const active = idx === safeActive;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Show testimonial ${idx + 1} of ${count}`}
                          onClick={() => setActiveIndex(idx)}
                          className={`h-2 cursor-pointer rounded-full transition-all duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)] ${
                            active
                              ? "w-7 bg-[var(--v3-primary)]"
                              : "w-2 bg-[var(--v3-border-strong)] hover:bg-[var(--v3-text-muted)]"
                          }`}
                        />
                      );
                    })}
                  </div>
                ) : null}

                {showArrows ? (
                  <button
                    type="button"
                    aria-label="Next testimonial"
                    onClick={goNext}
                    className={`${arrowBtnBaseClass} inline-flex sm:hidden`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>
                ) : null}
              </div>
            ) : null}

            <span className="sr-only" aria-live="polite">
              Showing testimonial {safeActive + 1} of {count}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
