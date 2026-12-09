// Marketplace catalogue: single-engine V3 blueprint discovery (see src/templates/index.ts).
// The catalogue reads metadata only (name, category, description, thumbnail, engineVersion).

import "./index";
import { getTemplateNicheId, getTemplateNicheLabel, type CatalogEntryMeta } from "../site/catalogue";
import { getV3BlueprintEntry, listAvailableV3Blueprints } from "../site/v3";
import { TEMPLATE_PUBLIC_NICHE_IDS } from "./catalogMeta";

export interface CatalogTemplateMeta extends CatalogEntryMeta {
  engineVersion: 3;
  available: boolean;
  thumbnailUrl?: string;
}

export type TemplateDefinition = CatalogTemplateMeta;

function buildV3CatalogEntries(): CatalogTemplateMeta[] {
  return listAvailableV3Blueprints().map((entry) => {
    const base = {
      nicheId: TEMPLATE_PUBLIC_NICHE_IDS[entry.id],
      category: entry.blueprint.industryCategory,
    };
    const nicheId = getTemplateNicheId(base);
    const nicheLabel = getTemplateNicheLabel(base);
    return {
      id: entry.id,
      name: entry.blueprint.name,
      category: entry.blueprint.industryCategory,
      ...(nicheId ? { nicheId } : {}),
      nicheLabel,
      sectorLabel: entry.sectorLabel,
      description: entry.blueprint.description,
      ...(entry.styleLabel ? { styleLabel: entry.styleLabel } : {}),
      ...(entry.businessNoun ? { businessNoun: entry.businessNoun } : {}),
      ...(entry.thumbnailUrl ? { thumbnailUrl: entry.thumbnailUrl } : {}),
      engineVersion: 3 as const,
      available: entry.available,
    };
  });
}

/** Live list of every available V3 template in registration order. */
export function listCatalogTemplates(): CatalogTemplateMeta[] {
  return buildV3CatalogEntries();
}

/** Resolve any available V3 template metadata by id (case-insensitive). */
export function getCatalogTemplate(id?: string): CatalogTemplateMeta | undefined {
  if (!id) return undefined;
  const target = id.toLowerCase();
  return listCatalogTemplates().find((t) => t.id.toLowerCase() === target);
}

/** True when `id` resolves to a currently available V3 template. */
export function isCatalogTemplateId(id: string): boolean {
  return Boolean(getCatalogTemplate(id));
}

/** Default starter brand name for an available V3 template. */
export function getTemplateDefaultBrandName(id: string): string {
  const v3Entry = getV3BlueprintEntry(id);
  if (v3Entry?.valid && v3Entry.available) {
    return v3Entry.blueprint.defaultBrand.name;
  }
  return "";
}

export const TEMPLATE_LIST: CatalogTemplateMeta[] = listCatalogTemplates();

export function getTemplate(id?: string): CatalogTemplateMeta | undefined {
  return getCatalogTemplate(id);
}
