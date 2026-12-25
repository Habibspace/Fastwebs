// Marketplace catalogue: metadata-only template discovery decoupled from full V3 blueprints.
// Reads strictly from PUBLIC_TEMPLATE_CATALOG so consumers (catalog, viewer shell, dialogs,
// entry guards) never pull template blueprints or V3 engine code into their bundles.

import type { CatalogEntryMeta } from "../site/catalogue";
import { PUBLIC_TEMPLATE_CATALOG } from "./catalogMeta";

export interface CatalogTemplateMeta extends CatalogEntryMeta {
  engineVersion: 3;
  available: boolean;
  defaultBrandName?: string;
  thumbnailUrl?: string;
  fullViewportPreview?: boolean;
}

export type TemplateDefinition = CatalogTemplateMeta;

function buildCatalogEntries(): CatalogTemplateMeta[] {
  return PUBLIC_TEMPLATE_CATALOG.filter((entry) => entry.available).map((entry) => ({
    id: entry.id,
    name: entry.name,
    category: entry.category,
    ...(entry.nicheId ? { nicheId: entry.nicheId } : {}),
    nicheLabel: entry.nicheLabel,
    sectorLabel: entry.sectorLabel,
    description: entry.description,
    ...(entry.styleLabel ? { styleLabel: entry.styleLabel } : {}),
    ...(entry.businessNoun ? { businessNoun: entry.businessNoun } : {}),
    defaultBrandName: entry.defaultBrandName,
    thumbnailUrl: entry.thumbnailUrl,
    ...(entry.fullViewportPreview ? { fullViewportPreview: true } : {}),
    engineVersion: 3 as const,
    available: entry.available,
  }));
}

/** Live list of every available V3 template in catalogue order. */
export function listCatalogTemplates(): CatalogTemplateMeta[] {
  return buildCatalogEntries();
}

/** Resolve any available V3 template metadata by id (case-insensitive). */
export function getCatalogTemplate(id?: string): CatalogTemplateMeta | undefined {
  if (!id) return undefined;
  const target = id.trim().toLowerCase();
  if (!target) return undefined;
  return listCatalogTemplates().find((t) => t.id.toLowerCase() === target);
}

/** True when `id` resolves to a currently available V3 template. */
export function isCatalogTemplateId(id: string): boolean {
  return Boolean(getCatalogTemplate(id));
}

/** Default starter brand name for an available V3 template. */
export function getTemplateDefaultBrandName(id: string): string {
  return getCatalogTemplate(id)?.defaultBrandName ?? "";
}

export const TEMPLATE_LIST: CatalogTemplateMeta[] = listCatalogTemplates();

export function getTemplate(id?: string): CatalogTemplateMeta | undefined {
  return getCatalogTemplate(id);
}
