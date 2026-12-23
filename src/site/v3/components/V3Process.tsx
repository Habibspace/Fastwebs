import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import { V3ProcessMediaSteps } from "./V3ProcessMediaSteps";

export function V3Process(props: V3SectionRenderProps) {
  if (props.variant.id === "media-steps") {
    return <V3ProcessMediaSteps {...props} />;
  }
  const { section, context } = props;
  const text = (value: unknown) =>
    typeof value === "string" ? interpolateBrandTokens(value, context.doc.brand) : "";
  const eyebrow = text(section.data.eyebrow);
  const introduction = text(section.data.description);
  const items = Array.isArray(section.data.items) ? section.data.items : [];
  const requested = section.options?.columns;
  const columns = Math.min(items.length, requested === 2 || requested === 3 ? requested : 4);
  const grid = columns <= 1
    ? "grid-cols-1"
    : columns === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : columns === 3
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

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
        <div className="max-w-2xl">
          {section.options?.showEyebrow !== false && eyebrow.trim() ? (
            <p data-v3-field="eyebrow" className="mb-4 text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]">
              {eyebrow}
            </p>
          ) : null}
          <h2
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)" }}
            className="whitespace-pre-line break-words text-[clamp(1.875rem,4vw,3rem)] font-medium leading-[1.08] tracking-[-0.025em]"
          >
            {text(section.data.heading)}
          </h2>
          {section.options?.showIntro !== false && introduction.trim() ? (
            <p data-v3-field="description" className="mt-5 max-w-[54ch] whitespace-pre-line break-words text-base leading-[1.7] text-[var(--v3-text-muted)]">
              {introduction}
            </p>
          ) : null}
        </div>
        <ol
          role="list"
          className={`mt-10 grid gap-x-8 gap-y-9 lg:mt-14 ${grid} ${section.options?.showRule !== false ? "border-t border-[var(--v3-border-strong)] pt-7" : ""}`}
        >
          {items.map((item, index) => {
            const description = text(item.description);
            return (
              <li
                key={item.id}
                data-v3-item-id={item.id}
                data-v3-stagger-item={section.motion === "stagger" && index < 4 ? "" : undefined}
                className="min-w-0"
              >
                {section.options?.showNumbers !== false ? (
                  <span
                    aria-hidden="true"
                    data-v3-step-number={index + 1}
                    style={{ fontFamily: "var(--v3-font-display)" }}
                    className="mb-5 block text-4xl leading-none tabular-nums text-[var(--v3-accent)]"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                ) : null}
                <h3 data-v3-field={`items[${index}].title`} className="break-words text-lg font-medium">
                  {text(item.title)}
                </h3>
                {description.trim() ? (
                  <p data-v3-field={`items[${index}].description`} className="mt-2 whitespace-pre-line break-words text-sm leading-[1.7] text-[var(--v3-text-muted)]">
                    {description}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
