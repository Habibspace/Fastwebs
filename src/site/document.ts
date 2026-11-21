// Pure operations on SiteDocument. Every function returns a new document;
// nothing mutates. Undo/redo and autosave build on this.

import { isHexColour } from "./brandtheme";
import {
  LEGACY_SCHEMA_VERSION,
  SCHEMA_VERSION,
  type Brand,
  type BrandTheme,
  type ButtonConfig,
  type ButtonGroupConfig,
  type PitchField,
  type SectionInstance,
  type SectionSpacing,
  type SectionStyle,
  type SectionTone,
  type SectionType,
  type SiteDocument,
  type SiteHeadingFont,
  type SiteTheme,
  type SocialKey,
  SOCIAL_KEYS,
} from "./types";
import { isHeadingFont, isSectionSpacing, isSectionTone, normalizeStyle, parseSectionStyle } from "./style";
import {
  BOTTOM_SECTION_TYPE,
  FIXED_SECTION_TYPES,
  REQUIRED_SECTION_TYPES,
  TOP_SECTION_TYPE,
  getVariant,
  isCompatibleProp,
  isKnownSectionType,
} from "./registry";
import {
  carryButtonSettings,
  isSlotPermutation,
  parseButtonGroups,
  parseButtons,
} from "./buttons";
import { buildDocument, isTemplateId, templateSections, templateVariantDefaults } from "./defaults";
import { isValidWebsiteId } from "./websiteId";
import { getSiteTemplate, type LayoutPage, type PageContent } from "./template";
import type { PageCopy } from "./types";

// Header and footer are fixed: exactly one each, pinned to the top and bottom.
export const FIXED_TYPES: SectionType[] = FIXED_SECTION_TYPES;
// Types that must always have at least one section (removing the last is refused).
export const REQUIRED_TYPES: SectionType[] = REQUIRED_SECTION_TYPES;

function mapSection(
  doc: SiteDocument,
  sectionId: string,
  fn: (s: SectionInstance) => SectionInstance,
): SiteDocument {
  const target = doc.sections.find((s) => s.id === sectionId);
  if (!target) return doc;
  const next = fn(target);
  // A change that returns the same section is a no-op, so history records nothing for it.
  if (next === target) return doc;
  return { ...doc, sections: doc.sections.map((s) => (s === target ? next : s)) };
}

/** Replace {{name}}, {{phone}}, {{email}} with brand values. */
export function resolveTokens(value: string, brand: Brand): string {
  const map: Record<string, string> = { name: brand.name, phone: brand.phone, email: brand.email };
  return value.replace(/\{\{(name|phone|email)\}\}/g, (_, key: string) => map[key] ?? "");
}

/** A fresh section id that no section in the document uses. */
export function uniqueSectionId(doc: SiteDocument, type: SectionType): string {
  const used = new Set(doc.sections.map((s) => s.id));
  for (;;) {
    const id = `${type}-${Math.random().toString(36).slice(2, 8)}`;
    if (!used.has(id)) return id;
  }
}

/**
 * Set one field of a section. Only fields the section's current layout defines can be set, and only
 * to text, so a bad call cannot add stray data to the document.
 */
export function updateSectionProp(
  doc: SiteDocument,
  sectionId: string,
  key: string,
  value: string,
): SiteDocument {
  if (typeof value !== "string") return doc;
  const target = doc.sections.find((s) => s.id === sectionId);
  if (!target || !getVariant(target.type, target.variant)?.props.some((p) => p.key === key)) return doc;
  if (target.props[key] === value) return doc;
  return mapSection(doc, sectionId, (s) => ({ ...s, props: { ...s.props, [key]: value } }));
}

/**
 * Swap a section's variant. Props with the same key and kind carry over, and content the new
 * layout does not show is kept on the section (not deleted), so switching back restores it.
 * Props the new variant needs but the section never had get the template's copy.
 */
