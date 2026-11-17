// Tone scope classes for a website. Each template says which theme it starts in and which
// typography class it uses (see .theme-dark / .theme-light in src/index.css). The renderer
// reads these through the registered template, never from industry-specific constants.

import { getSiteTemplate } from "./template";
import type { SiteDocument, SiteTheme } from "./types";

type ThemedDoc = Pick<SiteDocument, "templateId" | "theme">;

export function resolveTheme(doc: ThemedDoc): SiteTheme {
  return doc.theme ?? getSiteTemplate(doc.templateId).defaultTheme;
}

/** Font scope class: the website's own heading choice, else the template's. */
export function getFontClass(doc: Pick<SiteDocument, "templateId" | "headingFont">): string {
  if (doc.headingFont === "serif") return "font-display-serif";
  if (doc.headingFont === "sans") return "font-display-sans";
  return getSiteTemplate(doc.templateId).fontClass;
}

export function getThemeClass(doc: ThemedDoc & Pick<SiteDocument, "headingFont">): string {
  const resolved = resolveTheme(doc);
  const tone = resolved === "dark" ? "theme-dark" : "theme-light";
  const palette = getSiteTemplate(doc.templateId).palette;
  return [tone, palette ? palette[resolved] : "", getFontClass(doc)].filter(Boolean).join(" ");
}
