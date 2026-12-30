import { elementEntranceAttrs } from "../entranceMotion";
import { scrollPhotoPreset } from "../interactionPresets";
import { V3_MEDIA_SIZES } from "../mediaSizes";
import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3Media } from "./V3Media";
import { V3FeaturesSwatchDossier } from "./V3FeaturesSwatchDossier";

export function V3Features(props: V3SectionRenderProps) {
  const { section, variant, context, elementMotion, elementChoreography } = props;
  if (variant.id === "swatch-dossier") {
    return <V3FeaturesSwatchDossier {...props} />;
  }
  const text = (value: unknown) =>
    typeof value === "string" ? interpolateBrandTokens(value, context.doc.brand) : "";
  const eyebrow = text(section.data.eyebrow);
  const introduction = text(section.data.description);
  const items = Array.isArray(section.data.items) ? section.data.items : [];
  const imageRight = section.options?.imagePosition === "right";
  const showNumbers = section.options?.showNumbers === true;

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
      <div className={`mx-auto grid w-full max-w-[var(--v3-content-max)] items-center gap-8 px-5 sm:gap-12 sm:px-8 lg:gap-16 lg:px-12 ${imageRight ? "lg:grid-cols-[minmax(0,54fr)_minmax(0,46fr)]" : "lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]"}`}>
        <V3Media
          media={section.data.media}
            entranceAttrs={elementEntranceAttrs(section.id, "media", elementMotion, elementChoreography)}
              scrollEffect={context.decorativeMotion ? scrollPhotoPreset(section.options) : undefined}
              responsiveFrame
          fieldKey="media"
          loading="lazy"
          sizes={V3_MEDIA_SIZES.half}
          className={`aspect-[4/5] w-full ${imageRight ? "lg:order-2" : ""}`}
        />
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
            className="whitespace-pre-line break-words text-[clamp(1.875rem,4vw,3rem)] font-medium leading-[1.08] tracking-[-0.025em]"
          >
            {text(section.data.heading)}
          </h2>
          {section.options?.showIntro !== false && introduction.trim() ? (
            <p data-v3-field="description"
              {...elementEntranceAttrs(section.id, "body", elementMotion, elementChoreography)} className="mt-5 max-w-[54ch] whitespace-pre-line break-words text-base leading-[1.7] text-[var(--v3-text-muted)]">
              {introduction}
            </p>
          ) : null}
          <ul role="list" className="mt-8 divide-y divide-[var(--v3-border)] border-y border-[var(--v3-border)]">
            {items.map((item, index) => {
              const description = text(item.description);
              return (
                <li key={item.id} data-v3-item-id={item.id} data-v3-stagger-item={section.motion === "stagger" && index < 4 ? "" : undefined} data-v3-stagger-observe={section.motion === "stagger" && index === 0 ? "" : undefined} className="flex gap-4 py-5">
                  {showNumbers ? (
                    <span aria-hidden="true" data-v3-benefit-number={index + 1} className="shrink-0 text-sm tabular-nums text-[var(--v3-text-muted)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  ) : null}
                  <div className="min-w-0">
                    <h3 data-v3-field={`items[${index}].title`} className="break-words text-lg font-medium">
                      {text(item.title)}
                    </h3>
                    {description.trim() ? (
                      <p data-v3-field={`items[${index}].description`} className="mt-2 whitespace-pre-line break-words text-sm leading-[1.7] text-[var(--v3-text-muted)]">
                        {description}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