export function changeVariant(doc: SiteDocument, sectionId: string, variantId: string): SiteDocument {
  const fresh = templateSections(doc.templateId);
  return mapSection(doc, sectionId, (s) => {
    const target = getVariant(s.type, variantId);
    if (!target || target.id === s.variant) return s;
    const current = getVariant(s.type, s.variant);
    const fallback = {
      ...(fresh.find((f) => f.type === s.type)?.props ?? {}),
      ...templateVariantDefaults(doc.templateId, s.type, variantId),
    };
    const props: Record<string, string> = { ...s.props };
    for (const spec of target.props) {
      const old = current?.props.find((p) => p.key === spec.key);
      const keeps = s.props[spec.key] !== undefined && (!old || isCompatibleProp(old, spec));
      // Fields that edit the same Pitch field (e.g. service 1's title) carry across layouts even when their keys differ.
      const sibling = spec.pitch ? current?.props.find((p) => p.pitch === spec.pitch && p.kind === spec.kind) : undefined;
      const carried = sibling ? s.props[sibling.key] : undefined;
      props[spec.key] = keeps ? s.props[spec.key] : carried ?? fallback[spec.key] ?? "";
    }
    // Button settings follow the buttons the new layout also has; settings for buttons it lacks are dropped.
    const { buttons: _b, buttonGroups: _g, ...rest } = s;
    return { ...rest, variant: variantId, props, ...carryButtonSettings(s.buttons, s.buttonGroups, target) };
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

/**
 * Move a section so it ends up at `toIndex` (an index in the current list). The result is clamped
 * between the header and the footer, so fixed sections never move and nothing is placed outside them.
 */
export function moveSectionTo(doc: SiteDocument, sectionId: string, toIndex: number): SiteDocument {
  const from = doc.sections.findIndex((s) => s.id === sectionId);
  if (from < 0 || !Number.isInteger(toIndex) || FIXED_TYPES.includes(doc.sections[from].type)) return doc;
  const rest = doc.sections.filter((s) => s.id !== sectionId);
  const headerAt = rest.findIndex((s) => s.type === TOP_SECTION_TYPE);
  const footerAt = rest.findIndex((s) => s.type === BOTTOM_SECTION_TYPE);
  const lo = headerAt + 1;
  const hi = footerAt < 0 ? rest.length : footerAt;
  const at = Math.min(Math.max(toIndex, lo), hi);
  if (at === from) return doc;
  const sections = [...rest.slice(0, at), doc.sections[from], ...rest.slice(at)];
  return { ...doc, sections };
}

/**
 * Drag-and-drop form of moveSectionTo. `slot` is the gap the section was dropped into, counted in the
 * current list: 0 is before the first section, N after the last.
 */
export function moveSectionToSlot(doc: SiteDocument, sectionId: string, slot: number): SiteDocument {
  const from = doc.sections.findIndex((s) => s.id === sectionId);
  if (from < 0 || !Number.isInteger(slot)) return doc;
  return moveSectionTo(doc, sectionId, slot > from ? slot - 1 : slot);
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
    id: uniqueSectionId(doc, original.type),
    props: { ...original.props },
    ...(original.style ? { style: { ...original.style } } : {}),
    ...(original.buttons ? { buttons: structuredClone(original.buttons) } : {}),
    ...(original.buttonGroups ? { buttonGroups: structuredClone(original.buttonGroups) } : {}),
  };
  return { ...doc, sections: [...doc.sections.slice(0, i + 1), copy, ...doc.sections.slice(i + 1)] };
}

/**
 * Add a registry section just above the footer, with this template's copy where it exists.
 * When the template's own section of this type is not on the page, the new section takes its
 * canonical id, so Pitch bindings that point at it work again.
 */
export function addSection(doc: SiteDocument, type: SectionType, variantId: string): SiteDocument {
  if (FIXED_TYPES.includes(type)) return doc;
  const spec = getVariant(type, variantId);
  if (!spec) return doc;
  const copy = templateSections(doc.templateId);
  const canonical = copy.find((f) => f.type === type);
  const source = copy.find((f) => f.type === type && f.variant === variantId) ?? canonical;
  const fallback = { ...(source?.props ?? {}), ...templateVariantDefaults(doc.templateId, type, variantId) };
  const props: Record<string, string> = {};
  for (const p of spec.props) props[p.key] = fallback[p.key] ?? "";
  const canonicalFree = canonical !== undefined && !doc.sections.some((s) => s.id === canonical.id);
  const section: SectionInstance = {
    id: canonicalFree ? canonical.id : uniqueSectionId(doc, type),
    type,
    variant: variantId,
    props,
  };
  const footerIndex = doc.sections.findIndex((s) => s.type === BOTTOM_SECTION_TYPE);
  const at = footerIndex < 0 ? doc.sections.length : footerIndex;
  const sections = [...doc.sections.slice(0, at), section, ...doc.sections.slice(at)];
  return { ...doc, sections };
}

// ---- Pitch Mode fields -------------------------------------------------------

const BRAND_FIELDS: Partial<Record<PitchField, "name" | "phone">> = {
  businessName: "name",
  phone: "phone",
};

/**
 * Where a Pitch field lives on this website. The template binds each field to one canonical
 * section id, so the lookup never depends on what other sections happen to contain.
 */
function resolvePitchTarget(
  doc: SiteDocument,
  field: PitchField,
): { ok: true; section: SectionInstance; key: string } | { ok: false; reason: string } {
  const sectionId = getSiteTemplate(doc.templateId).pitchBindings[field];
  if (!sectionId) return { ok: false, reason: "This template has no field for it." };
  const section = doc.sections.find((s) => s.id === sectionId);
  if (!section) {
    return { ok: false, reason: "The section that holds this field is not on the page. Add it back in Build mode." };
  }
  const spec = getVariant(section.type, section.variant)?.props.find((p) => p.pitch === field);
  if (!spec) {
    return { ok: false, reason: "The section's current layout has no place for this field. Change its variant in Build mode." };
  }
  return { ok: true, section, key: spec.key };
}

export type PitchState = { bound: true; value: string } | { bound: false; reason: string };

/** Value of a Pitch field, or the reason it cannot be edited on this website. */
export function getPitchState(doc: SiteDocument, field: PitchField): PitchState {
  const brandKey = BRAND_FIELDS[field];
  if (brandKey) return { bound: true, value: doc.brand[brandKey] };
  const target = resolvePitchTarget(doc, field);
  if (!target.ok) return { bound: false, reason: target.reason };
  return { bound: true, value: target.section.props[target.key] ?? "" };
}

/** Change a section's tone and/or spacing. Unknown values are refused; defaults are stored as no value. */
export function setSectionStyle(
  doc: SiteDocument,
  sectionId: string,
  change: { tone?: SectionTone; spacing?: SectionSpacing },
): SiteDocument {
  const target = doc.sections.find((s) => s.id === sectionId);
  if (!target) return doc;
  if (change.tone !== undefined && !isSectionTone(change.tone)) return doc;
  if (change.spacing !== undefined && !isSectionSpacing(change.spacing)) return doc;
  const next: SectionStyle | undefined = normalizeStyle({ ...target.style, ...change });
  if (JSON.stringify(next ?? null) === JSON.stringify(target.style ?? null)) return doc;
  return mapSection(doc, sectionId, (s) => {
    const { style: _old, ...rest } = s;
    return next ? { ...rest, style: next } : rest;
  });
}

/**
 * Change one button's settings. `change` is merged over what is stored; a key set to undefined is cleared.
 * Settings the layout's slot does not offer are refused, and choices equal to the designed look are not stored.
 */
export function setButton(doc: SiteDocument, sectionId: string, slotId: string, change: Partial<Record<keyof ButtonConfig, unknown>>): SiteDocument {
  const section = doc.sections.find((s) => s.id === sectionId);
  const variant = section ? getVariant(section.type, section.variant) : undefined;
  const slot = variant?.buttons?.find((b) => b.id === slotId);
  if (!section || !variant || !slot) return doc;
  const merged = { ...(section.buttons?.[slotId] ?? {}), ...change } as Record<string, unknown>;
  for (const k of Object.keys(merged)) if (merged[k] === undefined) delete merged[k];
  // Run the candidate through the same validation a load would, so nothing invalid is ever stored.
  const checked = parseButtons({ [slotId]: merged }, variant);
  if (!checked.ok) return doc;
  const next = checked.value?.[slotId];
  const prev = section.buttons?.[slotId];
  if (JSON.stringify(next ?? null) === JSON.stringify(prev ?? null)) return doc;
  return mapSection(doc, sectionId, (s) => {
    const { buttons: _old, ...rest } = s;
    const buttons = { ...(s.buttons ?? {}) };
    if (next) buttons[slotId] = next;
    else delete buttons[slotId];
    return Object.keys(buttons).length > 0 ? { ...rest, buttons } : rest;
  });
}

/** Change a button group's order, spacing, direction or alignment. */
export function setButtonGroup(
  doc: SiteDocument,
  sectionId: string,
  groupId: string,
  change: Partial<Record<keyof ButtonGroupConfig, unknown>>,
): SiteDocument {
  const section = doc.sections.find((s) => s.id === sectionId);
  const variant = section ? getVariant(section.type, section.variant) : undefined;
  const group = variant?.buttonGroups?.find((g) => g.id === groupId);
  if (!section || !variant || !group) return doc;
  const merged = { ...(section.buttonGroups?.[groupId] ?? {}), ...change } as Record<string, unknown>;
  for (const k of Object.keys(merged)) if (merged[k] === undefined) delete merged[k];
  const checked = parseButtonGroups({ [groupId]: merged }, variant);
  if (!checked.ok) return doc;
  const next = checked.value?.[groupId];
  const prev = section.buttonGroups?.[groupId];
  if (JSON.stringify(next ?? null) === JSON.stringify(prev ?? null)) return doc;
  return mapSection(doc, sectionId, (s) => {
    const { buttonGroups: _old, ...rest } = s;
    const groups = { ...(s.buttonGroups ?? {}) };
    if (next) groups[groupId] = next;
    else delete groups[groupId];
    return Object.keys(groups).length > 0 ? { ...rest, buttonGroups: groups } : rest;
  });
}

/** Swap a button with its neighbour within its group (direction -1 = earlier, 1 = later). */
export function moveButton(doc: SiteDocument, sectionId: string, groupId: string, slotId: string, direction: -1 | 1): SiteDocument {
  const section = doc.sections.find((s) => s.id === sectionId);
  const group = section ? getVariant(section.type, section.variant)?.buttonGroups?.find((g) => g.id === groupId) : undefined;
  if (!section || !group || !group.supports.includes("order")) return doc;
  const order = [...(section.buttonGroups?.[groupId]?.order && isSlotPermutation(group, section.buttonGroups[groupId].order) ? section.buttonGroups[groupId].order! : group.slots)];
  const i = order.indexOf(slotId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= order.length) return doc;
  [order[i], order[j]] = [order[j], order[i]];
  return setButtonGroup(doc, sectionId, groupId, { order });
}

/** Set the website's heading typeface, or pass undefined to return to the template's own. */
export function setHeadingFont(doc: SiteDocument, font: SiteHeadingFont | undefined): SiteDocument {
  if (font !== undefined && !isHeadingFont(font)) return doc;
  if (doc.headingFont === font) return doc;
  const { headingFont: _old, ...rest } = doc;
  return font === undefined ? rest : { ...rest, headingFont: font };
}

export function setTheme(doc: SiteDocument, theme: SiteTheme): SiteDocument {
  return doc.theme === theme ? doc : { ...doc, theme };
}

/**
 * Choose a colour preset. Choosing a preset clears any Primary or Accent override, so the
 * preset's own colours come back. Content, layout and section order are never touched.
 */
export function selectBrandPreset(doc: SiteDocument, presetId: string): SiteDocument {
  if (!isPresetId(presetId)) return doc;
  if (doc.brandTheme?.preset === presetId && doc.brandTheme.primary === undefined && doc.brandTheme.accent === undefined) {
    return doc;
  }
  return { ...doc, brandTheme: { preset: presetId } };
}

/**
 * Set or clear one colour override on the chosen preset. `hex` must be "#rrggbb"; undefined clears it.
 * An invalid value is ignored, so a half-typed colour never reaches the document.
 */
export function setBrandColour(doc: SiteDocument, presetId: string, role: "primary" | "accent", hex: string | undefined): SiteDocument {
  if (!isPresetId(presetId)) return doc;
  if (hex !== undefined && !isHexColour(hex)) return doc;
  const current: BrandTheme = doc.brandTheme?.preset === presetId ? { ...doc.brandTheme } : { preset: presetId };
  if (hex === undefined) delete current[role];
  else current[role] = hex;
  const unchanged =
    doc.brandTheme !== undefined &&
    doc.brandTheme.preset === current.preset &&
    doc.brandTheme.primary === current.primary &&
    doc.brandTheme.accent === current.accent;
  return unchanged ? doc : { ...doc, brandTheme: current };
}

/** Return the website to its template's own palette (removes the brand theme entirely). */
export function clearBrandTheme(doc: SiteDocument): SiteDocument {
  if (doc.brandTheme === undefined) return doc;
  const { brandTheme: _removed, ...rest } = doc;
  return rest;
}

/**
 * Put back the theme a website had at `original`: its theme, heading typeface and brand palette. Everything else is
 * kept. Returns the same document when those three already match, so an unchanged reset adds no history step.
 */
export function restoreTheme(doc: SiteDocument, original: SiteDocument): SiteDocument {
  const pick = (d: SiteDocument) => JSON.stringify([d.theme ?? null, d.headingFont ?? null, d.brandTheme ?? null]);
  if (pick(doc) === pick(original)) return doc;
  const { theme: _theme, headingFont: _font, brandTheme: _brand, ...rest } = doc;
  return {
    ...rest,
    ...(original.theme !== undefined ? { theme: original.theme } : {}),
    ...(original.headingFont !== undefined ? { headingFont: original.headingFont } : {}),
    ...(original.brandTheme !== undefined ? { brandTheme: original.brandTheme } : {}),
  };
}

const PRESET_ID = /^[a-z0-9-]{1,40}$/;
function isPresetId(value: unknown): value is string {
  return typeof value === "string" && PRESET_ID.test(value);
}

/** Why a stored brandTheme is not valid, or undefined when it is valid. Shape only: presets are checked at render. */
function brandThemeProblem(raw: unknown): string | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "Unknown colour theme";
  const b = raw as Record<string, unknown>;
  const extra = unknownKey(b, BRAND_THEME_KEYS, "the colour theme");
  if (extra) return extra;
  if (!isPresetId(b.preset)) return "Unknown colour preset";
  if (b.primary !== undefined && !isHexColour(b.primary)) return "Primary colour must be #rrggbb";
  if (b.accent !== undefined && !isHexColour(b.accent)) return "Accent colour must be #rrggbb";
  return undefined;
}

function toBrandTheme(raw: Record<string, unknown>): BrandTheme {
  const out: BrandTheme = { preset: raw.preset as string };
  if (raw.primary !== undefined) out.primary = raw.primary as string;
  if (raw.accent !== undefined) out.accent = raw.accent as string;
  return out;
}

export function getPitch(doc: SiteDocument, field: PitchField): string {
  const state = getPitchState(doc, field);
  return state.bound ? state.value : "";
}

/** Write a contact detail that has no Pitch field of its own: the email address or a social profile. Stored as typed. */
export function setBrandDetail(doc: SiteDocument, key: "email" | SocialKey, value: string): SiteDocument {
  return { ...doc, brand: { ...doc.brand, [key]: value } };
}

/** Write a Pitch field. A field that is not bound on this website is left unchanged. */
export function setPitch(doc: SiteDocument, field: PitchField, value: string): SiteDocument {
  const brandKey = BRAND_FIELDS[field];
  if (brandKey) return { ...doc, brand: { ...doc.brand, [brandKey]: value } };
  const target = resolvePitchTarget(doc, field);
  return target.ok ? updateSectionProp(doc, target.section.id, target.key, value) : doc;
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

const DOCUMENT_KEYS = ["schemaVersion", "websiteId", "templateId", "theme", "headingFont", "brandTheme", "brand", "sections", "pageCopy"];
const BRAND_THEME_KEYS = ["preset", "primary", "accent"];
const BRAND_KEYS = ["name", "phone", "email", ...SOCIAL_KEYS];
const SECTION_KEYS = ["id", "type", "variant", "props", "style", "buttons", "buttonGroups"];

/** Fail when an object holds a key the document format does not define. Such a key would be lost on save. */
function unknownKey(obj: Record<string, unknown>, allowed: string[], where: string): string | undefined {
  const key = Object.keys(obj).find((k) => !allowed.includes(k));
  return key === undefined ? undefined : `Unknown field "${key}" in ${where}`;
}

/**
 * Validate the shared body (everything except schemaVersion and websiteId).
 * Anything that would have to be dropped to produce a document is a failure, so a save can never
 * silently overwrite data the editor did not show. The caller keeps the raw record and offers recovery.
 */
function parseBody(d: Record<string, unknown>, websiteId: string): ParseResult {
  const extra = unknownKey(d, DOCUMENT_KEYS, "the website");
  if (extra) return fail(extra);
  if (typeof d.templateId !== "string" || !isTemplateId(d.templateId)) return fail("Unknown template");
  if (d.theme !== undefined && d.theme !== "light" && d.theme !== "dark") return fail("Unknown theme");
  if (d.headingFont !== undefined && !isHeadingFont(d.headingFont)) return fail("Unknown heading font");
  if (d.brandTheme !== undefined) {
    const problem = brandThemeProblem(d.brandTheme);
    if (problem) return fail(problem);
  }

  const b = d.brand as Record<string, unknown> | undefined;
  if (!b || typeof b !== "object" || typeof b.name !== "string" || typeof b.phone !== "string" || typeof b.email !== "string") {
    return fail("Missing business details");
  }
  const brandExtra = unknownKey(b, BRAND_KEYS, "the business details");
  if (brandExtra) return fail(brandExtra);
  for (const key of SOCIAL_KEYS) {
    if (b[key] !== undefined && typeof b[key] !== "string") return fail(`Invalid ${key} in the business details`);
  }

  if (!Array.isArray(d.sections)) return fail("Missing sections");
  const sections: SectionInstance[] = [];
  const seenIds = new Set<string>();
  for (const raw of d.sections as unknown[]) {
    const item = raw as Record<string, unknown> | null;
    if (!item || typeof item !== "object" || typeof item.id !== "string" || typeof item.type !== "string" || typeof item.variant !== "string") {
      return fail("Malformed section");
    }
    const sectionExtra = unknownKey(item, SECTION_KEYS, `section ${item.id}`);
    if (sectionExtra) return fail(sectionExtra);
    if (seenIds.has(item.id)) return fail("Duplicate section id");
    seenIds.add(item.id);
    if (!isKnownSectionType(item.type) || !getVariant(item.type, item.variant)) {
      return fail(`Unknown section ${item.type}/${item.variant}`);
    }
    const rawProps = item.props ?? {};
    if (typeof rawProps !== "object" || Array.isArray(rawProps)) return fail(`Malformed props in section ${item.id}`);
    const props: Record<string, string> = {};
    for (const [key, value] of Object.entries(rawProps as Record<string, unknown>)) {
      if (typeof value !== "string") return fail(`Non-text value for "${key}" in section ${item.id}`);
      props[key] = value;
    }
    const style = parseSectionStyle(item.style);
    if (!style.ok) return fail(`${style.reason} in section ${item.id}`);
    const variantSpec = getVariant(item.type, item.variant)!;
    const buttons = parseButtons(item.buttons, variantSpec);
    if (!buttons.ok) return fail(`${buttons.reason} in section ${item.id}`);
    const buttonGroups = parseButtonGroups(item.buttonGroups, variantSpec);
    if (!buttonGroups.ok) return fail(`${buttonGroups.reason} in section ${item.id}`);
    sections.push({
      id: item.id,
      type: item.type as SectionType,
      variant: item.variant,
      props,
      ...(style.style ? { style: style.style } : {}),
      ...(buttons.value ? { buttons: buttons.value } : {}),
      ...(buttonGroups.value ? { buttonGroups: buttonGroups.value } : {}),
    });
  }

  for (const type of FIXED_TYPES) {
    if (sections.filter((s) => s.type === type).length !== 1) return fail(`Expected exactly one ${type}`);
  }
  for (const type of REQUIRED_TYPES) {
    if (!sections.some((s) => s.type === type)) return fail(`Missing ${type}`);
  }

  let pageCopy: Record<string, PageCopy> | undefined;
  if (d.pageCopy !== undefined) {
    const parsed = parsePageCopy(d.templateId, d.pageCopy);
    if (!parsed.ok) return fail(parsed.reason);
    pageCopy = parsed.value;
  }

  return {
    ok: true,
    doc: {
      schemaVersion: SCHEMA_VERSION,
      websiteId,
      templateId: d.templateId,
      theme: d.theme === "light" || d.theme === "dark" ? d.theme : undefined,
      ...(isHeadingFont(d.headingFont) ? { headingFont: d.headingFont } : {}),
      ...(d.brandTheme !== undefined ? { brandTheme: toBrandTheme(d.brandTheme as Record<string, unknown>) } : {}),
      brand: {
        name: b.name,
        phone: b.phone,
        email: b.email,
        ...Object.fromEntries(SOCIAL_KEYS.filter((k) => typeof b[k] === "string").map((k) => [k, b[k] as string])),
      },
      sections,
      ...(pageCopy ? { pageCopy } : {}),
    },
  };
}

// ---- Template pages ----------------------------------------------------------
// A template's static pages (privacy, terms, ...) are text. The website stores its own text for a page only once it
// has been edited, so a page the freelancer never touched keeps the template's copy exactly.

const PAGE_TEXT_KEYS = ["eyebrow", "title", "lastUpdated", "intro"] as const;
type PageTextKey = (typeof PAGE_TEXT_KEYS)[number];
const PAGE_SECTION_KEYS = ["heading", "body"] as const;
/** Upper bound on the sections a page may hold, so a stored page stays a page. */
export const MAX_PAGE_SECTIONS = 12;

/**
 * Check the stored page text against the template's own pages. Names must be pages the template declares; every field
 * must be text; each page keeps between one and MAX_PAGE_SECTIONS sections. Unknown fields are refused, like the rest of the document.
 */
export function parsePageCopy(templateId: string, raw: unknown): { ok: true; value: Record<string, PageCopy> } | { ok: false; reason: string } {
  if (!isTemplateId(templateId)) return { ok: false, reason: "Unknown template" };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, reason: "Malformed page text" };
  const known = getSiteTemplate(templateId).pages;
  const out: Record<string, PageCopy> = {};
  for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!Object.hasOwn(known, name) || !known[name]) return { ok: false, reason: `Unknown page "${name}"` };
    const p = value as Record<string, unknown> | null;
    if (!p || typeof p !== "object" || Array.isArray(p)) return { ok: false, reason: `Malformed page "${name}"` };
    const extra = unknownKey(p, [...PAGE_TEXT_KEYS, "sections"], `page "${name}"`);
    if (extra) return { ok: false, reason: extra };
    for (const key of PAGE_TEXT_KEYS) {
      if (typeof p[key] !== "string") return { ok: false, reason: `Invalid ${key} in page "${name}"` };
    }
    if (!Array.isArray(p.sections) || p.sections.length < 1 || p.sections.length > MAX_PAGE_SECTIONS) {
      return { ok: false, reason: `Page "${name}" needs between 1 and ${MAX_PAGE_SECTIONS} sections` };
    }
    const sections: PageCopy["sections"] = [];
    for (const s of p.sections as unknown[]) {
      const item = s as Record<string, unknown> | null;
      if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, reason: `Malformed section in page "${name}"` };
      const sectionExtra = unknownKey(item, [...PAGE_SECTION_KEYS], `a section of page "${name}"`);
      if (sectionExtra) return { ok: false, reason: sectionExtra };
      for (const key of PAGE_SECTION_KEYS) {
        if (typeof item[key] !== "string") return { ok: false, reason: `Invalid ${key} in page "${name}"` };
      }
      sections.push({ heading: item.heading as string, body: item.body as string });
    }
    out[name] = {
      eyebrow: p.eyebrow as string,
      title: p.title as string,
      lastUpdated: p.lastUpdated as string,
      intro: p.intro as string,
      sections,
    };
  }
  return { ok: true, value: out };
}

