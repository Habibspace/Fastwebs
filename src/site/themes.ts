// Tone scope classes for a website. Each template says which theme it starts in and which
// typography class it uses (see .theme-dark / .theme-light in src/index.css). The renderer
// reads these through the registered template, never from industry-specific constants.
//
// A website can also choose one of its template's colour presets (see brandtheme.ts). A chosen
// preset is rendered from CSS variables on the website root; without one, the template's own palette
// class applies exactly as before.

import { brandCssVars, type ThemePreset } from "./brandtheme";
import { findThemePreset } from "./themeCatalogue";
import { getSiteTemplate } from "./template";
import type { SiteDocument, SiteTheme } from "./types";

type ThemedDoc = Pick<SiteDocument, "templateId" | "theme">;
type StyledDoc = Pick<SiteDocument, "templateId" | "theme" | "headingFont" | "brandTheme">;

export function resolveTheme(doc: ThemedDoc): SiteTheme {
  return doc.theme ?? getSiteTemplate(doc.templateId).defaultTheme;
}

/** Font scope class: the website's own heading choice, else the template's. */
export function getFontClass(doc: Pick<SiteDocument, "templateId" | "headingFont">): string {
  if (doc.headingFont === "serif") return "font-display-serif";
  if (doc.headingFont === "sans") return "font-display-sans";
  return getSiteTemplate(doc.templateId).fontClass;
}

/**
 * The global colour theme this website uses. Undefined when the website keeps its template palette, or
 * when the theme id is unknown (then the template palette applies, so nothing breaks).
 */
export function getActivePreset(doc: Pick<SiteDocument, "brandTheme">): ThemePreset | undefined {
  if (!doc.brandTheme) return undefined;
  return findThemePreset(doc.brandTheme.preset);
}

export function getThemeClass(doc: StyledDoc): string {
  const resolved = resolveTheme(doc);
  const tone = resolved === "dark" ? "theme-dark" : "theme-light";
  const palette = getActivePreset(doc) ? "brand-theme" : getSiteTemplate(doc.templateId).palette?.[resolved] ?? "";
  return [tone, palette, getFontClass(doc)].filter(Boolean).join(" ");
}

/** CSS variables for the chosen preset and its overrides. Undefined when the template palette applies. */
export function getBrandStyle(doc: Pick<SiteDocument, "templateId" | "brandTheme">): Record<string, string> | undefined {
  const preset = getActivePreset(doc);
  if (!preset || !doc.brandTheme) return undefined;
  return brandCssVars(preset, { primary: doc.brandTheme.primary, accent: doc.brandTheme.accent });
}
