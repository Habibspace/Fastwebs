import { parseEnquiryDelivery, supportsEnquiryDelivery, type EnquiryDelivery } from "../forms/delivery";
import { withDepthSafeMediaEdit } from "./depthLayer";
import { reconcileV3Typography } from "./typography";
// Pure immutable operations on v3 Website Documents.
// Every function validates against the component schema registry, never mutates inputs,
// and returns the original document reference unchanged on invalid or no-op calls.

import { carryButtonSettings, parseButtonGroups } from "../buttons";
import { parseSectionStyle } from "../style";
import type { SectionStyle } from "../sharedTypes";
import { isContactRowsVariant, legacyContactRows } from "./contactRows";
import { menuCategoryTitle } from "./menuCategories";
import { applyVariantMigration } from "./migrate";
import {
  cloneV3,
  normalizeButtonConfigV3,
  normalizeNavItems,
  normalizeSectionOptions,
  normalizeSectionV3,
  syncMatchingEmailLinks,
  syncMatchingPhoneLinks,
} from "./normalize";
import type { V3ComponentRegistry } from "./registry";
import { defaultV3Registry } from "./starterSchemas";
import {
  MAX_LIST_ITEMS_CAP_V3,
  normalizeElementMotionV3,
  normalizeSectionMotionV3,
  MAX_NAV_CHILDREN_V3,
  MAX_PAGES_V3,
  MAX_SECTIONS_PER_PAGE_V3,
  MAX_TEXT_LENGTH_V3,
  PAGE_KINDS_V3,
  V3_ID_PATTERN,
  V3_SLUG_PATTERN,
  type BrandV3,
  type ButtonConfigV3,
  type ButtonGroupConfig,
  type DesignConfigV3,
  type FieldDefV3,
  type ListFieldDefV3,
  type ListItemV3,
  type MobileActionBarConfigV3,
  type NavItemV3,
  type PageChromeOverrideV3,
  type PageDocumentV3,
  type PageKindV3,
  type ScalarFieldDefV3,
  type ScalarFieldValueV3,
  type SectionDataV3,
  type SectionDataValueV3,
  type SectionInstanceV3,
  type SectionMotionOverrideV3,
  type SectionOptionsV3,
  type VariantDefinitionV3,
  type WebsiteDocumentV3,
} from "./types";
import {
  parseBrandV3,
  parseButtonConfigV3,
  parseDesignV3,
  parseListItemsV3,
  parseMobileActionBarV3,
  parseNavItemList,
  parsePageChromeOverride,
  parseScalarFieldValueV3,
  parseSectionOptionsV3,
  validateSectionV3,
} from "./validate";

// ---- Internal Helpers ----------------------------------------------------------

