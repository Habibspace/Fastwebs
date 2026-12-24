// Centralized curated typography catalogue & active font pairing resolver for Fastwebs v3.
// Pure TypeScript (zero React, zero DOM dependencies).
//
// Design rules:
// - Preserves legacy pairing IDs ("monograph-serif", "editorial-sans", "atelier-sans").
// - Activates verified SIL OFL 1.1 Google Fonts cleanly on demand (never loads the whole catalogue globally).
// - Documents local existing assets and deferred Fontshare candidates with explicit license notes.

import type { DesignConfigV3 } from "./types";

export type V3FontLicenseStatus = "active" | "catalogued" | "deferred";
export type V3FontSourceKind = "google-fonts" | "local-existing" | "deferred-fontshare";

export interface V3FontFamilyRecord {
  id: string;
  family: string;
  cssStack: string;
  category: "serif" | "sans" | "display";
  source: V3FontSourceKind;
  license: string;
  licenseUrl: string;
  status: V3FontLicenseStatus;
  /** Google Fonts v2 CSS query parameter value (for `family=...`), omitted for local/deferred fonts. */
  googleFontsSpec?: string;
  /** True when index.html already preloads this Google Font for legacy v2 templates. */
  preloadedInIndexHtml?: boolean;
  notes: string;
}

