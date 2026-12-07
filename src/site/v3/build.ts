// Universal schema-driven Build Mode helpers for WebsiteDocumentV3.
// Pure TypeScript (zero React, zero DOM, zero Subframe dependencies).
// Discovers addable body components from V3ComponentRegistry + V3RendererRegistry,
// builds safe starter data for any variant (including newly registered components without presets),
// and summarizes active page sections (including global Header & Footer) for navigation.

import { resolveEffectivePageChrome } from "./blueprint";
import { cloneV3 } from "./normalize";
import { MAX_SECTIONS_PER_PAGE_V3 } from "./types";
import type { V3ComponentRegistry } from "./registry";
import { defaultV3Registry } from "./starterSchemas";
import { discoverStudioCatalog, type StudioRendererLookup } from "./studio/studioModel";
import { getStudioStarterPreset } from "./studio/sampleData";
import { interpolateBrandTokens } from "./theme";
import type {
  ComponentRoleV3,
  FieldDefV3,
  LinkTargetV3,
  ListItemV3,
  SectionDataV3,
  SectionInstanceV3,
  WebsiteDocumentV3,
} from "./types";

export type PrimaryButtonRoleV3 = "primary" | "accent" | "neutral";

export interface AddableVariantItemV3 {
  variantId: string;
  label: string;
  description: string;
}

export interface AddableComponentGroupV3 {
  type: string;
  label: string;
  variants: AddableVariantItemV3[];
}

export interface V3BuildSectionSummary {
  id: string;
  type: string;
  role: ComponentRoleV3;
  variantId: string;
  componentLabel: string;
  variantLabel: string;
  snippet: string;
  bodyIndex: number;
  isGlobal: boolean;
  hiddenOnPage: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canDuplicate: boolean;
  canRemove: boolean;
}

/**
 * Discover all registered & renderable body sections available to add in Build Mode.
 * Any newly registered body component paired with a registered renderer is surfaced
 * automatically without touching editor code.
 */
export function discoverBuildAddableSections(
  schemaRegistry: V3ComponentRegistry,
  rendererLookup: StudioRendererLookup,
): AddableComponentGroupV3[] {
  const catalog = discoverStudioCatalog(schemaRegistry, rendererLookup);
  const groups: AddableComponentGroupV3[] = [];

  for (const comp of catalog.components) {
    if (comp.role !== "body") continue;
    const renderableVariants = comp.variants
      .filter((v) => v.isRendered && !v.variant.deprecated)
      .map((v) => ({
        variantId: v.variant.id,
        label: v.variant.label,
        description: v.variant.description,
      }));
    if (renderableVariants.length === 0) continue;

    groups.push({
      type: comp.type,
      label: comp.label,
      variants: renderableVariants,
    });
  }

  return groups;
}

function remapLinkTargetForDocument(
  link: LinkTargetV3,
  doc?: WebsiteDocumentV3,
): LinkTargetV3 {
  if (!doc) return cloneV3(link);

  if (link.type === "page") {
    const exists = doc.pages.some((p) => p.id === link.value);
    return { type: "page", value: exists ? link.value : doc.homePageId };
  }

  if (link.type === "section") {
    const targetPage = doc.pages.find((p) => p.id === link.pageId) ?? doc.pages[0];
    const hasSection = targetPage?.sections.some((s) => s.id === link.value);
    if (hasSection && targetPage) {
      return { type: "section", value: link.value, pageId: targetPage.id };
    }
    const fallbackPage = doc.pages.find((p) => p.id === doc.homePageId) ?? doc.pages[0];
    const fallbackSec = fallbackPage?.sections[0];
    if (fallbackPage && fallbackSec) {
      return { type: "section", value: fallbackSec.id, pageId: fallbackPage.id };
    }
    return { type: "page", value: doc.homePageId };
  }

  if (link.type === "phone" && doc.brand.phone.trim()) {
    return { type: "phone", value: doc.brand.phone };
  }
  if (link.type === "email" && doc.brand.email.trim()) {
    return { type: "email", value: doc.brand.email };
  }

  return cloneV3(link);
}

function isLinkTarget(val: unknown): val is LinkTargetV3 {
  return (
    Boolean(val) &&
    typeof val === "object" &&
    !Array.isArray(val) &&
    typeof (val as { type?: unknown }).type === "string" &&
    typeof (val as { value?: unknown }).value === "string"
  );
}

