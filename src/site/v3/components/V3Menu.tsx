// Client-facing v3 categorized Food & Drink Menu component:
// - industry.menu/categories: Grouped categories with dotted leader lines, tabular pricing,
//   dish descriptions, optional inline dietary notes, and direct item/field addressing.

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

interface MenuEntry {
  item: ListItemV3;
  index: number;
}

interface MenuGroup {
  title: string;
  entries: MenuEntry[];
}

function groupByCategory(items: ListItemV3[]): MenuGroup[] {
  const groups = new Map<string, MenuGroup>();
  items.forEach((item, index) => {
    const rawCat = typeof item.category === "string" ? item.category.trim() : "";
    const title = rawCat || "Menu";
    let group = groups.get(title);
    if (!group) {
      group = { title, entries: [] };
      groups.set(title, group);
    }
    group.entries.push({ item, index });
  });
  return Array.from(groups.values());
}

function resolveGridCols(columnsOption: unknown, groupCount: number): string {
  const requested = Number(columnsOption);
  const effective = Number.isFinite(requested)
    ? Math.max(1, Math.min(3, Math.round(requested)))
    : Math.min(3, Math.max(1, groupCount));
  if (effective === 1 || groupCount <= 1) return "grid-cols-1";
  if (effective === 2 || groupCount === 2) return "grid-cols-1 md:grid-cols-2";
  return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
}

export function V3Menu({ section, context }: V3SectionRenderProps) {
  const { doc } = context;

  const eyebrow = interpolateBrandTokens(readText(section.data, "eyebrow"), doc.brand);
  const heading = interpolateBrandTokens(readText(section.data, "heading"), doc.brand);
  const intro = interpolateBrandTokens(readText(section.data, "intro"), doc.brand);
  const showEyebrow = section.options?.showEyebrow !== false && Boolean(eyebrow.trim());
  const showEyebrowRule = section.options?.showEyebrowRule !== false;
  const showIntro = section.options?.showIntro !== false && Boolean(intro.trim());

  const items = readItems(section.data.items);
  const groups = groupByCategory(items);
  const gridColsClass = resolveGridCols(section.options?.columns, groups.length);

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
          {showEyebrow ? (
            <div className="mb-3 flex items-center gap-3">
              {showEyebrowRule ? (
                <span data-v3-decoration="showEyebrowRule" className="h-[1px] w-6 bg-[var(--v3-accent)]" aria-hidden="true" />
              ) : null}
              <p
                data-v3-field="eyebrow"
                className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--v3-accent)]"
              >
                {eyebrow}
              </p>
            </div>
          ) : null}

          <h2
            data-v3-field="heading"
            style={{ fontFamily: "var(--v3-font-display)", textWrap: "balance" }}
            className="whitespace-pre-line text-[clamp(1.85rem,3.2vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.02em]"
          >
            {heading}
          </h2>

          {showIntro ? (
            <p
              data-v3-field="intro"
              className="mt-4 max-w-[54ch] text-sm leading-[1.7] text-[var(--v3-text-muted)] sm:text-base whitespace-pre-line"
            >
              {intro}
            </p>
          ) : null}
        </div>

        <div className={`mt-12 grid gap-x-12 gap-y-12 sm:mt-14 ${gridColsClass}`}>
          {groups.map((group) => {
            const firstIdx = group.entries[0]?.index ?? 0;
            const categoryTitle = interpolateBrandTokens(group.title, doc.brand);

            return (
              <div key={group.title} className="flex flex-col">
                <h3
                  data-v3-field={`items[${firstIdx}].category`}
                  style={{ fontFamily: "var(--v3-font-display)" }}
                  className="border-b border-[var(--v3-border-strong)] pb-3 text-xl font-medium tracking-[-0.01em] text-[var(--v3-text)]"
                >
                  {categoryTitle}
                </h3>

                <ul className="mt-5 flex flex-col gap-5">
                  {group.entries.map(({ item, index }) => {
                    const name =
                      typeof item.name === "string"
                        ? interpolateBrandTokens(item.name, doc.brand)
                        : "";
                    const description =
                      typeof item.description === "string"
                        ? interpolateBrandTokens(item.description, doc.brand)
                        : "";
                    const price =
                      typeof item.price === "string"
                        ? interpolateBrandTokens(item.price, doc.brand)
                        : "";
                    const dietary =
                      typeof item.dietary === "string"
                        ? interpolateBrandTokens(item.dietary, doc.brand)
                        : "";

                    return (
                      <li key={item.id} data-v3-item-id={item.id} className="flex flex-col gap-1">
                        <div className="flex items-baseline gap-3">
                          <span
                            data-v3-field={`items[${index}].name`}
                            className="text-base font-medium leading-snug text-[var(--v3-text)]"
                          >
                            {name}
                          </span>
                          {price.trim() ? (
                            <>
                              <span
                                aria-hidden="true"
                                className="min-w-5 flex-1 -translate-y-1 border-b border-dotted border-[var(--v3-border-strong)]"
                              />
                              <span
                                data-v3-field={`items[${index}].price`}
                                className="shrink-0 text-sm font-medium tabular-nums text-[var(--v3-text)]"
                              >
                                {price}
                              </span>
                            </>
                          ) : null}
                        </div>

                        {(description.trim() || dietary.trim()) ? (
                          <p className="text-xs leading-[1.6] text-[var(--v3-text-muted)] sm:text-sm">
                            {description.trim() ? (
                              <span data-v3-field={`items[${index}].description`} className="whitespace-pre-line">
                                {description}
                              </span>
                            ) : null}
                            {description.trim() && dietary.trim() ? (
                              <span aria-hidden="true" className="mx-1.5 text-[var(--v3-border-strong)]">
                                ·
                              </span>
                            ) : null}
                            {dietary.trim() ? (
                              <span
                                data-v3-field={`items[${index}].dietary`}
                                className="font-medium text-[var(--v3-accent)]"
                              >
                                {dietary}
                              </span>
                            ) : null}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
