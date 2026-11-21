// Best-effort rebuild of a damaged saved website. It keeps every section and field that is
// still valid, drops what is not, and fills gaps from the template's original copy. It never
// touches the damaged record; the caller saves the result under a new websiteId.

import { FIXED_TYPES, REQUIRED_TYPES, parsePageCopy } from "./document";
import { BOTTOM_SECTION_TYPE, TOP_SECTION_TYPE, getVariant, isKnownSectionType } from "./registry";
import { isHeadingFont, parseSectionStyle } from "./style";
import { parseButtonGroups, parseButtons } from "./buttons";
import { buildDocument, isTemplateId, templateSections, templateVariantDefaults } from "./defaults";
import { SOCIAL_KEYS, type Brand, type SectionInstance, type SectionType, type SiteDocument, type SiteTheme } from "./types";

export interface SalvageReport {
  sectionsKept: number;
  sectionsDropped: number;
  fieldsRefilled: number;
  sectionsAdded: number;
}

export type SalvageOutcome = { ok: true; doc: SiteDocument; report: SalvageReport } | { ok: false; reason: string };

const newSectionId = (type: SectionType) => `${type}-${Math.random().toString(36).slice(2, 8)}`;

/** Accepts either a saved envelope ({ document }) or a bare document. */
function extractDocument(json: unknown): Record<string, unknown> | null {
  if (!json || typeof json !== "object") return null;
  const obj = json as Record<string, unknown>;
  const inner = obj.document && typeof obj.document === "object" ? (obj.document as Record<string, unknown>) : obj;
  return inner;
}

export function salvageSiteDocument(raw: string, websiteId: string): SalvageOutcome {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "The saved data is not readable JSON." };
  }
  const d = extractDocument(json);
  if (!d) return { ok: false, reason: "The saved data has no website content." };
  if (typeof d.templateId !== "string" || !isTemplateId(d.templateId)) {
    return { ok: false, reason: "The template for this website could not be identified." };
  }
  const templateId = d.templateId;
  const defaults = buildDocument(templateId, websiteId);

  const brandIn = (d.brand && typeof d.brand === "object" ? d.brand : {}) as Partial<Brand>;
  const brand: Brand = {
    name: typeof brandIn.name === "string" ? brandIn.name : defaults.brand.name,
    phone: typeof brandIn.phone === "string" ? brandIn.phone : defaults.brand.phone,
    email: typeof brandIn.email === "string" ? brandIn.email : defaults.brand.email,
    ...Object.fromEntries(SOCIAL_KEYS.filter((k) => typeof brandIn[k] === "string").map((k) => [k, brandIn[k]])),
  };
  const theme: SiteTheme | undefined = d.theme === "light" || d.theme === "dark" ? d.theme : undefined;

  const report: SalvageReport = { sectionsKept: 0, sectionsDropped: 0, fieldsRefilled: 0, sectionsAdded: 0 };
  const sections: SectionInstance[] = [];
  const usedIds = new Set<string>();
  const fixedSeen = new Set<SectionType>();
  const input = Array.isArray(d.sections) ? (d.sections as unknown[]) : [];

  for (const item of input) {
    const s = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    const type = s.type;
    const variantId = s.variant;
    const spec = isKnownSectionType(type) && typeof variantId === "string"
      ? getVariant(type as SectionType, variantId)
      : undefined;
    if (!spec) {
      report.sectionsDropped++;
      continue;
    }
    const sectionType = type as SectionType;
    if (FIXED_TYPES.includes(sectionType)) {
      if (fixedSeen.has(sectionType)) {
        report.sectionsDropped++;
        continue;
      }
      fixedSeen.add(sectionType);
    }

    let id = typeof s.id === "string" && s.id.length > 0 ? s.id : newSectionId(sectionType);
    if (usedIds.has(id)) id = newSectionId(sectionType);
    usedIds.add(id);

    const savedProps = (s.props && typeof s.props === "object" ? s.props : {}) as Record<string, unknown>;
    const fallback = {
      ...(templateSections(templateId).find((f) => f.type === sectionType && f.variant === variantId)?.props
        ?? templateSections(templateId).find((f) => f.type === sectionType)?.props
        ?? {}),
      ...templateVariantDefaults(templateId, sectionType, spec.id),
    };
    const props: Record<string, string> = {};
    for (const p of spec.props) {
      const value = savedProps[p.key];
      if (typeof value === "string") {
        props[p.key] = value;
      } else {
        props[p.key] = fallback[p.key] ?? "";
        report.fieldsRefilled++;
      }
    }
    // Keep a valid style; an unreadable one falls back to the template look.
    const style = parseSectionStyle(s.style);
    // Keep valid button settings; unreadable ones fall back to the template's buttons.
    const buttons = parseButtons(s.buttons, spec);
    const buttonGroups = parseButtonGroups(s.buttonGroups, spec);
    sections.push({
      id,
      type: sectionType,
      variant: spec.id,
      props,
      ...(style.ok && style.style ? { style: style.style } : {}),
      ...(buttons.ok && buttons.value ? { buttons: buttons.value } : {}),
      ...(buttonGroups.ok && buttonGroups.value ? { buttonGroups: buttonGroups.value } : {}),
    });
    report.sectionsKept++;
  }

  if (report.sectionsKept === 0) {
    return { ok: false, reason: "No intact sections could be read." };
  }

  // Fixed and required sections must exist: add template copy where they are missing.
  const ensure = (type: SectionType) => {
    if (sections.some((s) => s.type === type)) return;
    const fresh = defaults.sections.find((f) => f.type === type);
    if (!fresh) return;
    const copy: SectionInstance = { ...fresh, id: newSectionId(type), props: { ...fresh.props } };
    report.sectionsAdded++;
    if (type === TOP_SECTION_TYPE) sections.unshift(copy);
    else if (type === BOTTOM_SECTION_TYPE) sections.push(copy);
    else {
      const footerAt = sections.findIndex((s) => s.type === BOTTOM_SECTION_TYPE);
      sections.splice(footerAt < 0 ? sections.length : footerAt, 0, copy);
    }
  };
  for (const type of REQUIRED_TYPES) ensure(type);

  // Page text is kept page by page: a page that no longer checks out is dropped, and the template's copy shows instead.
  const pageCopy: Record<string, NonNullable<SiteDocument["pageCopy"]>[string]> = {};
  if (d.pageCopy && typeof d.pageCopy === "object" && !Array.isArray(d.pageCopy)) {
    for (const [name, value] of Object.entries(d.pageCopy as Record<string, unknown>)) {
      const one = parsePageCopy(templateId, { [name]: value });
      if (one.ok) Object.assign(pageCopy, one.value);
    }
  }

  return {
    ok: true,
    doc: {
      schemaVersion: defaults.schemaVersion,
      websiteId,
      templateId,
      theme,
      ...(isHeadingFont(d.headingFont) ? { headingFont: d.headingFont } : {}),
      brand,
      sections,
      ...(Object.keys(pageCopy).length > 0 ? { pageCopy } : {}),
    },
    report,
  };
}
