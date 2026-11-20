// Marigold & Oak restaurant template definition. Metadata, palette, pitch bindings, navigation and copy.
// Only this folder names the restaurant; the engine reaches it through SiteTemplate.

import type { SiteTemplate, TemplateMeta } from "../../site/template";
import { createRestaurantDocument, RESTAURANT_DEFAULT_THEME, RESTAURANT_PAGES } from "./content";
import { RESTAURANT_VARIANT_DEFAULTS } from "./variants";

const meta: TemplateMeta = {
  id: "restaurant",
  name: "Marigold & Oak",
  category: "Restaurant",
  sectorLabel: "RESTAURANT",
  styleLabel: "Warm",
  businessNoun: "restaurant",
  description: "A warm, wood-fired restaurant site with a full menu, a photo gallery, reservations and visit details.",
};

export const restaurantTemplate: SiteTemplate = {
  meta,
  defaultTheme: RESTAURANT_DEFAULT_THEME,
  fontClass: "font-display-sans",
  palette: { light: "palette-ember-light", dark: "palette-ember-dark" },
  createDocument: createRestaurantDocument,
  pitchBindings: {
    eyebrow: "hero",
    headline: "hero",
    heroDescription: "hero",
    service1: "services",
    service2: "services",
    service3: "services",
  },
  pitchLabels: {
    service1: "Signature dish 1",
    service2: "Signature dish 2",
    service3: "Signature dish 3",
  },
  variantDefaults: RESTAURANT_VARIANT_DEFAULTS,
  headerSectionIds: ["menu", "story", "gallery", "visit"],
  pages: RESTAURANT_PAGES,
};
