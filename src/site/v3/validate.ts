import { normalizeWhatsApp, parseEnquiryDelivery, supportsEnquiryDelivery } from "../forms/delivery";
// Schema-driven strict validator & parser for Fastwebs v3 Website Documents.
// Rejects unknown keys, unknown components/variants, role mismatches, duplicate IDs/slugs,
// invalid structured media/link/list data, and schemaVersion > 3 (unsupportedVersion: true).

import {
  BUTTON_COLORS,
  BUTTON_ICONS,
  BUTTON_SHAPES,
  BUTTON_SIZES,
  BUTTON_STYLES,
  BUTTON_WIDTHS,
  HEX_COLOR,
  parseButtonGroups,
} from "../buttons";
import { isHexColour } from "../brandtheme";
import { isHeadingFont, parseSectionStyle } from "../style";
import { SOCIAL_KEYS } from "../sharedTypes";
import { isValidWebsiteId } from "../websiteId";
import { MEDIA_DEVICES, MEDIA_FITS, MEDIA_RATIOS } from "./artDirection";
import { parseCloudMediaRef } from "./mediaRef";
import { parseV3Typography } from "./typography";
import { prepareDocumentForV3 } from "./migrate";
import {
  normalizeButtonConfigV3,
  normalizeMobileActionBar,
  normalizeNavItems,
  normalizePageChromeOverride,
  normalizeSectionOptions,
  normalizeWebsiteDocumentV3,
} from "./normalize";
import type { V3ComponentRegistry } from "./registry";
import { defaultV3Registry } from "./starterSchemas";
import {
  FOOTER_MODES_V3,
  normalizeElementMotionV3,
  normalizeSectionMotionV3,
  HEADER_MODES_V3,
  LINK_TYPES_V3,
  LOGO_MODES_V3,
  MAX_LINK_VALUE_V3,
  MAX_LIST_ITEMS_CAP_V3,
  MAX_MULTILINE_LENGTH_V3,
  MAX_NAV_CHILDREN_V3,
  MAX_NAV_ITEMS_V3,
  MAX_PAGES_V3,
  MAX_SECTIONS_PER_PAGE_V3,
  MAX_DATA_URL_LENGTH_V3,
  MAX_TEXT_LENGTH_V3,
  MAX_URL_LENGTH_V3,
  PAGE_KINDS_V3,
  V3_ID_PATTERN,
  V3_SLUG_PATTERN,
  type BrandV3,
  type ButtonConfigV3,
  type ButtonSlotSpec,
  type ComponentRoleV3,
  type DesignConfigV3,
  type LinkTargetV3,
  type LinkTypeV3,
  type ListFieldDefV3,
  type ListItemV3,
  type LogoModeV3,
  type MediaAssetV3,
  type MobileActionBarConfigV3,
  type NavItemV3,
  type PageChromeOverrideV3,
  type PageDocumentV3,
  type ParseV3Result,
  type PitchBindingV3,
  type ScalarFieldDefV3,
  type ScalarFieldValueV3,
  type SectionDataV3,
  type SectionInstanceV3,
  type SectionOptionsV3,
  type VariantDefinitionV3,
  type WebsiteChromeV3,
  type WebsiteDocumentV3,
  type WebsiteProvenanceV3,
} from "./types";

type Parsed<T> = { ok: true; value: T } | { ok: false; reason: string };

const TOP_KEYS = new Set([
  "schemaVersion",
  "websiteId",
  "provenance",
  "brand",
  "design",
  "chrome",
  "homePageId",
  "pages",
  "motion",
  "pitchBindings",
]);
const PROVENANCE_KEYS = new Set(["blueprintId", "blueprintVersion", "industryCategory", "createdAt"]);
const BRAND_KEYS = new Set(["name", "phone", "email", "address", "hours", "logo", "logoMode", "whatsapp", ...SOCIAL_KEYS]);
const DESIGN_KEYS = new Set(["theme", "paletteId", "brandTheme", "fontPairingId", "headingFont", "typography"]);
const BRAND_THEME_KEYS = new Set(["preset", "primary", "accent"]);
const CHROME_KEYS = new Set(["header", "footer", "navigation", "mobileActionBar"]);
const MOBILE_BAR_KEYS = new Set(["enabled", "phoneAction", "primaryLabel", "primaryTarget"]);
const NAV_ITEM_KEYS = new Set(["id", "label", "target", "children"]);
const PAGE_KEYS = new Set(["id", "slug", "title", "kind", "notice", "chrome", "sections"]);
const PAGE_CHROME_KEYS = new Set(["header", "footer"]);
const SECTION_KEYS = new Set(["id", "type", "variant", "options", "data", "style", "motion", "elementMotion", "enquiryDelivery", "buttons", "buttonGroups"]);
const MEDIA_KEYS = new Set(["url", "alt", "focalPoint", "responsive"]);
const FOCAL_KEYS = new Set(["x", "y"]);
const LINK_KEYS = new Set(["type", "value", "pageId"]);
const BUTTON_KEYS = new Set(["style", "shape", "size", "width", "color", "customColor", "icon", "link"]);
const PITCH_BINDING_KEYS = new Set(["pageId", "sectionId", "fieldPath", "label"]);

const DISALLOWED_URL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

export function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

const RASTER_DATA_URL_PREFIX = /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]*$/i;

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

function findUnknownKey(obj: Record<string, unknown>, allowed: Set<string>): string | undefined {
  return Object.keys(obj).find((k) => !allowed.has(k));
}

function isSafeLinkUrlInput(value: string): boolean {
  if (hasControlChars(value)) return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("//")) return false;
  if (DISALLOWED_URL_SCHEME.test(trimmed)) {
    return /^https?:/i.test(trimmed);
  }
  return true;
}

function isSafeMediaUrlInput(value: string): boolean {
  if (hasControlChars(value)) return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("//")) return false;
  if (DISALLOWED_URL_SCHEME.test(trimmed)) {
    return (
      /^https?:/i.test(trimmed) ||
      RASTER_DATA_URL_PREFIX.test(trimmed) ||
      parseCloudMediaRef(trimmed) !== null
    );
  }
  return true;
}

