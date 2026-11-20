// Starting documents, resolved through the registered template. The engine holds no copy itself.

import { withBrand, type BrandDetails } from "./personalize";
import { getSiteTemplate } from "./template";
import type { SiteDocument, TemplateId } from "./types";

/** Every template id the engine accepts. Adding a template means adding its id to TemplateId and registering it. */
export const TEMPLATE_IDS: TemplateId[] = ["smithdental", "restaurant", "legal"];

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
  return getSiteTemplate(templateId).variantDefaults?.[`${type}/${variantId}`] ?? {};
}

/** The template's default sections, for operations that do not belong to a specific website. */
export function templateSections(templateId: TemplateId): SiteDocument["sections"] {
  return buildDocument(templateId, TEMPLATE_COPY_WEBSITE_ID).sections;
}
