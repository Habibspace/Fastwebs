// Pure operations on SiteDocument. Every function returns a new document;
// nothing mutates. Undo/redo and autosave build on this.

import {
  LEGACY_SCHEMA_VERSION,
  SCHEMA_VERSION,
  type Brand,
  type PitchField,
  type SectionInstance,
  type SectionType,
  type SiteDocument,
  type SiteTheme,
} from "./types";
import { SECTION_REGISTRY, getVariant, isCompatibleProp } from "./registry";
import { TEMPLATE_IDS, buildDocument, isTemplateId, templateSections } from "./defaults";
import { isValidWebsiteId } from "./websiteId";

// Header and footer are fixed: exactly one each, pinned to the top and bottom.
export const FIXED_TYPES: SectionType[] = ["header", "footer"];
// Types that must always have at least one section (removing the last is refused).
export const REQUIRED_TYPES: SectionType[] = ["header", "hero", "footer"];

function mapSection(
  doc: SiteDocument,
  sectionId: string,
  fn: (s: SectionInstance) => SectionInstance,
): SiteDocument {
  return { ...doc, sections: doc.sections.map((s) => (s.id === sectionId ? fn(s) : s)) };
}

/** Replace {{name}}, {{phone}}, {{email}} with brand values. */
export function resolveTokens(value: string, brand: Brand): string {
  const map: Record<string, string> = { name: brand.name, phone: brand.phone, email: brand.email };
  return value.replace(/\{\{(name|phone|email)\}\}/g, (_, key: string) => map[key] ?? "");
}

export function updateSectionProp(
  doc: SiteDocument,
  sectionId: string,
  key: string,
  value: string,
): SiteDocument {
  return mapSection(doc, sectionId, (s) => ({ ...s, props: { ...s.props, [key]: value } }));
}

/**
 * Swap a section's variant. Props with the same key and kind carry over.
 * Props the new variant needs but the old one lacked get the template's copy.
 */
export function changeVariant(doc: SiteDocument, sectionId: string, variantId: string): SiteDocument {
  const fresh = templateSections(doc.templateId);
  return mapSection(doc, sectionId, (s) => {
    const target = getVariant(s.type, variantId);
    if (!target || target.id === s.variant) return s;
    const current = getVariant(s.type, s.variant);
    const fallback = fresh.find((f) => f.type === s.type)?.props ?? {};
    const props: Record<string, string> = {};
    for (const spec of target.props) {
      const old = current?.props.find((p) => isCompatibleProp(p, spec));
      props[spec.key] = old && s.props[spec.key] !== undefined ? s.props[spec.key] : fallback[spec.key] ?? "";
    }
    return { ...s, variant: variantId, props };
  });
}

/** Restore one section to its template default. Keeps its id and position. */
export function resetSection(doc: SiteDocument, sectionId: string): SiteDocument {
  const original = doc.sections.find((s) => s.id === sectionId);
  if (!original) return doc;
  const fresh = templateSections(doc.templateId).find((f) => f.type === original.type);
  if (!fresh) return doc;
  return mapSection(doc, sectionId, () => ({ ...fresh, id: original.id }));
}

/** Restore the whole website to its template copy. Keeps this website's identity and template. */
export function resetSite(doc: SiteDocument): SiteDocument {
  return buildDocument(doc.templateId, doc.websiteId);
}

export function moveSection(doc: SiteDocument, sectionId: string, direction: -1 | 1): SiteDocument {
  const i = doc.sections.findIndex((s) => s.id === sectionId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= doc.sections.length) return doc;
  if (FIXED_TYPES.includes(doc.sections[i].type)) return doc;
  if (FIXED_TYPES.includes(doc.sections[j].type)) return doc;
  const sections = [...doc.sections];
  [sections[i], sections[j]] = [sections[j], sections[i]];
  return { ...doc, sections };
}

/** A section can be removed unless it is fixed, or the last one of a required type. */
export function canRemove(doc: SiteDocument, sectionId: string): boolean {
  const target = doc.sections.find((s) => s.id === sectionId);
  if (!target || FIXED_TYPES.includes(target.type)) return false;
  if (REQUIRED_TYPES.includes(target.type)) {
    return doc.sections.filter((s) => s.type === target.type).length > 1;
  }
  return true;
}

export function removeSection(doc: SiteDocument, sectionId: string): SiteDocument {
  if (!canRemove(doc, sectionId)) return doc;
  return { ...doc, sections: doc.sections.filter((s) => s.id !== sectionId) };
}

/** Copy a section directly below itself. Fixed sections cannot be duplicated. */
export function duplicateSection(doc: SiteDocument, sectionId: string): SiteDocument {
  const i = doc.sections.findIndex((s) => s.id === sectionId);
  if (i < 0 || FIXED_TYPES.includes(doc.sections[i].type)) return doc;
  const original = doc.sections[i];
  const copy: SectionInstance = {
    ...original,
    id: `${original.type}-${Math.random().toString(36).slice(2, 8)}`,
    props: { ...original.props },
  };
  return { ...doc, sections: [...doc.sections.slice(0, i + 1), copy, ...doc.sections.slice(i + 1)] };
}