export function parseLinkTargetV3(
  raw: unknown,
  allowedTypes: readonly LinkTypeV3[] = LINK_TYPES_V3,
  context = "link",
): Parsed<LinkTargetV3> {
  if (!isRecord(raw)) return { ok: false, reason: `Malformed ${context}` };
  const extra = findUnknownKey(raw, LINK_KEYS);
  if (extra) return { ok: false, reason: `Unknown ${context} key "${extra}"` };

  if (typeof raw.type !== "string" || !LINK_TYPES_V3.includes(raw.type as LinkTypeV3)) {
    return { ok: false, reason: `Invalid ${context} type` };
  }
  const type = raw.type as LinkTypeV3;
  if (!allowedTypes.includes(type)) {
    return { ok: false, reason: `Link type "${type}" is not allowed for ${context}` };
  }
  if (typeof raw.value !== "string" || raw.value.length > MAX_LINK_VALUE_V3) {
    return { ok: false, reason: `Invalid ${context} value` };
  }
  if (type === "url" && !isSafeLinkUrlInput(raw.value)) {
    return { ok: false, reason: `Unsafe URL scheme in ${context}` };
  }
  if (raw.pageId !== undefined) {
    if (typeof raw.pageId !== "string" || (raw.pageId !== "" && !V3_ID_PATTERN.test(raw.pageId))) {
      return { ok: false, reason: `Invalid pageId in ${context}` };
    }
  }
  return {
    ok: true,
    value: {
      type,
      value: raw.value,
      ...(raw.pageId !== undefined && raw.pageId !== "" ? { pageId: raw.pageId } : {}),
    },
  };
}

export function parseMediaAssetV3(raw: unknown, required: boolean, context = "media"): Parsed<MediaAssetV3> {
  if (!isRecord(raw)) return { ok: false, reason: `Malformed ${context}` };
  const extra = findUnknownKey(raw, MEDIA_KEYS);
  if (extra) return { ok: false, reason: `Unknown ${context} key "${extra}"` };

  if (typeof raw.url !== "string") {
    return { ok: false, reason: `Invalid media URL in ${context}` };
  }
  const trimmedUrl = raw.url.trim();
  const maxLen = RASTER_DATA_URL_PREFIX.test(trimmedUrl)
    ? MAX_DATA_URL_LENGTH_V3
    : MAX_URL_LENGTH_V3;
  if (raw.url.length > maxLen) {
    return { ok: false, reason: `Invalid media URL in ${context}` };
  }
  if (required && !trimmedUrl) {
    return { ok: false, reason: `Required media URL is empty in ${context}` };
  }
  if (!isSafeMediaUrlInput(raw.url)) {
    return { ok: false, reason: `Unsafe media URL in ${context}` };
  }

  if (typeof raw.alt !== "string" || raw.alt.length > MAX_TEXT_LENGTH_V3) {
    return { ok: false, reason: `Invalid media alt text in ${context}` };
  }

  let focalPoint: MediaAssetV3["focalPoint"];
  if (raw.focalPoint !== undefined) {
    if (!isRecord(raw.focalPoint)) return { ok: false, reason: `Malformed focalPoint in ${context}` };
    const fpExtra = findUnknownKey(raw.focalPoint, FOCAL_KEYS);
    if (fpExtra) return { ok: false, reason: `Unknown focalPoint key "${fpExtra}" in ${context}` };
    const { x, y } = raw.focalPoint;
    if (
      typeof x !== "number" ||
      typeof y !== "number" ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < 0 ||
      x > 1 ||
      y < 0 ||
      y > 1
    ) {
      return { ok: false, reason: `Invalid focalPoint coordinates in ${context}` };
    }
    focalPoint = { x, y };
  }

  let responsive: MediaAssetV3["responsive"];
  if (raw.responsive !== undefined) {
    if (!isRecord(raw.responsive) || findUnknownKey(raw.responsive, new Set(MEDIA_DEVICES))) {
      return { ok: false, reason: `Invalid responsive devices in ${context}` };
    }
    responsive = {};
    for (const device of MEDIA_DEVICES) {
      const entry = raw.responsive[device];
      if (entry === undefined) continue;
      if (!isRecord(entry) || findUnknownKey(entry, new Set(["url", "focalPoint", "fit", "ratio"]))) {
        return { ok: false, reason: `Invalid responsive media for ${device} in ${context}` };
      }
      // Reuse the existing strict URL and focal point validator. Do not accept nested overrides.
      if (entry.url !== undefined && typeof entry.url !== "string") return { ok: false, reason: `Invalid responsive image URL in ${context}` };
      const checked = parseMediaAssetV3({ url: entry.url ?? "", alt: raw.alt, ...(entry.focalPoint !== undefined ? { focalPoint: entry.focalPoint } : {}) }, false, `${context}.${device}`);
      if (!checked.ok) return checked;
      if (entry.fit !== undefined && !(MEDIA_FITS as readonly unknown[]).includes(entry.fit)) return { ok: false, reason: `Invalid image fit in ${context}` };
      if (entry.ratio !== undefined && !(MEDIA_RATIOS as readonly unknown[]).includes(entry.ratio)) return { ok: false, reason: `Invalid image ratio in ${context}` };
      const fit = entry.fit as "cover" | "contain" | undefined;
      const ratio = entry.ratio as "square" | "portrait" | "landscape" | "wide" | undefined;
      const value = { ...(checked.value.url.trim() ? { url: checked.value.url.trim() } : {}), ...(checked.value.focalPoint ? { focalPoint: checked.value.focalPoint } : {}), ...(fit ? { fit } : {}), ...(ratio ? { ratio } : {}) };
      if (Object.keys(value).length) responsive[device] = value;
    }
  }

  return {
    ok: true,
    value: {
      url: raw.url,
      alt: raw.alt,
      ...(focalPoint ? { focalPoint } : {}),
      ...(responsive && Object.keys(responsive).length ? { responsive } : {}),
    },
  };
}

