// Share a website concept with a client. The link is stateless: it carries the template and the business
// name, and the page it opens builds the site from the template the same way the previews do. No account
// and no saved record are involved, so it opens for anyone once the app is hosted where they can reach it.

import { brandQuery, normalizeBrandName, type BrandValues } from "./personalize";

/** The word that follows the brand in a shared concept's address: /<brand>/preview/<template>. */
export const PREVIEW_SEGMENT = "preview";

/** The brand as a URL segment: "Bright Clinic" -> "bright-clinic". Falls back to "concept" when there is no name. */
export function brandSlug(brandName?: string): string {
  const slug = normalizeBrandName(brandName)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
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

/** Path (and query) of a concept page: /<brand>/preview/<template>[/<page>][?name=…&phone=…]. */
export function previewPath(templateId: string, brand?: BrandInput, page?: string): string {
  const values = asValues(brand);
  return `/${brandSlug(normalizeBrandName(values.name))}/${PREVIEW_SEGMENT}/${encodeURIComponent(templateId)}${page ? `/${encodeURIComponent(page)}` : ""}${brandQuery(values)}`;
}

/** The full link to send, for the address the app is served from. */
export function previewUrl(origin: string, templateId: string, brand?: BrandInput): string {
  return `${origin.replace(/\/+$/, "")}${previewPath(templateId, brand)}`;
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
