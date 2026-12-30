import { resolvePhotoScrim } from "../themeFinishes";
// Client-facing v3 Call to Action components (Milestone 3C):
// - core.cta/grand-statement: Oversized typographic call-to-action with structured action group
// - core.cta/cinematic-invitation: Full-bleed atmospheric photography with directional scrim and inverse controls

import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3_MEDIA_SIZES } from "../mediaSizes";
import { V3ButtonGroup, type V3ButtonEnv } from "./V3Button";
import { V3CtaManifestoMarquee } from "./V3CtaManifestoMarquee";
import { V3Media } from "./V3Media";

function readText(data: Record<string, unknown>, key: string): string {
  const val = data[key];
  return typeof val === "string" ? val : "";
}

export function V3Cta(props: V3SectionRenderProps) {
  const { section, variant, context } = props;
  if (variant.id === "manifesto-marquee") {
    return <V3CtaManifestoMarquee {...props} />;
  }
  const { doc, page, interactive, onNavigate } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readText(section.data, "body"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const centered = section.options?.align === "center";

  const buttonEnv: V3ButtonEnv = {
    section,
    variant,
    doc,
    currentPageId: page.id,
    interactive,
    onNavigate,
  };

  if (variant.id === "cinematic-invitation") {
    const photoScrim = resolvePhotoScrim(doc.design, section, variant);
    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        className="relative flex min-h-[var(--v3-cta-banner-min,54vh)] w-full flex-col justify-center overflow-hidden bg-[#141311] text-white sm:min-h-[var(--v3-cta-banner-min-sm,60vh)]"
      >
        <div className="absolute inset-0">
          <V3Media
            media={section.data.media}
            fieldKey="media"
            loading="lazy"
            sizes={V3_MEDIA_SIZES.full}
            className="h-full w-full"
          />
          <div
            aria-hidden="true"
            style={photoScrim ? { background: photoScrim } : undefined}
            data-v3-photo-scrim={photoScrim ? section.options?.photoScrim as string : undefined}
            className={
              centered
                ? "pointer-events-none absolute inset-0 bg-black/58"
                : "pointer-events-none absolute inset-0 bg-gradient-to-r from-black/84 via-black/56 to-black/32"
            }
          />
        </div>

        <div
          style={{ paddingBlock: "var(--v3-section-py)" }}
          className={`pointer-events-none relative z-10 mx-auto flex w-full max-w-[var(--v3-content-max)] flex-col px-5 sm:px-8 lg:px-12 ${
            centered ? "items-center text-center" : "items-start text-left"
          }`}
        >
          <div className={centered ? "pointer-events-auto max-w-3xl" : "pointer-events-auto max-w-2xl"}>
            {showEyebrow ? (
              <p
                data-v3-field="eyebrow"
                className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-white/80"
              >
                {eyebrow}
              </p>
            ) : null}

            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="whitespace-pre-line text-[clamp(2.2rem,4.6vw,4.15rem)] font-normal leading-[1.04] tracking-[-0.026em] text-white"
            >
              {heading}
            </h2>

            {body.trim() ? (
              <p
                data-v3-field="body"
                className={`mt-5 max-w-[50ch] text-base leading-[1.68] text-white/85 sm:text-lg whitespace-pre-line ${
                  centered ? "mx-auto" : ""
                }`}
              >
                {body}
              </p>
            ) : null}

            <div className={`mt-8 flex sm:mt-10 ${centered ? "justify-center" : "justify-start"}`}>
              <V3ButtonGroup groupId="actions" env={buttonEnv} />
            </div>
          </div>
        </div>
      </section>
    );
  }

  // core.cta/grand-statement
  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "var(--v3-section-py)" }}
      className="w-full border-y border-[var(--v3-border)] bg-[var(--v3-surface)] text-[var(--v3-text)]"
    >
      <div
        className={`mx-auto flex w-full max-w-[var(--v3-content-max)] flex-col px-5 sm:px-8 lg:px-12 ${
          centered ? "items-center text-center" : "items-start text-left"
        }`}
      >
        {showEyebrow ? (
          <div className={`mb-5 flex items-center gap-3 ${centered ? "justify-center" : ""}`}>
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
          className="max-w-[18ch] whitespace-pre-line text-[clamp(2.35rem,5.4vw,4.75rem)] font-normal leading-[0.98] tracking-[-0.03em] text-[var(--v3-text)]"
        >
          {heading}
        </h2>

        {body.trim() ? (
          <p
            data-v3-field="body"
            className="mt-6 max-w-[52ch] text-base leading-[1.68] text-[var(--v3-text-muted)] sm:text-lg whitespace-pre-line"
          >
            {body}
          </p>
        ) : null}

        <div className={`mt-9 flex w-full sm:mt-11 ${centered ? "justify-center" : "justify-start"}`}>
          <V3ButtonGroup groupId="actions" env={buttonEnv} />
        </div>
      </div>
    </section>
  );
}
