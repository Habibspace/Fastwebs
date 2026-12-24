import { normalizeEnquiryDelivery, normalizeWhatsApp } from "../forms/delivery";
// Normalization rules for v3 Website Documents.
// Strips absent/default optional choices consistently so persisted documents stay minimal and canonical.

import {
  DEFAULT_DIRECTION,
  DEFAULT_GAP,
  DEFAULT_SHAPE,
  DEFAULT_WIDTH,
  isSlotPermutation,
} from "../buttons";
import { normalizeStyle } from "../style";
import type { V3ComponentRegistry } from "./registry";
import { normalizeElementMotionV3, normalizeSectionMotionV3 } from "./types";
import type {
  BrandV3,
  ButtonConfigV3,
  ButtonGroupConfig,
  ButtonSlotSpec,
  MobileActionBarConfigV3,
  NavItemV3,
  PageChromeOverrideV3,
  PageDocumentV3,
  SectionInstanceV3,
  SectionOptionsV3,
  VariantDefinitionV3,
  WebsiteChromeV3,
  WebsiteDocumentV3,
} from "./types";

export function cloneV3<T>(value: T): T {
  return structuredClone(value);
}

export function normalizePageChromeOverride(chrome: PageChromeOverrideV3 | undefined): PageChromeOverrideV3 | undefined {
  if (!chrome) return undefined;
  const out: PageChromeOverrideV3 = {};
  if (chrome.header && chrome.header !== "inherit") out.header = chrome.header;
  if (chrome.footer && chrome.footer !== "inherit") out.footer = chrome.footer;
  return Object.keys(out).length > 0 ? out : undefined;
}

