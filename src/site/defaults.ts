// Starting documents, resolved through the registered template. The engine holds no copy itself.

import { getSiteTemplate } from "./template";
import type { SiteDocument, TemplateId } from "./types";

/** Every template id the engine accepts. Adding a template means adding its id to TemplateId and registering it. */
export const TEMPLATE_IDS: TemplateId[] = ["smithdental", "restaurant"];

export function isTemplateId(value: string): value is TemplateId {
  return (TEMPLATE_IDS as string[]).includes(value);
}

/** Identity used when only template copy is needed (previews, comparisons). Never persisted. */
export const TEMPLATE_COPY_WEBSITE_ID = "template-copy";

export function buildDocument(templateId: TemplateId, websiteId: string): SiteDocument {
  return getSiteTemplate(templateId).createDocument(websiteId);
}

/** The template's starter copy for a layout its starting document does not use. Empty when it has none. */
export function templateVariantDefaults(templateId: TemplateId, type: string, variantId: string): Record<string, string> {
  return getSiteTemplate(templateId).variantDefaults?.[`${type}/${variantId}`] ?? {};
}

/** The template's default sections, for operations that do not belong to a specific website. */
export function templateSections(templateId: TemplateId): SiteDocument["sections"] {
  return buildDocument(templateId, TEMPLATE_COPY_WEBSITE_ID).sections;
}
