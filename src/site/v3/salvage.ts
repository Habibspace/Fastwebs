import { normalizeEnquiryDelivery, normalizeWhatsApp } from "../forms/delivery";
// Best-effort recovery for malformed or partially damaged v3 Website Documents.
// Keeps valid pages, sections, and list items; drops corrupted items; refills required defaults
// from a fallback blueprint or schema defaults so recovery always yields a strictly valid v3 document.

import { createWebsiteId, isValidWebsiteId } from "../websiteId";
import { parseButtonGroups } from "../buttons";
import { parseSectionStyle } from "../style";
import { isHexColour } from "../brandtheme";
import { parseV3Typography } from "./typography";
import type { V3ComponentRegistry } from "./registry";
import { defaultV3Registry } from "./starterSchemas";
import {
  FOOTER_MODES_V3,
  normalizeElementMotionV3,
  normalizeSectionMotionV3,
  HEADER_MODES_V3,
  LINK_TYPES_V3,
  LOGO_MODES_V3,
  MAX_LIST_ITEMS_CAP_V3,
  MAX_NAV_CHILDREN_V3,
  MAX_NAV_ITEMS_V3,
  MAX_PAGES_V3,
  MAX_SECTIONS_PER_PAGE_V3,
  MAX_TEXT_LENGTH_V3,
  PAGE_KINDS_V3,
  SCHEMA_VERSION_V3,
  V3_ID_PATTERN,
  V3_SLUG_PATTERN,
  type BrandV3,
  type ButtonConfigV3,
  type ButtonGroupConfig,
  type DesignConfigV3,
  type FieldDefV3,
  type ListFieldDefV3,
  type ListItemV3,
  type LogoModeV3,
  type MobileActionBarConfigV3,
  type NavItemV3,
  type PageDocumentV3,
  type PitchBindingV3,
  type SalvageV3Report,
  type SalvageV3Result,
  type ScalarFieldDefV3,
  type ScalarFieldValueV3,
  type SectionDataV3,
  type SectionInstanceV3,
  type SectionOptionsV3,
  type TemplateBlueprintV3,
  type VariantDefinitionV3,
  type WebsiteChromeV3,
  type WebsiteDocumentV3,
} from "./types";
import {
  parseButtonConfigV3,
  parseLinkTargetV3,
  parseMediaAssetV3,
  parseMobileActionBarV3,
  parseScalarFieldValueV3,
  parseWebsiteDocumentV3,
} from "./validate";
import { cloneV3, normalizeButtonConfigV3, normalizeMobileActionBar } from "./normalize";

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