export const V3_FONT_CATALOGUE: readonly V3FontFamilyRecord[] = [
  // ---- Active Google Fonts (SIL Open Font License 1.1) -------------------------
  {
    id: "instrument-serif",
    family: "Instrument Serif",
    cssStack: '"Instrument Serif", Georgia, serif',
    category: "serif",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Instrument+Serif/about",
    status: "active",
    googleFontsSpec: "Instrument+Serif:ital@0;1",
    notes: "High-contrast condensed editorial serif for quiet luxury headings.",
  },
  {
    id: "instrument-sans",
    family: "Instrument Sans",
    cssStack: '"Instrument Sans", system-ui, sans-serif',
    category: "sans",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Instrument+Sans/about",
    status: "active",
    googleFontsSpec: "Instrument+Sans:wght@400;500;600",
    notes: "Crisp neo-grotesque companion paired with Instrument Serif.",
  },
  {
    id: "newsreader",
    family: "Newsreader",
    cssStack: '"Newsreader", Georgia, serif',
    category: "serif",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Newsreader/about",
    status: "active",
    googleFontsSpec: "Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600",
    notes: "Optical-size editorial serif designed for continuous reading and refined headlines.",
  },
  {
    id: "manrope",
    family: "Manrope",
    cssStack: '"Manrope", system-ui, sans-serif',
    category: "sans",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Manrope/about",
    status: "active",
    googleFontsSpec: "Manrope:wght@400;500;600",
    notes: "Balanced modern geometric sans suitable for both studio headings and clean UI/body copy.",
  },
  {
    id: "cormorant-garamond",
    family: "Cormorant Garamond",
    cssStack: '"Cormorant Garamond", Georgia, serif',
    category: "serif",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Cormorant+Garamond/about",
    status: "active",
    googleFontsSpec: "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400",
    notes: "Classical display garamond with dramatic thin hairlines for hospitality and heritage brands.",
  },
  {
    id: "dm-sans",
    family: "DM Sans",
    cssStack: '"DM Sans", system-ui, sans-serif',
    category: "sans",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/DM+Sans/about",
    status: "active",
    googleFontsSpec: "DM+Sans:ital,wght@0,400;0,500;0,600;1,400",
    notes: "Low-contrast geometric sans body typeface with clean tabular clarity.",
  },
  {
    id: "fraunces",
    family: "Fraunces",
    cssStack: '"Fraunces", Georgia, serif',
    category: "serif",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Fraunces/about",
    status: "active",
    googleFontsSpec: "Fraunces:ital,opsz,wght@0,9..144,400..600;1,9..144,400..600",
    notes: "Warm soft-serif variable display face suited for craft, culinary, and artisan studios.",
  },
  {
    id: "bodoni-moda",
    family: "Bodoni Moda",
    cssStack: '"Bodoni Moda", Georgia, serif',
    category: "serif",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Bodoni+Moda/about",
    status: "active",
    googleFontsSpec: "Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..600",
    notes: "High-fashion Didone display serif with crisp vertical stress.",
  },
  {
    id: "playfair-display",
    family: "Playfair Display",
    cssStack: '"Playfair Display", Georgia, serif',
    category: "serif",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Playfair+Display/about",
    status: "active",
    googleFontsSpec: "Playfair+Display:wght@400;500;600",
    notes: "Existing transitional serif loaded on demand for Monograph Serif.",
  },
  {
    id: "jost",
    family: "Jost",
    cssStack: '"Jost", "General Sans", system-ui, sans-serif',
    category: "sans",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Jost/about",
    status: "active",
    googleFontsSpec: "Jost:wght@300;400;500",
    notes: "Existing Futura-inspired geometric sans loaded on demand for Monograph Serif & Atelier Geometric.",
  },

  // ---- Existing Local Font Files (Platform UI & Legacy Compatibility) ----------
  {
    id: "clash-display",
    family: "Clash Display",
    cssStack: '"Clash Display", "General Sans", system-ui, sans-serif',
    category: "display",
    source: "local-existing",
    license: "ITF Free Font License",
    licenseUrl: "https://www.fontshare.com/fonts/clash-display",
    status: "active",
    notes: "Pre-existing local OTF assets in /public/fonts; retained for legacy pairings and Platform UI.",
  },
  {
    id: "general-sans",
    family: "General Sans",
    cssStack: '"General Sans", system-ui, sans-serif',
    category: "sans",
    source: "local-existing",
    license: "ITF Free Font License",
    licenseUrl: "https://www.fontshare.com/fonts/general-sans",
    status: "active",
    notes: "Pre-existing local TTF variable assets in /public/fonts; retained for legacy pairings and Platform UI.",
  },

  // ---- Catalogued Google Fonts (Verified SIL OFL 1.1, not in initial 6 pairs) --
  {
    id: "space-grotesk",
    family: "Space Grotesk",
    cssStack: '"Space Grotesk", system-ui, sans-serif',
    category: "sans",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Space+Grotesk/about",
    status: "active",
    googleFontsSpec: "Space+Grotesk:wght@400;500;600;700",
    notes: "Active SIL OFL 1.1 technical grotesk for bold architectural and Swiss typographic headings.",
  },
  {
    id: "syne",
    family: "Syne",
    cssStack: '"Syne", system-ui, sans-serif',
    category: "display",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Syne/about",
    status: "active",
    googleFontsSpec: "Syne:wght@500;600;700;800",
    notes: "Active SIL OFL 1.1 contemporary display face for avant-garde creative studios and galleries.",
  },
  {
    id: "anton",
    family: "Anton",
    cssStack: '"Anton", "Bebas Neue", system-ui, sans-serif',
    category: "display",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Anton/about",
    status: "active",
    googleFontsSpec: "Anton",
    notes: "High-impact condensed grotesque headline face for editorial poster layouts.",
  },
  {
    id: "bebas-neue",
    family: "Bebas Neue",
    cssStack: '"Bebas Neue", "Anton", system-ui, sans-serif',
    category: "display",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Bebas+Neue/about",
    status: "active",
    googleFontsSpec: "Bebas+Neue",
    notes: "All-caps condensed sans face for index labels, metadata, and poster navigation.",
  },
  {
    id: "plus-jakarta-sans",
    family: "Plus Jakarta Sans",
    cssStack: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
    category: "sans",
    source: "google-fonts",
    license: "SIL OFL 1.1",
    licenseUrl: "https://fonts.google.com/specimen/Plus+Jakarta+Sans/about",
    status: "active",
    googleFontsSpec: "Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400",
    notes: "Clean humanist-geometric body sans paired with editorial poster display typography.",
  },

  // ---- Deferred Fontshare Candidates (ITF Free Font License — Closed Source) ---
  {
    id: "satoshi",
    family: "Satoshi",
    cssStack: '"Satoshi", system-ui, sans-serif',
    category: "sans",
    source: "deferred-fontshare",
    license: "ITF Free Font License",
    licenseUrl: "https://www.fontshare.com/fonts/satoshi",
    status: "deferred",
    notes: "Deferred: ITF FFL prohibits redistributing/repackaging raw font binaries across public template packages.",
  },
  {
    id: "cabinet-grotesk",
    family: "Cabinet Grotesk",
    cssStack: '"Cabinet Grotesk", system-ui, sans-serif',
    category: "display",
    source: "deferred-fontshare",
    license: "ITF Free Font License",
    licenseUrl: "https://www.fontshare.com/fonts/cabinet-grotesk",
    status: "deferred",
    notes: "Deferred: ITF FFL prohibits redistributing/repackaging raw font binaries across public template packages.",
  },
  {
    id: "switzer",
    family: "Switzer",
    cssStack: '"Switzer", system-ui, sans-serif',
    category: "sans",
    source: "deferred-fontshare",
    license: "ITF Free Font License",
    licenseUrl: "https://www.fontshare.com/fonts/switzer",
    status: "deferred",
    notes: "Deferred: ITF FFL prohibits redistributing/repackaging raw font binaries across public template packages.",
  },
  {
    id: "gambetta",
    family: "Gambetta",
    cssStack: '"Gambetta", Georgia, serif',
    category: "serif",
    source: "deferred-fontshare",
    license: "ITF Free Font License",
    licenseUrl: "https://www.fontshare.com/fonts/gambetta",
    status: "deferred",
    notes: "Deferred: ITF FFL prohibits redistributing/repackaging raw font binaries across public template packages.",
  },
];

