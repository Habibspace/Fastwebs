// Catalogue helpers: industries, the industry filter and the labels on template cards.
// They read only template metadata, so a new template appears in every list with no further code.

export interface CatalogEntryMeta {
  id: string;
  name: string;
  category: string;
  sectorLabel: string;
  styleLabel?: string;
  businessNoun?: string;
  description: string;
}

/** Every industry that has at least one template, alphabetically. */
export function listIndustries(templates: readonly CatalogEntryMeta[]): string[] {
  return Array.from(new Set(templates.map((t) => t.category))).sort((a, b) => a.localeCompare(b));
}

/** The industry that equals the text (ignoring case and surrounding space), or undefined. */
export function matchIndustry(industries: readonly string[], text: string): string | undefined {
  const wanted = text.trim().toLowerCase();
  if (!wanted) return undefined;
  return industries.find((i) => i.toLowerCase() === wanted);
}

/** Industries that contain the text, those that start with it first. All of them for an empty text. */
export function searchIndustries(industries: readonly string[], text: string): string[] {
  const wanted = text.trim().toLowerCase();
  if (!wanted) return [...industries];
  const starts = industries.filter((i) => i.toLowerCase().startsWith(wanted));
  const contains = industries.filter((i) => !i.toLowerCase().startsWith(wanted) && i.toLowerCase().includes(wanted));
  return [...starts, ...contains];
}

/** Templates of one industry. An empty industry means no filter: every template, in registry order. */
export function filterByIndustry<T extends CatalogEntryMeta>(templates: readonly T[], industry: string): T[] {
  return industry ? templates.filter((t) => t.category === industry) : [...templates];
}

/**
 * What a card says: the industry first. Industries with several templates add a short style word
 * (the template's styleLabel, else its name) so the cards can be told apart.
 */
export function cardLabels(template: CatalogEntryMeta, all: readonly CatalogEntryMeta[]): { primary: string; secondary?: string } {
  const siblings = all.filter((t) => t.category === template.category).length;
  return siblings > 1
    ? { primary: template.category, secondary: template.styleLabel ?? template.name }
    : { primary: template.category };
}