export function parseScalarFieldValueV3(
  raw: unknown,
  field: ScalarFieldDefV3,
  context: string,
): Parsed<ScalarFieldValueV3> {
  switch (field.kind) {
    case "text": {
      if (typeof raw !== "string") return { ok: false, reason: `Expected string for "${context}"` };
      const limit = field.maxLength ?? MAX_TEXT_LENGTH_V3;
      if (raw.length > limit) return { ok: false, reason: `Field "${context}" exceeds maximum length` };
      return { ok: true, value: raw };
    }
    case "multiline": {
      if (typeof raw !== "string") return { ok: false, reason: `Expected string for "${context}"` };
      const limit = field.maxLength ?? MAX_MULTILINE_LENGTH_V3;
      if (raw.length > limit) return { ok: false, reason: `Field "${context}" exceeds maximum length` };
      return { ok: true, value: raw };
    }
    case "select": {
      if (typeof raw !== "string" || !field.choices.some((c) => c.value === raw)) {
        return { ok: false, reason: `Invalid choice for "${context}"` };
      }
      return { ok: true, value: raw };
    }
    case "icon": {
      if (typeof raw !== "string" || raw.length > 100) {
        return { ok: false, reason: `Invalid icon value for "${context}"` };
      }
      if (raw === "" && field.required === false) return { ok: true, value: "" };
      if (field.choices && !field.choices.includes(raw)) {
        return { ok: false, reason: `Unknown icon "${raw}" for "${context}"` };
      }
      return { ok: true, value: raw };
    }
    case "media":
      return parseMediaAssetV3(raw, Boolean(field.required), context);
    case "link": {
      const parsed = parseLinkTargetV3(raw, field.allowedTypes ?? LINK_TYPES_V3, context);
      if (!parsed.ok) return parsed;
      if (field.required && !parsed.value.value.trim()) {
        return { ok: false, reason: `Required link value is empty for "${context}"` };
      }
      return parsed;
    }
    default:
      return { ok: false, reason: `Unsupported field kind in "${context}"` };
  }
}

export function parseListItemsV3(
  raw: unknown,
  field: ListFieldDefV3,
  context: string,
): Parsed<ListItemV3[]> {
  if (!Array.isArray(raw)) return { ok: false, reason: `Expected array for list "${context}"` };
  const min = field.minItems ?? 0;
  const max = Math.min(field.maxItems ?? MAX_LIST_ITEMS_CAP_V3, MAX_LIST_ITEMS_CAP_V3);
  if (raw.length < min || raw.length > max) {
    return { ok: false, reason: `List "${context}" must have between ${min} and ${max} items` };
  }

  const allowedKeys = new Set<string>(["id", ...field.itemFields.map((f) => f.key)]);
  const seenIds = new Set<string>();
  const items: ListItemV3[] = [];

  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    const itemContext = `${context}[${i}]`;
    if (!isRecord(entry)) return { ok: false, reason: `Malformed list item ${itemContext}` };

    const extra = findUnknownKey(entry, allowedKeys);
    if (extra) return { ok: false, reason: `Unknown field "${extra}" in ${itemContext}` };

    if (typeof entry.id !== "string" || !V3_ID_PATTERN.test(entry.id)) {
      return { ok: false, reason: `Missing or invalid item id in ${itemContext}` };
    }
    if (seenIds.has(entry.id)) {
      return { ok: false, reason: `Duplicate list item id "${entry.id}" in "${context}"` };
    }
    seenIds.add(entry.id);

    const parsedItem: ListItemV3 = { id: entry.id };
    for (const subField of field.itemFields) {
      if ((subField as { kind?: string }).kind === "list") {
        return { ok: false, reason: `Nested lists are disallowed in ${itemContext}` };
      }
      const rawVal = entry[subField.key];
      if (rawVal === undefined) {
        if (subField.required === false) continue;
        return { ok: false, reason: `Missing field "${subField.key}" in ${itemContext}` };
      }
      const parsedVal = parseScalarFieldValueV3(rawVal, subField, `${itemContext}.${subField.key}`);
      if (!parsedVal.ok) return parsedVal;
      parsedItem[subField.key] = parsedVal.value;
    }
    items.push(parsedItem);
  }

  return { ok: true, value: items };
}

function parseSectionDataV3(
  raw: unknown,
  variant: VariantDefinitionV3,
  context: string,
): Parsed<SectionDataV3> {
  if (!isRecord(raw)) return { ok: false, reason: `Malformed section data in ${context}` };
  const allowedKeys = new Set<string>(variant.fields.map((f) => f.key));
  const extra = findUnknownKey(raw, allowedKeys);
  if (extra) return { ok: false, reason: `Unknown section data field "${extra}" in ${context}` };

  const data: SectionDataV3 = {};
  for (const field of variant.fields) {
    const val = raw[field.key];
    if (val === undefined) {
      if (field.kind !== "list" && field.required === false) continue;
      if (field.kind === "list" && (field.minItems ?? 0) === 0) continue;
      return { ok: false, reason: `Missing required field "${field.key}" in ${context}` };
    }
    if (field.kind === "list") {
      const parsedList = parseListItemsV3(val, field, `${context}.${field.key}`);
      if (!parsedList.ok) return parsedList;
      data[field.key] = parsedList.value;
    } else {
      const parsedField = parseScalarFieldValueV3(val, field, `${context}.${field.key}`);
      if (!parsedField.ok) return parsedField;
      data[field.key] = parsedField.value;
    }
  }
  return { ok: true, value: data };
}

