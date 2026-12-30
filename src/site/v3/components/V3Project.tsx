import { elementEntranceAttrs } from "../entranceMotion";
import { scrollPhotoPreset } from "../interactionPresets";
import { V3_MEDIA_SIZES } from "../mediaSizes";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { LinkTargetV3 } from "../types";
import { V3Button } from "./V3Button";
import { V3Media } from "./V3Media";

export function V3Project({ section, variant, context, elementMotion, elementChoreography }: V3SectionRenderProps) {
  const { doc, page, interactive, onNavigate } = context;
  const text = (value: unknown) =>
    typeof value === "string" ? interpolateBrandTokens(value, doc.brand) : "";
  const eyebrow = text(section.data.eyebrow);
  const intro = text(section.data.description);
  const caption = text(section.data.caption);
  const details = Array.isArray(section.data.details) ? section.data.details : [];
  const showDetails = section.options?.showDetails !== false && details.length > 0;
  const split = section.options?.splitLayout === true;
  const ratio = section.options?.imageRatio === "landscape" ? "aspect-[4/3]" : "aspect-video";
  const cta = variant.buttons?.find((slot) => slot.id === "cta");
  const ctaLabel = text(section.data.ctaLabel);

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
      <div className={`mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12 ${split ? "lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-center lg:gap-14" : ""}`}>
        <figure>
          <V3Media
            media={section.data.media}
            entranceAttrs={elementEntranceAttrs(section.id, "media", elementMotion, elementChoreography)}
              scrollEffect={context.decorativeMotion ? scrollPhotoPreset(section.options) : undefined}
              responsiveFrame
            fieldKey="media"
            loading="lazy"
            sizes={split ? "(min-width: 1280px) 700px, (min-width: 1024px) 54vw, calc(100vw - 40px)" : V3_MEDIA_SIZES.content}
            className={"w-full " + (split ? "aspect-[4/3] lg:aspect-[5/4]" : ratio)}
            motion="subtle-zoom"
          />
          {section.options?.showCaption === true && caption.trim() ? (
            <figcaption data-v3-field="caption" className="mt-3 break-words text-sm text-[var(--v3-text-muted)]">
              {caption}
            </figcaption>
          ) : null}
        </figure>

        <div className={"mt-8 grid gap-8 sm:mt-10 lg:gap-14 " + (split ? "lg:mt-0 grid-cols-1" : "lg:mt-14 " + (showDetails ? "lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]" : "grid-cols-1"))}>
          <div className="min-w-0">
            {section.options?.showEyebrow !== false && eyebrow.trim() ? (
              <p data-v3-field="eyebrow" className="mb-4 text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]">
                {eyebrow}
              </p>
            ) : null}
            <h2
              data-v3-field="heading"
            {...elementEntranceAttrs(section.id, "heading", elementMotion, elementChoreography)}
              style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
              className="whitespace-pre-line break-words text-[clamp(2rem,5vw,4rem)] font-medium leading-[1.06] tracking-[-0.035em]"
            >
              {text(section.data.heading)}
            </h2>
            {section.options?.showIntro !== false && intro.trim() ? (
              <p data-v3-field="description"
              {...elementEntranceAttrs(section.id, "body", elementMotion, elementChoreography)} className="mt-5 max-w-[58ch] whitespace-pre-line break-words leading-[1.7] text-[var(--v3-text-muted)]">
                {intro}
              </p>
            ) : null}
            {cta && ctaLabel.trim() ? (
              <div className="mt-5">
                <V3Button
                  slot={cta}
                  motion="subtle-press"
                  env={{ section, variant, doc, currentPageId: page.id, interactive, onNavigate }}
                  fallbackLink={section.data.ctaLink as LinkTargetV3 | undefined}
                />
              </div>
            ) : null}
          </div>

          {showDetails ? (
            <dl className="divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)]">
              {details.map((detail, index) => (
                <div key={detail.id} data-v3-item-id={detail.id} className="py-4">
                  <dt data-v3-field={"details[" + index + "].label"} className="break-words text-xs font-medium uppercase tracking-[0.13em] text-[var(--v3-text-muted)]">
                    {text(detail.label)}
                  </dt>
                  <dd data-v3-field={"details[" + index + "].value"} className="mt-1.5 whitespace-pre-line break-words leading-relaxed">
                    {text(detail.value)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  );
}
