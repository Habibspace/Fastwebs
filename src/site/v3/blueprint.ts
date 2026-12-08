// Blueprint materialization & safe runtime resolution helpers for v3 Website Documents.
// A blueprint is strictly a starting configuration: once materialized into a WebsiteDocumentV3,
// the website holds all of its own pages, sections, chrome, design, and pitch bindings and never
// depends on the blueprint at runtime.

import {
  DETAIL_KEYS,
  normalizeBrandName,
  normalizeDetail,
  type BrandValues,
} from "../personalize";
import { safeImageUrl } from "../urls";
import { createWebsiteId, isValidWebsiteId } from "../websiteId";
import { isCloudMediaUrl } from "./mediaRef";
import { cloneV3, syncMatchingPhoneLinks } from "./normalize";
import type { V3ComponentRegistry } from "./registry";
import { defaultV3Registry } from "./starterSchemas";
import {
  SCHEMA_VERSION_V3,
  type BrandV3,
  type FooterModeV3,
  type HeaderModeV3,
  type LinkTargetV3,
  type MediaAssetV3,
  type TemplateBlueprintV3,
  type WebsiteDocumentV3,
} from "./types";
import { hasControlChars, parseWebsiteDocumentV3 } from "./validate";

export interface MaterializeOptionsV3 {
  websiteId?: string;
  brand?: Partial<BrandV3>;
  createdAt?: string;
  registry?: V3ComponentRegistry;
}

/**
 * Materialize an independent WebsiteDocumentV3 from a TemplateBlueprintV3.
 * Deep-clones all structures and validates the resulting document against the registry.
 */
export function materializeBlueprint(
  blueprint: TemplateBlueprintV3,
  options: MaterializeOptionsV3 = {},
): WebsiteDocumentV3 {
  const registry = options.registry ?? defaultV3Registry;
  const websiteId = options.websiteId ?? createWebsiteId();
  if (!isValidWebsiteId(websiteId)) {
    throw new Error(`Invalid websiteId "${websiteId}"`);
  }

  const createdAt = options.createdAt ?? new Date().toISOString();
  const mergedBrand: BrandV3 = {
    ...cloneV3(blueprint.defaultBrand),
    ...cloneV3(options.brand ?? {}),
  };

  const rawDoc: WebsiteDocumentV3 = {
    schemaVersion: SCHEMA_VERSION_V3,
    websiteId,
    provenance: {
      blueprintId: blueprint.id,
      blueprintVersion: blueprint.version,
      industryCategory: blueprint.industryCategory,
      createdAt,
    },
    brand: mergedBrand,
    design: cloneV3(blueprint.design),
    chrome: cloneV3(blueprint.chrome),
    homePageId: blueprint.homePageId,
    pages: cloneV3([...blueprint.pages]),
    ...(blueprint.pitchBindings ? { pitchBindings: cloneV3(blueprint.pitchBindings) } : {}),
  };

  const parsed = parseWebsiteDocumentV3(rawDoc, registry);
  if (!parsed.ok) {
    throw new Error(`Blueprint "${blueprint.id}" v${blueprint.version} produced an invalid document: ${parsed.reason}`);
  }
  return parsed.doc;
}

/**
 * Apply landing-page / query-string business name and optional contact details onto an existing WebsiteDocumentV3.
 * Only non-empty normalized fields overwrite existing defaults; returns the original doc reference when unchanged.
 */
export function applyBrandValuesToV3Document(
  doc: WebsiteDocumentV3,
  values: BrandValues,
): WebsiteDocumentV3 {
  const nextBrand: BrandV3 = { ...doc.brand };
  const name = normalizeBrandName(values.name);
  if (name) nextBrand.name = name;
  for (const key of DETAIL_KEYS) {
    const value = normalizeDetail(values[key]);
    if (value) {
      nextBrand[key] = value;
    }
  }
  const changed = (Object.keys(nextBrand) as (keyof BrandV3)[]).some(
    (k) => nextBrand[k] !== doc.brand[k],
  );
  if (!changed) return doc;
  const updatedDoc: WebsiteDocumentV3 = { ...doc, brand: nextBrand };
  return nextBrand.phone !== doc.brand.phone
    ? syncMatchingPhoneLinks(updatedDoc, doc.brand.phone, nextBrand.phone)
    : updatedDoc;
}