function generateUniqueId(prefix: string, used: Set<string>): string {
  for (;;) {
    const candidate = `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
    if (!used.has(candidate)) return candidate;
  }
}

function collectAllSectionIds(doc: WebsiteDocumentV3): Set<string> {
  const ids = new Set<string>([doc.chrome.header.id, doc.chrome.footer.id]);
  for (const page of doc.pages) {
    for (const s of page.sections) ids.add(s.id);
  }
  return ids;
}

function collectAllNavIds(items: readonly NavItemV3[], out = new Set<string>()): Set<string> {
  for (const item of items) {
    out.add(item.id);
    if (item.children) collectAllNavIds(item.children, out);
  }
  return out;
}

function defaultScalarForField(field: ScalarFieldDefV3): ScalarFieldValueV3 {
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

function buildStarterSectionData(
  variant: VariantDefinitionV3,
  starter?: SectionDataV3,
): SectionDataV3 {
  const out: SectionDataV3 = {};
  for (const field of variant.fields as readonly FieldDefV3[]) {
    if (field.kind === "list") {
      const seeded = starter?.[field.key];
      if (Array.isArray(seeded)) {
        const parsed = parseListItemsV3(seeded, field, field.key);
        if (parsed.ok) {
          out[field.key] = cloneV3(parsed.value);
          continue;
        }
      }
      const min = field.minItems ?? 0;
      const items: ListItemV3[] = [];
      for (let i = 0; i < min; i++) {
        const item: ListItemV3 = { id: `item-${i + 1}` };
        for (const sub of field.itemFields) {
          if (sub.required === false) continue;
          item[sub.key] = defaultScalarForField(sub);
        }
        items.push(item);
      }
      if (items.length > 0 || (field.minItems ?? 0) > 0) out[field.key] = items;
      continue;
    }

    const seeded = starter?.[field.key];
    if (seeded !== undefined) {
      const parsed = parseScalarFieldValueV3(seeded, field, field.key);
      if (parsed.ok) {
        out[field.key] = cloneV3(parsed.value);
        continue;
      }
    }
    if (field.required !== false) {
      out[field.key] = defaultScalarForField(field);
    }
  }
  return out;
}

function mapPage(
  doc: WebsiteDocumentV3,
  pageId: string,
  fn: (page: PageDocumentV3) => PageDocumentV3,
): WebsiteDocumentV3 {
  const target = doc.pages.find((p) => p.id === pageId);
  if (!target) return doc;
  const next = fn(target);
  if (next === target) return doc;
  return { ...doc, pages: doc.pages.map((p) => (p === target ? next : p)) };
}

function mapPageSection(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  fn: (section: SectionInstanceV3) => SectionInstanceV3,
): WebsiteDocumentV3 {
  return mapPage(doc, pageId, (page) => {
    const target = page.sections.find((s) => s.id === sectionId);
    if (!target) return page;
    const next = fn(target);
    if (next === target) return page;
    return { ...page, sections: page.sections.map((s) => (s === target ? next : s)) };
  });
}

function fieldsAreCompatible(a: FieldDefV3 | undefined, b: FieldDefV3): boolean {
  if (!a || a.kind !== b.kind) return false;
  if (a.kind === "select" && b.kind === "select") {
    return a.choices.some((ac) => b.choices.some((bc) => bc.value === ac.value));
  }
  if (a.kind === "list" && b.kind === "list") {
    const aKeys = new Set(a.itemFields.map((f) => `${f.key}:${f.kind}`));
    const hasSharedField = b.itemFields.some((f) => aKeys.has(`${f.key}:${f.kind}`));
    return hasSharedField && b.itemFields.every((f) => f.required === false || aKeys.has(`${f.key}:${f.kind}`));
  }
  return true;
}

function swapSectionVariant(
  section: SectionInstanceV3,
  nextVariantId: string,
  starterData: SectionDataV3 | undefined,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const component = registry.getComponent(section.type);
  const current = registry.getVariant(section.type, section.variant);
  const target = registry.getVariant(section.type, nextVariantId);
  if (!component || !target || target.id === section.variant) return section;

  const migratedSource = applyVariantMigration(target, section.data, section.variant);
  const starter = buildStarterSectionData(target, starterData);
  const nextData: SectionDataV3 = {};

  for (const field of target.fields) {
    const prevField = current?.fields.find((f) => f.key === field.key);
    const rawOriginal = section.data[field.key];
    const candidate = migratedSource[field.key];
    const wasMigrated =
      Boolean(target.migrateData) &&
      candidate !== undefined &&
      JSON.stringify(candidate) !== JSON.stringify(rawOriginal);

    if (candidate !== undefined && (wasMigrated || fieldsAreCompatible(prevField, field))) {
      if (field.kind === "list") {
        const allowedItemKeys = new Set(field.itemFields.map((f) => f.key));
        const projected = Array.isArray(candidate)
          ? candidate.map((entry) => {
              if (!entry || typeof entry !== "object" || Array.isArray(entry)) return entry;
              const src = entry as Record<string, unknown>;
              const out: Record<string, unknown> = { id: src.id };
              for (const k of allowedItemKeys) {
                if (Object.prototype.hasOwnProperty.call(src, k) && src[k] !== undefined) {
                  out[k] = src[k];
                }
              }
              return out;
            })
          : candidate;
        const parsedList = parseListItemsV3(projected, field, field.key);
        if (parsedList.ok) {
          nextData[field.key] = parsedList.value;
          continue;
        }
      } else {
        const parsedScalar = parseScalarFieldValueV3(candidate, field, field.key);
        if (parsedScalar.ok) {
          nextData[field.key] = parsedScalar.value;
          continue;
        }
      }
    }
    if (starter[field.key] !== undefined) {
      nextData[field.key] = starter[field.key];
    }
  }

  if (
    isContactRowsVariant(section.type, target.id) &&
    nextData.contactRows === undefined &&
    section.data.contactRows === undefined
  ) {
    nextData.contactRows = isContactRowsVariant(section.type, section.variant)
      ? legacyContactRows(section)
      : legacyContactRows({ ...section, variant: target.id });
  }

  let nextOptions: SectionOptionsV3 | undefined;
  if (section.options && target.options?.length) {
    const carriedOptions: SectionOptionsV3 = {};
    for (const def of target.options) {
      const val = section.options[def.key];
      if (val === undefined) continue;
      const checked = parseSectionOptionsV3({ [def.key]: val }, target, `${section.type}/${target.id}`);
      if (checked.ok && checked.value && Object.prototype.hasOwnProperty.call(checked.value, def.key)) {
        carriedOptions[def.key] = checked.value[def.key];
      }
    }
    nextOptions = normalizeSectionOptions(target, carriedOptions);
  }

  // Preserve button styling for matching slots & group configs; carry v3 links safely across matching slots.
  const v2Carried = carryButtonSettings(
    undefined,
    section.buttonGroups,
    {
      id: target.id,
      label: target.label,
      props: [],
      buttons: target.buttons ? [...target.buttons] : undefined,
      buttonGroups: target.buttonGroups ? [...target.buttonGroups] : undefined,
    },
  );

  const nextButtons: Record<string, ButtonConfigV3> = {};
  for (const [slotId, cfg] of Object.entries(section.buttons ?? {})) {
    const targetSlot = target.buttons?.find((b) => b.id === slotId);
    if (!targetSlot) continue;
    const filtered: ButtonConfigV3 = {};
    if (cfg.style && targetSlot.supports.includes("style")) filtered.style = cfg.style;
    if (cfg.shape && targetSlot.supports.includes("shape")) filtered.shape = cfg.shape;
    if (cfg.size && targetSlot.supports.includes("size")) filtered.size = cfg.size;
    if (cfg.width && targetSlot.supports.includes("width")) filtered.width = cfg.width;
    if (cfg.color && targetSlot.supports.includes("color")) {
      filtered.color = cfg.color;
      if (cfg.color === "custom" && cfg.customColor) filtered.customColor = cfg.customColor;
    }
    if (cfg.icon && targetSlot.supports.includes("icon")) filtered.icon = { ...cfg.icon };
    if (cfg.link && targetSlot.supports.includes("link")) filtered.link = { ...cfg.link };
    const normalized = normalizeButtonConfigV3(targetSlot, filtered);
    if (normalized) nextButtons[slotId] = normalized;
  }

  const candidateSection: SectionInstanceV3 = {
    id: section.id,
    type: section.type,
    variant: target.id,
    ...(nextOptions ? { options: nextOptions } : {}),
    data: nextData,
    ...(section.style ? { style: { ...section.style } } : {}),
    ...(section.motion ? { motion: section.motion } : {}),
    ...(section.elementMotion ? { elementMotion: section.elementMotion } : {}),
    ...(section.enquiryDelivery ? { enquiryDelivery: section.enquiryDelivery } : {}),
    ...(Object.keys(nextButtons).length > 0 ? { buttons: nextButtons } : {}),
    ...(v2Carried.buttonGroups ? { buttonGroups: v2Carried.buttonGroups } : {}),
  };

  const normalized = normalizeSectionV3(candidateSection, registry);
  const validated = validateSectionV3(normalized, registry, component.role, `${section.type}/${target.id}`);
  return validated.ok ? validated.value : section;
}

// ---- Page Operations -----------------------------------------------------------

export function addPage(
  doc: WebsiteDocumentV3,
  input: { id?: string; slug: string; title: string; kind?: PageKindV3; notice?: string; chrome?: PageChromeOverrideV3; sections?: SectionInstanceV3[] },
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (doc.pages.length >= MAX_PAGES_V3) return doc;
  if (!V3_SLUG_PATTERN.test(input.slug) || doc.pages.some((p) => p.slug === input.slug)) return doc;
  if (typeof input.title !== "string" || !input.title.trim() || input.title.length > 200) return doc;
  if (input.notice !== undefined && (typeof input.notice !== "string" || input.notice.length > MAX_TEXT_LENGTH_V3)) {
    return doc;
  }
  const kind: PageKindV3 = input.kind && PAGE_KINDS_V3.includes(input.kind) ? input.kind : "standard";
  if (kind === "home") return doc; // A website already has a home page designated by homePageId.

  const usedPageIds = new Set(doc.pages.map((p) => p.id));
  if (input.id !== undefined && (!V3_ID_PATTERN.test(input.id) || usedPageIds.has(input.id))) {
    return doc;
  }
  const id = input.id ?? generateUniqueId("page", usedPageIds);

  const parsedChrome = parsePageChromeOverride(input.chrome, id);
  if (!parsedChrome.ok) return doc;

  const rawSections = input.sections ?? [];
  if (rawSections.length > MAX_SECTIONS_PER_PAGE_V3) return doc;

  const usedSectionIds = collectAllSectionIds(doc);
  const sections: SectionInstanceV3[] = [];
  for (let i = 0; i < rawSections.length; i++) {
    const parsedSection = validateSectionV3(rawSections[i], registry, "body", `page "${id}" section[${i}]`);
    if (!parsedSection.ok || usedSectionIds.has(parsedSection.value.id)) return doc;
    usedSectionIds.add(parsedSection.value.id);
    sections.push(parsedSection.value);
  }

  const page: PageDocumentV3 = {
    id,
    slug: input.slug,
    title: input.title,
    kind,
    ...(input.notice ? { notice: input.notice } : {}),
    ...(parsedChrome.value ? { chrome: parsedChrome.value } : {}),
    sections,
  };

  return { ...doc, pages: [...doc.pages, page] };
}

export function updatePage(
  doc: WebsiteDocumentV3,
  pageId: string,
  patch: { slug?: string; title?: string; notice?: string | null; chrome?: PageChromeOverrideV3 | null },
): WebsiteDocumentV3 {
  return mapPage(doc, pageId, (page) => {
    let nextSlug = page.slug;
    if (patch.slug !== undefined && patch.slug !== page.slug) {
      if (!V3_SLUG_PATTERN.test(patch.slug) || doc.pages.some((p) => p.id !== pageId && p.slug === patch.slug)) {
        return page;
      }
      nextSlug = patch.slug;
    }

    let nextTitle = page.title;
    if (patch.title !== undefined) {
      if (typeof patch.title !== "string" || !patch.title.trim() || patch.title.length > 200) return page;
      nextTitle = patch.title;
    }

    let nextNotice = page.notice;
    if (patch.notice === null) {
      nextNotice = undefined;
    } else if (patch.notice !== undefined) {
      if (typeof patch.notice !== "string" || patch.notice.length > MAX_TEXT_LENGTH_V3) return page;
      nextNotice = patch.notice === "" ? undefined : patch.notice;
    }

    let nextChrome = page.chrome;
    if (patch.chrome === null) {
      nextChrome = undefined;
    } else if (patch.chrome !== undefined) {
      const parsedChrome = parsePageChromeOverride(patch.chrome, pageId);
      if (!parsedChrome.ok) return page;
      nextChrome = parsedChrome.value;
    }

    if (
      nextSlug === page.slug &&
      nextTitle === page.title &&
      nextNotice === page.notice &&
      JSON.stringify(nextChrome) === JSON.stringify(page.chrome)
    ) {
      return page;
    }

    return {
      id: page.id,
      slug: nextSlug,
      title: nextTitle,
      kind: page.kind,
      ...(nextNotice ? { notice: nextNotice } : {}),
      ...(nextChrome ? { chrome: nextChrome } : {}),
      sections: page.sections,
    };
  });
}

export function setPageChromeOverride(
  doc: WebsiteDocumentV3,
  pageId: string,
  chrome: PageChromeOverrideV3 | null,
): WebsiteDocumentV3 {
  return updatePage(doc, pageId, { chrome });
}

export function removePage(doc: WebsiteDocumentV3, pageId: string): WebsiteDocumentV3 {
  if (doc.pages.length <= 1 || pageId === doc.homePageId) return doc;
  const exists = doc.pages.some((p) => p.id === pageId);
  if (!exists) return doc;
  return { ...doc, pages: doc.pages.filter((p) => p.id !== pageId) };
}

export function reorderPages(doc: WebsiteDocumentV3, orderedPageIds: readonly string[]): WebsiteDocumentV3 {
  if (orderedPageIds.length !== doc.pages.length) return doc;
  if (new Set(orderedPageIds).size !== orderedPageIds.length) return doc;
  const pageById = new Map(doc.pages.map((p) => [p.id, p]));
  const nextPages: PageDocumentV3[] = [];
  for (const id of orderedPageIds) {
    const p = pageById.get(id);
    if (!p) return doc;
    nextPages.push(p);
  }
  if (nextPages.every((p, idx) => p === doc.pages[idx])) return doc;
  return { ...doc, pages: nextPages };
}

export function duplicatePage(
  doc: WebsiteDocumentV3,
  pageId: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (doc.pages.length >= MAX_PAGES_V3) return doc;
  const source = doc.pages.find((p) => p.id === pageId);
  if (!source) return doc;

  const usedPageIds = new Set(doc.pages.map((p) => p.id));
  const newPageId = generateUniqueId("page", usedPageIds);
  const usedSlugs = new Set(doc.pages.map((p) => p.slug));
  const baseSlug = source.slug === "/" ? "/home" : source.slug;
  let newSlug = `${baseSlug}-copy`;
  for (let n = 2; usedSlugs.has(newSlug); n++) {
    newSlug = `${baseSlug}-copy-${n}`;
  }

  const usedSectionIds = collectAllSectionIds(doc);
  const copiedSections = source.sections.map((s) => {
    const id = generateUniqueId(s.type.replace(/[^a-z0-9]/gi, "-"), usedSectionIds);
    usedSectionIds.add(id);
    return normalizeSectionV3({ ...cloneV3(s), id }, registry);
  });

  const copySuffix = " (Copy)";
  const trimmedBase = source.title.slice(0, 200 - copySuffix.length).trimEnd();
  const duplicateTitle = `${trimmedBase || "Page"}${copySuffix}`;

  const duplicate: PageDocumentV3 = {
    id: newPageId,
    slug: newSlug,
    title: duplicateTitle,
    kind: source.kind === "home" ? "standard" : source.kind,
    ...(source.notice ? { notice: source.notice } : {}),
    ...(source.chrome ? { chrome: cloneV3(source.chrome) } : {}),
    sections: copiedSections,
  };

  const index = doc.pages.indexOf(source);
  const pages = [...doc.pages.slice(0, index + 1), duplicate, ...doc.pages.slice(index + 1)];
  return { ...doc, pages };
}

// ---- Body Section Operations ---------------------------------------------------

export function addSection(
  doc: WebsiteDocumentV3,
  pageId: string,
  type: string,
  variantId: string,
  options: { starterData?: SectionDataV3; insertAt?: number; registry?: V3ComponentRegistry } = {},
): WebsiteDocumentV3 {
  const registry = options.registry ?? defaultV3Registry;
  const component = registry.getComponent(type);
  const variant = registry.getVariant(type, variantId);
  if (!component || component.role !== "body" || !variant) return doc;

  const page = doc.pages.find((p) => p.id === pageId);
  if (!page || page.sections.length >= MAX_SECTIONS_PER_PAGE_V3) return doc;

  const usedIds = collectAllSectionIds(doc);
  const starterData = buildStarterSectionData(variant, options.starterData);
  if (isContactRowsVariant(type, variant.id) && starterData.contactRows === undefined) {
    starterData.contactRows = legacyContactRows({
      type,
      variant: variant.id,
      data: starterData,
    });
  }
  const newSection: SectionInstanceV3 = normalizeSectionV3(
    {
      id: generateUniqueId(type.replace(/[^a-z0-9]/gi, "-"), usedIds),
      type,
      variant: variant.id,
      data: starterData,
    },
    registry,
  );

  const validated = validateSectionV3(newSection, registry, "body", `${type}/${variant.id}`);
  if (!validated.ok) return doc;

  const at = options.insertAt === undefined || !Number.isFinite(options.insertAt)
    ? page.sections.length
    : Math.max(0, Math.min(Math.trunc(options.insertAt), page.sections.length));

  return mapPage(doc, pageId, (p) => ({
    ...p,
    sections: [...p.sections.slice(0, at), validated.value, ...p.sections.slice(at)],
  }));
}

export function removeSection(doc: WebsiteDocumentV3, pageId: string, sectionId: string): WebsiteDocumentV3 {
  return mapPage(doc, pageId, (page) => {
    if (!page.sections.some((s) => s.id === sectionId)) return page;
    return { ...page, sections: page.sections.filter((s) => s.id !== sectionId) };
  });
}

export function moveSection(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  direction: -1 | 1,
): WebsiteDocumentV3 {
  return mapPage(doc, pageId, (page) => {
    const i = page.sections.findIndex((s) => s.id === sectionId);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= page.sections.length) return page;
    const sections = [...page.sections];
    [sections[i], sections[j]] = [sections[j], sections[i]];
    return { ...page, sections };
  });
}

export function moveSectionToIndex(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  toIndex: number,
): WebsiteDocumentV3 {
  if (!Number.isInteger(toIndex)) return doc;
  return mapPage(doc, pageId, (page) => {
    const from = page.sections.findIndex((s) => s.id === sectionId);
    if (from < 0) return page;
    const clamped = Math.max(0, Math.min(toIndex, page.sections.length - 1));
    if (clamped === from) return page;
    const rest = page.sections.filter((s) => s.id !== sectionId);
    const sections = [...rest.slice(0, clamped), page.sections[from], ...rest.slice(clamped)];
    return { ...page, sections };
  });
}

export function duplicateSection(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  const page = doc.pages.find((p) => p.id === pageId);
  if (!page || page.sections.length >= MAX_SECTIONS_PER_PAGE_V3) return doc;
  const index = page.sections.findIndex((s) => s.id === sectionId);
  if (index < 0) return doc;

  const original = page.sections[index];
  const usedIds = collectAllSectionIds(doc);
  const copy = normalizeSectionV3(
    {
      ...cloneV3(original),
      id: generateUniqueId(original.type.replace(/[^a-z0-9]/gi, "-"), usedIds),
    },
    registry,
  );

  return mapPage(doc, pageId, (p) => ({
    ...p,
    sections: [...p.sections.slice(0, index + 1), copy, ...p.sections.slice(index + 1)],
  }));
}

export function updateSectionData(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  key: string,
  value: SectionDataValueV3 | undefined,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) => {
    const variant = registry.getVariant(section.type, section.variant);
    const field = variant?.fields.find((f) => f.key === key);
    if (!field) return section;

    if (value === undefined) {
      const canOmit = field.kind === "list" ? (field.minItems ?? 0) === 0 : field.required === false;
      if (!canOmit || !Object.prototype.hasOwnProperty.call(section.data, key)) return section;
      const { [key]: _removed, ...restData } = section.data;
      return withDepthSafeMediaEdit(section, restData);
    }

    if (field.kind === "list") {
      const parsed = parseListItemsV3(value, field, key);
      if (!parsed.ok) return section;
      if (JSON.stringify(section.data[key]) === JSON.stringify(parsed.value)) return section;
      return withDepthSafeMediaEdit(section, { ...section.data, [key]: parsed.value });
    }

    const parsed = parseScalarFieldValueV3(value, field, key);
    if (!parsed.ok) return section;
    if (JSON.stringify(section.data[key]) === JSON.stringify(parsed.value)) return section;
    return withDepthSafeMediaEdit(section, { ...section.data, [key]: parsed.value });
  });
}

function applySectionOption(
  section: SectionInstanceV3,
  key: string,
  value: string | number | boolean,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const variant = registry.getVariant(section.type, section.variant);
  const def = variant?.options?.find((o) => o.key === key);
  if (!variant || !def) return section;

  if (def.kind === "select" && (typeof value !== "string" || !def.choices.some((c) => c.value === value))) return section;
  if (def.kind === "boolean" && typeof value !== "boolean") return section;
  if (def.kind === "number" && (typeof value !== "number" || !Number.isFinite(value) || value < def.min || value > def.max)) {
    return section;
  }

  const merged: SectionOptionsV3 = { ...(section.options ?? {}), [key]: value };
  const nextOptions = normalizeSectionOptions(variant, merged);
  if (JSON.stringify(nextOptions) === JSON.stringify(section.options)) return section;

  const { options: _prev, ...rest } = section;
  return { ...rest, ...(nextOptions ? { options: nextOptions } : {}) };
}

function applySectionStyle(section: SectionInstanceV3, stylePatch: SectionStyle): SectionInstanceV3 {
  const merged: Record<string, unknown> = { ...(section.style ?? {}), ...stylePatch };
  if (merged.tone === undefined) delete merged.tone;
  if (merged.spacing === undefined) delete merged.spacing;
  const parsed = parseSectionStyle(Object.keys(merged).length > 0 ? merged : undefined);
  if (!parsed.ok) return section;
  if (JSON.stringify(parsed.style) === JSON.stringify(section.style)) return section;
  const { style: _prev, ...rest } = section;
  return { ...rest, ...(parsed.style ? { style: parsed.style } : {}) };
}

function applyButtonConfig(
  section: SectionInstanceV3,
  slotId: string,
  config: ButtonConfigV3 | null,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const variant = registry.getVariant(section.type, section.variant);
  const slot = variant?.buttons?.find((b) => b.id === slotId);
  if (!variant || !slot) return section;

  const nextButtons: Record<string, ButtonConfigV3> = { ...(section.buttons ?? {}) };
  if (config === null) {
    delete nextButtons[slotId];
  } else {
    const parsed = parseButtonConfigV3(config, slot);
    if (!parsed.ok) return section;
    const normalized = normalizeButtonConfigV3(slot, parsed.value);
    if (normalized) nextButtons[slotId] = normalized;
    else delete nextButtons[slotId];
  }

  if (JSON.stringify(nextButtons) === JSON.stringify(section.buttons ?? {})) return section;
  const { buttons: _prev, ...rest } = section;
  return { ...rest, ...(Object.keys(nextButtons).length > 0 ? { buttons: nextButtons } : {}) };
}

function applyButtonGroupConfig(
  section: SectionInstanceV3,
  groupId: string,
  config: ButtonGroupConfig | null,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const variant = registry.getVariant(section.type, section.variant);
  const group = variant?.buttonGroups?.find((g) => g.id === groupId);
  if (!variant || !group) return section;

  const nextGroups: Record<string, ButtonGroupConfig> = { ...(section.buttonGroups ?? {}) };
  if (config === null) {
    delete nextGroups[groupId];
  } else {
    const parsed = parseButtonGroups(
      { [groupId]: config },
      {
        id: variant.id,
        label: variant.label,
        props: [],
        buttons: variant.buttons ? [...variant.buttons] : undefined,
        buttonGroups: variant.buttonGroups ? [...variant.buttonGroups] : undefined,
      },
    );
    if (!parsed.ok) return section;
    const normalized = parsed.value?.[groupId];
    if (normalized) nextGroups[groupId] = normalized;
    else delete nextGroups[groupId];
  }

  if (JSON.stringify(nextGroups) === JSON.stringify(section.buttonGroups ?? {})) return section;
  const { buttonGroups: _prev, ...rest } = section;
  return { ...rest, ...(Object.keys(nextGroups).length > 0 ? { buttonGroups: nextGroups } : {}) };
}

export function setSectionOption(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  key: string,
  value: string | number | boolean,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) => applySectionOption(section, key, value, registry));
}

export function setSectionMotion(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  preset: SectionMotionOverrideV3 | undefined,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) => {
    const curated = Boolean(normalizeElementMotionV3(section.elementMotion, section.type, section.variant));
    const motion = normalizeSectionMotionV3(preset, section.type, section.variant, curated);
    if (section.motion === motion) return section;
    const { motion: _previous, ...rest } = section;
    return motion ? { ...rest, motion } : rest;
  });
}

export function setEnquiryDelivery(
  doc: WebsiteDocumentV3, pageId: string, sectionId: string, value: EnquiryDelivery,
): WebsiteDocumentV3 {
  const parsed = parseEnquiryDelivery(value);
  if (!parsed.ok) return doc;
  return mapPageSection(doc,pageId,sectionId,section=>{
    if(!supportsEnquiryDelivery(section.type,section.variant)||
       JSON.stringify(section.enquiryDelivery)===JSON.stringify(parsed.value))return section;
    const next={...section};
    if(parsed.value)next.enquiryDelivery=parsed.value;else delete next.enquiryDelivery;
    return next;
  });
}

export function setWebsiteMotion(doc: WebsiteDocumentV3, enabled: boolean): WebsiteDocumentV3 {
  if (enabled) {
    if (doc.motion === undefined) return doc;
    const { motion: _previous, ...rest } = doc;
    return rest;
  }
  return doc.motion === "off" ? doc : { ...doc, motion: "off" };
}

export function setSectionStyle(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  stylePatch: SectionStyle,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) => applySectionStyle(section, stylePatch));
}

export function setButtonConfig(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  slotId: string,
  config: ButtonConfigV3 | null,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) => applyButtonConfig(section, slotId, config, registry));
}

export function setButtonGroupConfig(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  groupId: string,
  config: ButtonGroupConfig | null,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) => applyButtonGroupConfig(section, groupId, config, registry));
}

export function changeVariant(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  nextVariantId: string,
  options: { starterData?: SectionDataV3; registry?: V3ComponentRegistry } = {},
): WebsiteDocumentV3 {
  const registry = options.registry ?? defaultV3Registry;
  return mapPageSection(doc, pageId, sectionId, (section) =>
    swapSectionVariant(section, nextVariantId, options.starterData, registry),
  );
}

// ---- Repeatable List Item Operations -------------------------------------------

function resolveListField(
  section: SectionInstanceV3,
  fieldKey: string,
  registry: V3ComponentRegistry,
): ListFieldDefV3 | undefined {
  const variant = registry.getVariant(section.type, section.variant);
  const field = variant?.fields.find((f) => f.key === fieldKey);
  return field?.kind === "list" ? field : undefined;
}

function applyAddListItem(
  section: SectionInstanceV3,
  fieldKey: string,
  itemInput: Omit<ListItemV3, "id"> & { id?: string },
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const field = resolveListField(section, fieldKey, registry);
  if (!field) return section;

  const current = Array.isArray(section.data[fieldKey]) ? (section.data[fieldKey] as ListItemV3[]) : [];
  const max = Math.min(field.maxItems ?? MAX_LIST_ITEMS_CAP_V3, MAX_LIST_ITEMS_CAP_V3);
  if (current.length >= max) return section;

  const usedIds = new Set(current.map((i) => i.id));
  const id = itemInput.id && V3_ID_PATTERN.test(itemInput.id) && !usedIds.has(itemInput.id)
    ? itemInput.id
    : generateUniqueId("item", usedIds);

  const candidateList = [...current, { ...itemInput, id }];
  const parsed = parseListItemsV3(candidateList, field, fieldKey);
  if (!parsed.ok) return section;

  return { ...section, data: { ...section.data, [fieldKey]: parsed.value } };
}

function applyUpdateListItem(
  section: SectionInstanceV3,
  fieldKey: string,
  itemId: string,
  patch: Partial<Record<string, ScalarFieldValueV3 | undefined>>,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const field = resolveListField(section, fieldKey, registry);
  if (!field) return section;

  const current = Array.isArray(section.data[fieldKey]) ? (section.data[fieldKey] as ListItemV3[]) : [];
  const index = current.findIndex((i) => i.id === itemId);
  if (index < 0) return section;

  const updatedItem: Record<string, unknown> = { ...current[index], id: itemId };
  for (const [k, v] of Object.entries(patch)) {
    if (k === "id") continue;
    if (v === undefined) {
      const sub = field.itemFields.find((f) => f.key === k);
      if (!sub || sub.required !== false) return section;
      delete updatedItem[k];
    } else {
      updatedItem[k] = v;
    }
  }
  const nextList = current.map((it, idx) => (idx === index ? updatedItem : it));
  const parsed = parseListItemsV3(nextList, field, fieldKey);
  if (!parsed.ok) return section;

  if (JSON.stringify(parsed.value) === JSON.stringify(current)) return section;
  return { ...section, data: { ...section.data, [fieldKey]: parsed.value } };
}

function applyRemoveListItem(
  section: SectionInstanceV3,
  fieldKey: string,
  itemId: string,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const field = resolveListField(section, fieldKey, registry);
  if (!field) return section;

  const current = Array.isArray(section.data[fieldKey]) ? (section.data[fieldKey] as ListItemV3[]) : [];
  const min = field.minItems ?? 0;
  if (current.length <= min || !current.some((i) => i.id === itemId)) return section;

  const nextList = current.filter((i) => i.id !== itemId);
  return { ...section, data: { ...section.data, [fieldKey]: nextList } };
}

function applyReorderListItems(
  section: SectionInstanceV3,
  fieldKey: string,
  orderedItemIds: readonly string[],
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const field = resolveListField(section, fieldKey, registry);
  if (!field) return section;

  const current = Array.isArray(section.data[fieldKey]) ? (section.data[fieldKey] as ListItemV3[]) : [];
  if (orderedItemIds.length !== current.length || new Set(orderedItemIds).size !== current.length) return section;

  const byId = new Map(current.map((i) => [i.id, i]));
  const reordered: ListItemV3[] = [];
  for (const id of orderedItemIds) {
    const item = byId.get(id);
    if (!item) return section;
    reordered.push(item);
  }
  if (reordered.every((item, idx) => item === current[idx])) return section;
  return { ...section, data: { ...section.data, [fieldKey]: reordered } };
}

function applyMoveListItem(
  section: SectionInstanceV3,
  fieldKey: string,
  itemId: string,
  direction: -1 | 1,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const list = section.data[fieldKey];
  if (!Array.isArray(list)) return section;
  const from = list.findIndex((i) => i.id === itemId);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= list.length) return section;
  const ids = list.map((i) => i.id);
  [ids[from], ids[to]] = [ids[to], ids[from]];
  return applyReorderListItems(section, fieldKey, ids, registry);
}

export function addListItem(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  itemInput: Omit<ListItemV3, "id"> & { id?: string },
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) =>
    applyAddListItem(section, fieldKey, itemInput, registry),
  );
}

export function updateListItem(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  itemId: string,
  patch: Partial<Record<string, ScalarFieldValueV3 | undefined>>,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) =>
    applyUpdateListItem(section, fieldKey, itemId, patch, registry),
  );
}

// Rename a rendered group without changing item IDs, order, or the stored list shape.
export function renameMenuCategory(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  anchorItemId: string,
  previousTitle: string,
  nextTitle: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  const title = nextTitle.trim();
  if (!title || title === previousTitle || /[\r\n]/.test(nextTitle)) return doc;
  return mapPageSection(doc, pageId, sectionId, (section) => {
    if (section.type !== "industry.menu" || section.variant !== "categories") return section;
    const field = resolveListField(section, "items", registry);
    const items = section.data.items;
    if (!field || !Array.isArray(items)) return section;
    const anchor = items.find((item) => item.id === anchorItemId);
    if (!anchor || menuCategoryTitle(anchor.category) !== previousTitle) return section;
    // Keep renaming distinct from merging groups or moving one dish.
    if (items.some((item) => menuCategoryTitle(item.category) === title)) return section;
    const candidate = items.map((item) =>
      menuCategoryTitle(item.category) === previousTitle ? { ...item, category: title } : item,
    );
    const parsed = parseListItemsV3(candidate, field, "items");
    return parsed.ok ? { ...section, data: { ...section.data, items: parsed.value } } : section;
  });
}

export function removeListItem(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  itemId: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) =>
    applyRemoveListItem(section, fieldKey, itemId, registry),
  );
}

export function reorderListItems(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  orderedItemIds: readonly string[],
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) =>
    applyReorderListItems(section, fieldKey, orderedItemIds, registry),
  );
}

export function moveListItem(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  itemId: string,
  direction: -1 | 1,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapPageSection(doc, pageId, sectionId, (section) =>
    applyMoveListItem(section, fieldKey, itemId, direction, registry),
  );
}

// ---- Global Chrome, Navigation, Brand & Design Operations ----------------------

function mapChromeSection(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  fn: (section: SectionInstanceV3) => SectionInstanceV3,
): WebsiteDocumentV3 {
  const current = doc.chrome[role];
  const next = fn(current);
  if (next === current) return doc;
  return { ...doc, chrome: { ...doc.chrome, [role]: next } };
}

function updateChromeSectionData(
  section: SectionInstanceV3,
  key: string,
  value: SectionDataValueV3 | undefined,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const variant = registry.getVariant(section.type, section.variant);
  const field = variant?.fields.find((f) => f.key === key);
  if (!field) return section;

  if (value === undefined) {
    const canOmit = field.kind === "list" ? (field.minItems ?? 0) === 0 : field.required === false;
    if (!canOmit || !Object.prototype.hasOwnProperty.call(section.data, key)) return section;
    const { [key]: _removed, ...restData } = section.data;
    return { ...section, data: restData };
  }

  if (field.kind === "list") {
    const parsed = parseListItemsV3(value, field, key);
    if (!parsed.ok || JSON.stringify(section.data[key]) === JSON.stringify(parsed.value)) return section;
    return { ...section, data: { ...section.data, [key]: parsed.value } };
  }

  const parsed = parseScalarFieldValueV3(value, field, key);
  if (!parsed.ok || JSON.stringify(section.data[key]) === JSON.stringify(parsed.value)) return section;
  return { ...section, data: { ...section.data, [key]: parsed.value } };
}

export function updateChromeHeaderData(
  doc: WebsiteDocumentV3,
  key: string,
  value: SectionDataValueV3 | undefined,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, "header", (s) => updateChromeSectionData(s, key, value, registry));
}

export function updateChromeFooterData(
  doc: WebsiteDocumentV3,
  key: string,
  value: SectionDataValueV3 | undefined,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, "footer", (s) => updateChromeSectionData(s, key, value, registry));
}

export function changeChromeHeaderVariant(
  doc: WebsiteDocumentV3,
  nextVariantId: string,
  options: { starterData?: SectionDataV3; registry?: V3ComponentRegistry } = {},
): WebsiteDocumentV3 {
  const registry = options.registry ?? defaultV3Registry;
  return mapChromeSection(doc, "header", (s) => swapSectionVariant(s, nextVariantId, options.starterData, registry));
}

export function changeChromeFooterVariant(
  doc: WebsiteDocumentV3,
  nextVariantId: string,
  options: { starterData?: SectionDataV3; registry?: V3ComponentRegistry } = {},
): WebsiteDocumentV3 {
  const registry = options.registry ?? defaultV3Registry;
  return mapChromeSection(doc, "footer", (s) => swapSectionVariant(s, nextVariantId, options.starterData, registry));
}

export function setChromeSectionOption(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  key: string,
  value: string | number | boolean,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applySectionOption(s, key, value, registry));
}

export function setChromeSectionStyle(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  stylePatch: SectionStyle,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applySectionStyle(s, stylePatch));
}

export function setChromeButtonConfig(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  slotId: string,
  config: ButtonConfigV3 | null,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applyButtonConfig(s, slotId, config, registry));
}

export function setChromeButtonGroupConfig(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  groupId: string,
  config: ButtonGroupConfig | null,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applyButtonGroupConfig(s, groupId, config, registry));
}

export function addChromeListItem(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  fieldKey: string,
  itemInput: Omit<ListItemV3, "id"> & { id?: string },
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applyAddListItem(s, fieldKey, itemInput, registry));
}

export function updateChromeListItem(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  fieldKey: string,
  itemId: string,
  patch: Partial<Record<string, ScalarFieldValueV3 | undefined>>,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applyUpdateListItem(s, fieldKey, itemId, patch, registry));
}

export function removeChromeListItem(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  fieldKey: string,
  itemId: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applyRemoveListItem(s, fieldKey, itemId, registry));
}

export function reorderChromeListItems(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  fieldKey: string,
  orderedItemIds: readonly string[],
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applyReorderListItems(s, fieldKey, orderedItemIds, registry));
}

export function moveChromeListItem(
  doc: WebsiteDocumentV3,
  role: "header" | "footer",
  fieldKey: string,
  itemId: string,
  direction: -1 | 1,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  return mapChromeSection(doc, role, (s) => applyMoveListItem(s, fieldKey, itemId, direction, registry));
}

export function findNavItem(items: readonly NavItemV3[], navItemId: string): NavItemV3 | undefined {
  for (const item of items) {
    if (item.id === navItemId) return item;
    if (item.children) {
      const child = item.children.find((c) => c.id === navItemId);
      if (child) return child;
    }
  }
  return undefined;
}

export function setNavigation(doc: WebsiteDocumentV3, navigation: readonly NavItemV3[]): WebsiteDocumentV3 {
  const parsed = parseNavItemList(navigation, new Set<string>(), 0);
  if (!parsed.ok) return doc;
  const normalized = normalizeNavItems(parsed.value);
  if (JSON.stringify(normalized) === JSON.stringify(doc.chrome.navigation)) return doc;
  return { ...doc, chrome: { ...doc.chrome, navigation: normalized } };
}

export function addNavItem(
  doc: WebsiteDocumentV3,
  input: Omit<NavItemV3, "id"> & { id?: string },
): WebsiteDocumentV3 {
  if (typeof input.label !== "string" || !input.label.trim()) return doc;
  const usedIds = collectAllNavIds(doc.chrome.navigation);
  if (input.id !== undefined && !V3_ID_PATTERN.test(input.id)) return doc;
  const id = input.id && !usedIds.has(input.id) ? input.id : generateUniqueId("nav", usedIds);
  const nextItem: NavItemV3 = {
    id,
    label: input.label,
    target: cloneV3(input.target),
    ...(input.children?.length ? { children: cloneV3(input.children) } : {}),
  };
  return setNavigation(doc, [...doc.chrome.navigation, nextItem]);
}

export function addNavChildItem(
  doc: WebsiteDocumentV3,
  parentId: string,
  input: Omit<NavItemV3, "id" | "children"> & { id?: string },
): WebsiteDocumentV3 {
  if (typeof input.label !== "string" || !input.label.trim()) return doc;
  const parent = doc.chrome.navigation.find((item) => item.id === parentId);
  if (!parent) return doc;
  const existingChildren = parent.children ?? [];
  if (existingChildren.length >= MAX_NAV_CHILDREN_V3) return doc;
  const usedIds = collectAllNavIds(doc.chrome.navigation);
  if (input.id !== undefined && !V3_ID_PATTERN.test(input.id)) return doc;
  const id = input.id && !usedIds.has(input.id) ? input.id : generateUniqueId("nav", usedIds);
  const child: NavItemV3 = {
    id,
    label: input.label,
    target: cloneV3(input.target),
  };
  return updateNavItem(doc, parentId, { children: [...existingChildren, child] });
}

export function updateNavItem(
  doc: WebsiteDocumentV3,
  navItemId: string,
  patch: Partial<Pick<NavItemV3, "label" | "target" | "children">>,
): WebsiteDocumentV3 {
  let found = false;
  const mapList = (items: readonly NavItemV3[]): NavItemV3[] =>
    items.map((item) => {
      if (item.id === navItemId) {
        found = true;
        return {
          ...item,
          ...(patch.label !== undefined ? { label: patch.label } : {}),
          ...(patch.target !== undefined ? { target: cloneV3(patch.target) } : {}),
          ...(patch.children !== undefined ? { children: cloneV3(patch.children) } : {}),
        };
      }
      if (item.children) {
        return { ...item, children: mapList(item.children) };
      }
      return item;
    });

  const next = mapList(doc.chrome.navigation);
  return found ? setNavigation(doc, next) : doc;
}

export function removeNavItem(doc: WebsiteDocumentV3, navItemId: string): WebsiteDocumentV3 {
  const filterList = (items: readonly NavItemV3[]): NavItemV3[] =>
    items
      .filter((item) => item.id !== navItemId)
      .map((item) => (item.children ? { ...item, children: filterList(item.children) } : item));

  const next = filterList(doc.chrome.navigation);
  if (JSON.stringify(next) === JSON.stringify(doc.chrome.navigation)) return doc;
  return setNavigation(doc, next);
}

export function removeNavChildItem(
  doc: WebsiteDocumentV3,
  parentId: string,
  childId: string,
): WebsiteDocumentV3 {
  const parent = doc.chrome.navigation.find((item) => item.id === parentId);
  if (!parent?.children?.some((c) => c.id === childId)) return doc;
  const nextChildren = parent.children.filter((c) => c.id !== childId);
  return updateNavItem(doc, parentId, { children: nextChildren });
}

export function reorderNavItems(doc: WebsiteDocumentV3, orderedIds: readonly string[]): WebsiteDocumentV3 {
  const current = doc.chrome.navigation;
  if (orderedIds.length !== current.length || new Set(orderedIds).size !== current.length) return doc;
  const byId = new Map(current.map((item) => [item.id, item]));
  const reordered: NavItemV3[] = [];
  for (const id of orderedIds) {
    const item = byId.get(id);
    if (!item) return doc;
    reordered.push(item);
  }
  return setNavigation(doc, reordered);
}

export function moveNavItem(
  doc: WebsiteDocumentV3,
  navItemId: string,
  direction: -1 | 1,
): WebsiteDocumentV3 {
  const current = doc.chrome.navigation;
  const idx = current.findIndex((item) => item.id === navItemId);
  if (idx === -1) return doc;
  const nextIdx = idx + direction;
  if (nextIdx < 0 || nextIdx >= current.length) return doc;
  const reordered = [...current];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(nextIdx, 0, moved);
  return setNavigation(doc, reordered);
}

export function reorderNavChildItems(
  doc: WebsiteDocumentV3,
  parentId: string,
  orderedChildIds: readonly string[],
): WebsiteDocumentV3 {
  const parent = doc.chrome.navigation.find((item) => item.id === parentId);
  const current = parent?.children;
  if (!current || orderedChildIds.length !== current.length || new Set(orderedChildIds).size !== current.length) {
    return doc;
  }
  const byId = new Map(current.map((c) => [c.id, c]));
  const reordered: NavItemV3[] = [];
  for (const id of orderedChildIds) {
    const child = byId.get(id);
    if (!child) return doc;
    reordered.push(child);
  }
  return updateNavItem(doc, parentId, { children: reordered });
}

export function moveNavChildItem(
  doc: WebsiteDocumentV3,
  parentId: string,
  childId: string,
  direction: -1 | 1,
): WebsiteDocumentV3 {
  const parent = doc.chrome.navigation.find((item) => item.id === parentId);
  const current = parent?.children;
  if (!current) return doc;
  const idx = current.findIndex((c) => c.id === childId);
  if (idx === -1) return doc;
  const nextIdx = idx + direction;
  if (nextIdx < 0 || nextIdx >= current.length) return doc;
  const reordered = [...current];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(nextIdx, 0, moved);
  return updateNavItem(doc, parentId, { children: reordered });
}

export function setMobileActionBar(
  doc: WebsiteDocumentV3,
  bar: MobileActionBarConfigV3 | null,
): WebsiteDocumentV3 {
  let next: MobileActionBarConfigV3 | undefined;
  if (bar !== null) {
    const parsed = parseMobileActionBarV3(bar);
    if (!parsed.ok) return doc;
    next = parsed.value;
  }
  if (JSON.stringify(next) === JSON.stringify(doc.chrome.mobileActionBar)) return doc;
  const { mobileActionBar: _prev, ...restChrome } = doc.chrome;
  return {
    ...doc,
    chrome: {
      ...restChrome,
      ...(next ? { mobileActionBar: next } : {}),
    },
  };
}

export function updateBrand(doc: WebsiteDocumentV3, patch: Partial<BrandV3>): WebsiteDocumentV3 {
  const candidate: Record<string, unknown> = { ...doc.brand, ...patch };
  for (const [k, v] of Object.entries(candidate)) {
    if (v === undefined) delete candidate[k];
  }
  const parsed = parseBrandV3(candidate);
  if (!parsed.ok) return doc;
  if (JSON.stringify(parsed.value) === JSON.stringify(doc.brand)) return doc;
  let updatedDoc: WebsiteDocumentV3 = { ...doc, brand: parsed.value };
  if (parsed.value.phone !== doc.brand.phone) {
    updatedDoc = syncMatchingPhoneLinks(updatedDoc, doc.brand.phone, parsed.value.phone);
  }
  if (parsed.value.email !== doc.brand.email) {
    updatedDoc = syncMatchingEmailLinks(updatedDoc, doc.brand.email, parsed.value.email);
  }
  return updatedDoc;
}

export function updateDesign(doc: WebsiteDocumentV3, patch: Partial<DesignConfigV3>): WebsiteDocumentV3 {
  const candidate: Record<string, unknown> = { ...doc.design, ...patch };
  // Legacy design controls/variant workbenches may change the base font without
  // supplying an explicit typography patch. Keep valid roles, discard stale weights.
  if (doc.design.typography && !Object.hasOwn(patch, "typography") &&
      (Object.hasOwn(patch, "fontPairingId") || Object.hasOwn(patch, "headingFont"))) {
    candidate.typography = reconcileV3Typography({ ...doc.design, ...patch }, {});
  }
  for (const [k, v] of Object.entries(candidate)) {
    if (v === undefined) delete candidate[k];
  }
  const parsed = parseDesignV3(candidate);
  if (!parsed.ok) return doc;
  if (JSON.stringify(parsed.value) === JSON.stringify(doc.design)) return doc;
  return { ...doc, design: cloneV3(parsed.value) };
}