export function parseSectionOptionsV3(
  raw: unknown,
  variant: VariantDefinitionV3,
  context: string,
): Parsed<SectionOptionsV3 | undefined> {
  if (raw === undefined) return { ok: true, value: undefined };
  if (!isRecord(raw)) return { ok: false, reason: `Malformed options in ${context}` };
  const defs = variant.options ?? [];
  const allowed = new Set(defs.map((d) => d.key));
  const extra = findUnknownKey(raw, allowed);
  if (extra) return { ok: false, reason: `Unknown section option "${extra}" in ${context}` };

  const out: SectionOptionsV3 = {};
  for (const def of defs) {
    const val = raw[def.key];
    if (val === undefined) continue;
    if (def.kind === "select") {
      if (typeof val !== "string" || !def.choices.some((c) => c.value === val)) {
        return { ok: false, reason: `Invalid select option "${def.key}" in ${context}` };
      }
      out[def.key] = val;
    } else if (def.kind === "boolean") {
      if (typeof val !== "boolean") {
        return { ok: false, reason: `Invalid boolean option "${def.key}" in ${context}` };
      }
      out[def.key] = val;
    } else if (def.kind === "number") {
      if (typeof val !== "number" || !Number.isFinite(val) || val < def.min || val > def.max) {
        return { ok: false, reason: `Invalid number option "${def.key}" in ${context}` };
      }
      out[def.key] = val;
    }
  }
  return { ok: true, value: normalizeSectionOptions(variant, out) };
}

export function parseButtonConfigV3(raw: unknown, slot: ButtonSlotSpec): Parsed<ButtonConfigV3> {
  if (!isRecord(raw)) return { ok: false, reason: `Malformed button "${slot.id}"` };
  const extra = findUnknownKey(raw, BUTTON_KEYS);
  if (extra) return { ok: false, reason: `Unknown button setting "${extra}"` };

  const c: ButtonConfigV3 = {};
  if (raw.style !== undefined) {
    if (!BUTTON_STYLES.some((s) => s.id === raw.style)) return { ok: false, reason: "Unknown button style" };
    c.style = raw.style as ButtonConfigV3["style"];
  }
  if (raw.shape !== undefined) {
    if (!BUTTON_SHAPES.some((s) => s.id === raw.shape)) return { ok: false, reason: "Unknown button shape" };
    c.shape = raw.shape as ButtonConfigV3["shape"];
  }
  if (raw.size !== undefined) {
    if (!BUTTON_SIZES.some((s) => s.id === raw.size)) return { ok: false, reason: "Unknown button size" };
    c.size = raw.size as ButtonConfigV3["size"];
  }
  if (raw.width !== undefined) {
    if (!BUTTON_WIDTHS.some((s) => s.id === raw.width)) return { ok: false, reason: "Unknown button width" };
    c.width = raw.width as ButtonConfigV3["width"];
  }
  if (raw.color !== undefined) {
    if (!BUTTON_COLORS.some((s) => s.id === raw.color)) return { ok: false, reason: "Unknown button color" };
    c.color = raw.color as ButtonConfigV3["color"];
  }
  if (raw.customColor !== undefined) {
    if (typeof raw.customColor !== "string" || !HEX_COLOR.test(raw.customColor)) {
      return { ok: false, reason: "Invalid custom button color" };
    }
    c.customColor = raw.customColor;
  }
  if ((c.color === "custom") !== (c.customColor !== undefined)) {
    return { ok: false, reason: "Custom color and customColor must be provided together" };
  }
  if (raw.icon !== undefined) {
    const icon = raw.icon;
    if (
      !isRecord(icon) ||
      Object.keys(icon).some((k) => k !== "name" && k !== "position") ||
      !BUTTON_ICONS.some((b) => b.id === icon.name) ||
      (icon.position !== "left" && icon.position !== "right")
    ) {
      return { ok: false, reason: "Invalid button icon" };
    }
    c.icon = { name: icon.name as NonNullable<ButtonConfigV3["icon"]>["name"], position: icon.position };
  }
  if (raw.link !== undefined) {
    const parsedLink = parseLinkTargetV3(raw.link, LINK_TYPES_V3, `button "${slot.id}" link`);
    if (!parsedLink.ok) return parsedLink;
    c.link = parsedLink.value;
  }

  const unsupported = Object.keys(c).find((k) => {
    const option = k === "customColor" ? "color" : k;
    return !slot.supports.includes(option as ButtonSlotSpec["supports"][number]);
  });
  if (unsupported) return { ok: false, reason: `Button "${slot.id}" does not offer "${unsupported}"` };
  return { ok: true, value: c };
}

export function parseButtonsV3(
  raw: unknown,
  variant: VariantDefinitionV3,
): Parsed<Record<string, ButtonConfigV3> | undefined> {
  if (raw === undefined) return { ok: true, value: undefined };
  if (!isRecord(raw)) return { ok: false, reason: "Malformed buttons" };
  const out: Record<string, ButtonConfigV3> = {};
  for (const [id, value] of Object.entries(raw)) {
    const slot = variant.buttons?.find((b) => b.id === id);
    if (!slot) return { ok: false, reason: `Unknown button "${id}"` };
    const parsed = parseButtonConfigV3(value, slot);
    if (!parsed.ok) return parsed;
    const normalized = normalizeButtonConfigV3(slot, parsed.value);
    if (normalized) out[id] = normalized;
  }
  return { ok: true, value: Object.keys(out).length > 0 ? out : undefined };
}

