// Catalogue helpers: industries, public niches, the niche filter, and labels on template cards.
// They read only template metadata, so a new template appears in every list with no further code.

import {
  getNicheById,
  getNicheByLabel,
  type NicheEntry,
} from "./nicheRegistry";

export interface CatalogEntryMeta {
  id: string;
  name: string;
  category: string;
  nicheId?: string;
  nicheLabel?: string;
  sectorLabel: string;
  styleLabel?: string;
  businessNoun?: string;
  description: string;
}

/** Resolve the stable public niche ID for a template entry. */
export function getTemplateNicheId(template: Pick<CatalogEntryMeta, "nicheId" | "category">): string {
  if (template.nicheId) return template.nicheId;
  return getNicheByLabel(template.category)?.id ?? "";
}

/** Resolve the short public niche label for a template entry. */
export function getTemplateNicheLabel(
  template: Pick<CatalogEntryMeta, "nicheId" | "nicheLabel" | "category">,
): string {
  if (template.nicheLabel) return template.nicheLabel;
  const id = getTemplateNicheId(template);
  return getNicheById(id)?.label ?? template.category;
}

/** Every predefined niche that has at least one available template, sorted alphabetically by label. */
export function listAvailableNiches(templates: readonly CatalogEntryMeta[]): NicheEntry[] {
  const present = new Map<string, NicheEntry>();
  for (const t of templates) {
    const id = getTemplateNicheId(t);
    const entry = getNicheById(id);
    if (entry && !present.has(entry.id)) {
      present.set(entry.id, entry);
    }
  }
  return Array.from(present.values()).sort((a, b) => a.label.localeCompare(b.label));
}

/**
 * Partition templates into matching niche templates followed by all remaining templates.
 * Preserves registry order in each partition and never duplicates cards.
 */
export function partitionByNiche<T extends CatalogEntryMeta>(
  templates: readonly T[],
  nicheId: string,
): { matching: T[]; remaining: T[] } {
  if (!nicheId) {
    return { matching: [...templates], remaining: [] };
  }
  const matching: T[] = [];
  const remaining: T[] = [];
  for (const t of templates) {
    if (getTemplateNicheId(t) === nicheId) matching.push(t);
    else remaining.push(t);
  }
  return { matching, remaining };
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