export function normalizeSectionOptions(
  variant: VariantDefinitionV3,
  options: SectionOptionsV3 | undefined,
): SectionOptionsV3 | undefined {
  if (!options || !variant.options?.length) return undefined;
  const out: SectionOptionsV3 = {};
  for (const def of variant.options) {
    const val = options[def.key];
    if (val !== undefined && val !== def.defaultValue) {
      out[def.key] = val;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function normalizeButtonConfigV3(
  slot: ButtonSlotSpec,
  config: ButtonConfigV3,
): ButtonConfigV3 | undefined {
  const out: ButtonConfigV3 = {};
  if (config.style && config.style !== slot.defaults.style) out.style = config.style;
  if (config.shape && config.shape !== DEFAULT_SHAPE) out.shape = config.shape;
  if (config.size && config.size !== slot.defaults.size) out.size = config.size;
  if (config.width && config.width !== DEFAULT_WIDTH) out.width = config.width;
  if (config.color) {
    out.color = config.color;
    if (config.color === "custom" && config.customColor) out.customColor = config.customColor;
  }
  if (config.icon) out.icon = { name: config.icon.name, position: config.icon.position };
  if (config.link) {
    out.link = {
      type: config.link.type,
      value: config.link.value,
      ...(config.link.pageId !== undefined ? { pageId: config.link.pageId } : {}),
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function normalizeButtonsV3(
  variant: VariantDefinitionV3,
  buttons: Record<string, ButtonConfigV3> | undefined,
): Record<string, ButtonConfigV3> | undefined {
  if (!buttons || !variant.buttons?.length) return undefined;
  const out: Record<string, ButtonConfigV3> = {};
  for (const [slotId, cfg] of Object.entries(buttons)) {
    const slot = variant.buttons.find((b) => b.id === slotId);
    if (!slot) continue;
    const normalized = normalizeButtonConfigV3(slot, cfg);
    if (normalized) out[slotId] = normalized;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function normalizeButtonGroupsV3(
  variant: VariantDefinitionV3,
  groups: Record<string, ButtonGroupConfig> | undefined,
): Record<string, ButtonGroupConfig> | undefined {
  if (!groups || !variant.buttonGroups?.length) return undefined;
  const out: Record<string, ButtonGroupConfig> = {};
  for (const [groupId, cfg] of Object.entries(groups)) {
    const spec = variant.buttonGroups.find((g) => g.id === groupId);
    if (!spec) continue;
    const cleaned: ButtonGroupConfig = {};
    if (cfg.order && isSlotPermutation(spec, cfg.order) && cfg.order.join("|") !== spec.slots.join("|")) {
      cleaned.order = [...cfg.order];
    }
    if (cfg.gap && cfg.gap !== DEFAULT_GAP) cleaned.gap = cfg.gap;
    if (cfg.direction && cfg.direction !== DEFAULT_DIRECTION) cleaned.direction = cfg.direction;
    if (cfg.align && cfg.align !== spec.defaultAlign) cleaned.align = cfg.align;
    if (Object.keys(cleaned).length > 0) out[groupId] = cleaned;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function normalizeNavItems(items: readonly NavItemV3[]): NavItemV3[] {
  return items.map((item) => ({
    id: item.id,
    label: item.label,
    target: cloneV3(item.target),
    ...(item.children && item.children.length > 0
      ? {
          children: item.children.map((child) => ({
            id: child.id,
            label: child.label,
            target: cloneV3(child.target),
          })),
        }
      : {}),
  }));
}

export function normalizeMobileActionBar(
  bar: MobileActionBarConfigV3 | undefined,
): MobileActionBarConfigV3 | undefined {
  if (!bar) return undefined;
  if (!bar.enabled && bar.phoneAction === undefined && bar.primaryLabel === undefined && bar.primaryTarget === undefined) {
    return undefined;
  }
  return {
    enabled: bar.enabled,
    ...(bar.phoneAction !== undefined ? { phoneAction: bar.phoneAction } : {}),
    ...(bar.primaryLabel !== undefined ? { primaryLabel: bar.primaryLabel } : {}),
    ...(bar.primaryTarget !== undefined ? { primaryTarget: cloneV3(bar.primaryTarget) } : {}),
  };
}

export function normalizeSectionV3(
  section: SectionInstanceV3,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const variant = registry.getVariant(section.type, section.variant);
  const options = variant ? normalizeSectionOptions(variant, section.options) : undefined;
  const style = section.style ? normalizeStyle(section.style) : undefined;
  const elementMotion = registry.getComponent(section.type)?.role === "body"
    ? normalizeElementMotionV3(section.elementMotion, section.type, section.variant)
    : undefined;
  const motion = registry.getComponent(section.type)?.role === "body"
    ? normalizeSectionMotionV3(section.motion, section.type, section.variant, Boolean(elementMotion))
    : undefined;
  const enquiryDelivery = normalizeEnquiryDelivery(section.type, section.variant, section.enquiryDelivery);
  const buttons = variant ? normalizeButtonsV3(variant, section.buttons) : undefined;
  const buttonGroups = variant ? normalizeButtonGroupsV3(variant, section.buttonGroups) : undefined;

  return {
    id: section.id,
    type: section.type,
    variant: section.variant,
    ...(options ? { options } : {}),
    data: cloneV3(section.data),
    ...(style ? { style } : {}),
    ...(motion ? { motion } : {}),
    ...(elementMotion ? { elementMotion } : {}),
    ...(enquiryDelivery ? { enquiryDelivery } : {}),
    ...(buttons ? { buttons } : {}),
    ...(buttonGroups ? { buttonGroups } : {}),
  };
}

export function normalizePageV3(
  page: PageDocumentV3,
  registry: V3ComponentRegistry,
): PageDocumentV3 {
  const chrome = normalizePageChromeOverride(page.chrome);
  return {
    id: page.id,
    slug: page.slug,
    title: page.title,
    kind: page.kind,
    ...(page.notice !== undefined && page.notice !== "" ? { notice: page.notice } : {}),
    ...(chrome ? { chrome } : {}),
    sections: page.sections.map((s) => normalizeSectionV3(s, registry)),
  };
}

export function normalizeChromeV3(
  chrome: WebsiteChromeV3,
  registry: V3ComponentRegistry,
): WebsiteChromeV3 {
  const mobileActionBar = normalizeMobileActionBar(chrome.mobileActionBar);
  return {
    header: normalizeSectionV3(chrome.header, registry),
    footer: normalizeSectionV3(chrome.footer, registry),
    navigation: normalizeNavItems(chrome.navigation),
    ...(mobileActionBar ? { mobileActionBar } : {}),
  };
}

export function normalizeBrandV3(brand: BrandV3): BrandV3 {
  const { logo, logoMode, whatsapp, ...rest } = brand;
  const messagingNumber = normalizeWhatsApp(whatsapp);
  const hasLogo = Boolean(logo && (logo.url.trim() || logo.alt.trim()));
  const normalizedLogo =
    hasLogo && logo
      ? {
          url: logo.url,
          alt: logo.alt,
          ...(logo.focalPoint ? { focalPoint: { ...logo.focalPoint } } : {}),
        }
      : undefined;
  return {
    ...rest,
    ...(messagingNumber ? { whatsapp: messagingNumber } : {}),
    ...(normalizedLogo ? { logo: normalizedLogo } : {}),
    ...(logoMode && (hasLogo || logoMode !== "text") ? { logoMode } : {}),
  };
}

export function normalizeWebsiteDocumentV3(
  doc: WebsiteDocumentV3,
  registry: V3ComponentRegistry,
): WebsiteDocumentV3 {
  const hasBindings = doc.pitchBindings && Object.keys(doc.pitchBindings).length > 0;
  return {
    schemaVersion: doc.schemaVersion,
    websiteId: doc.websiteId,
    provenance: { ...doc.provenance },
    brand: normalizeBrandV3(doc.brand),
    design: cloneV3(doc.design),
    chrome: normalizeChromeV3(doc.chrome, registry),
    homePageId: doc.homePageId,
    pages: doc.pages.map((p) => normalizePageV3(p, registry)),
    ...(doc.motion === "off" ? { motion: "off" as const } : {}),
    ...(hasBindings ? { pitchBindings: cloneV3(doc.pitchBindings) } : {}),
  };
}

type SyncLinkType = "phone" | "email";

function isMatchingBrandLink(
  val: unknown,
  linkType: SyncLinkType,
  prevTarget: string,
): val is { type: SyncLinkType; value: string; pageId?: string } {
  if (
    !val ||
    typeof val !== "object" ||
    Array.isArray(val) ||
    (val as { type?: unknown }).type !== linkType ||
    typeof (val as { value?: unknown }).value !== "string"
  ) {
    return false;
  }
  const currentTrimmed = (val as { value: string }).value.trim();
  return linkType === "email"
    ? currentTrimmed.toLowerCase() === prevTarget.toLowerCase()
    : currentTrimmed === prevTarget;
}

function rewriteSectionMatchingLinks(
  section: SectionInstanceV3,
  linkType: SyncLinkType,
  prevValue: string,
  nextValue: string,
): SectionInstanceV3 {
  let changed = false;

  let nextButtons = section.buttons;
  if (section.buttons) {
    const updatedButtons: Record<string, ButtonConfigV3> = {};
    let btnChanged = false;
    for (const [slotId, cfg] of Object.entries(section.buttons)) {
      if (isMatchingBrandLink(cfg.link, linkType, prevValue)) {
        updatedButtons[slotId] = { ...cfg, link: { ...cfg.link, value: nextValue } };
        btnChanged = true;
      } else {
        updatedButtons[slotId] = cfg;
      }
    }
    if (btnChanged) {
      nextButtons = updatedButtons;
      changed = true;
    }
  }

  let nextData = section.data;
  const updatedData: Record<string, unknown> = {};
  let dataChanged = false;
  for (const [key, val] of Object.entries(section.data)) {
    if (isMatchingBrandLink(val, linkType, prevValue)) {
      updatedData[key] = { ...val, value: nextValue };
      dataChanged = true;
    } else if (Array.isArray(val)) {
      let arrChanged = false;
      const nextArr = val.map((entry) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return entry;
        const item = entry as Record<string, unknown>;
        let itemChanged = false;
        const nextItem: Record<string, unknown> = { ...item };
        for (const [subKey, subVal] of Object.entries(item)) {
          if (isMatchingBrandLink(subVal, linkType, prevValue)) {
            nextItem[subKey] = { ...subVal, value: nextValue };
            itemChanged = true;
          }
        }
        if (itemChanged) arrChanged = true;
        return itemChanged ? nextItem : entry;
      });
      updatedData[key] = arrChanged ? nextArr : val;
      if (arrChanged) dataChanged = true;
    } else {
      updatedData[key] = val;
    }
  }
  if (dataChanged) {
    nextData = updatedData as SectionInstanceV3["data"];
    changed = true;
  }

  if (!changed) return section;
  return {
    ...section,
    data: nextData,
    ...(nextButtons ? { buttons: nextButtons } : {}),
  };
}

function syncMatchingBrandLinks(
  doc: WebsiteDocumentV3,
  linkType: SyncLinkType,
  prevValue: string,
  nextValue: string,
): WebsiteDocumentV3 {
  const prevTrimmed = prevValue.trim();
  const nextTrimmed = nextValue.trim();
  if (!prevTrimmed || !nextTrimmed) return doc;
  if (
    linkType === "email"
      ? prevTrimmed.toLowerCase() === nextTrimmed.toLowerCase() && prevValue.trim() === nextValue.trim()
      : prevTrimmed === nextTrimmed
  ) {
    return doc;
  }

  const rewriteNav = (items: readonly NavItemV3[]): { items: NavItemV3[]; changed: boolean } => {
    let anyChanged = false;
    const mapped = items.map((item) => {
      let itemChanged = false;
      let nextTarget = item.target;
      if (isMatchingBrandLink(item.target, linkType, prevTrimmed)) {
        nextTarget = { ...item.target, value: nextTrimmed };
        itemChanged = true;
      }
      let nextChildren = item.children;
      if (item.children) {
        const sub = rewriteNav(item.children);
        if (sub.changed) {
          nextChildren = sub.items;
          itemChanged = true;
        }
      }
      if (!itemChanged) return item;
      anyChanged = true;
      return {
        ...item,
        target: nextTarget,
        ...(nextChildren ? { children: nextChildren } : {}),
      };
    });
    return { items: anyChanged ? mapped : [...items], changed: anyChanged };
  };

  const nextHeader = rewriteSectionMatchingLinks(doc.chrome.header, linkType, prevTrimmed, nextTrimmed);
  const nextFooter = rewriteSectionMatchingLinks(doc.chrome.footer, linkType, prevTrimmed, nextTrimmed);
  const navResult = rewriteNav(doc.chrome.navigation);
  let nextMobileBar = doc.chrome.mobileActionBar;
  let mobileChanged = false;
  if (nextMobileBar && isMatchingBrandLink(nextMobileBar.primaryTarget, linkType, prevTrimmed)) {
    nextMobileBar = {
      ...nextMobileBar,
      primaryTarget: { ...nextMobileBar.primaryTarget, value: nextTrimmed },
    };
    mobileChanged = true;
  }

  let pagesChanged = false;
  const nextPages = doc.pages.map((page) => {
    let secChanged = false;
    const nextSections = page.sections.map((sec) => {
      const updated = rewriteSectionMatchingLinks(sec, linkType, prevTrimmed, nextTrimmed);
      if (updated !== sec) secChanged = true;
      return updated;
    });
    if (!secChanged) return page;
    pagesChanged = true;
    return { ...page, sections: nextSections };
  });

  const chromeChanged =
    nextHeader !== doc.chrome.header ||
    nextFooter !== doc.chrome.footer ||
    navResult.changed ||
    mobileChanged;

  if (!chromeChanged && !pagesChanged) return doc;

  return {
    ...doc,
    chrome: chromeChanged
      ? {
          ...doc.chrome,
          header: nextHeader,
          footer: nextFooter,
          navigation: navResult.items,
          ...(nextMobileBar ? { mobileActionBar: nextMobileBar } : {}),
        }
      : doc.chrome,
    pages: pagesChanged ? nextPages : doc.pages,
  };
}

/**
 * Update phone LinkTargetV3 entries that matched `prevPhone` when the business phone changes,
 * preserving any section/button links that explicitly target a different phone number.
 */
export function syncMatchingPhoneLinks(
  doc: WebsiteDocumentV3,
  prevPhone: string,
  nextPhone: string,
): WebsiteDocumentV3 {
  return syncMatchingBrandLinks(doc, "phone", prevPhone, nextPhone);
}

/**
 * Update email LinkTargetV3 entries that matched `prevEmail` when the business email changes,
 * preserving any section/button links that explicitly target a different email address.
 */
export function syncMatchingEmailLinks(
  doc: WebsiteDocumentV3,
  prevEmail: string,
  nextEmail: string,
): WebsiteDocumentV3 {
  return syncMatchingBrandLinks(doc, "email", prevEmail, nextEmail);
}
