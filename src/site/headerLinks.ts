// The header's four links, resolved once for the visitor's site and the editor's page list.
// A link opens its own template page when the template declares one, and otherwise jumps to its section on the home page.

import { TOP_SECTION_TYPE } from "./registry";
import { getSiteTemplate } from "./template";
import type { SiteDocument } from "./types";

export interface HeaderLink {
  /** The text the visitor sees (the header's link field). */
  label: string;
  /** The section on the home page this link jumps to. */
  section: string;
  /** The template page this link opens instead, when the template declares one. */
  page?: string;
}

export function headerLinksFor(doc: SiteDocument): HeaderLink[] {
  const template = getSiteTemplate(doc.templateId);
  const header = doc.sections.find((s) => s.type === TOP_SECTION_TYPE);
  return [0, 1, 2, 3].map((i) => {
    const declared = template.headerPages?.[i];
    const known = typeof declared === "string" && (Boolean(template.pages[declared]) || Boolean(template.layoutPages?.[declared]));
    const page = typeof declared === "string" && known ? declared : undefined;
    return {
      label: header?.props[`link${i + 1}`] ?? "",
      section: template.headerSectionIds[i] ?? "",
      page,
    };
  });
}
