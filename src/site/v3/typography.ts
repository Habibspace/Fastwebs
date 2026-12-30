// Centralized curated typography catalogue & active font pairing resolver for Fastwebs v3.
// Pure TypeScript (zero React, zero DOM dependencies).
//
// Design rules:
// - Preserves legacy pairing IDs ("monograph-serif", "editorial-sans", "atelier-sans").
// - Activates verified SIL OFL 1.1 Google Fonts cleanly on demand (never loads the whole catalogue globally).
// - Documents local existing assets and deferred Fontshare candidates with explicit license notes.

import type { DesignConfigV3, TypographyOverridesV3 } from "./types";

export type V3FontLicenseStatus = "active" | "catalogued" | "deferred";
export type V3FontSourceKind = "google-fonts" | "local-existing" | "local-ofl" | "deferred-fontshare";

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
  /** Original, OFL-licensed WOFF2 face stylesheet, requested only when selected. */
  localStylesheet?: string;
  /** True when index.html already preloads this Google Font for legacy v2 templates. */
  preloadedInIndexHtml?: boolean;
  notes: string;
  /** Exact selectable normal weights, not browser-synthesized weights. */
  weights?: readonly number[];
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

  // ---- Typography V2: verified original foundry and Google Fonts releases ----
  {
    id: "ortica", family: "Ortica Linear",
    cssStack: '"Ortica Linear", Georgia, serif', category: "serif",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/collletttivo/ortica/blob/27bf44d3ea5057b7abcd09a8922d43d0b37a4f06/LICENSE.txt", status: "active",
    weights: [300, 400, 700],
    localStylesheet: "/fonts/curated/ortica/faces.css",
    notes: "Expressive botanical serif; regular, light and bold original WOFF2.",
  },
  {
    id: "ronzino", family: "Ronzino",
    cssStack: '"Ronzino", system-ui, sans-serif', category: "sans",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/collletttivo/ronzino/blob/24df8cdde479fef13948de629c3b10849e1dffb5/LICENSE.txt", status: "active",
    weights: [400, 500, 700],
    localStylesheet: "/fonts/curated/ronzino/faces.css",
    notes: "Precise contemporary grotesque with real oblique styles.",
  },
  {
    id: "apfel-grotezk", family: "Apfel Grotezk",
    cssStack: '"Apfel Grotezk", system-ui, sans-serif', category: "sans",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/collletttivo/apfel-grotezk/blob/f245716309ac7f4e6228fb994102252bd660510d/LICENSE.txt", status: "active",
    weights: [400, 500, 700, 800],
    localStylesheet: "/fonts/curated/apfel-grotezk/faces.css",
    notes: "Round, airy geometric grotesque; four original weights.",
  },
  {
    id: "bricolage-grotesque", family: "Bricolage Grotesque",
    cssStack: '"Bricolage Grotesque", system-ui, sans-serif', category: "sans",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/google/fonts/blob/main/ofl/bricolagegrotesque/OFL.txt", status: "active",
    weights: [400, 500, 600, 700, 800],
    localStylesheet: "/fonts/curated/bricolagegrotesque/faces.css",
    notes: "Expressive optical-size variable grotesque for creative studios.",
  },
  {
    id: "italiana", family: "Italiana",
    cssStack: '"Italiana", Georgia, serif', category: "serif",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/google/fonts/blob/main/ofl/italiana/OFL.txt", status: "active",
    weights: [400],
    localStylesheet: "/fonts/curated/italiana/faces.css",
    notes: "Delicate single-weight display serif for hospitality and luxury.",
  },
  {
    id: "unbounded", family: "Unbounded",
    cssStack: '"Unbounded", system-ui, sans-serif', category: "display",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/google/fonts/blob/main/ofl/unbounded/OFL.txt", status: "active",
    weights: [400, 500, 600, 700, 800],
    localStylesheet: "/fonts/curated/unbounded/faces.css",
    notes: "Wide experimental lettering for cinematic and futuristic headlines.",
  },
  {
    id: "gloock", family: "Gloock",
    cssStack: '"Gloock", Georgia, serif', category: "serif",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/google/fonts/blob/main/ofl/gloock/OFL.txt", status: "active",
    weights: [400],
    localStylesheet: "/fonts/curated/gloock/faces.css",
    notes: "Dramatic high-contrast editorial serif.",
  },
  {
    id: "young-serif", family: "Young Serif",
    cssStack: '"Young Serif", Georgia, serif', category: "serif",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/google/fonts/blob/main/ofl/youngserif/OFL.txt", status: "active",
    weights: [400],
    localStylesheet: "/fonts/curated/youngserif/faces.css",
    notes: "Warm characterful display serif for boutique brands.",
  },
  {
    id: "spectral", family: "Spectral",
    cssStack: '"Spectral", Georgia, serif', category: "serif",
    source: "local-ofl", license: "SIL OFL 1.1",
    licenseUrl: "https://github.com/google/fonts/blob/main/ofl/spectral/OFL.txt", status: "active",
    weights: [400, 500, 600, 700],
    localStylesheet: "/fonts/curated/spectral/faces.css",
    notes: "Readable editorial text serif with italic for long-form content.",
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
  /** New opt-in creative presets apply the selected display role to cinematic/poster headings. */
  creative?: boolean;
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
  {
    id: "botanical-editorial", label: "Botanical Editorial", description: "Ortica + Ronzino — architecture, editorial and design studios.",
    displayFontId: "ortica", bodyFontId: "ronzino",
    display: stackFor("ortica"), body: stackFor("ronzino"),
    curated: true, creative: true,
  },
  {
    id: "soft-modernism", label: "Soft Modernism", description: "Apfel Grotezk + Ronzino — rounded creative identity with an understated grotesque body.",
    displayFontId: "apfel-grotezk", bodyFontId: "ronzino",
    display: stackFor("apfel-grotezk"), body: stackFor("ronzino"),
    curated: true, creative: true,
  },
  {
    id: "luxury-atelier", label: "Luxury Atelier", description: "Italiana + Manrope — fine-line luxury, hospitality and fashion.",
    displayFontId: "italiana", bodyFontId: "manrope",
    display: stackFor("italiana"), body: stackFor("manrope"),
    curated: true, creative: true,
  },
  {
    id: "creative-workshop", label: "Creative Workshop", description: "Bricolage Grotesque + DM Sans — expressive creative portfolios and studios.",
    displayFontId: "bricolage-grotesque", bodyFontId: "dm-sans",
    display: stackFor("bricolage-grotesque"), body: stackFor("dm-sans"),
    curated: true, creative: true,
  },
  {
    id: "future-cinema", label: "Future Cinema", description: "Unbounded + Instrument Sans — wide cinematic and futuristic type.",
    displayFontId: "unbounded", bodyFontId: "instrument-sans",
    display: stackFor("unbounded"), body: stackFor("instrument-sans"),
    curated: true, creative: true,
  },
  {
    id: "dramatic-editorial", label: "Dramatic Editorial", description: "Gloock + Manrope — strong contrast for magazines, interiors and estates.",
    displayFontId: "gloock", bodyFontId: "manrope",
    display: stackFor("gloock"), body: stackFor("manrope"),
    curated: true, creative: true,
  },
  {
    id: "boutique-character", label: "Boutique Character", description: "Young Serif + DM Sans — distinctive warm shops and hospitality.",
    displayFontId: "young-serif", bodyFontId: "dm-sans",
    display: stackFor("young-serif"), body: stackFor("dm-sans"),
    curated: true, creative: true,
  },
  {
    id: "editorial-reading", label: "Editorial Reading", description: "Apfel Grotezk + Spectral — modern headlines and long-form editorial reading.",
    displayFontId: "apfel-grotezk", bodyFontId: "spectral",
    display: stackFor("apfel-grotezk"), body: stackFor("spectral"),
    curated: true, creative: true,
  },
];