export function validateSectionV3(
  raw: unknown,
  registry: V3ComponentRegistry,
  expectedRole: ComponentRoleV3,
  context: string,
): Parsed<SectionInstanceV3> {
  if (!isRecord(raw)) return { ok: false, reason: `Malformed section at ${context}` };
  const extra = findUnknownKey(raw, SECTION_KEYS);
  if (extra) return { ok: false, reason: `Unknown section key "${extra}" at ${context}` };

  if (typeof raw.id !== "string" || !V3_ID_PATTERN.test(raw.id)) {
    return { ok: false, reason: `Invalid section id at ${context}` };
  }
  if (typeof raw.type !== "string" || typeof raw.variant !== "string") {
    return { ok: false, reason: `Missing section type or variant at ${context}` };
  }

  const component = registry.getComponent(raw.type);
  if (!component) return { ok: false, reason: `Unknown component type "${raw.type}"` };
  if (component.role !== expectedRole) {
    return { ok: false, reason: `Component "${raw.type}" has role "${component.role}", expected "${expectedRole}"` };
  }
  const variant = registry.getVariant(raw.type, raw.variant);
  if (!variant) return { ok: false, reason: `Unknown variant "${raw.variant}" for component "${raw.type}"` };

  const delivery = parseEnquiryDelivery(raw.enquiryDelivery);
  if (!delivery.ok || raw.enquiryDelivery !== undefined && !supportsEnquiryDelivery(raw.type, raw.variant)) {
    return { ok: false, reason: `Invalid enquiry delivery at ${context}` };
  }

  const options = parseSectionOptionsV3(raw.options, variant, `${raw.type}/${raw.variant}`);
  if (!options.ok) return options;

  const data = parseSectionDataV3(raw.data, variant, `${raw.type}/${raw.variant}`);
  if (!data.ok) return data;

  const elementMotion = expectedRole === "body"
    ? normalizeElementMotionV3(raw.elementMotion, raw.type, raw.variant)
    : undefined;
  const motion = expectedRole === "body"
    ? normalizeSectionMotionV3(raw.motion, raw.type, raw.variant, Boolean(elementMotion))
    : undefined;
  const style = parseSectionStyle(raw.style);
  if (!style.ok) return style;

  const buttons = parseButtonsV3(raw.buttons, variant);
  if (!buttons.ok) return buttons;

  const buttonGroups = parseButtonGroups(raw.buttonGroups, {
    id: variant.id,
    label: variant.label,
    props: [],
    buttons: variant.buttons ? [...variant.buttons] : undefined,
    buttonGroups: variant.buttonGroups ? [...variant.buttonGroups] : undefined,
  });
  if (!buttonGroups.ok) return buttonGroups;

  return {
    ok: true,
    value: {
      id: raw.id,
      type: raw.type,
      variant: raw.variant,
      ...(options.value ? { options: options.value } : {}),
      data: data.value,
      ...(style.style ? { style: style.style } : {}),
      ...(motion ? { motion } : {}),
      ...(elementMotion ? { elementMotion } : {}),
      ...(delivery.value ? { enquiryDelivery: delivery.value } : {}),
      ...(buttons.value ? { buttons: buttons.value } : {}),
      ...(buttonGroups.value ? { buttonGroups: buttonGroups.value } : {}),
    },
  };
}

function parseProvenanceV3(raw: unknown): Parsed<WebsiteProvenanceV3> {
  if (!isRecord(raw)) return { ok: false, reason: "Missing or malformed provenance" };
  const extra = findUnknownKey(raw, PROVENANCE_KEYS);
  if (extra) return { ok: false, reason: `Unknown provenance key "${extra}"` };

  if (typeof raw.blueprintId !== "string" || !V3_ID_PATTERN.test(raw.blueprintId)) {
    return { ok: false, reason: "Invalid provenance.blueprintId" };
  }
  if (typeof raw.blueprintVersion !== "number" || !Number.isInteger(raw.blueprintVersion) || raw.blueprintVersion < 1) {
    return { ok: false, reason: "Invalid provenance.blueprintVersion" };
  }
  if (typeof raw.industryCategory !== "string" || !raw.industryCategory.trim() || raw.industryCategory.length > 120) {
    return { ok: false, reason: "Invalid provenance.industryCategory" };
  }
  if (typeof raw.createdAt !== "string" || !Number.isFinite(Date.parse(raw.createdAt))) {
    return { ok: false, reason: "Invalid provenance.createdAt timestamp" };
  }

  return {
    ok: true,
    value: {
      blueprintId: raw.blueprintId,
      blueprintVersion: raw.blueprintVersion,
      industryCategory: raw.industryCategory,
      createdAt: raw.createdAt,
    },
  };
}

export function parseBrandV3(raw: unknown): Parsed<BrandV3> {
  if (!isRecord(raw)) return { ok: false, reason: "Missing or malformed brand" };
  const extra = findUnknownKey(raw, BRAND_KEYS);
  if (extra) return { ok: false, reason: `Unknown brand field "${extra}"` };

  if (typeof raw.name !== "string" || raw.name.length > MAX_TEXT_LENGTH_V3) {
    return { ok: false, reason: "Invalid brand.name" };
  }
  if (typeof raw.phone !== "string" || raw.phone.length > 200) {
    return { ok: false, reason: "Invalid brand.phone" };
  }
  if (typeof raw.email !== "string" || raw.email.length > 320) {
    return { ok: false, reason: "Invalid brand.email" };
  }
  for (const key of ["address", "hours", ...SOCIAL_KEYS] as const) {
    const val = raw[key];
    if (val !== undefined && (typeof val !== "string" || val.length > MAX_TEXT_LENGTH_V3)) {
      return { ok: false, reason: `Invalid brand.${key}` };
    }
  }

  const whatsapp = normalizeWhatsApp(raw.whatsapp);
  if (raw.whatsapp !== undefined && raw.whatsapp !== "" && !whatsapp) {
    return { ok: false, reason: "Enter a WhatsApp number with its country code, starting with +." };
  }

  let logo: MediaAssetV3 | undefined;
  if (raw.logo !== undefined) {
    const parsedLogo = parseMediaAssetV3(raw.logo, false, "brand.logo");
    if (!parsedLogo.ok) return parsedLogo;
    logo = parsedLogo.value;
  }

  let logoMode: LogoModeV3 | undefined;
  if (raw.logoMode !== undefined) {
    if (typeof raw.logoMode !== "string" || !LOGO_MODES_V3.includes(raw.logoMode as LogoModeV3)) {
      return { ok: false, reason: "Invalid brand.logoMode" };
    }
    logoMode = raw.logoMode as LogoModeV3;
  }

  return {
    ok: true,
    value: {
      name: raw.name,
      phone: raw.phone,
      email: raw.email,
      ...(whatsapp ? { whatsapp } : {}),
      ...(typeof raw.address === "string" ? { address: raw.address } : {}),
      ...(typeof raw.hours === "string" ? { hours: raw.hours } : {}),
      ...(logo ? { logo } : {}),
      ...(logoMode ? { logoMode } : {}),
      ...(typeof raw.linkedin === "string" ? { linkedin: raw.linkedin } : {}),
      ...(typeof raw.instagram === "string" ? { instagram: raw.instagram } : {}),
      ...(typeof raw.facebook === "string" ? { facebook: raw.facebook } : {}),
    },
  };
}