/** The page as the website shows it: its own text when it has been edited, otherwise the template's. The review note is always the template's. */
/** The template's layout page with this name, or undefined. Layout pages are read from the template, never stored here. */
export function layoutPage(doc: SiteDocument, name: string): LayoutPage | undefined {
  const pages = getSiteTemplate(doc.templateId).layoutPages;
  return pages && Object.hasOwn(pages, name) ? pages[name] : undefined;
}

/**
 * The document a layout page is drawn from: the website's own header and footer around the page's sections. A new
 * object; the stored document is not changed. Undefined when the template has no layout page with this name.
 * Header and footer sections are never taken from a layout page, so the website's own chrome always appears.
 */
export function layoutPageDocument(doc: SiteDocument, name: string): SiteDocument | undefined {
  const page = layoutPage(doc, name);
  if (!page) return undefined;
  const isChrome = (s: SectionInstance) => s.type === TOP_SECTION_TYPE || s.type === BOTTOM_SECTION_TYPE;
  const top = doc.sections.filter((s) => s.type === TOP_SECTION_TYPE);
  const bottom = doc.sections.filter((s) => s.type === BOTTOM_SECTION_TYPE);
  const body = page.sections.filter((s) => !isChrome(s));
  return { ...doc, sections: [...top, ...body, ...bottom] };
}

