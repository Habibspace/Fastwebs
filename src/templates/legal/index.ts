// Hale & Mercer legal template definition: metadata, palette, pitch bindings, navigation and pages.
// Only this folder names the firm; the engine reaches it through SiteTemplate.

import type { SiteTemplate, TemplateMeta } from "../../site/template";
import { createLegalDocument, LEGAL_DEFAULT_THEME, LEGAL_PAGES } from "./content";
import { LEGAL_VARIANT_DEFAULTS } from "./variants";

const meta: TemplateMeta = {
  id: "legal",
  name: "Hale & Mercer",
  category: "Legal",
  sectorLabel: "LEGAL",
  styleLabel: "Editorial",
  businessNoun: "firm",
  description:
    "A boutique law firm site in navy, ivory and bronze, with practice areas, attorney profiles, a consultation call to action and office details.",
};

export const legalTemplate: SiteTemplate = {
  meta,
  defaultTheme: LEGAL_DEFAULT_THEME,
  fontClass: "font-display-serif",
  palette: { light: "palette-hale-light", dark: "palette-hale-dark" },
  createDocument: createLegalDocument,
  pitchBindings: {
    eyebrow: "hero",
    headline: "hero",
    heroDescription: "hero",
    service1: "practice",
    service2: "practice",
    service3: "practice",
  },
  pitchLabels: {
    service1: "Practice Area 1",
    service2: "Practice Area 2",
    service3: "Practice Area 3",
  },
  variantDefaults: LEGAL_VARIANT_DEFAULTS,
  headerSectionIds: ["practice", "approach", "team", "contact"],
  pages: LEGAL_PAGES,
};