export function parseDesignV3(raw: unknown): Parsed<DesignConfigV3> {
  if (!isRecord(raw)) return { ok: false, reason: "Missing or malformed design" };
  const extra = findUnknownKey(raw, DESIGN_KEYS);
  if (extra) return { ok: false, reason: `Unknown design field "${extra}"` };

  if (raw.theme !== "light" && raw.theme !== "dark") {
    return { ok: false, reason: "Invalid design.theme" };
  }
  if (raw.paletteId !== undefined && (typeof raw.paletteId !== "string" || raw.paletteId.length > 80)) {
    return { ok: false, reason: "Invalid design.paletteId" };
  }
  if (raw.fontPairingId !== undefined && (typeof raw.fontPairingId !== "string" || raw.fontPairingId.length > 80)) {
    return { ok: false, reason: "Invalid design.fontPairingId" };
  }
  if (raw.headingFont !== undefined && !isHeadingFont(raw.headingFont)) {
    return { ok: false, reason: "Invalid design.headingFont" };
  }

  const typography = parseV3Typography(raw.typography, {
    theme: raw.theme,
    ...(typeof raw.fontPairingId === "string" ? { fontPairingId: raw.fontPairingId } : {}),
    ...(isHeadingFont(raw.headingFont) ? { headingFont: raw.headingFont } : {}),
  });
  if (typography === null) return { ok: false, reason: "Invalid design.typography" };

  let brandTheme: DesignConfigV3["brandTheme"];
  if (raw.brandTheme !== undefined) {
    if (!isRecord(raw.brandTheme)) return { ok: false, reason: "Malformed design.brandTheme" };
    const btExtra = findUnknownKey(raw.brandTheme, BRAND_THEME_KEYS);
    if (btExtra) return { ok: false, reason: `Unknown design.brandTheme key "${btExtra}"` };
    if (typeof raw.brandTheme.preset !== "string" || !raw.brandTheme.preset) {
      return { ok: false, reason: "Invalid design.brandTheme.preset" };
    }
    if (raw.brandTheme.primary !== undefined && !isHexColour(raw.brandTheme.primary)) {
      return { ok: false, reason: "Invalid design.brandTheme.primary" };
    }
    if (raw.brandTheme.accent !== undefined && !isHexColour(raw.brandTheme.accent)) {
      return { ok: false, reason: "Invalid design.brandTheme.accent" };
    }
    brandTheme = {
      preset: raw.brandTheme.preset,
      ...(typeof raw.brandTheme.primary === "string" ? { primary: raw.brandTheme.primary } : {}),
      ...(typeof raw.brandTheme.accent === "string" ? { accent: raw.brandTheme.accent } : {}),
    };
  }

  return {
    ok: true,
    value: {
      theme: raw.theme,
      ...(typeof raw.paletteId === "string" ? { paletteId: raw.paletteId } : {}),
      ...(brandTheme ? { brandTheme } : {}),
      ...(typeof raw.fontPairingId === "string" ? { fontPairingId: raw.fontPairingId } : {}),
      ...(raw.headingFont !== undefined ? { headingFont: raw.headingFont } : {}),
      ...(typography ? { typography } : {}),
    },
  };
}

export function parseNavItemList(
  raw: unknown,
  seenIds: Set<string>,
  depth: 0 | 1,
): Parsed<NavItemV3[]> {
  if (!Array.isArray(raw)) return { ok: false, reason: "Malformed navigation array" };
  const limit = depth === 0 ? MAX_NAV_ITEMS_V3 : MAX_NAV_CHILDREN_V3;
  if (raw.length > limit) return { ok: false, reason: `Navigation level exceeds maximum of ${limit} items` };

  const out: NavItemV3[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isRecord(item)) return { ok: false, reason: `Malformed navigation item at index ${i}` };
    const extra = findUnknownKey(item, NAV_ITEM_KEYS);
    if (extra) return { ok: false, reason: `Unknown navigation item key "${extra}"` };
    if (typeof item.id !== "string" || !V3_ID_PATTERN.test(item.id)) {
      return { ok: false, reason: `Invalid navigation item id at index ${i}` };
    }
    if (seenIds.has(item.id)) {
      return { ok: false, reason: `Duplicate navigation item id "${item.id}"` };
    }
    seenIds.add(item.id);
    if (typeof item.label !== "string" || !item.label.trim() || item.label.length > 120) {
      return { ok: false, reason: `Invalid navigation item label for "${item.id}"` };
    }
    const target = parseLinkTargetV3(item.target, LINK_TYPES_V3, `navigation item "${item.id}" target`);
    if (!target.ok) return target;

    let children: NavItemV3[] | undefined;
    if (item.children !== undefined) {
      if (depth === 1) {
        return { ok: false, reason: "Nested navigation deeper than 1 sub-level is disallowed" };
      }
      const parsedChildren = parseNavItemList(item.children, seenIds, 1);
      if (!parsedChildren.ok) return parsedChildren;
      if (parsedChildren.value.length > 0) children = parsedChildren.value;
    }

    out.push({
      id: item.id,
      label: item.label,
      target: target.value,
      ...(children ? { children } : {}),
    });
  }
  return { ok: true, value: out };
}

