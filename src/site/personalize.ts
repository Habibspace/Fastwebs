// Live personalization: put a business name on a template's starter document without touching the template.
// The name is the document's one identity field (brand.name), which every {{name}} token and the header,
// footer and headings already read. Nothing here saves, copies or edits template content.

import { SOCIAL_KEYS, type Brand, type SiteDocument } from "./types";

/** The contact details a person can add on the landing page. All optional; empty means "use the template's own". */
export interface BrandDetails {
  phone?: string;
  email?: string;
  linkedin?: string;
  instagram?: string;
  facebook?: string;
}

/** Name plus details: everything that personalizes a template and travels in an address. */
export interface BrandValues extends BrandDetails {
  name?: unknown;
}

/** Address parameter for each detail, in the order they appear in an address. */
export const DETAIL_KEYS = ["phone", "email", ...SOCIAL_KEYS] as const;

/** Longest value accepted for one detail. Longer input is cut, never rejected. */
export const DETAIL_MAX = 120;

/** Clean up one detail typed by a person. Empty means "not given". */
export function normalizeDetail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, DETAIL_MAX)
    .trim();
}

/** The details present in an address (or any URLSearchParams), cleaned. Missing ones are left out. */
export function brandDetailsFromParams(params: URLSearchParams): BrandDetails {
  const out: BrandDetails = {};
  for (const key of DETAIL_KEYS) {
    const value = normalizeDetail(params.get(key));
    if (value) out[key] = value;
  }
  return out;
}

/**
 * Query string for a name and its details, e.g. "?name=Bright&phone=…". Empty when there is nothing to carry.
 * The order is fixed so the same values always make the same address.
 */
export function brandQuery(values: BrandValues): string {
  const pairs: string[] = [];
  const name = normalizeBrandName(values.name);
  if (name) pairs.push(`${BRAND_NAME_PARAM}=${encodeURIComponent(name)}`);
  for (const key of DETAIL_KEYS) {
    const value = normalizeDetail(values[key]);
    if (value) pairs.push(`${key}=${encodeURIComponent(value)}`);
  }
  return pairs.length ? `?${pairs.join("&")}` : "";
}

/** Longest business name accepted. Longer input is cut, never rejected. */
export const BRAND_NAME_MAX = 80;

/** Query parameter that carries a business name between pages and in preview links. */
export const BRAND_NAME_PARAM = "name";

/** Clean up a name typed or pasted by a person. An empty result means "no personalization". */
export function normalizeBrandName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const cleaned = raw
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, BRAND_NAME_MAX).join("").trim();
}

/**
 * The document with the business name applied. Returns the same object when there is nothing to apply,
 * so clearing the name returns the preview to the template's own identity.
 */
export function withBrandName(doc: SiteDocument, raw: unknown): SiteDocument {
  return withBrand(doc, { name: raw });
}

/**
 * The document with the name and any contact details applied. A detail that is not given keeps the template's
 * own value, so a template with no place for a detail simply ignores it. Returns the same object when nothing changes.
 */
export function withBrand(doc: SiteDocument, values: BrandValues): SiteDocument {
  const next: Brand = { ...doc.brand };
  const name = normalizeBrandName(values.name);
  if (name) next.name = name;
  for (const key of DETAIL_KEYS) {
    const value = normalizeDetail(values[key]);
    if (value) next[key] = value;
  }
  const changed = (Object.keys(next) as (keyof Brand)[]).some((k) => next[k] !== doc.brand[k]);
  return changed ? { ...doc, brand: next } : doc;
}
