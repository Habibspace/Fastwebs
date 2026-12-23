// Reusable v3 About variant: core.about/narrative-stats
// Asymmetric two-column introduction paired with a clean 2x2 grid of large tabular statistics.

import type { V3SectionRenderProps } from "../renderRegistry";
import { interpolateBrandTokens } from "../theme";
import type { ListItemV3 } from "../types";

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

export function renderNarrativeStatsAbout({ section, variant, context }: V3SectionRenderProps) {
  if (variant.id !== "narrative-stats") return null;

  const { doc } = context;
  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const body = interpolateBrandTokens(readText(section.data, "body"), doc.brand);
  const secondaryBody = interpolateBrandTokens(readText(section.data, "secondaryBody"), doc.brand);
  const showEyebrow = section.options?.showEyebrow === true && Boolean(eyebrow.trim());
  const items = readItems(section.data.items);
  const isFourCol = section.options?.statColumns === "4";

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
          className={
            isFourCol
              ? "flex flex-col gap-10 lg:gap-12"
              : "grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.44fr)_minmax(0,0.56fr)] lg:items-start lg:gap-16 xl:gap-24"
          }
        >
          <div className="max-w-[500px]">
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
            {body.trim() ? (
              <p
                data-v3-field="body"
                className="mt-4 whitespace-pre-line break-words text-[15px] leading-[1.65] text-[var(--v3-text-muted)] sm:mt-5"
              >
                {body}
              </p>
            ) : null}
            {secondaryBody.trim() ? (
              <p
                data-v3-field="secondaryBody"
                className="mt-3.5 whitespace-pre-line break-words text-[15px] leading-[1.65] text-[var(--v3-text-muted)]"
              >
                {secondaryBody}
              </p>
            ) : null}
          </div>

          {items.length > 0 ? (
            <dl
              className={
                isFourCol
                  ? "grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4"
                  : "grid grid-cols-2 gap-x-8 gap-y-8 sm:gap-x-12 sm:gap-y-10 lg:pt-2"
              }
            >
              {items.map((item, idx) => {
                const value = interpolateBrandTokens(typeof item.value === "string" ? item.value : "", doc.brand);
                const label = interpolateBrandTokens(typeof item.label === "string" ? item.label : "", doc.brand);
                return (
                  <div key={item.id} data-v3-item-id={item.id} className="min-w-0">
                    <dt
                      data-v3-field={`items[${idx}].value`}
                      style={{ fontFamily: "var(--v3-font-display)" }}
                      className="text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.032em] tabular-nums text-[var(--v3-primary)]"
                    >
                      {value}
                    </dt>
                    <dd
                      data-v3-field={`items[${idx}].label`}
                      className="mt-2 break-words text-[13px] leading-[1.45] text-[var(--v3-text-muted)] sm:text-[14px]"
                    >
                      {label}
                    </dd>
                  </div>
                );
              })}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  );
}
