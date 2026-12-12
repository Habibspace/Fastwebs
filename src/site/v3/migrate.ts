// Versioned migration helpers for v3 documents and variant data upgrades.
// Kept isolated from validation and parsing so upgrade paths remain explicit and testable.

import { isContactRowsVariant, legacyContactRows } from "./contactRows";
import { cloneV3 } from "./normalize";
import type { SectionDataV3, SectionOptionsV3, VariantDefinitionV3, WebsiteDocumentV3 } from "./types";

/**
 * Apply a target variant's declared data migration hook, if present, returning a fresh copy.
 * Used when upgrading stored variant data or switching between compatible variants.
 */
export function applyVariantMigration(
  variant: VariantDefinitionV3,
  data: SectionDataV3,
  fromVariant?: string,
): SectionDataV3 {
  const cloned = cloneV3(data);
  if (!variant.migrateData) return cloned;
  return cloneV3(variant.migrateData(cloned, fromVariant));
}

export type SchemaMigrationOutcomeV3 =
  | { ok: true; doc: unknown }
  | { ok: false; unsupportedVersion?: boolean; reason: string };

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function materializeLegacyContactRowsInPages(pagesRaw: unknown): unknown {
  if (!Array.isArray(pagesRaw)) return pagesRaw;
  let pagesChanged = false;

  const nextPages = pagesRaw.map((pageRaw) => {
    if (!isPlainRecord(pageRaw) || !Array.isArray(pageRaw.sections)) return pageRaw;
    let sectionsChanged = false;

    const nextSections = pageRaw.sections.map((secRaw) => {
      if (!isPlainRecord(secRaw)) return secRaw;
      const type = typeof secRaw.type === "string" ? secRaw.type : "";
      const variant = typeof secRaw.variant === "string" ? secRaw.variant : "";
      if (!isContactRowsVariant(type, variant) || !isPlainRecord(secRaw.data)) {
        return secRaw;
      }
      if (secRaw.data.contactRows !== undefined) {
        return secRaw;
      }

      sectionsChanged = true;
      const rows = legacyContactRows({
        type,
        variant,
        options: isPlainRecord(secRaw.options) ? (secRaw.options as SectionOptionsV3) : undefined,
        data: secRaw.data as SectionDataV3,
      });
      return {
        ...secRaw,
        data: {
          ...secRaw.data,
          contactRows: rows,
        },
      };
    });

    if (!sectionsChanged) return pageRaw;
    pagesChanged = true;
    return {
      ...pageRaw,
      sections: nextSections,
    };
  });

  return pagesChanged ? nextPages : pagesRaw;
}

/**
 * Schema-level pre-parse migration entry point.
 * - Documents already at schemaVersion 3 materialize legacy contactRows if omitted (copy-on-write, safe on frozen objects).
 * - Documents with schemaVersion > 3 fail loudly with unsupportedVersion: true.
 * - Legacy pre-v3 records fail cleanly unless explicitly handled by a dedicated importer.
 */
export function prepareDocumentForV3(raw: unknown): SchemaMigrationOutcomeV3 {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "Document must be an object" };
  }
  const candidate = raw as Partial<WebsiteDocumentV3> & { schemaVersion?: unknown };
  if (typeof candidate.schemaVersion !== "number" || !Number.isInteger(candidate.schemaVersion)) {
    return { ok: false, reason: "Missing or invalid schemaVersion" };
  }
  if (candidate.schemaVersion > 3) {
    return {
      ok: false,
      unsupportedVersion: true,
      reason: `Unsupported website schema version ${candidate.schemaVersion}; maximum supported is 3`,
    };
  }
  if (candidate.schemaVersion < 3) {
    return {
      ok: false,
      reason: `Schema version ${candidate.schemaVersion} cannot be parsed as a native v3 document`,
    };
  }

  const nextPages = materializeLegacyContactRowsInPages(candidate.pages);
  if (nextPages !== candidate.pages) {
    return { ok: true, doc: { ...candidate, pages: nextPages } };
  }
  return { ok: true, doc: raw };
}
