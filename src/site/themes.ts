// Tone scope classes per template (see .theme-dark / .theme-light / .font-display-serif in src/index.css).
// Every template supports both themes; this file only says which one it starts in
// and which fonts it uses. Lives in the site engine so the renderer never depends
// on the marketplace registry.

import type { SiteDocument, SiteTheme, TemplateId } from "./types";

export const TEMPLATE_DEFAULT_THEME: Record<TemplateId, SiteTheme> = {
  smithdental: "light",
};

const TEMPLATE_FONT_CLASS: Record<TemplateId, string> = {
  smithdental: "font-display-serif",
};

type ThemedDoc = Pick<SiteDocument, "templateId" | "theme">;

export function resolveTheme(doc: ThemedDoc): SiteTheme {
  return doc.theme ?? TEMPLATE_DEFAULT_THEME[doc.templateId] ?? "light";
}

export function getThemeClass(doc: ThemedDoc): string {
  const tone = resolveTheme(doc) === "dark" ? "theme-dark" : "theme-light";
  return `${tone} ${TEMPLATE_FONT_CLASS[doc.templateId] ?? ""}`.trim();
}
