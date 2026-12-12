// Client-facing v3 Stats & Key Figures component:
// - core.stats/metric-band: Tabular horizontal strip displaying key figures and concise labels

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

export function V3Stats({ section, context }: V3SectionRenderProps) {
  const { doc } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const showEyebrow = section.options?.showEyebrow === true && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const items = readItems(section.data.items);

  const requestedCols = Math.min(4, Math.max(2, Number(section.options?.columns ?? 4)));
  const colCount = items.length <= 2 ? 2 : items.length === 3 ? 3 : requestedCols;
  const gridClass =
    colCount === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : colCount === 3
        ? "grid-cols-1 sm:grid-cols-3"
        : "grid-cols-2 lg:grid-cols-4";

  return (
    <section
      id={section.id}
      data-v3-section-id={section.id}
      data-v3-section-type={section.type}
      data-v3-section-variant={section.variant}
      data-v3-role="body"
      className="w-full border-y border-[var(--v3-border)] bg-[var(--v3-surface)] py-10 text-[var(--v3-text)] sm:py-12"
    >
      <div className="mx-auto w-full max-w-[var(--v3-content-max)] px-5 sm:px-8 lg:px-12">
        {showEyebrow || heading.trim() ? (
          <div className="mb-8 max-w-2xl">
            {showEyebrow ? (
              <div className="mb-3 flex items-center gap-3">
                {showEyebrowRule ? (
                  <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-6 bg-[var(--v3-accent)]" aria-hidden="true" />
                ) : null}
                <p
                  data-v3-field="eyebrow"
                  className="text-xs font-medium uppercase tracking-[0.17em] text-[var(--v3-accent)]"
                >
                  {eyebrow}
                </p>
              </div>
            ) : null}
            {heading.trim() ? (
              <h2
                data-v3-field="heading"
                style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
                className="whitespace-pre-line text-[clamp(1.4rem,2.4vw,2rem)] font-medium leading-[1.15] tracking-[-0.018em]"
              >
                {heading}
              </h2>
            ) : null}
          </div>
        ) : null}

        <dl className={`grid gap-x-8 gap-y-8 ${gridClass}`}>
          {items.map((item, idx) => {
            const value = typeof item.value === "string" ? interpolateBrandTokens(item.value, doc.brand) : "";
            const label = typeof item.label === "string" ? interpolateBrandTokens(item.label, doc.brand) : "";

            return (
              <div
                key={item.id}
                data-v3-item-id={item.id}
                className="flex flex-col border-l border-[var(--v3-border-strong)] pl-4 sm:pl-5"
              >
                <dt
                  data-v3-field={`items[${idx}].value`}
                  style={{ fontFamily: "var(--v3-font-display)" }}
                  className="tabular-nums text-[clamp(1.65rem,2.7vw,2.35rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[var(--v3-text)]"
                >
                  {value}
                </dt>
                <dd
                  data-v3-field={`items[${idx}].label`}
                  className="mt-1.5 text-xs leading-[1.5] tracking-[0.02em] text-[var(--v3-text-muted)] sm:text-sm"
                >
                  {label}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
