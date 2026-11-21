// Forma template definition: metadata, palette, typography, pitch bindings, header pages and layout pages.
// The starting home page and the five layout pages are in content.ts; the photographs are in assets.ts.

import type { SiteTemplate, TemplateMeta } from "../../site/template";
import { createFormaDocument, FORMA_DEFAULT_THEME, FORMA_LAYOUT_PAGES } from "./content";

const meta: TemplateMeta = {
  id: "forma",
  name: "Forma",
  category: "Real estate",
  sectorLabel: "ARCHITECTURE",
  styleLabel: "Gallery",
  businessNoun: "studio",
  description: "A quiet, gallery-style site for an architecture studio and its residences, with a journal and an enquiry page.",
};

export const formaTemplate: SiteTemplate = {
  meta,
  defaultTheme: FORMA_DEFAULT_THEME,
  fontClass: "font-forma",
  palette: { light: "palette-forma-light", dark: "palette-forma-dark" },
  createDocument: createFormaDocument,
  pitchBindings: {
    eyebrow: "hero",
    headline: "hero",
    heroDescription: "hero",
    service1: "residences",
    service2: "residences",
    service3: "residences",
  },
  // Header links 1-4 open these pages. Their section fallbacks are used only if a page is missing.
  headerSectionIds: ["hero", "residences", "hero", "cta"],
  headerPages: ["studio", "residences", "journal", "contact"],
  pages: {},
  layoutPages: FORMA_LAYOUT_PAGES,
};
