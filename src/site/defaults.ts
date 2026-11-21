// Starting documents, resolved through the registered template. The engine holds no copy itself.

import { withBrand, type BrandDetails } from "./personalize";
import { getVariant } from "./registry";
import { getSiteTemplate } from "./template";
import type { SectionType, SiteDocument, TemplateId } from "./types";

/** Every template id the engine accepts. Adding a template means adding its id to TemplateId and registering it. */
export const TEMPLATE_IDS: TemplateId[] = ["smithdental", "restaurant", "legal", "forma"];

export function isTemplateId(value: string): value is TemplateId {
  return (TEMPLATE_IDS as string[]).includes(value);
}

/** Identity used when only template copy is needed (previews, comparisons). Never persisted. */
export const TEMPLATE_COPY_WEBSITE_ID = "template-copy";

/** A starting document. `brandName`, when given, is the business name it starts with; all else is the template's. */
export function buildDocument(
  templateId: TemplateId,
  websiteId: string,
  options: { brandName?: string } & BrandDetails = {},
): SiteDocument {
  const { brandName, ...details } = options;
  return withBrand(getSiteTemplate(templateId).createDocument(websiteId), { name: brandName, ...details });
}

/** The template's starter copy for a layout its starting document does not use. Empty when it has none. */
export function templateVariantDefaults(templateId: TemplateId, type: string, variantId: string): Record<string, string> {
  const own = getSiteTemplate(templateId).variantDefaults?.[`${type}/${variantId}`] ?? {};
  return { ...engineVariantDefaults(type, variantId), ...own };
}

/** Section types the engine provides with neutral starter text, so any template can add them and they arrive filled in. */
const ENGINE_STARTER_TYPES = new Set(["page", "intro", "features", "properties", "facts", "articles", "faq", "offices", "form"]);

/**
 * Neutral starter text for the shared layout blocks: every field gets a short placeholder the business replaces.
 * Templates still supply their own starter copy, which takes precedence.
 */
function engineVariantDefaults(type: string, variantId: string): Record<string, string> {
  if (!ENGINE_STARTER_TYPES.has(type)) return {};
  const variant = getVariant(type as SectionType, variantId);
  if (!variant) return {};
  return Object.fromEntries(variant.props.map((p) => [p.key, p.kind === "multiline" ? "Add a short description here." : "Add text"]));
}

/** The template's default sections, for operations that do not belong to a specific website. */
export function templateSections(templateId: TemplateId): SiteDocument["sections"] {
  return buildDocument(templateId, TEMPLATE_COPY_WEBSITE_ID).sections;
}
