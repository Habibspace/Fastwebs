import { resolvePhotoScrim } from "../themeFinishes";
// Client-facing v3 Hero components:
// - core.hero/split-photo: Editorial split with strong asymmetric typography and architectural focal frame
// - core.hero/immersive: Full-bleed photographic canvas with dark contrast scrim and inverse actions
// - core.hero/centered: Clean centered typographic hero

import type { CSSProperties } from "react";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3Button, V3ButtonGroup, type V3ButtonEnv } from "./V3Button";
import { renderCreativeHeroVariant } from "./V3HeroCreative";
import { renderContainedBannerHero } from "./V3HeroContainedBanner";
import { renderPosterHeroVariant } from "./V3HeroPoster";
import { V3Media } from "./V3Media";
import { V3HeroCinematic } from "./V3HeroCinematic";
import { V3HeroCurvedAtelier } from "./V3HeroCurvedAtelier";
import { V3HeroDepthLayer } from "./V3HeroDepthLayer";

function readTextField(sectionData: Record<string, unknown>, key: string): string {
  const val = sectionData[key];
  return typeof val === "string" ? val : "";
}

export function V3Hero(props: V3SectionRenderProps) {
  const { section, variant, context } = props;
  const { doc, page, headerMode, interactive, onNavigate } = context;

  const eyebrow = interpolateBrandTokens(readTextField(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readTextField(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readTextField(section.data, "body"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;

  const buttonEnv: V3ButtonEnv = {
    section,
    variant,
    doc,
    currentPageId: page.id,
    interactive,
    onNavigate,
  };

  const creative = renderCreativeHeroVariant(props, buttonEnv);
  if (creative) return creative;

  const contained = renderContainedBannerHero(props, buttonEnv);
  if (contained) return contained;

  const poster = renderPosterHeroVariant(props);
  if (poster) return poster;

  if (variant.id === "cinematic-video") return <V3HeroCinematic {...props} buttonEnv={buttonEnv} />;
  if (variant.id === "curved-atelier") return <V3HeroCurvedAtelier {...props} buttonEnv={buttonEnv} />;
  if (variant.id === "depth-layer") return <V3HeroDepthLayer {...props} buttonEnv={buttonEnv} />;

  if (variant.id === "immersive") {
    const photoScrim = resolvePhotoScrim(doc.design, section, variant);
    const centered = section.options?.contentAlign === "center";
    const editorial = section.options?.contentAlign === "editorial-left";
    // Intentional display-font overrides can be much wider than the authored face.
    // Bound realistic long words without changing original template typography.
    const longestWord = Math.max(0, ...heading.split(/\s+/u).map(word => Array.from(word).length));
    const editorialWordFit = editorial && doc.design.typography?.displayFontId && longestWord >= 11
      ? `max(1.8rem, calc(min(100vw - 2.5rem, 41rem) / ${Math.min(longestWord, 24) * .84}))`
      : undefined;
    const overlayClearance = headerMode === "overlay" ? "pt-28 sm:pt-36" : "pt-20 sm:pt-28";

    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        className={`relative flex w-full flex-col overflow-hidden bg-[#141311] text-white ${editorial ? "min-h-[max(36rem,var(--v3-hero-immersive-min,101svh))] sm:min-h-[max(40rem,var(--v3-hero-immersive-min-sm,101svh))]" : "min-h-[var(--v3-hero-immersive-min,78vh)] sm:min-h-[var(--v3-hero-immersive-min-sm,84vh)]"}`}
      >
        <div className="absolute inset-0">
          <V3Media
            media={section.data.media}
            fieldKey="media"
            loading="eager"
            sizes={editorial ? "(max-width: 639px) 920px, 100vw" : "100vw"}
            fetchPriority="high"
            className="h-full w-full"
          />
          <div
            aria-hidden="true"
            style={photoScrim ? { background: photoScrim } : undefined}
            data-v3-photo-scrim={photoScrim ? section.options?.photoScrim as string : undefined}
            className={
              centered
                ? "pointer-events-none absolute inset-0 bg-black/55"
                : editorial
                  ? "pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(13,10,8,.94),rgba(13,10,8,.15)_75%),linear-gradient(180deg,rgba(13,10,8,.52),transparent_26%)] md:bg-[linear-gradient(90deg,rgba(13,10,8,.78),rgba(13,10,8,.44)_43%,transparent_80%),linear-gradient(180deg,rgba(13,10,8,.44),transparent_26%)]"
                  : "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-black/48 to-black/32"
            }
          />
        </div>

        <div
          className={`pointer-events-none relative z-10 mx-auto flex w-full max-w-[var(--v3-content-max)] flex-1 flex-col px-5 pb-14 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24 ${overlayClearance} ${
            centered ? "items-center justify-center text-center" : editorial ? "items-start justify-end text-left md:justify-center" : "items-start justify-end text-left"
          }`}
        >
          <div className={centered ? "pointer-events-auto max-w-3xl" : editorial ? "pointer-events-auto max-w-[min(100%,41rem)]" : "pointer-events-auto max-w-2xl"}>
            {showEyebrow ? (
              <p
                data-v3-field="eyebrow"
                className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-white/80"
              >
                {eyebrow}
              </p>
            ) : null}

            <h1
              data-v3-field="heading"
              data-v3-hero-arrival={section.options?.showArrival === true && !section.motion ? "" : undefined}
              style={{ fontFamily: "var(--v3-font-display)", textWrap: editorial ? "wrap" : "balance",
                ...(editorialWordFit ? { "--v3-editorial-word-fit": editorialWordFit } : {}) } as CSSProperties}
              data-v3-editorial-fit={editorialWordFit ? "" : undefined}
              className={editorial ? "whitespace-pre-line text-[clamp(3.06rem,13.5vw,3.8rem)] sm:text-[clamp(3.8rem,7.8vw,8.2rem)] font-normal leading-[.9] tracking-[-0.037em] text-[#f3f0e9]" : "whitespace-pre-line text-[clamp(2.45rem,5vw,4.5rem)] font-medium leading-[1.04] tracking-[-0.025em] text-white"}
            >
              {heading}
            </h1>

            {body ? (
              <p
                data-v3-field="body"
                className={`mt-5 whitespace-pre-line leading-[1.65] text-white/85 ${
                  editorial
                    ? "max-w-[34ch] text-[clamp(1.125rem,1.45vw,1.325rem)]"
                    : `text-[clamp(1rem,1.25vw,1.15rem)] ${centered ? "mx-auto max-w-[56ch]" : "max-w-[52ch]"}`
                }`}
              >
                {body}
              </p>
            ) : null}

            <V3ButtonGroup groupId="actions" env={buttonEnv} className="mt-8" />
          </div>
        </div>
      </section>
    );
  }

  if (variant.id === "centered") {
    const isWide = section.options?.density === "wide";
    const primarySlot = variant.buttons?.find((b) => b.id === "primary");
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
        <div
          className={`mx-auto px-5 text-center sm:px-8 lg:px-12 ${
            isWide ? "max-w-4xl" : "max-w-2xl"
          }`}
        >
          {showEyebrow ? (
            <p
              data-v3-field="eyebrow"
              className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-[var(--v3-accent)]"
            >
              {eyebrow}
            </p>
          ) : null}
          <h1
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className="whitespace-pre-line text-[clamp(2.35rem,4.5vw,4rem)] font-medium leading-[1.06] tracking-[-0.02em]"
          >
            {heading}
          </h1>
          {body ? (
            <p
              data-v3-field="body"
              className="mx-auto mt-5 max-w-[54ch] whitespace-pre-line text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.65] text-[var(--v3-text-muted)]"
            >
              {body}
            </p>
          ) : null}
          {primarySlot ? (
            <div className="mt-8 flex justify-center">
              <V3Button slot={primarySlot} env={buttonEnv} />
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  // Default / core.hero/split-photo — Editorial Split
  const mediaOnLeft = section.options?.mediaPosition === "left";

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "clamp(2.75rem, 5.5vw, 5rem)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:px-12">
        <div
          className={`flex flex-col justify-center lg:col-span-6 ${
            mediaOnLeft ? "lg:order-2 lg:pl-4" : "lg:order-1 lg:pr-4"
          }`}
        >
          {showEyebrow ? (
            <div className="mb-5 flex items-center gap-3">
              {showEyebrowRule ? (
                <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-7 bg-[var(--v3-accent)]" aria-hidden="true" />
              ) : null}
              <p
                data-v3-field="eyebrow"
                className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </p>
            </div>
          ) : null}

          <h1
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className="whitespace-pre-line text-[clamp(2.3rem,4.3vw,4rem)] font-medium leading-[1.06] tracking-[-0.02em] text-[var(--v3-text)]"
          >
            {heading}
          </h1>

          {body ? (
            <p
              data-v3-field="body"
              className="mt-6 max-w-[48ch] whitespace-pre-line text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.68] text-[var(--v3-text-muted)]"
            >
              {body}
            </p>
          ) : null}

          <V3ButtonGroup groupId="actions" env={buttonEnv} className="mt-8 sm:mt-10" />
        </div>

        <div
          className={`lg:col-span-6 ${
            mediaOnLeft ? "lg:order-1" : "lg:order-2"
          }`}
        >
          <V3Media
            media={section.data.media}
            fieldKey="media"
            loading="eager"
            sizes="(min-width: 1280px) 592px, (min-width: 1024px) calc(50vw - 72px), (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
            fetchPriority="high"
            className="aspect-[4/3] w-full sm:aspect-[16/11] lg:aspect-[5/6] lg:min-h-[540px]"
          />
        </div>
      </div>
    </section>
  );
}
