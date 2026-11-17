// Tone scope classes for a website. Each template says which theme it starts in and which
// typography class it uses (see .theme-dark / .theme-light in src/index.css). The renderer
// reads these through the registered template, never from industry-specific constants.

import { getSiteTemplate } from "./template";
import type { SiteDocument, SiteTheme } from "./types";

type ThemedDoc = Pick<SiteDocument, "templateId" | "theme">;

export function resolveTheme(doc: ThemedDoc): SiteTheme {
  return doc.theme ?? getSiteTemplate(doc.templateId).defaultTheme;
}

export function getThemeClass(doc: ThemedDoc): string {
  const tone = resolveTheme(doc) === "dark" ? "theme-dark" : "theme-light";
  return `${tone} ${getSiteTemplate(doc.templateId).fontClass}`.trim();
}
