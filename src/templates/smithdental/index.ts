// Smith Dental template definition. Metadata, theme, pitch bindings, navigation and pages.
// Its copy lives in content.ts; nothing here is read by generic engine code except through SiteTemplate.

import type { SiteTemplate, TemplateMeta } from "../../site/template";
import { SMITH_DENTAL_VARIANT_DEFAULTS } from "./variants";
import { createSmithDentalDocument, SMITH_DENTAL_DEFAULT_THEME, SMITH_DENTAL_PRIVACY } from "./content";

const meta: TemplateMeta = {
  id: "smithdental",
  name: "Smith Dental",
  category: "Healthcare",
  sectorLabel: "DENTAL",
  styleLabel: "Editorial",
  businessNoun: "practice",
  description: "A dark, editorial dental practice site with services, team, patient stories and visit details.",
};

export const smithDentalTemplate: SiteTemplate = {
  meta,
  defaultTheme: SMITH_DENTAL_DEFAULT_THEME,
  fontClass: "font-display-serif",
  createDocument: createSmithDentalDocument,
  pitchBindings: {
    eyebrow: "hero",
    headline: "hero",
    heroDescription: "hero",
    service1: "services",
    service2: "services",
    service3: "services",
  },
  variantDefaults: SMITH_DENTAL_VARIANT_DEFAULTS,
  headerSectionIds: ["services", "team", "testimonials", "location"],
  pages: {
    privacy: SMITH_DENTAL_PRIVACY,
  },
};