/** Add a registry section just above the footer, with template copy where it exists. */
export function addSection(doc: SiteDocument, type: SectionType, variantId: string): SiteDocument {
  if (FIXED_TYPES.includes(type)) return doc;
  const spec = getVariant(type, variantId);
  if (!spec) return doc;
  const own = templateSections(doc.templateId).find((f) => f.type === type && f.variant === variantId);
  const any = own ?? TEMPLATE_IDS.map((id) => templateSections(id).find((f) => f.type === type && f.variant === variantId)).find(Boolean);
  const fallback = any?.props ?? templateSections(doc.templateId).find((f) => f.type === type)?.props ?? {};
  const props: Record<string, string> = {};
  for (const p of spec.props) props[p.key] = fallback[p.key] ?? "";
  const section: SectionInstance = {
    id: `${type}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    variant: variantId,
    props,
  };
  const footerIndex = doc.sections.findIndex((s) => s.type === "footer");
  const at = footerIndex < 0 ? doc.sections.length : footerIndex;
  const sections = [...doc.sections.slice(0, at), section, ...doc.sections.slice(at)];
  return { ...doc, sections };
}

// ---- Pitch Mode fields -------------------------------------------------------

const BRAND_FIELDS: Partial<Record<PitchField, keyof Brand>> = {
  businessName: "name",
  phone: "phone",
};

function findPitchProp(doc: SiteDocument, field: PitchField) {
  for (const section of doc.sections) {
    const spec = getVariant(section.type, section.variant)?.props.find((p) => p.pitch === field);
    if (spec) return { section, key: spec.key };
  }
  return undefined;
}

export function setTheme(doc: SiteDocument, theme: SiteTheme): SiteDocument {
  return doc.theme === theme ? doc : { ...doc, theme };
}

export function getPitch(doc: SiteDocument, field: PitchField): string {
  const brandKey = BRAND_FIELDS[field];
  if (brandKey) return doc.brand[brandKey];
  const hit = findPitchProp(doc, field);
  return hit ? hit.section.props[hit.key] ?? "" : "";
}

export function setPitch(doc: SiteDocument, field: PitchField, value: string): SiteDocument {
  const brandKey = BRAND_FIELDS[field];
  if (brandKey) return { ...doc, brand: { ...doc.brand, [brandKey]: value } };
  const hit = findPitchProp(doc, field);
  return hit ? updateSectionProp(doc, hit.section.id, hit.key, value) : doc;
}

// ---- Loading -----------------------------------------------------------------

/**
 * Result of validating untrusted document data.
 * `unsupportedVersion` means the data is well-formed but written by a newer schema:
 * it must be shown read-only and never overwritten.
 */
export type ParseResult =
  | { ok: true; doc: SiteDocument }
  | { ok: false; reason: string; unsupportedVersion?: boolean };

const fail = (reason: string): ParseResult => ({ ok: false, reason });

/** Validate the shared body (everything except schemaVersion and websiteId). */
function parseBody(d: Record<string, unknown>, websiteId: string): ParseResult {
  if (typeof d.templateId !== "string" || !isTemplateId(d.templateId)) return fail("Unknown template");

  const b = d.brand as Partial<Brand> | undefined;
  if (!b || typeof b.name !== "string" || typeof b.phone !== "string" || typeof b.email !== "string") {
    return fail("Missing business details");
  }

  if (!Array.isArray(d.sections)) return fail("Missing sections");
  const sections: SectionInstance[] = [];
  const seenIds = new Set<string>();
  for (const item of d.sections as Array<Partial<SectionInstance>>) {
    if (!item || typeof item.id !== "string" || typeof item.type !== "string" || typeof item.variant !== "string") {
      return fail("Malformed section");
    }
    if (seenIds.has(item.id)) return fail("Duplicate section id");
    seenIds.add(item.id);
    if (!(item.type in SECTION_REGISTRY) || !getVariant(item.type as SectionType, item.variant)) {
      return fail(`Unknown section ${item.type}/${item.variant}`);
    }
    const props: Record<string, string> = {};
    for (const [key, value] of Object.entries(item.props ?? {})) {
      if (typeof value === "string") props[key] = value;
    }
    sections.push({ id: item.id, type: item.type as SectionType, variant: item.variant, props });
  }

  for (const type of FIXED_TYPES) {
    if (sections.filter((s) => s.type === type).length !== 1) return fail(`Expected exactly one ${type}`);
  }
  for (const type of REQUIRED_TYPES) {
    if (!sections.some((s) => s.type === type)) return fail(`Missing ${type}`);
  }

  return {
    ok: true,
    doc: {
      schemaVersion: SCHEMA_VERSION,
      websiteId,
      templateId: d.templateId,
      theme: d.theme === "light" || d.theme === "dark" ? d.theme : undefined,
      brand: { name: b.name, phone: b.phone, email: b.email },
      sections,
    },
  };
}

/** Validate a current-schema (v2) document. Refuses anything else. */
export function parseSiteDocument(raw: unknown): ParseResult {
  if (!raw || typeof raw !== "object") return fail("Not an object");
  const d = raw as Record<string, unknown>;
  if (typeof d.schemaVersion === "number" && d.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, reason: `Saved with schema ${d.schemaVersion}`, unsupportedVersion: true };
  }
  if (d.schemaVersion !== SCHEMA_VERSION) return fail("Unexpected schema version");
  if (!isValidWebsiteId(d.websiteId)) return fail("Missing or invalid websiteId");
  return parseBody(d, d.websiteId);
}

/**
 * Validate a legacy v1 draft (no websiteId). On success the result is a v2 document
 * with the supplied websiteId. The input is never modified.
 */
export function parseLegacySiteDocument(raw: unknown, websiteId: string): ParseResult {
  if (!raw || typeof raw !== "object") return fail("Not an object");
  const d = raw as Record<string, unknown>;
  if (typeof d.schemaVersion === "number" && d.schemaVersion > LEGACY_SCHEMA_VERSION) {
    return { ok: false, reason: `Saved with schema ${d.schemaVersion}`, unsupportedVersion: true };
  }
  if (d.schemaVersion !== LEGACY_SCHEMA_VERSION) return fail("Not a legacy draft");
  return parseBody(d, websiteId);
}