export interface V3FontPairing {
  id: string;
  label: string;
  description: string;
  displayFontId: string;
  bodyFontId: string;
  display: string;
  body: string;
  curated?: boolean;
  /** Optional supplemental Google Font IDs loaded on demand alongside display/body. */
  extraFontIds?: string[];
  /** Optional supplemental CSS stack for condensed uppercase UI labels. */
  condensed?: string;
  /** Optional supplemental CSS stack for giant poster headlines. */
  headline?: string;
  /** Optional supplemental CSS stack for editorial serif copy. */
  serif?: string;
}

function stackFor(fontId: string): string {
  const entry = V3_FONT_CATALOGUE.find((f) => f.id === fontId);
  if (!entry) {
    throw new Error(`Unknown v3 font catalogue entry "${fontId}"`);
  }
  return entry.cssStack;
}

export const V3_FONT_PAIRINGS: readonly V3FontPairing[] = [
  // Preserved Milestone 2A pairings (backward compatibility)
  {
    id: "monograph-serif",
    label: "Monograph Serif",
    description: "Playfair Display + Jost (default Alder Architecture pairing)",
    displayFontId: "playfair-display",
    bodyFontId: "jost",
    display: stackFor("playfair-display"),
    body: stackFor("jost"),
  },
  {
    id: "editorial-sans",
    label: "Editorial Sans",
    description: "Clash Display + General Sans",
    displayFontId: "clash-display",
    bodyFontId: "general-sans",
    display: stackFor("clash-display"),
    body: stackFor("general-sans"),
  },
  {
    id: "atelier-sans",
    label: "Atelier Geometric",
    description: "Clash Display + Jost",
    displayFontId: "clash-display",
    bodyFontId: "jost",
    display: stackFor("clash-display"),
    body: stackFor("jost"),
  },

  // Milestone 2B curated combinations (all active SIL OFL 1.1 Google Fonts)
  {
    id: "quiet-luxury",
    label: "Quiet Luxury",
    description: "Instrument Serif + Instrument Sans",
    displayFontId: "instrument-serif",
    bodyFontId: "instrument-sans",
    display: stackFor("instrument-serif"),
    body: stackFor("instrument-sans"),
    curated: true,
  },
  {
    id: "modern-editorial",
    label: "Modern Editorial",
    description: "Newsreader + Manrope",
    displayFontId: "newsreader",
    bodyFontId: "manrope",
    display: stackFor("newsreader"),
    body: stackFor("manrope"),
    curated: true,
  },
  {
    id: "timeless-elegance",
    label: "Timeless Elegance",
    description: "Cormorant Garamond + DM Sans",
    displayFontId: "cormorant-garamond",
    bodyFontId: "dm-sans",
    display: stackFor("cormorant-garamond"),
    body: stackFor("dm-sans"),
    curated: true,
  },
  {
    id: "warm-artisan",
    label: "Warm Artisan",
    description: "Fraunces + DM Sans",
    displayFontId: "fraunces",
    bodyFontId: "dm-sans",
    display: stackFor("fraunces"),
    body: stackFor("dm-sans"),
    curated: true,
  },
  {
    id: "modern-professional",
    label: "Modern Professional",
    description: "Manrope + Manrope",
    displayFontId: "manrope",
    bodyFontId: "manrope",
    display: stackFor("manrope"),
    body: stackFor("manrope"),
    curated: true,
  },
  {
    id: "fashion-editorial",
    label: "Fashion Editorial",
    description: "Bodoni Moda + DM Sans",
    displayFontId: "bodoni-moda",
    bodyFontId: "dm-sans",
    display: stackFor("bodoni-moda"),
    body: stackFor("dm-sans"),
    curated: true,
  },
  {
    id: "swiss-grotesk",
    label: "Swiss Grotesk",
    description: "Space Grotesk + DM Sans",
    displayFontId: "space-grotesk",
    bodyFontId: "dm-sans",
    display: stackFor("space-grotesk"),
    body: stackFor("dm-sans"),
    curated: true,
  },
  {
    id: "avant-editorial",
    label: "Avant Editorial",
    description: "Syne + Instrument Sans",
    displayFontId: "syne",
    bodyFontId: "instrument-sans",
    display: stackFor("syne"),
    body: stackFor("instrument-sans"),
    curated: true,
  },
  {
    id: "editorial-poster",
    label: "Editorial Poster",
    description: "Anton, Bebas Neue, Bodoni Moda + Plus Jakarta Sans",
    displayFontId: "bodoni-moda",
    bodyFontId: "plus-jakarta-sans",
    display: stackFor("bodoni-moda"),
    body: stackFor("plus-jakarta-sans"),
    extraFontIds: ["anton", "bebas-neue", "playfair-display"],
    headline: stackFor("anton"),
    condensed: stackFor("bebas-neue"),
    serif: stackFor("playfair-display"),
    curated: true,
  },
];