export function findV3FontFamily(fontId: string | undefined): V3FontFamilyRecord | undefined {
  return fontId ? V3_FONT_CATALOGUE.find((f) => f.id === fontId) : undefined;
}

export function findV3FontPairing(pairingId: string | undefined): V3FontPairing {
  return V3_FONT_PAIRINGS.find((p) => p.id === pairingId) ?? V3_FONT_PAIRINGS[0];
}

export const V3_TYPOGRAPHY_ROLES = ["display", "heading", "body", "accent"] as const;
export type V3TypographyRole = typeof V3_TYPOGRAPHY_ROLES[number];

const LEGACY_WEIGHTS: Record<string, readonly number[]> = {
  "instrument-serif": [400], "instrument-sans": [400,500,600],
  newsreader: [400,500,600], manrope: [400,500,600],
  "cormorant-garamond": [400,500,600], "dm-sans": [400,500,600],
  fraunces: [400,500,600], "bodoni-moda": [400,500,600],
  "playfair-display": [400,500,600], jost: [300,400,500],
  "clash-display": [200,300,400,500,600,700], "general-sans": [300,400,500,600,700],
  "space-grotesk": [400,500,600,700], syne: [500,600,700,800],
  anton: [400], "bebas-neue": [400], "plus-jakarta-sans": [300,400,500,600,700],
};
const BODY_FONTS = new Set([
  "instrument-sans","newsreader","manrope","dm-sans","jost","general-sans",
  "space-grotesk","plus-jakarta-sans","ronzino","apfel-grotezk","bricolage-grotesque","spectral",
]);