export function parseMobileActionBarV3(raw: unknown): Parsed<MobileActionBarConfigV3 | undefined> {
  if (raw === undefined) return { ok: true, value: undefined };
  if (!isRecord(raw)) return { ok: false, reason: "Malformed chrome.mobileActionBar" };
  const extra = findUnknownKey(raw, MOBILE_BAR_KEYS);
  if (extra) return { ok: false, reason: `Unknown mobileActionBar key "${extra}"` };
  if (typeof raw.enabled !== "boolean") {
    return { ok: false, reason: "Invalid mobileActionBar.enabled" };
  }
  if (raw.phoneAction !== undefined && typeof raw.phoneAction !== "boolean") {
    return { ok: false, reason: "Invalid mobileActionBar.phoneAction" };
  }
  if (raw.primaryLabel !== undefined && (typeof raw.primaryLabel !== "string" || raw.primaryLabel.length > 120)) {
    return { ok: false, reason: "Invalid mobileActionBar.primaryLabel" };
  }
  let primaryTarget: LinkTargetV3 | undefined;
  if (raw.primaryTarget !== undefined) {
    const parsedTarget = parseLinkTargetV3(raw.primaryTarget, LINK_TYPES_V3, "mobileActionBar.primaryTarget");
    if (!parsedTarget.ok) return parsedTarget;
    primaryTarget = parsedTarget.value;
  }

  return {
    ok: true,
    value: normalizeMobileActionBar({
      enabled: raw.enabled,
      ...(raw.phoneAction !== undefined ? { phoneAction: raw.phoneAction } : {}),
      ...(raw.primaryLabel !== undefined ? { primaryLabel: raw.primaryLabel } : {}),
      ...(primaryTarget ? { primaryTarget } : {}),
    }),
  };
}

function parseChromeV3(
  raw: unknown,
  registry: V3ComponentRegistry,
  seenSectionIds: Set<string>,
): Parsed<WebsiteChromeV3> {
  if (!isRecord(raw)) return { ok: false, reason: "Missing or malformed chrome" };
  const extra = findUnknownKey(raw, CHROME_KEYS);
  if (extra) return { ok: false, reason: `Unknown chrome key "${extra}"` };

  const header = validateSectionV3(raw.header, registry, "header", "chrome.header");
  if (!header.ok) return header;
  seenSectionIds.add(header.value.id);

  const footer = validateSectionV3(raw.footer, registry, "footer", "chrome.footer");
  if (!footer.ok) return footer;
  if (seenSectionIds.has(footer.value.id)) {
    return { ok: false, reason: `Duplicate section id "${footer.value.id}" in chrome.footer` };
  }
  seenSectionIds.add(footer.value.id);

  const navIds = new Set<string>();
  const navigation = parseNavItemList(raw.navigation, navIds, 0);
  if (!navigation.ok) return navigation;

  const mobileActionBar = parseMobileActionBarV3(raw.mobileActionBar);
  if (!mobileActionBar.ok) return mobileActionBar;

  return {
    ok: true,
    value: {
      header: header.value,
      footer: footer.value,
      navigation: normalizeNavItems(navigation.value),
      ...(mobileActionBar.value ? { mobileActionBar: mobileActionBar.value } : {}),
    },
  };
}

export function parsePageChromeOverride(raw: unknown, pageId: string): Parsed<PageChromeOverrideV3 | undefined> {
  if (raw === undefined) return { ok: true, value: undefined };
  if (!isRecord(raw)) return { ok: false, reason: `Malformed page.chrome on "${pageId}"` };
  const extra = findUnknownKey(raw, PAGE_CHROME_KEYS);
  if (extra) return { ok: false, reason: `Unknown page.chrome key "${extra}" on "${pageId}"` };

  if (raw.header !== undefined && !HEADER_MODES_V3.includes(raw.header as PageChromeOverrideV3["header"] & string)) {
    return { ok: false, reason: `Invalid page header mode "${String(raw.header)}" on "${pageId}"` };
  }
  if (raw.footer !== undefined && !FOOTER_MODES_V3.includes(raw.footer as PageChromeOverrideV3["footer"] & string)) {
    return { ok: false, reason: `Invalid page footer mode "${String(raw.footer)}" on "${pageId}"` };
  }

  return {
    ok: true,
    value: normalizePageChromeOverride({
      header: raw.header as PageChromeOverrideV3["header"],
      footer: raw.footer as PageChromeOverrideV3["footer"],
    }),
  };
}

function parsePageV3(
  raw: unknown,
  registry: V3ComponentRegistry,
  seenPageIds: Set<string>,
  seenSlugs: Set<string>,
  seenSectionIds: Set<string>,
  index: number,
): Parsed<PageDocumentV3> {
  if (!isRecord(raw)) return { ok: false, reason: `Malformed page at index ${index}` };
  const extra = findUnknownKey(raw, PAGE_KEYS);
  if (extra) return { ok: false, reason: `Unknown page key "${extra}" at index ${index}` };

  if (typeof raw.id !== "string" || !V3_ID_PATTERN.test(raw.id)) {
    return { ok: false, reason: `Invalid page id at index ${index}` };
  }
  if (seenPageIds.has(raw.id)) {
    return { ok: false, reason: `Duplicate page id "${raw.id}"` };
  }
  seenPageIds.add(raw.id);

  if (typeof raw.slug !== "string" || !V3_SLUG_PATTERN.test(raw.slug)) {
    return { ok: false, reason: `Invalid page slug "${String(raw.slug)}" on page "${raw.id}"` };
  }
  if (seenSlugs.has(raw.slug)) {
    return { ok: false, reason: `Duplicate page slug "${raw.slug}"` };
  }
  seenSlugs.add(raw.slug);

  if (typeof raw.title !== "string" || !raw.title.trim() || raw.title.length > 200) {
    return { ok: false, reason: `Invalid page title on page "${raw.id}"` };
  }
  if (typeof raw.kind !== "string" || !PAGE_KINDS_V3.includes(raw.kind as PageDocumentV3["kind"])) {
    return { ok: false, reason: `Invalid page kind on page "${raw.id}"` };
  }
  if (raw.notice !== undefined && (typeof raw.notice !== "string" || raw.notice.length > MAX_TEXT_LENGTH_V3)) {
    return { ok: false, reason: `Invalid page notice on page "${raw.id}"` };
  }

  const chrome = parsePageChromeOverride(raw.chrome, raw.id);
  if (!chrome.ok) return chrome;

  if (!Array.isArray(raw.sections)) {
    return { ok: false, reason: `Missing sections array on page "${raw.id}"` };
  }
  if (raw.sections.length > MAX_SECTIONS_PER_PAGE_V3) {
    return { ok: false, reason: `Page "${raw.id}" exceeds maximum of ${MAX_SECTIONS_PER_PAGE_V3} sections` };
  }

  const sections: SectionInstanceV3[] = [];
  for (let i = 0; i < raw.sections.length; i++) {
    const parsedSection = validateSectionV3(raw.sections[i], registry, "body", `page "${raw.id}" section[${i}]`);
    if (!parsedSection.ok) return parsedSection;
    if (seenSectionIds.has(parsedSection.value.id)) {
      return { ok: false, reason: `Duplicate section id "${parsedSection.value.id}"` };
    }
    seenSectionIds.add(parsedSection.value.id);
    sections.push(parsedSection.value);
  }

  return {
    ok: true,
    value: {
      id: raw.id,
      slug: raw.slug,
      title: raw.title,
      kind: raw.kind as PageDocumentV3["kind"],
      ...(typeof raw.notice === "string" && raw.notice !== "" ? { notice: raw.notice } : {}),
      ...(chrome.value ? { chrome: chrome.value } : {}),
      sections,
    },
  };
}