function sanitizeStarterDataForDocument(
  data: SectionDataV3,
  fields: readonly FieldDefV3[],
  doc?: WebsiteDocumentV3,
): SectionDataV3 {
  const out: SectionDataV3 = cloneV3(data);
  if (!doc) return out;

  for (const field of fields) {
    if (field.kind === "link") {
      const val = out[field.key];
      if (isLinkTarget(val)) {
        out[field.key] = remapLinkTargetForDocument(val, doc);
      }
      continue;
    }

    if (field.kind === "list") {
      const listVal = out[field.key];
      if (!Array.isArray(listVal)) continue;
      const linkSubKeys = field.itemFields.filter((f) => f.kind === "link").map((f) => f.key);
      if (linkSubKeys.length === 0) continue;

      out[field.key] = (listVal as ListItemV3[]).map((item) => {
        const nextItem: ListItemV3 = { ...item };
        for (const subKey of linkSubKeys) {
          const subVal = nextItem[subKey];
          if (isLinkTarget(subVal)) {
            nextItem[subKey] = remapLinkTargetForDocument(subVal, doc);
          }
        }
        return nextItem;
      });
    }
  }

  return out;
}

/**
 * Produce starter SectionDataV3 for adding a section or switching variants.
 * Reuses curated studio samples when registered, and deterministically builds valid
 * schema-derived defaults for any newly registered section/variant without a preset.
 */
export function buildStarterDataForVariant(
  type: string,
  variantId: string,
  schemaRegistry: V3ComponentRegistry = defaultV3Registry,
  targetDoc?: WebsiteDocumentV3,
): SectionDataV3 {
  const variant = schemaRegistry.getVariant(type, variantId);
  if (!variant) return {};
  const preset = getStudioStarterPreset(type, variant);
  return sanitizeStarterDataForDocument(preset.data, variant.fields, targetDoc);
}

function extractSectionSnippet(
  section: SectionInstanceV3,
  doc: WebsiteDocumentV3,
  schemaRegistry: V3ComponentRegistry,
): string {
  const variant = schemaRegistry.getVariant(section.type, section.variant);
  const candidateKeys = variant
    ? variant.fields
        .filter((f) => f.kind === "text" || f.kind === "multiline")
        .map((f) => f.key)
    : Object.keys(section.data);

  for (const key of candidateKeys) {
    const raw = section.data[key];
    if (typeof raw === "string" && raw.trim()) {
      const resolved = interpolateBrandTokens(raw.trim(), doc.brand);
      if (resolved) return resolved;
    }
  }
  return "";
}

/**
 * Ordered sections for the Build Mode page navigator:
 * Global Header -> ordered Body sections of pageId -> Global Footer.
 */
export function listV3BuildSections(
  doc: WebsiteDocumentV3,
  pageId: string,
  schemaRegistry: V3ComponentRegistry = defaultV3Registry,
): V3BuildSectionSummary[] {
  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages.find((p) => p.id === doc.homePageId) ?? doc.pages[0];
  if (!page) return [];

  const chrome = resolveEffectivePageChrome(doc, page.id);
  const atSectionCap = page.sections.length >= MAX_SECTIONS_PER_PAGE_V3;
  const summaries: V3BuildSectionSummary[] = [];

  const pushSummary = (
    section: SectionInstanceV3,
    role: ComponentRoleV3,
    bodyIndex: number,
    totalBody: number,
  ) => {
    const comp = schemaRegistry.getComponent(section.type);
    const variant = schemaRegistry.getVariant(section.type, section.variant);
    const isGlobal = role !== "body";

    summaries.push({
      id: section.id,
      type: section.type,
      role,
      variantId: section.variant,
      componentLabel: comp?.label ?? (role === "header" ? "Header" : role === "footer" ? "Footer" : "Section"),
      variantLabel: variant?.label ?? section.variant,
      snippet: extractSectionSnippet(section, doc, schemaRegistry),
      bodyIndex,
      isGlobal,
      hiddenOnPage:
        (role === "header" && chrome.header === "hidden") ||
        (role === "footer" && chrome.footer === "hidden"),
      canMoveUp: !isGlobal && bodyIndex > 0,
      canMoveDown: !isGlobal && bodyIndex >= 0 && bodyIndex < totalBody - 1,
      canDuplicate: !isGlobal && !atSectionCap,
      canRemove: !isGlobal,
    });
  };

  pushSummary(doc.chrome.header, "header", -1, page.sections.length);
  for (let i = 0; i < page.sections.length; i++) {
    pushSummary(page.sections[i], "body", i, page.sections.length);
  }
  pushSummary(doc.chrome.footer, "footer", -1, page.sections.length);

  return summaries;
}