export function canUseV3Font(role: V3TypographyRole, id: unknown): id is string {
  return typeof id === "string" && findV3FontFamily(id)?.status === "active"
    && (role !== "body" || BODY_FONTS.has(id));
}

export function v3FontWeights(fontId: string): readonly number[] {
  const entry = findV3FontFamily(fontId);
  return entry?.status === "active" ? (entry.weights ?? LEGACY_WEIGHTS[fontId] ?? [400]) : [];
}

export interface ResolvedV3Fonts {
  pairing: V3FontPairing;
  displayFontId: string;
  headingFontId: string;
  bodyFontId: string;
  accentFontId?: string;
  displayFont: string;
  headingFont: string;
  bodyFont: string;
  accentFont: string;
  /** Preserve legacy poster and cinematic styles unless deliberately overridden. */
  creativeDisplay: boolean;
  overrideHeading: boolean;
}

export function resolveV3ActiveFonts(design: DesignConfigV3): ResolvedV3Fonts {
  const pairing = findV3FontPairing(design.fontPairingId);
  const authoredDisplayId = design.headingFont === "serif" ? "playfair-display"
    : design.headingFont === "sans" ? "clash-display" : pairing.displayFontId;
  const t = design.typography;
  const displayFontId = canUseV3Font("display", t?.displayFontId) ? t.displayFontId : authoredDisplayId;
  const headingFontId = canUseV3Font("heading", t?.headingFontId) ? t.headingFontId : authoredDisplayId;
  const bodyFontId = canUseV3Font("body", t?.bodyFontId) ? t.bodyFontId : pairing.bodyFontId;
  const accentFontId = canUseV3Font("accent", t?.accentFontId) ? t.accentFontId : undefined;
  return {
    pairing, displayFontId, headingFontId, bodyFontId, accentFontId,
    displayFont: stackFor(displayFontId), headingFont: stackFor(headingFontId),
    bodyFont: stackFor(bodyFontId), accentFont: accentFontId ? stackFor(accentFontId) : stackFor(bodyFontId),
    creativeDisplay: Boolean(t?.displayFontId || pairing.creative),
    overrideHeading: Boolean(t?.headingFontId || t?.displayFontId),
  };
}

const ROLE_KEYS = ["displayFontId", "headingFontId", "bodyFontId", "accentFontId"] as const;
const TYPOGRAPHY_KEYS = new Set([...ROLE_KEYS, "scale", "displayWeight", "headingWeight", "tracking", "leading"]);