function makeUniqueId(prefix: string, used: Set<string>): string {
  for (let i = 1; ; i++) {
    const candidate = `${prefix}-${i}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
}

function makeUniqueSlug(baseSlug: string, used: Set<string>): string {
  if (V3_SLUG_PATTERN.test(baseSlug) && !used.has(baseSlug)) {
    used.add(baseSlug);
    return baseSlug;
  }
  for (let n = 1; ; n++) {
    const candidate = `/page-${n}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
}

function defaultScalarValue(field: ScalarFieldDefV3): ScalarFieldValueV3 {
  switch (field.kind) {
    case "text":
    case "multiline":
      return "";
    case "select":
      return field.defaultValue ?? field.choices[0]?.value ?? "";
    case "icon":
      return field.choices?.[0] ?? "";
    case "media":
      return { url: field.required ? "/placeholder.jpg" : "", alt: "" };
    case "link":
      return { type: field.allowedTypes?.[0] ?? "url", value: field.required ? "/" : "" };
  }
}

function resolveSafeFallbackScalar(
  fbRaw: unknown,
  field: ScalarFieldDefV3,
  context: string,
): ScalarFieldValueV3 {
  if (fbRaw !== undefined) {
    const parsedFb = parseScalarFieldValueV3(fbRaw, field, context);
    if (parsedFb.ok) return cloneV3(parsedFb.value);
  }
  return defaultScalarValue(field);
}

function salvageListItems(
  rawList: unknown,
  field: ListFieldDefV3,
  fallbackList: unknown,
  report: SalvageV3Report,
): ListItemV3[] {
  const source = Array.isArray(rawList) ? rawList : [];
  const fallback = Array.isArray(fallbackList) ? (fallbackList as ListItemV3[]) : [];
  const max = Math.min(field.maxItems ?? MAX_LIST_ITEMS_CAP_V3, MAX_LIST_ITEMS_CAP_V3);
  const min = field.minItems ?? 0;

  const seenIds = new Set<string>();
  const kept: ListItemV3[] = [];

  for (const rawItem of source) {
    if (kept.length >= max) {
      report.listItemsDropped++;
      continue;
    }
    if (!isRecord(rawItem)) {
      report.listItemsDropped++;
      continue;
    }
    let id = typeof rawItem.id === "string" && V3_ID_PATTERN.test(rawItem.id) ? rawItem.id : "";
    if (!id || seenIds.has(id)) {
      id = makeUniqueId("item", seenIds);
    } else {
      seenIds.add(id);
    }

    const item: ListItemV3 = { id };
    for (const subField of field.itemFields) {
      const parsed = parseScalarFieldValueV3(rawItem[subField.key], subField, subField.key);
      if (parsed.ok) {
        item[subField.key] = parsed.value;
      } else if (subField.required !== false || rawItem[subField.key] !== undefined) {
        const fbItem = fallback.find((f) => f.id === id) ?? fallback[kept.length];
        item[subField.key] = resolveSafeFallbackScalar(
          fbItem?.[subField.key],
          subField,
          `${field.key}.${subField.key}`,
        );
        report.fieldsRefilled++;
      }
    }
    kept.push(item);
  }

  while (kept.length < min) {
    const fbItem = fallback[kept.length];
    const id = fbItem && typeof fbItem.id === "string" && V3_ID_PATTERN.test(fbItem.id) && !seenIds.has(fbItem.id)
      ? (seenIds.add(fbItem.id), fbItem.id)
      : makeUniqueId("item", seenIds);
    const created: ListItemV3 = { id };
    for (const subField of field.itemFields) {
      if (subField.required === false && fbItem?.[subField.key] === undefined) continue;
      created[subField.key] = resolveSafeFallbackScalar(
        fbItem?.[subField.key],
        subField,
        `${field.key}.${subField.key}`,
      );
    }
    kept.push(created);
    report.fieldsRefilled++;
  }

  return kept;
}

function buildSectionDataWithSalvage(
  rawData: unknown,
  variant: VariantDefinitionV3,
  fallbackData: SectionDataV3 | undefined,
  report: SalvageV3Report,
): SectionDataV3 {
  const input = isRecord(rawData) ? rawData : {};
  const data: SectionDataV3 = {};

  for (const field of variant.fields as readonly FieldDefV3[]) {
    if (field.kind === "list") {
      data[field.key] = salvageListItems(input[field.key], field, fallbackData?.[field.key], report);
      continue;
    }
    const rawVal = input[field.key];
    if (rawVal === undefined && field.required === false) continue;

    if (field.kind === "media") {
      const parsed = parseMediaAssetV3(rawVal, Boolean(field.required), field.key);
      if (parsed.ok) {
        data[field.key] = parsed.value;
      } else {
        data[field.key] = resolveSafeFallbackScalar(fallbackData?.[field.key], field, field.key);
        report.fieldsRefilled++;
      }
      continue;
    }

    if (field.kind === "link") {
      const parsed = parseLinkTargetV3(rawVal, field.allowedTypes ?? LINK_TYPES_V3, field.key);
      if (parsed.ok && (!field.required || parsed.value.value.trim() !== "")) {
        data[field.key] = parsed.value;
      } else if (field.required) {
        data[field.key] = resolveSafeFallbackScalar(fallbackData?.[field.key], field, field.key);
        report.fieldsRefilled++;
      }
      continue;
    }

    const parsed = parseScalarFieldValueV3(rawVal, field, field.key);
    if (parsed.ok) {
      data[field.key] = parsed.value;
    } else if (field.required !== false) {
      data[field.key] = resolveSafeFallbackScalar(fallbackData?.[field.key], field, field.key);
      report.fieldsRefilled++;
    }
  }
  return data;
}

function salvageSection(
  rawSection: unknown,
  registry: V3ComponentRegistry,
  expectedRole: "header" | "footer" | "body",
  usedIds: Set<string>,
  fallbackDataLookup: (type: string, variantId: string) => SectionDataV3 | undefined,
  report: SalvageV3Report,
): SectionInstanceV3 | null {
  if (!isRecord(rawSection)) return null;
  if (typeof rawSection.type !== "string" || typeof rawSection.variant !== "string") return null;

  const component = registry.getComponent(rawSection.type);
  const variant = registry.getVariant(rawSection.type, rawSection.variant);
  if (!component || component.role !== expectedRole || !variant) return null;

  const prefix = rawSection.type.replace(/[^a-z0-9]/gi, "-");
  let id = typeof rawSection.id === "string" && V3_ID_PATTERN.test(rawSection.id) ? rawSection.id : "";
  if (!id || usedIds.has(id)) {
    id = makeUniqueId(prefix, usedIds);
  } else {
    usedIds.add(id);
  }

  const options: SectionOptionsV3 = {};
  if (isRecord(rawSection.options) && variant.options) {
    for (const def of variant.options) {
      const val = rawSection.options[def.key];
      if (val === undefined) continue;
      if (def.kind === "select" && typeof val === "string" && def.choices.some((c) => c.value === val)) {
        options[def.key] = val;
      } else if (def.kind === "boolean" && typeof val === "boolean") {
        options[def.key] = val;
      } else if (def.kind === "number" && typeof val === "number" && Number.isFinite(val) && val >= def.min && val <= def.max) {
        options[def.key] = val;
      }
    }
  }

  const data = buildSectionDataWithSalvage(
    rawSection.data,
    variant,
    fallbackDataLookup(rawSection.type, rawSection.variant),
    report,
  );
  const style = parseSectionStyle(rawSection.style);
  const enquiryDelivery = normalizeEnquiryDelivery(rawSection.type, rawSection.variant, rawSection.enquiryDelivery);
  const elementMotion = expectedRole === "body"
    ? normalizeElementMotionV3(rawSection.elementMotion, rawSection.type, rawSection.variant)
    : undefined;
  const motion = expectedRole === "body"
    ? normalizeSectionMotionV3(rawSection.motion, rawSection.type, rawSection.variant, Boolean(elementMotion))
    : undefined;

  let buttons: Record<string, ButtonConfigV3> | undefined;
  if (isRecord(rawSection.buttons) && variant.buttons?.length) {
    const recoveredButtons: Record<string, ButtonConfigV3> = {};
    for (const slot of variant.buttons) {
      const rawBtn = rawSection.buttons[slot.id];
      if (rawBtn === undefined) continue;
      const parsedBtn = parseButtonConfigV3(rawBtn, slot);
      if (!parsedBtn.ok) continue;
      const normalizedBtn = normalizeButtonConfigV3(slot, parsedBtn.value);
      if (normalizedBtn) recoveredButtons[slot.id] = normalizedBtn;
    }
    if (Object.keys(recoveredButtons).length > 0) buttons = recoveredButtons;
  }

  let recoveredButtonGroups: Record<string, ButtonGroupConfig> | undefined;
  if (isRecord(rawSection.buttonGroups) && variant.buttonGroups?.length) {
    const templateVariantShim = {
      id: variant.id,
      label: variant.label,
      props: [],
      buttons: variant.buttons ? [...variant.buttons] : undefined,
      buttonGroups: [...variant.buttonGroups],
    };
    const outGroups: Record<string, ButtonGroupConfig> = {};
    for (const group of variant.buttonGroups) {
      const rawGroup = rawSection.buttonGroups[group.id];
      if (rawGroup === undefined) continue;
      const parsedGroup = parseButtonGroups({ [group.id]: rawGroup }, templateVariantShim);
      if (parsedGroup.ok && parsedGroup.value?.[group.id]) {
        outGroups[group.id] = parsedGroup.value[group.id];
      }
    }
    if (Object.keys(outGroups).length > 0) recoveredButtonGroups = outGroups;
  }

  return {
    id,
    type: rawSection.type,
    variant: rawSection.variant,
    ...(Object.keys(options).length > 0 ? { options } : {}),
    data,
    ...(style.ok && style.style ? { style: style.style } : {}),
    ...(motion ? { motion } : {}),
    ...(elementMotion ? { elementMotion } : {}),
    ...(enquiryDelivery ? { enquiryDelivery } : {}),
    ...(buttons ? { buttons } : {}),
    ...(recoveredButtonGroups ? { buttonGroups: recoveredButtonGroups } : {}),
  };
}

function salvageNavItems(rawNav: unknown, usedIds: Set<string>, depth: 0 | 1): NavItemV3[] {
  if (!Array.isArray(rawNav)) return [];
  const limit = depth === 0 ? MAX_NAV_ITEMS_V3 : MAX_NAV_CHILDREN_V3;
  const items: NavItemV3[] = [];
  for (const entry of rawNav) {
    if (items.length >= limit) break;
    if (!isRecord(entry)) continue;
    const label = typeof entry.label === "string" ? entry.label.slice(0, 120) : "";
    if (!label.trim()) continue;
    const target = parseLinkTargetV3(entry.target);
    if (!target.ok) continue;
    let id = typeof entry.id === "string" && V3_ID_PATTERN.test(entry.id) ? entry.id : "";
    if (!id || usedIds.has(id)) {
      id = makeUniqueId("nav", usedIds);
    } else {
      usedIds.add(id);
    }
    const children = depth === 0 ? salvageNavItems(entry.children, usedIds, 1) : undefined;
    items.push({
      id,
      label,
      target: target.value,
      ...(children && children.length > 0 ? { children } : {}),
    });
  }
  return items;
}

function salvageMobileActionBar(
  rawChrome: Record<string, unknown>,
  chromeWasMissing: boolean,
  fallbackBar: MobileActionBarConfigV3 | undefined,
): MobileActionBarConfigV3 | undefined {
  const rawBar = rawChrome.mobileActionBar;
  if (rawBar === undefined) {
    return chromeWasMissing && fallbackBar ? cloneV3(fallbackBar) : undefined;
  }
  const parsed = parseMobileActionBarV3(rawBar);
  if (parsed.ok) return parsed.value;

  if (isRecord(rawBar)) {
    const parsedTarget = rawBar.primaryTarget !== undefined ? parseLinkTargetV3(rawBar.primaryTarget) : undefined;
    return normalizeMobileActionBar({
      enabled: typeof rawBar.enabled === "boolean" ? rawBar.enabled : Boolean(fallbackBar?.enabled),
      ...(typeof rawBar.phoneAction === "boolean" ? { phoneAction: rawBar.phoneAction } : {}),
      ...(typeof rawBar.primaryLabel === "string" ? { primaryLabel: rawBar.primaryLabel.slice(0, 120) } : {}),
      ...(parsedTarget?.ok ? { primaryTarget: parsedTarget.value } : {}),
    });
  }

  return fallbackBar ? cloneV3(fallbackBar) : undefined;
}

function salvagePitchBindings(raw: unknown): Record<string, PitchBindingV3> | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Record<string, PitchBindingV3> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!V3_ID_PATTERN.test(key) || !isRecord(val)) continue;
    if (
      typeof val.pageId !== "string" ||
      !V3_ID_PATTERN.test(val.pageId) ||
      typeof val.sectionId !== "string" ||
      !V3_ID_PATTERN.test(val.sectionId) ||
      typeof val.fieldPath !== "string"
    ) {
      continue;
    }
    const fieldPath = val.fieldPath.slice(0, 200);
    if (!fieldPath.trim()) continue;
    out[key] = {
      pageId: val.pageId,
      sectionId: val.sectionId,
      fieldPath,
      ...(typeof val.label === "string" ? { label: val.label.slice(0, 120) } : {}),
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function clampString(value: unknown, fallback: string | undefined, maxLength: number): string | undefined {
  if (typeof value === "string") return value.slice(0, maxLength);
  if (typeof fallback === "string") return fallback.slice(0, maxLength);
  return undefined;
}

/**
 * Recover as much valid content as possible from a malformed raw v3 document (or JSON string).
 * If a fallbackBlueprint is provided, missing chrome/pages/fields draw from it; otherwise
 * recovery requires at least minimal recoverable chrome + page data or fails cleanly.
 */
export function salvageWebsiteDocumentV3(
  rawInput: unknown,
  options: {
    websiteId?: string;
    registry?: V3ComponentRegistry;
    fallbackBlueprint?: TemplateBlueprintV3;
  } = {},
): SalvageV3Result {
  const registry = options.registry ?? defaultV3Registry;
  const fallback = options.fallbackBlueprint;

  let json: unknown = rawInput;
  if (typeof rawInput === "string") {
    try {
      json = JSON.parse(rawInput);
    } catch {
      return { ok: false, reason: "Input JSON could not be parsed." };
    }
  }
  if (!isRecord(json)) {
    return { ok: false, reason: "Damaged data is not an object." };
  }

  const inner = isRecord(json.document) ? json.document : json;
  if (typeof inner.schemaVersion === "number" && inner.schemaVersion > SCHEMA_VERSION_V3) {
    return {
      ok: false,
      reason: `Cannot salvage document from newer schema version ${inner.schemaVersion}.`,
    };
  }

  const websiteId = options.websiteId ?? (isValidWebsiteId(inner.websiteId) ? inner.websiteId : createWebsiteId());
  const report: SalvageV3Report = {
    pagesKept: 0,
    pagesDropped: 0,
    sectionsKept: 0,
    sectionsDropped: 0,
    listItemsDropped: 0,
    fieldsRefilled: 0,
    chromeRebuilt: false,
  };

  const rawProv = isRecord(inner.provenance) ? inner.provenance : {};
  const rawIndustry = typeof rawProv.industryCategory === "string" ? rawProv.industryCategory.slice(0, 120) : "";
  const fbIndustry = (fallback?.industryCategory ?? "General").slice(0, 120);
  const provenance = {
    blueprintId:
      typeof rawProv.blueprintId === "string" && V3_ID_PATTERN.test(rawProv.blueprintId)
        ? rawProv.blueprintId
        : (fallback?.id ?? "recovered-blueprint"),
    blueprintVersion:
      typeof rawProv.blueprintVersion === "number" && Number.isInteger(rawProv.blueprintVersion) && rawProv.blueprintVersion >= 1
        ? rawProv.blueprintVersion
        : (fallback?.version ?? 1),
    industryCategory: rawIndustry.trim() ? rawIndustry : (fbIndustry.trim() ? fbIndustry : "General"),
    createdAt:
      typeof rawProv.createdAt === "string" && Number.isFinite(Date.parse(rawProv.createdAt))
        ? rawProv.createdAt
        : new Date().toISOString(),
  };

  const rawBrand = isRecord(inner.brand) ? inner.brand : {};
  const fbBrand = fallback?.defaultBrand;
  const brandAddress = clampString(rawBrand.address, undefined, MAX_TEXT_LENGTH_V3);
  const brandHours = clampString(rawBrand.hours, undefined, MAX_TEXT_LENGTH_V3);
  const brandLinkedin = clampString(rawBrand.linkedin, undefined, MAX_TEXT_LENGTH_V3);
  const brandInstagram = clampString(rawBrand.instagram, undefined, MAX_TEXT_LENGTH_V3);
  const brandFacebook = clampString(rawBrand.facebook, undefined, MAX_TEXT_LENGTH_V3);
  const rawLogo = rawBrand.logo !== undefined ? parseMediaAssetV3(rawBrand.logo, false, "brand.logo") : null;
  const fbLogo = fbBrand?.logo !== undefined ? parseMediaAssetV3(fbBrand.logo, false, "brand.logo") : null;
  const brandLogo = rawLogo?.ok ? rawLogo.value : fbLogo?.ok ? fbLogo.value : undefined;
  const brandLogoMode: LogoModeV3 | undefined =
    typeof rawBrand.logoMode === "string" && LOGO_MODES_V3.includes(rawBrand.logoMode as LogoModeV3)
      ? (rawBrand.logoMode as LogoModeV3)
      : fbBrand?.logoMode;
  const whatsapp = normalizeWhatsApp(rawBrand.whatsapp);
  const brand: BrandV3 = {
    name: clampString(rawBrand.name, fbBrand?.name ?? "Untitled Website", MAX_TEXT_LENGTH_V3) ?? "Untitled Website",
    phone: clampString(rawBrand.phone, fbBrand?.phone ?? "", 200) ?? "",
    email: clampString(rawBrand.email, fbBrand?.email ?? "", 320) ?? "",
    ...(brandAddress !== undefined ? { address: brandAddress } : {}),
    ...(brandHours !== undefined ? { hours: brandHours } : {}),
    ...(brandLogo ? { logo: brandLogo } : {}),
    ...(brandLogoMode ? { logoMode: brandLogoMode } : {}),
    ...(whatsapp ? { whatsapp } : {}),
    ...(brandLinkedin !== undefined ? { linkedin: brandLinkedin } : {}),
    ...(brandInstagram !== undefined ? { instagram: brandInstagram } : {}),
    ...(brandFacebook !== undefined ? { facebook: brandFacebook } : {}),
  };

  const rawDesign = isRecord(inner.design) ? inner.design : {};
  const fbDesign = fallback?.design;
  const paletteId = clampString(rawDesign.paletteId, fbDesign?.paletteId, 80);
  const fontPairingId = clampString(rawDesign.fontPairingId, undefined, 80);
  const design: DesignConfigV3 = {
    theme: rawDesign.theme === "dark" || rawDesign.theme === "light" ? rawDesign.theme : (fbDesign?.theme ?? "light"),
    ...(paletteId !== undefined ? { paletteId } : {}),
    ...(isRecord(rawDesign.brandTheme) && typeof rawDesign.brandTheme.preset === "string" && rawDesign.brandTheme.preset
      ? {
          brandTheme: {
            preset: rawDesign.brandTheme.preset,
            ...(isHexColour(rawDesign.brandTheme.primary) ? { primary: rawDesign.brandTheme.primary } : {}),
            ...(isHexColour(rawDesign.brandTheme.accent) ? { accent: rawDesign.brandTheme.accent } : {}),
          },
        }
      : {}),
    ...(fontPairingId !== undefined ? { fontPairingId } : {}),
    ...(rawDesign.headingFont === "serif" || rawDesign.headingFont === "sans"
      ? { headingFont: rawDesign.headingFont }
      : {}),
  };

  const typography = parseV3Typography(rawDesign.typography, design);
  if (typography) design.typography = typography;

  const usedSectionIds = new Set<string>();
  const fallbackLookup = (type: string, variantId: string): SectionDataV3 | undefined => {
    if (!fallback) return undefined;
    if (type === fallback.chrome.header.type && variantId === fallback.chrome.header.variant) {
      return fallback.chrome.header.data;
    }
    if (type === fallback.chrome.footer.type && variantId === fallback.chrome.footer.variant) {
      return fallback.chrome.footer.data;
    }
    const pageMatch = fallback.pages.flatMap((p) => p.sections).find((s) => s.type === type && s.variant === variantId);
    return pageMatch?.data ?? fallback.variantStarterData?.[`${type}/${variantId}`];
  };

  const chromeWasMissing = !isRecord(inner.chrome);
  const rawChrome = isRecord(inner.chrome) ? inner.chrome : {};
  let header = salvageSection(rawChrome.header, registry, "header", usedSectionIds, fallbackLookup, report);
  if (!header) {
    const defaultHeader = fallback?.chrome.header ?? registry.listComponents({ role: "header" })[0];
    if (!defaultHeader) return { ok: false, reason: "No header component available to rebuild chrome." };
    report.chromeRebuilt = true;
    if ("id" in defaultHeader) {
      header = cloneV3(defaultHeader);
      if (usedSectionIds.has(header.id)) header.id = makeUniqueId("header", usedSectionIds);
      else usedSectionIds.add(header.id);
    } else {
      const variant = defaultHeader.variants[0];
      header = {
        id: makeUniqueId("header", usedSectionIds),
        type: defaultHeader.type,
        variant: variant.id,
        data: buildSectionDataWithSalvage({}, variant, undefined, report),
      };
    }
  }

  let footer = salvageSection(rawChrome.footer, registry, "footer", usedSectionIds, fallbackLookup, report);
  if (!footer) {
    const defaultFooter = fallback?.chrome.footer ?? registry.listComponents({ role: "footer" })[0];
    if (!defaultFooter) return { ok: false, reason: "No footer component available to rebuild chrome." };
    report.chromeRebuilt = true;
    if ("id" in defaultFooter) {
      footer = cloneV3(defaultFooter);
      if (usedSectionIds.has(footer.id)) footer.id = makeUniqueId("footer", usedSectionIds);
      else usedSectionIds.add(footer.id);
    } else {
      const variant = defaultFooter.variants[0];
      footer = {
        id: makeUniqueId("footer", usedSectionIds),
        type: defaultFooter.type,
        variant: variant.id,
        data: buildSectionDataWithSalvage({}, variant, undefined, report),
      };
    }
  }

  const usedNavIds = new Set<string>();
  const salvagedNav = salvageNavItems(rawChrome.navigation, usedNavIds, 0);
  const mobileActionBar = salvageMobileActionBar(rawChrome, chromeWasMissing, fallback?.chrome.mobileActionBar);
  const chrome: WebsiteChromeV3 = {
    header,
    footer,
    navigation: salvagedNav.length > 0 ? salvagedNav : salvageNavItems(fallback?.chrome.navigation ?? [], new Set<string>(), 0),
    ...(mobileActionBar ? { mobileActionBar } : {}),
  };

  const rawPages = Array.isArray(inner.pages) ? inner.pages : [];
  const usedPageIds = new Set<string>();
  const usedSlugs = new Set<string>();
  const pages: PageDocumentV3[] = [];

  for (const rawPage of rawPages) {
    if (pages.length >= MAX_PAGES_V3 || !isRecord(rawPage)) {
      report.pagesDropped++;
      continue;
    }
    const rawSections = Array.isArray(rawPage.sections) ? rawPage.sections : [];
    const sections: SectionInstanceV3[] = [];
    for (const s of rawSections) {
      if (sections.length >= MAX_SECTIONS_PER_PAGE_V3) {
        report.sectionsDropped++;
        continue;
      }
      const recovered = salvageSection(s, registry, "body", usedSectionIds, fallbackLookup, report);
      if (recovered) {
        sections.push(recovered);
        report.sectionsKept++;
      } else {
        report.sectionsDropped++;
      }
    }

    let id = typeof rawPage.id === "string" && V3_ID_PATTERN.test(rawPage.id) ? rawPage.id : "";
    if (!id || usedPageIds.has(id)) id = makeUniqueId("page", usedPageIds);
    else usedPageIds.add(id);

    const slug = makeUniqueSlug(typeof rawPage.slug === "string" ? rawPage.slug : "", usedSlugs);

    const kind = PAGE_KINDS_V3.includes(rawPage.kind as PageDocumentV3["kind"])
      ? (rawPage.kind as PageDocumentV3["kind"])
      : slug === "/"
        ? "home"
        : "standard";

    const rawPageChrome = isRecord(rawPage.chrome) ? rawPage.chrome : undefined;
    const headerOverride = rawPageChrome && HEADER_MODES_V3.includes(rawPageChrome.header as never)
      ? (rawPageChrome.header as PageDocumentV3["chrome"] extends infer C ? C extends { header?: infer H } ? H : never : never)
      : undefined;
    const footerOverride = rawPageChrome && FOOTER_MODES_V3.includes(rawPageChrome.footer as never)
      ? (rawPageChrome.footer as PageDocumentV3["chrome"] extends infer C ? C extends { footer?: infer F } ? F : never : never)
      : undefined;

    const clippedTitle = typeof rawPage.title === "string" ? rawPage.title.slice(0, 200) : "";
    const clippedNotice = typeof rawPage.notice === "string" ? rawPage.notice.slice(0, MAX_TEXT_LENGTH_V3) : "";

    pages.push({
      id,
      slug,
      title: clippedTitle.trim() ? clippedTitle : "Page",
      kind,
      ...(clippedNotice ? { notice: clippedNotice } : {}),
      ...(headerOverride || footerOverride
        ? {
            chrome: {
              ...(headerOverride ? { header: headerOverride } : {}),
              ...(footerOverride ? { footer: footerOverride } : {}),
            },
          }
        : {}),
      sections,
    });
    report.pagesKept++;
  }

  let fallbackHomePageId: string | undefined;
  if (pages.length === 0) {
    if (!fallback) return { ok: false, reason: "No recoverable pages were found in the damaged document." };
    for (const p of fallback.pages) {
      if (pages.length >= MAX_PAGES_V3) break;
      const cloned = cloneV3(p);
      const originalId = cloned.id;
      const safePageId = !V3_ID_PATTERN.test(cloned.id) || usedPageIds.has(cloned.id)
        ? makeUniqueId("page", usedPageIds)
        : (usedPageIds.add(cloned.id), cloned.id);
      if (originalId === fallback.homePageId) fallbackHomePageId = safePageId;

      const safeSlug = makeUniqueSlug(cloned.slug, usedSlugs);
      const safeSections = cloned.sections.map((sec) => {
        const prefix = sec.type.replace(/[^a-z0-9]/gi, "-");
        const safeSecId = !V3_ID_PATTERN.test(sec.id) || usedSectionIds.has(sec.id)
          ? makeUniqueId(prefix, usedSectionIds)
          : (usedSectionIds.add(sec.id), sec.id);
        return safeSecId === sec.id ? sec : { ...sec, id: safeSecId };
      });

      const clippedTitle = typeof cloned.title === "string" ? cloned.title.slice(0, 200) : "";
      const clippedNotice = typeof cloned.notice === "string" ? cloned.notice.slice(0, MAX_TEXT_LENGTH_V3) : "";

      pages.push({
        ...cloned,
        id: safePageId,
        slug: safeSlug,
        title: clippedTitle.trim() ? clippedTitle : "Page",
        ...(clippedNotice ? { notice: clippedNotice } : {}),
        sections: safeSections,
      });
    }
  }

  const desiredHomeId = fallbackHomePageId ?? inner.homePageId;
  let homePage = pages.find((p) => p.id === desiredHomeId && p.kind === "home") ?? pages.find((p) => p.kind === "home");
  if (!homePage) {
    pages[0] = { ...pages[0], kind: "home" };
    homePage = pages[0];
  }

  const pitchBindings = salvagePitchBindings(inner.pitchBindings);

  const candidate: WebsiteDocumentV3 = {
    schemaVersion: SCHEMA_VERSION_V3,
    websiteId,
    provenance,
    brand,
    design,
    chrome,
    homePageId: homePage.id,
    pages,
    ...(inner.motion === "off" ? { motion: "off" as const } : {}),
    ...(pitchBindings ? { pitchBindings } : {}),
  };

  const validated = parseWebsiteDocumentV3(candidate, registry);
  if (!validated.ok) {
    return { ok: false, reason: `Recovery produced an invalid document: ${validated.reason}` };
  }

  return { ok: true, doc: validated.doc, report };
}
