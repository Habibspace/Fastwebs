// URL generation & slug helpers for sharing Fastwebs previews and drafts.
//
// Architectural boundary: URL formatting stays decoupled from snapshot serialization (src/site/snapshot.ts)
// and website rendering (V3WebsiteRenderer).
//
// Temporary vs. future production URLs:
// - Current concept preview:  /<business-slug>/preview/<template>[/<page>][?name=…]
// - Current draft snapshot:   /draft#fw1.<payload> (built via draftUrl)
// - Approved production convention (future hosted snapshots & publishing):
//     Client preview:     https://{business-slug}.fastwebs.in/preview
//     Published website:  https://{business-slug}.fastwebs.in
//   {business-slug} must always derive from the customized website's business name, not its source template name.

import { brandQuery, normalizeBrandName, type BrandValues } from "./personalize";

/** The word that follows the brand in a shared concept's address: /<brand>/preview/<template>. */
export const PREVIEW_SEGMENT = "preview";

/** The route path used by temporary frozen draft snapshot links. */
export const DRAFT_ROUTE = "/draft";

/**
 * Derive a URL-safe {business-slug} from a customized website's business name
 * (e.g. "Bright Clinic" -> "bright-clinic"). Falls back to "concept" when empty.
 */
export function brandSlug(brandName?: string): string {
  const slug = normalizeBrandName(brandName)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "concept";
}

/** What an address can carry: a business name, or the name with its contact details. */
export type BrandInput = string | BrandValues;

const asValues = (brand: BrandInput | undefined): BrandValues => (typeof brand === "string" ? { name: brand } : brand ?? {});

/** The template viewer for one template, carrying the business name and any details. */
export function viewerPath(templateId: string, brand?: BrandInput): string {
  return `/templates/${encodeURIComponent(templateId)}${brandQuery(asValues(brand))}`;
}

/**
 * Path of a shareable concept page. Only the readable business-name slug is public;
 * contact and social details must never be serialized into a share URL.
 */
export function previewPath(templateId: string, brand?: BrandInput, page?: string): string {
  const values = asValues(brand);
  return `/${brandSlug(normalizeBrandName(values.name))}/${PREVIEW_SEGMENT}/${encodeURIComponent(templateId)}${page ? `/${encodeURIComponent(page)}` : ""}`;
}

/** Recover a readable display name from the public business slug when no legacy ?name= exists. */
export function brandNameFromSlug(slug?: string): string {
  const value = typeof slug === "string" ? slug.trim().toLowerCase() : "";
  if (!value || value === "concept") return "";
  return value.split("-").filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

/** The full link to send, for the address the app is served from. */
export function previewUrl(origin: string, templateId: string, brand?: BrandInput): string {
  return `${origin.replace(/\/+$/, "")}${previewPath(templateId, brand)}`;
}

/** Path (and fragment) for a temporary client-side draft snapshot link. */
export function draftPath(fragment: string): string {
  const clean = fragment.startsWith("#") ? fragment.slice(1) : fragment;
  return `${DRAFT_ROUTE}#${clean}`;
}

/** Full URL for a temporary client-side draft snapshot link. */
export function draftUrl(origin: string, fragment: string): string {
  return `${origin.replace(/\/+$/, "")}${draftPath(fragment)}`;
}

/**
 * True when an address only works on this computer or its own network (localhost, loopback, private ranges).
 * A link built from such an address cannot be opened by a client, so the sharing panel says so.
 */
export function isPrivateOrigin(origin: string): boolean {
  let host: string;
  try {
    host = new URL(origin).hostname.toLowerCase();
  } catch {
    return true;
  }
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (host === "[::1]" || host === "::1" || host === "0.0.0.0") return true;
  const parts = host.split(".").map((p) => Number(p));
  if (parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    const [a, b] = parts;
    return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254);
  }
  return false;
}