export function websitePage(doc: SiteDocument, name: string): PageContent | undefined {
  const template = Object.hasOwn(getSiteTemplate(doc.templateId).pages, name) ? getSiteTemplate(doc.templateId).pages[name] : undefined;
  if (!template) return undefined;
  const own = doc.pageCopy?.[name];
  return own ? { ...own, reviewNote: template.reviewNote } : template;
}

/** The text a page starts from when it is first edited: the template's copy, without its review note. */
function pageStart(doc: SiteDocument, name: string): PageCopy | undefined {
  const existing = doc.pageCopy?.[name];
  if (existing) return existing;
  const template = Object.hasOwn(getSiteTemplate(doc.templateId).pages, name) ? getSiteTemplate(doc.templateId).pages[name] : undefined;
  if (!template) return undefined;
  const { reviewNote: _note, ...text } = template;
  return { ...text, sections: text.sections.map((s) => ({ ...s })) };
}

function withPageCopy(doc: SiteDocument, name: string, next: PageCopy | null): SiteDocument {
  const copies: Record<string, PageCopy> = { ...(doc.pageCopy ?? {}) };
  if (next) copies[name] = next;
  else delete copies[name];
  const { pageCopy: _old, ...rest } = doc;
  return Object.keys(copies).length > 0 ? { ...rest, pageCopy: copies } : rest;
}

/** Set one line of a template page's text (its eyebrow, title, last-updated line or intro). */
export function setPageField(doc: SiteDocument, name: string, key: PageTextKey, value: string): SiteDocument {
  const start = pageStart(doc, name);
  if (!start || start[key] === value) return doc;
  return withPageCopy(doc, name, { ...start, [key]: value });
}

/** Set the heading or body of one section of a template page. */
export function setPageSection(doc: SiteDocument, name: string, index: number, key: "heading" | "body", value: string): SiteDocument {
  const start = pageStart(doc, name);
  if (!start || !start.sections[index] || start.sections[index][key] === value) return doc;
  const sections = start.sections.map((s, i) => (i === index ? { ...s, [key]: value } : s));
  return withPageCopy(doc, name, { ...start, sections });
}

/** Give a page back to the template's text. The rest of the website is unchanged. */
export function resetPage(doc: SiteDocument, name: string): SiteDocument {
  if (!doc.pageCopy?.[name]) return doc;
  return withPageCopy(doc, name, null);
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