/**
 * Materialize an in-memory copy of a v3 blueprint for template/concept previews. Never persisted.
 */
export function createV3TemplateCopyDocument(
  blueprint: TemplateBlueprintV3,
  brandValues?: BrandValues,
): WebsiteDocumentV3 {
  const base = materializeBlueprint(blueprint, {
    websiteId: "site_v3_preview",
    createdAt: "2026-01-01T00:00:00.000Z",
  });
  return brandValues ? applyBrandValuesToV3Document(base, brandValues) : base;
}

// ---- Effective Chrome Resolution ----------------------------------------------

export interface ResolvedPageChromeV3 {
  header: HeaderModeV3;
  footer: FooterModeV3;
}

export function resolveEffectivePageChrome(
  doc: WebsiteDocumentV3,
  pageId: string,
): ResolvedPageChromeV3 {
  const page = doc.pages.find((p) => p.id === pageId);
  return {
    header: page?.chrome?.header ?? "inherit",
    footer: page?.chrome?.footer ?? "inherit",
  };
}

// ---- Safe Destination & Media Resolution ---------------------------------------

export type ResolvedV3Destination =
  | { kind: "page"; pageId: string; slug: string }
  | { kind: "section"; pageId: string; slug: string; sectionId: string }
  | { kind: "href"; href: string; external: boolean };

const PHONE_PATTERN = /^\+?[\d(][\d\s().-]{2,28}$/;
const EMAIL_PATTERN = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

/**
 * Resolve a v3 MediaAsset URL for rendering, returning "" when empty, incomplete, or unsafe.
 */
export function resolveV3MediaUrl(media: MediaAssetV3 | string | undefined): string {
  const raw = typeof media === "string" ? media : media?.url;
  if (typeof raw !== "string" || hasControlChars(raw)) return "";
  return safeImageUrl(raw);
}

/**
 * Whether a v3 MediaAsset holds either a directly renderable URL or a valid private cloud media reference.
 */
export function hasV3MediaSource(media: MediaAssetV3 | string | undefined): boolean {
  if (resolveV3MediaUrl(media)) return true;
  const raw = typeof media === "string" ? media : media?.url;
  return typeof raw === "string" && !hasControlChars(raw) && isCloudMediaUrl(raw);
}

/**
 * Resolve a v3 LinkTarget into a safe navigation or href target, or null when missing/unsafe.
 * Supports multi-page links ("page"), same-page or cross-page section anchors ("section"),
 * root-relative or http(s) URLs ("url"), tel ("phone"), and mailto ("email").
 */
export function resolveV3LinkTarget(
  link: LinkTargetV3 | undefined,
  doc: WebsiteDocumentV3,
  currentPageId: string = doc.homePageId,
): ResolvedV3Destination | null {
  if (!link || typeof link.value !== "string" || hasControlChars(link.value)) return null;
  if (link.pageId !== undefined && (typeof link.pageId !== "string" || hasControlChars(link.pageId))) return null;
  const value = link.value.trim();
  if (!value) return null;

  switch (link.type) {
    case "page": {
      const targetPage = doc.pages.find((p) => p.id === value);
      return targetPage ? { kind: "page", pageId: targetPage.id, slug: targetPage.slug } : null;
    }
    case "section": {
      const targetPage = doc.pages.find((p) => p.id === (link.pageId ?? currentPageId));
      if (!targetPage) return null;
      const exists = targetPage.sections.some((s) => s.id === value);
      return exists
        ? { kind: "section", pageId: targetPage.id, slug: targetPage.slug, sectionId: value }
        : null;
    }
    case "url": {
      if (/^data:/i.test(value) || !safeImageUrl(value)) return null;
      return { kind: "href", href: value, external: /^https?:/i.test(value) };
    }
    case "phone": {
      if (!PHONE_PATTERN.test(value)) return null;
      const dial = value.replace(/[^\d+]/g, "");
      const digitCount = dial.replace(/\D/g, "").length;
      return digitCount >= 3 ? { kind: "href", href: `tel:${dial}`, external: false } : null;
    }
    case "email":
      return EMAIL_PATTERN.test(value)
        ? { kind: "href", href: `mailto:${value}`, external: false }
        : null;
    default:
      return null;
  }
}