export function findV3FontFamily(fontId: string | undefined): V3FontFamilyRecord | undefined {
  return fontId ? V3_FONT_CATALOGUE.find((f) => f.id === fontId) : undefined;
}

export function findV3FontPairing(pairingId: string | undefined): V3FontPairing {
  return V3_FONT_PAIRINGS.find((p) => p.id === pairingId) ?? V3_FONT_PAIRINGS[0];
}

export interface ResolvedV3Fonts {
  pairing: V3FontPairing;
  displayFontId: string;
  bodyFontId: string;
  displayFont: string;
  bodyFont: string;
}

export function resolveV3ActiveFonts(design: DesignConfigV3): ResolvedV3Fonts {
  const pairing = findV3FontPairing(design.fontPairingId);
  let displayFontId = pairing.displayFontId;
  let displayFont = pairing.display;

  if (design.headingFont === "serif") {
    displayFontId = "playfair-display";
    displayFont = stackFor("playfair-display");
  } else if (design.headingFont === "sans") {
    displayFontId = "clash-display";
    displayFont = stackFor("clash-display");
  }

  return {
    pairing,
    displayFontId,
    bodyFontId: pairing.bodyFontId,
    displayFont,
    bodyFont: pairing.body,
  };
}

/**
 * Compute an on-demand Google Fonts stylesheet URL strictly for the active design's
 * display and body font families. Returns null when all active fonts are local or
 * already preloaded in index.html, ensuring the full catalogue is never loaded globally.
 */
export function resolveV3GoogleFontsHref(design: DesignConfigV3): string | null {
  const resolved = resolveV3ActiveFonts(design);
  const activeIds = Array.from(
    new Set([
      resolved.displayFontId,
      resolved.bodyFontId,
      ...(resolved.pairing.extraFontIds ?? []),
    ]),
  );
  const specs: string[] = [];

  for (const id of activeIds) {
    const entry = findV3FontFamily(id);
    if (
      entry &&
      entry.status === "active" &&
      entry.source === "google-fonts" &&
      !entry.preloadedInIndexHtml &&
      entry.googleFontsSpec
    ) {
      specs.push(`family=${entry.googleFontsSpec}`);
    }
  }

  if (specs.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${specs.join("&")}&display=swap`;
}

/**
 * Compute an on-demand Google Fonts stylesheet URL for all active catalogued Google Fonts
 * so the Typography drawer can render authentic specimens for every pairing when opened.
 */
export function resolveV3CatalogueGoogleFontsHref(): string | null {
  const specs: string[] = [];
  for (const entry of V3_FONT_CATALOGUE) {
    if (
      entry.status === "active" &&
      entry.source === "google-fonts" &&
      !entry.preloadedInIndexHtml &&
      entry.googleFontsSpec
    ) {
      specs.push(`family=${entry.googleFontsSpec}`);
    }
  }
  if (specs.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${specs.join("&")}&display=swap`;
}
