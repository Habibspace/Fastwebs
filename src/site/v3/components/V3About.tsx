import { scrollPhotoPreset } from "../interactionPresets";
// Client-facing v3 About & Story components (Milestone 3B):
// - core.about/manifesto: Oversized typographic studio statement with asymmetric negative space
// - core.about/editorial-narrative: Balanced editorial photography paired with storytelling prose

import { resolveCuratedComposition } from "../composition";
import { compositionActionSection } from "../compositionColors";
import { serviceIndexLabel } from "../contentDefaults";
import { elementEntranceAttrs } from "../entranceMotion";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3 } from "../types";
import { editorialNarrativeMediaSizes, V3_MEDIA_SIZES } from "../mediaSizes";
import { V3Button, type V3ButtonEnv } from "./V3Button";
import { renderNarrativeStatsAbout } from "./V3AboutNarrativeStats";
import { V3Media } from "./V3Media";
import { V3WaveEdge } from "./V3Wave";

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

export function V3About({ section, variant, context, elementMotion, elementChoreography }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readText(section.data, "body"), doc.brand);
  const secondaryBody = interpolateBrandTokens(readText(section.data, "secondaryBody"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;

  const ctaSlot = variant.buttons?.find((b) => b.id === "cta");
  const buttonEnv: V3ButtonEnv = {
    section,
    variant,
    doc,
    currentPageId: page.id,
    interactive,
    onNavigate,
  };

  if (variant.id === "narrative-stats") {
    return renderNarrativeStatsAbout({ section, variant, context, elementMotion });
  }

  if (variant.id === "split-details") {
    const mediaOnLeft = section.options?.mediaPosition === "left";
    const showItemNumbers = section.options?.showItemNumbers !== false;
    const items = readItems(section.data.items);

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
        <div className="mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-16 lg:px-12">
          <div
            className={`lg:col-span-6 ${
              mediaOnLeft ? "lg:order-2 lg:pl-4" : "lg:order-1 lg:pr-4"
            }`}
          >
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
              {...elementEntranceAttrs(section.id, "heading", elementMotion, elementChoreography)}
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="max-w-[20ch] whitespace-pre-line text-[clamp(2rem,3.5vw,3.1rem)] font-medium leading-[1.09] tracking-[-0.022em] text-[var(--v3-text)]"
            >
              {heading}
            </h2>

            {body.trim() ? (
              <p
                data-v3-field="body"
                {...elementEntranceAttrs(section.id, "body", elementMotion, elementChoreography)}
                className="mt-4 max-w-[52ch] text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
              >
                {body}
              </p>
            ) : null}

            <div className="mt-8 divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border-strong)]">
              {items.map((item, idx) => {
                const title = typeof item.title === "string" ? interpolateBrandTokens(item.title, doc.brand) : "";
                const description =
                  typeof item.description === "string" ? interpolateBrandTokens(item.description, doc.brand) : "";
                const indexText = interpolateBrandTokens(
                  serviceIndexLabel(item.indexLabel, idx),
                  doc.brand,
                );

                return (
                  <div
                    key={item.id}
                    data-v3-item-id={item.id}
                    className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:gap-5"
                  >
                    <div className="flex items-baseline gap-3 sm:col-span-5">
                      {showItemNumbers && indexText.trim() ? (
                        <span
                          data-v3-field={`items[${idx}].indexLabel`}
                          className="shrink-0 text-[11px] tabular-nums tracking-[0.14em] text-[var(--v3-accent)]"
                        >
                          {indexText}
                        </span>
                      ) : null}
                      <h3
                        data-v3-field={`items[${idx}].title`}
                        style={{ fontFamily: "var(--v3-font-display)" }}
                        className="whitespace-pre-line text-lg font-medium leading-snug text-[var(--v3-text)]"
                      >
                        {title}
                      </h3>
                    </div>
                    <p
                      data-v3-field={`items[${idx}].description`}
                      className="text-sm leading-[1.68] text-[var(--v3-text-muted)] sm:col-span-7 whitespace-pre-line"
                    >
                      {description}
                    </p>
                  </div>
                );
              })}
            </div>

            {ctaSlot ? (
              <div className="mt-8">
                <V3Button slot={ctaSlot} env={buttonEnv} />
              </div>
            ) : null}
          </div>

          <div
            {...elementEntranceAttrs(section.id, "media", elementMotion, elementChoreography)}
            className={`lg:col-span-6 ${
              mediaOnLeft ? "lg:order-1" : "lg:order-2"
            }`}
          >
            <V3Media
              media={section.data.media}
              scrollEffect={context.decorativeMotion ? scrollPhotoPreset(section.options) : undefined}
              responsiveFrame
              fieldKey="media"
              loading="lazy"
              sizes={V3_MEDIA_SIZES.half}
              className="aspect-[4/3] w-full border border-[var(--v3-border)]"
            />
          </div>
        </div>
      </section>
    );
  }

  if (variant.id === "editorial-narrative") {
    const composition = resolveCuratedComposition(section.options, variant);
    const wave = !composition.active && section.options?.waveEdges === true;
    const mediaOnRight = section.options?.mediaPosition === "right";
    const showCaption = section.options?.showCaption !== false;
    const caption = interpolateBrandTokens(readText(section.data, "caption"), doc.brand);

    return (
      <section
        id={section.id}
        data-v3-section-id={section.id}
        data-v3-section-type={section.type}
        data-v3-section-variant={section.variant}
        data-v3-role="body"
        {...composition.attrs}
        style={{ paddingBlock: "var(--v3-section-py)" }}
        className={`w-full bg-[var(--v3-bg)] text-[var(--v3-text)] ${wave ? "v3-wave-story" : ""}`}
      >
        {wave && <V3WaveEdge edge="top" />}
        <div data-media-right={wave && mediaOnRight ? "" : undefined} data-v3-media-right={composition.active && mediaOnRight ? "" : undefined} className={`mx-auto grid w-full max-w-[var(--v3-content-max)] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-start lg:gap-16 lg:px-12 ${wave ? "v3-wave-story-inner" : ""}${composition.active ? " v3-comp-narrative" : ""}`}>
          {/* Tall Editorial Photograph Plate */}
          <figure
            {...elementEntranceAttrs(section.id, "media", elementMotion, elementChoreography)}
            className={`${composition.active ? "v3-comp-photo " : ""}lg:col-span-5 ${
              mediaOnRight ? "lg:order-2" : "lg:order-1"
            }`}
          >
            <V3Media
              media={section.data.media}
              scrollEffect={context.decorativeMotion ? scrollPhotoPreset(section.options) : undefined}
              responsiveFrame
              fieldKey="media"
              compositionMask={composition.mask}
              loading="lazy"
              sizes={editorialNarrativeMediaSizes(composition.layout)}
              className="aspect-[3/4] w-full border border-[var(--v3-border)]"
            />
            {showCaption && caption.trim() ? (
              <figcaption
                data-v3-field="caption"
                className="mt-3 border-t border-[var(--v3-border)] pt-2.5 whitespace-pre-line text-[11px] tracking-[0.05em] text-[var(--v3-text-muted)]"
              >
                {caption}
              </figcaption>
            ) : null}
          </figure>

          {/* Editorial Narrative Column */}
          <div
            className={`${composition.active ? "v3-comp-copy " : ""}flex flex-col justify-center lg:col-span-7 ${
              mediaOnRight ? "lg:order-1 lg:pr-6" : "lg:order-2 lg:pl-4"
            }`}
          >
            {showEyebrow ? (
              <div className="mb-5 flex items-center gap-3">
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
              {...elementEntranceAttrs(section.id, "heading", elementMotion, elementChoreography)}
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="max-w-[20ch] whitespace-pre-line text-[clamp(2rem,3.6vw,3.15rem)] font-normal leading-[1.09] tracking-[-0.022em] text-[var(--v3-text)]"
            >
              {heading}
            </h2>

            {composition.active || wave || section.options?.sculptedSurface === true ? <div className="h-4" /> : <div className="my-7 border-t border-[var(--v3-border)] sm:my-8" />}

            {body.trim() ? (
              <p
                {...elementEntranceAttrs(section.id, "body", elementMotion, elementChoreography)}
                data-v3-field="body"
                className="max-w-[54ch] text-[clamp(1rem,1.18vw,1.125rem)] leading-[1.72] text-[var(--v3-text)] whitespace-pre-line"
              >
                {body}
              </p>
            ) : null}

            {secondaryBody.trim() ? (
              <p
                data-v3-field="secondaryBody"
                className="mt-5 max-w-[54ch] text-sm leading-[1.72] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
              >
                {secondaryBody}
              </p>
            ) : null}

            {ctaSlot ? (
              <div className="mt-8 sm:mt-10">
                <V3Button slot={ctaSlot} env={composition.active ? { ...buttonEnv, section: compositionActionSection(section, variant, doc.design, ctaSlot) } : buttonEnv} />
              </div>
            ) : null}
          </div>
        </div>
        {wave && <V3WaveEdge />}
      </section>
    );
  }

  // core.about/manifesto — Oversized editorial statement
  const isOffset = section.options?.alignment === "editorial-offset";

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      style={{ paddingBlock: "clamp(4rem, 7.5vw, 7rem)" }}
      className="w-full bg-[var(--v3-bg)] text-[var(--v3-text)]"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        {isOffset ? (
          <div className="grid grid-cols-1 gap-y-8 lg:grid-cols-12 lg:gap-x-10">
            <div className="lg:col-span-10 lg:col-start-2">
              {showEyebrow ? (
                <div className="mb-6 flex items-center gap-3">
                  {showEyebrowRule ? (
                    <span data-v3-decoration="showEyebrowRule" className="h-1.5 w-1.5 bg-[var(--v3-accent)]" aria-hidden="true" />
                  ) : null}
                  <p
                    data-v3-field="eyebrow"
                    className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--v3-text-muted)]"
                  >
                    {eyebrow}
                  </p>
                </div>
              ) : null}

              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="max-w-[21ch] whitespace-pre-line text-[clamp(2.25rem,5.2vw,4.5rem)] font-medium leading-[1.03] tracking-[-0.028em] text-[var(--v3-text)]"
              >
                {heading}
              </h2>
            </div>

            <div className="border-t border-[var(--v3-border)] pt-8 lg:col-span-5 lg:col-start-2 lg:mt-4">
              {body.trim() ? (
                <p
                  data-v3-field="body"
                  className="max-w-[46ch] text-[clamp(1rem,1.18vw,1.125rem)] leading-[1.7] text-[var(--v3-text)] whitespace-pre-line"
                >
                  {body}
                </p>
              ) : null}
            </div>

            <div className="lg:col-span-5 lg:col-start-8 lg:border-t lg:border-[var(--v3-border)] lg:pt-8 lg:mt-4">
              {secondaryBody.trim() ? (
                <p
                  data-v3-field="secondaryBody"
                  className="max-w-[44ch] text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
                >
                  {secondaryBody}
                </p>
              ) : null}

              {ctaSlot ? (
                <div className={secondaryBody.trim() ? "mt-7" : ""}>
                  <V3Button slot={ctaSlot} env={buttonEnv} />
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div>
            {showEyebrow ? (
              <div className="mb-6 flex items-center gap-3">
                {showEyebrowRule ? (
                  <span data-v3-decoration="showEyebrowRule" className="h-1.5 w-1.5 bg-[var(--v3-accent)]" aria-hidden="true" />
                ) : null}
                <p
                  data-v3-field="eyebrow"
                  className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--v3-text-muted)]"
                >
                  {eyebrow}
                </p>
              </div>
            ) : null}

            <h2
              data-v3-field="heading"
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="max-w-[19ch] whitespace-pre-line text-[clamp(2.3rem,5.5vw,4.75rem)] font-medium leading-[1.02] tracking-[-0.03em] text-[var(--v3-text)]"
            >
              {heading}
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[var(--v3-border)] pt-8 sm:mt-14 sm:pt-10 lg:grid-cols-12 lg:gap-12">
              <div className="hidden lg:block lg:col-span-5" aria-hidden="true" />
              <div className="lg:col-span-7">
                {body.trim() ? (
                  <p
                    data-v3-field="body"
                    className="max-w-[54ch] text-[clamp(1.02rem,1.2vw,1.15rem)] leading-[1.72] text-[var(--v3-text)] whitespace-pre-line"
                  >
                    {body}
                  </p>
                ) : null}

                {secondaryBody.trim() ? (
                  <p
                    data-v3-field="secondaryBody"
                    className="mt-5 max-w-[54ch] text-sm leading-[1.72] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
                  >
                    {secondaryBody}
                  </p>
                ) : null}

                {ctaSlot ? (
                  <div className="mt-8">
                    <V3Button slot={ctaSlot} env={buttonEnv} />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