function parsePitchBindingsV3(raw: unknown): Parsed<Record<string, PitchBindingV3> | undefined> {
  if (raw === undefined) return { ok: true, value: undefined };
  if (!isRecord(raw)) return { ok: false, reason: "Malformed pitchBindings" };

  const out: Record<string, PitchBindingV3> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!V3_ID_PATTERN.test(key)) return { ok: false, reason: `Invalid pitch binding key "${key}"` };
    if (!isRecord(val)) return { ok: false, reason: `Malformed pitch binding "${key}"` };
    const extra = findUnknownKey(val, PITCH_BINDING_KEYS);
    if (extra) return { ok: false, reason: `Unknown pitch binding key "${extra}" on "${key}"` };

    if (
      typeof val.pageId !== "string" ||
      !V3_ID_PATTERN.test(val.pageId) ||
      typeof val.sectionId !== "string" ||
      !V3_ID_PATTERN.test(val.sectionId) ||
      typeof val.fieldPath !== "string" ||
      !val.fieldPath.trim() ||
      val.fieldPath.length > 200
    ) {
      return { ok: false, reason: `Invalid pitch binding target on "${key}"` };
    }
    if (val.label !== undefined && (typeof val.label !== "string" || val.label.length > 120)) {
      return { ok: false, reason: `Invalid pitch binding label on "${key}"` };
    }
    out[key] = {
      pageId: val.pageId,
      sectionId: val.sectionId,
      fieldPath: val.fieldPath,
      ...(typeof val.label === "string" ? { label: val.label } : {}),
    };
  }
  return { ok: true, value: Object.keys(out).length > 0 ? out : undefined };
}

/**
 * Strictly parse and normalize a v3 Website Document against the component registry.
 * Returns { ok: false, unsupportedVersion: true } when schemaVersion > 3.
 */
export function parseWebsiteDocumentV3(
  raw: unknown,
  registry: V3ComponentRegistry = defaultV3Registry,
): ParseV3Result {
  const prep = prepareDocumentForV3(raw);
  if (!prep.ok) {
    return { ok: false, ...(prep.unsupportedVersion ? { unsupportedVersion: true } : {}), reason: prep.reason };
  }

  const obj = prep.doc as Record<string, unknown>;
  const extra = findUnknownKey(obj, TOP_KEYS);
  if (extra) return { ok: false, reason: `Unknown document field "${extra}"` };

  if (!isValidWebsiteId(obj.websiteId)) {
    return { ok: false, reason: "Invalid or missing websiteId" };
  }

  const provenance = parseProvenanceV3(obj.provenance);
  if (!provenance.ok) return provenance;

  const brand = parseBrandV3(obj.brand);
  if (!brand.ok) return brand;

  const design = parseDesignV3(obj.design);
  if (!design.ok) return design;

  const seenSectionIds = new Set<string>();
  const chrome = parseChromeV3(obj.chrome, registry, seenSectionIds);
  if (!chrome.ok) return chrome;

  if (!Array.isArray(obj.pages) || obj.pages.length === 0) {
    return { ok: false, reason: "Website document must contain at least one page" };
  }
  if (obj.pages.length > MAX_PAGES_V3) {
    return { ok: false, reason: `Website document exceeds maximum of ${MAX_PAGES_V3} pages` };
  }

  const seenPageIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const pages: PageDocumentV3[] = [];
  for (let i = 0; i < obj.pages.length; i++) {
    const page = parsePageV3(obj.pages[i], registry, seenPageIds, seenSlugs, seenSectionIds, i);
    if (!page.ok) return page;
    pages.push(page.value);
  }

  if (typeof obj.homePageId !== "string" || !seenPageIds.has(obj.homePageId)) {
    return { ok: false, reason: "homePageId must reference an existing page" };
  }
  const homePage = pages.find((p) => p.id === obj.homePageId);
  if (!homePage || homePage.kind !== "home") {
    return { ok: false, reason: "homePageId must reference a page with kind \"home\"" };
  }

  const pitchBindings = parsePitchBindingsV3(obj.pitchBindings);
  if (!pitchBindings.ok) return pitchBindings;

  const doc: WebsiteDocumentV3 = {
    schemaVersion: 3,
    websiteId: obj.websiteId,
    provenance: provenance.value,
    brand: brand.value,
    design: design.value,
    chrome: chrome.value,
    homePageId: obj.homePageId,
    pages,
    ...(obj.motion === "off" ? { motion: "off" as const } : {}),
    ...(pitchBindings.value ? { pitchBindings: pitchBindings.value } : {}),
  };

  return { ok: true, doc: normalizeWebsiteDocumentV3(doc, registry) };
}