export function findV3SectionById(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string | null,
): { section: SectionInstanceV3; role: ComponentRoleV3 } | null {
  if (!sectionId) return null;
  if (doc.chrome.header.id === sectionId) {
    return { section: doc.chrome.header, role: "header" };
  }
  if (doc.chrome.footer.id === sectionId) {
    return { section: doc.chrome.footer, role: "footer" };
  }
  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  const body = page?.sections.find((s) => s.id === sectionId);
  return body ? { section: body, role: "body" } : null;
}

export function selectAfterV3SectionRemoval(
  beforeDoc: WebsiteDocumentV3,
  afterDoc: WebsiteDocumentV3,
  pageId: string,
  removedId: string,
): string | null {
  const beforePage = beforeDoc.pages.find((p) => p.id === pageId);
  const afterPage = afterDoc.pages.find((p) => p.id === pageId);
  if (!beforePage || !afterPage || afterPage.sections.length === 0) return null;
  const oldIndex = beforePage.sections.findIndex((s) => s.id === removedId);
  if (oldIndex < 0) return afterPage.sections[0]?.id ?? null;
  return afterPage.sections[Math.min(oldIndex, afterPage.sections.length - 1)]?.id ?? null;
}

function inspectV3SectionButtonRole(
  section: SectionInstanceV3,
  preferredSlotIds: readonly string[] | null,
  registry: V3ComponentRegistry,
  opts: { allowContrast?: boolean; forceOnInverse?: boolean } = {},
): PrimaryButtonRoleV3 | null {
  if (!opts.allowContrast && section.style?.tone === "contrast") return null;
  const variant = registry.getVariant(section.type, section.variant);
  if (!variant?.buttons?.length) return null;

  const candidateIds = preferredSlotIds
    ? [
        ...preferredSlotIds,
        ...variant.buttons.map((b) => b.id).filter((id) => !preferredSlotIds.includes(id)),
      ]
    : variant.buttons.map((b) => b.id);

  for (const slotId of candidateIds) {
    const slot = variant.buttons.find((b) => b.id === slotId);
    if (!slot) continue;
    if (section.type === "core.hero" && slot.id === "primary" && section.options?.showPrimaryAction === false) {
      continue;
    }

    const rawLabel = section.data[slot.labelKey];
    if (typeof rawLabel !== "string" || !rawLabel.trim()) continue;

    const cfg = section.buttons?.[slot.id];
    const effectiveStyle = cfg?.style ?? slot.defaults.style;
    if (effectiveStyle !== "solid") continue;

    if (cfg?.color === "custom") continue;

    const isInverse = Boolean(opts.forceOnInverse || slot.onInverse);
    if (isInverse && cfg?.color !== "accent") continue;

    if (cfg?.color === "accent") return "accent";
    if (cfg?.color === "neutral") return "neutral";
    return "primary";
  }

  return null;
}

/**
 * Determine which theme color token ("primary", "accent", or "neutral") the website's
 * primary CTA buttons actually render with, so Theme cards preview the real button color.
 */
export function resolveV3PrimaryButtonRole(
  doc: WebsiteDocumentV3,
  pageId?: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): PrimaryButtonRoleV3 {
  const homePage = doc.pages.find((p) => p.id === doc.homePageId) ?? doc.pages[0];
  const targetPage = (pageId ? doc.pages.find((p) => p.id === pageId) : undefined) ?? homePage;

  const inspectPage = (page: (typeof doc.pages)[number] | undefined): PrimaryButtonRoleV3 | null => {
    if (!page) return null;

    // 1. Primary CTA in a non-contrast hero on the page
    for (const sec of page.sections) {
      if (sec.type !== "core.hero") continue;
      const role = inspectV3SectionButtonRole(sec, ["primary", "cta"], registry);
      if (role) return role;
    }

    // 2. Visible header CTA when chrome renders the full header action
    const chrome = resolveEffectivePageChrome(doc, page.id);
    if (chrome.header !== "hidden" && chrome.header !== "minimal") {
      const headerRole = inspectV3SectionButtonRole(doc.chrome.header, ["cta"], registry, {
        allowContrast: true,
        forceOnInverse: chrome.header === "overlay",
      });
      if (headerRole) return headerRole;
    }

    // 3. Remaining non-contrast sections on the page
    for (const sec of page.sections) {
      if (sec.type === "core.hero") continue;
      const role = inspectV3SectionButtonRole(sec, ["primary", "cta"], registry);
      if (role) return role;
    }

    return null;
  };

  const fromTarget = inspectPage(targetPage);
  if (fromTarget) return fromTarget;

  if (homePage && homePage.id !== targetPage?.id) {
    const fromHome = inspectPage(homePage);
    if (fromHome) return fromHome;
  }

  return "primary";
}