/** Strict new-field parsing, with no effect on absent/legacy design settings. */
export function parseV3Typography(raw: unknown, design: DesignConfigV3): TypographyOverridesV3 | undefined | null {
  if (raw === undefined) return undefined;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  if (Object.keys(source).some(key => !TYPOGRAPHY_KEYS.has(key))) return null;
  const next: TypographyOverridesV3 = {};
  for (let i = 0; i < ROLE_KEYS.length; i++) {
    const key = ROLE_KEYS[i];
    const value = source[key];
    if (value === undefined) continue;
    if (!canUseV3Font(V3_TYPOGRAPHY_ROLES[i], value)) return null;
    next[key] = value;
  }
  if (source.scale !== undefined) {
    if (source.scale !== "compact" && source.scale !== "balanced" && source.scale !== "expressive") return null;
    next.scale = source.scale;
  }
  if (source.tracking !== undefined) {
    if (source.tracking !== "tight" && source.tracking !== "natural" && source.tracking !== "open") return null;
    next.tracking = source.tracking;
  }
  if (source.leading !== undefined) {
    if (source.leading !== "compact" && source.leading !== "balanced" && source.leading !== "relaxed") return null;
    next.leading = source.leading;
  }
  const resolved = resolveV3ActiveFonts({ ...design, typography: next });
  for (const [key, id] of [["displayWeight", resolved.displayFontId], ["headingWeight", resolved.headingFontId]] as const) {
    const value = source[key];
    if (value === undefined) continue;
    if (typeof value !== "number" || !v3FontWeights(id).includes(value)) return null;
    next[key] = value;
  }
  return Object.keys(next).length ? next : undefined;
}

/** Drop only unsupported weights when a role changes; all controls remain one document edit. */
export function reconcileV3Typography(design: DesignConfigV3, patch: Partial<TypographyOverridesV3>): TypographyOverridesV3 | undefined {
  const next = { ...design.typography, ...patch };
  for (const key of Object.keys(next) as (keyof TypographyOverridesV3)[]) if (next[key] === undefined) delete next[key];
  const fonts = resolveV3ActiveFonts({ ...design, typography: next });
  if (next.displayWeight !== undefined && !v3FontWeights(fonts.displayFontId).includes(next.displayWeight)) delete next.displayWeight;
  if (next.headingWeight !== undefined && !v3FontWeights(fonts.headingFontId).includes(next.headingWeight)) delete next.headingWeight;
  const parsed = parseV3Typography(next, design);
  return parsed === null ? design.typography : parsed;
}

/** Build a stylesheet URL from active font IDs only; browser selects used weights/subsets. */
export function resolveV3FontIdsHref(ids: readonly string[]): string | null {
  const specs = Array.from(new Set(ids)).flatMap(id => {
    const entry = findV3FontFamily(id);
    return entry?.status === "active" && entry.source === "google-fonts" && !entry.preloadedInIndexHtml && entry.googleFontsSpec
      ? [`family=${entry.googleFontsSpec}`] : [];
  });
  return specs.length ? `https://fonts.googleapis.com/css2?${specs.join("&")}&display=swap` : null;
}

function resolveActiveFontIds(design: DesignConfigV3): string[] {
  const fonts = resolveV3ActiveFonts(design);
  return [
    fonts.displayFontId, fonts.headingFontId, fonts.bodyFontId,
    ...(fonts.accentFontId ? [fonts.accentFontId] : []), ...(fonts.pairing.extraFontIds ?? []),
  ];
}

export function resolveV3GoogleFontsHref(design: DesignConfigV3): string | null {
  return resolveV3FontIdsHref(resolveActiveFontIds(design));
}

/** Native font-face CSS is fetched only for selected local OFL families. */
export function resolveV3LocalFontHrefs(design: DesignConfigV3): string[] {
  return Array.from(new Set(resolveActiveFontIds(design).flatMap(id => {
    const entry = findV3FontFamily(id);
    return entry?.status === "active" && entry.localStylesheet ? [entry.localStylesheet] : [];
  })));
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
