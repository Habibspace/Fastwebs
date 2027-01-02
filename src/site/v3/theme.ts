// Pure v3 design token & CSS variable resolver (zero React, zero DOM dependencies).
// Derives complete light/dark surface, ink, primary, accent, typography, and spacing variables
// strictly from WebsiteDocumentV3.design + SectionStyle.

import { onColour, resolveTokens, type BrandScheme } from "../brandtheme";
import { findThemePreset } from "../themeCatalogue";
import type { SectionSpacing, SectionStyle, SiteTheme } from "../sharedTypes";
import type { BrandV3, DesignConfigV3 } from "./types";
import {
  V3_FONT_PAIRINGS,
  resolveV3ActiveFonts,
  type V3FontPairing,
} from "./typography";

export { V3_FONT_PAIRINGS, type V3FontPairing };

export interface V3PaletteTokens {
  id: string;
  name: string;
  description: string;
  schemes: Record<
    BrandScheme,
    {
      bg: string;
      surface: string;
      surfaceMuted: string;
      border: string;
      borderStrong: string;
      text: string;
      textMuted: string;
      primary: string;
      onPrimary: string;
      accent: string;
      onAccent: string;
    }
  >;
}

export const V3_PALETTES: readonly V3PaletteTokens[] = [
  {
    id: "travertine-ink",
    name: "Travertine & Ink",
    description: "Warm stone paper, mineral charcoal ink, and kiln-fired bronze",
    schemes: {
      light: {
        bg: "#F6F3EC",
        surface: "#ECE7DC",
        surfaceMuted: "#E2DBD0",
        border: "#D5CEC0",
        borderStrong: "#9B9384",
        text: "#1B1916",
        textMuted: "#59544C",
        primary: "#1F2A24",
        onPrimary: "#F8F6F1",
        accent: "#8F4A2B",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#141311",
        surface: "#1E1C19",
        surfaceMuted: "#282521",
        border: "#38332D",
        borderStrong: "#6D6458",
        text: "#F3EFE7",
        textMuted: "#B7AFA2",
        primary: "#D8CEBE",
        onPrimary: "#141311",
        accent: "#D9865B",
        onAccent: "#141311",
      },
    },
  },
  {
    id: "slate-stone",
    name: "Slate & Stone",
    description: "Architectural plaster, deep graphite, and Nordic cobalt",
    schemes: {
      light: {
        bg: "#F4F5F7",
        surface: "#EAEDF0",
        surfaceMuted: "#DFE3E8",
        border: "#CFD5DD",
        borderStrong: "#8B95A3",
        text: "#14191F",
        textMuted: "#4E5866",
        primary: "#1D3557",
        onPrimary: "#FFFFFF",
        accent: "#A4482D",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#0F1419",
        surface: "#182028",
        surfaceMuted: "#212B35",
        border: "#303D4A",
        borderStrong: "#627386",
        text: "#EFF2F5",
        textMuted: "#A5B0BD",
        primary: "#D4E0ED",
        onPrimary: "#0F1419",
        accent: "#E28364",
        onAccent: "#0F1419",
      },
    },
  },
  {
    id: "alabaster-bronze",
    name: "Alabaster & Bronze",
    description: "Linen ivory paper, espresso ink, and patinated brass",
    schemes: {
      light: {
        bg: "#FAF7F1",
        surface: "#F2ECE1",
        surfaceMuted: "#E7DFD0",
        border: "#D9CFC0",
        borderStrong: "#9B8F7C",
        text: "#201B16",
        textMuted: "#60574B",
        primary: "#2C241E",
        onPrimary: "#FAF7F1",
        accent: "#7D562E",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#171410",
        surface: "#221D17",
        surfaceMuted: "#2D261E",
        border: "#42382D",
        borderStrong: "#7A6A58",
        text: "#F5EFE5",
        textMuted: "#BCAFA0",
        primary: "#E5D7C3",
        onPrimary: "#171410",
        accent: "#CFA268",
        onAccent: "#171410",
      },
    },
  },
  {
    id: "obsidian-ivory",
    name: "Obsidian & Ivory",
    description: "High-contrast monograph ink with warm bone surfaces",
    schemes: {
      light: {
        bg: "#F8F7F4",
        surface: "#EFECE6",
        surfaceMuted: "#E4E0D8",
        border: "#D3CEC4",
        borderStrong: "#8B867D",
        text: "#121211",
        textMuted: "#55534D",
        primary: "#121211",
        onPrimary: "#F8F7F4",
        accent: "#9E3B28",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#111110",
        surface: "#1B1B19",
        surfaceMuted: "#262522",
        border: "#373632",
        borderStrong: "#6D6B64",
        text: "#F5F3EE",
        textMuted: "#ADA9A0",
        primary: "#F5F3EE",
        onPrimary: "#111110",
        accent: "#E47E68",
        onAccent: "#111110",
      },
    },
  },
  {
    id: "ivory-forest",
    name: "Ivory & Forest",
    description: "Warm ivory plaster, sculpted sand, muted olive, deep forest, and near-black ink",
    schemes: {
      light: {
        bg: "#F5F2EA",
        surface: "#EDE7DA",
        surfaceMuted: "#E4DBC9",
        border: "#D7C9B5",
        borderStrong: "#777B65",
        text: "#1C201D",
        textMuted: "#565A48",
        primary: "#353B32",
        onPrimary: "#F5F2EA",
        accent: "#5D614D",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#1C201D",
        surface: "#262B25",
        surfaceMuted: "#353B32",
        border: "#444B40",
        borderStrong: "#777B65",
        text: "#F5F2EA",
        textMuted: "#CCC3B2",
        primary: "#D7C9B5",
        onPrimary: "#1C201D",
        accent: "#A7AC93",
        onAccent: "#1C201D",
      },
    },
  },
  {
    id: "rose-editorial",
    name: "Rose & Editorial",
    description: "Warm blush ivory canvas, deep espresso ink, and editorial rose crimson",
    schemes: {
      light: {
        bg: "#FDF4ED",
        surface: "#F8E8E3",
        surfaceMuted: "#F1DCD6",
        border: "#E8CEC8",
        borderStrong: "#B77E89",
        text: "#242220",
        textMuted: "#655550",
        primary: "#A53C55",
        onPrimary: "#FFFFFF",
        accent: "#AD425B",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#1B1617",
        surface: "#251E20",
        surfaceMuted: "#302629",
        border: "#433438",
        borderStrong: "#7B5D65",
        text: "#FAF4F1",
        textMuted: "#CBB8B2",
        primary: "#E9A3B3",
        onPrimary: "#1B1617",
        accent: "#F2B5C2",
        onAccent: "#1B1617",
      },
    },
  },
  {
    id: "ember-hearth",
    name: "Ember & Hearth",
    description: "Warm cream linen, deep oak bark ink, and wood-fired terracotta",
    schemes: {
      light: {
        bg: "#FBF7F0",
        surface: "#F5EEE3",
        surfaceMuted: "#ECE2D2",
        border: "#E4D8C7",
        borderStrong: "#A8927E",
        text: "#2F2018",
        textMuted: "#655144",
        primary: "#2F2018",
        onPrimary: "#FBF7F0",
        accent: "#A84C26",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#1C1410",
        surface: "#281D17",
        surfaceMuted: "#36281F",
        border: "#46362C",
        borderStrong: "#806C5C",
        text: "#FAF0E2",
        textMuted: "#CEB9A4",
        primary: "#FAF0E2",
        onPrimary: "#1C1410",
        accent: "#E89664",
        onAccent: "#1C1410",
      },
    },
  },
  {
    id: "navy-bronze",
    name: "Navy & Bronze",
    description: "Warm ivory stationery, deep navy counsel ink, and restrained bronze accents",
    schemes: {
      light: {
        bg: "#FAF7F1",
        surface: "#F4F0E7",
        surfaceMuted: "#E9E3D6",
        border: "#DDD5C5",
        borderStrong: "#968C78",
        text: "#101C33",
        textMuted: "#505460",
        primary: "#101C33",
        onPrimary: "#FAF7F1",
        accent: "#7A5426",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#0B1324",
        surface: "#121E36",
        surfaceMuted: "#1B2A46",
        border: "#283858",
        borderStrong: "#647492",
        text: "#F6F1E6",
        textMuted: "#B4BAC7",
        primary: "#E9DFCE",
        onPrimary: "#0B1324",
        accent: "#D4AA73",
        onAccent: "#101C33",
      },
    },
  },
  {
    id: "paper-vermilion",
    name: "Paper & Vermilion",
    description: "Warm gallery paper, crisp monograph ink, and restrained vermilion accents",
    schemes: {
      light: {
        bg: "#EFEEEA",
        surface: "#E6E4DF",
        surfaceMuted: "#DCDAD4",
        border: "#D5D3CD",
        borderStrong: "#96948E",
        text: "#161616",
        textMuted: "#575550",
        primary: "#161616",
        onPrimary: "#EFEEEA",
        accent: "#B63A24",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#161616",
        surface: "#202020",
        surfaceMuted: "#2C2C2C",
        border: "#3C3C3A",
        borderStrong: "#787670",
        text: "#EFEEEA",
        textMuted: "#C2BFB8",
        primary: "#EFEEEA",
        onPrimary: "#161616",
        accent: "#EE755C",
        onAccent: "#161616",
      },
    },
  },
  {
    id: "steel-alabaster",
    name: "Steel & Alabaster",
    description: "Crisp white paper, charcoal ink, and restrained architectural steel-blue",
    schemes: {
      light: {
        bg: "#FFFFFF",
        surface: "#F3F4F6",
        surfaceMuted: "#E8EAEE",
        border: "#E5E7EB",
        borderStrong: "#B8C0CC",
        text: "#1D1F22",
        textMuted: "#5F6670",
        primary: "#22252A",
        onPrimary: "#FFFFFF",
        accent: "#446E8C",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#26282B",
        surface: "#303338",
        surfaceMuted: "#3A3E44",
        border: "#444850",
        borderStrong: "#6B727E",
        text: "#FFFFFF",
        textMuted: "#C4C9D0",
        primary: "#FFFFFF",
        onPrimary: "#1D1F22",
        accent: "#8BB6D3",
        onAccent: "#14191F",
      },
    },
  },
  {
    id: "cream-crimson",
    name: "Cream & Crimson",
    description: "Warm archival cream, charcoal ink, and signature vermilion-crimson accents",
    schemes: {
      light: {
        bg: "#F4F1EA",
        surface: "#EAE6DD",
        surfaceMuted: "#E0DDD5",
        border: "#D5CEC2",
        borderStrong: "#9E9689",
        text: "#1A1A1A",
        textMuted: "#5A554E",
        primary: "#D31D21",
        onPrimary: "#FFFFFF",
        accent: "#D31D21",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#141414",
        surface: "#1E1C1A",
        surfaceMuted: "#292623",
        border: "#3A3631",
        borderStrong: "#6E675E",
        text: "#F4F1EA",
        textMuted: "#C2BCB2",
        primary: "#D31D21",
        onPrimary: "#FFFFFF",
        accent: "#E04145",
        onAccent: "#FFFFFF",
      },
    },
  },
  {
    id: "ivory-terracotta",
    name: "Ivory & Terracotta",
    description: "Warm ivory paper, sand and charcoal with a restrained clay accent",
    schemes: {
      light: {
        bg: "#F3F0E9", surface: "#EAE1D4", surfaceMuted: "#D7C9B5",
        border: "#D7C9B5", borderStrong: "#998A77", text: "#34332F", textMuted: "#5D5245",
        primary: "#34332F", onPrimary: "#FFFFFF", accent: "#87533A", onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#181613", surface: "#24201C", surfaceMuted: "#302923",
        border: "#423932", borderStrong: "#857363", text: "#F3F0E9", textMuted: "#C2B4A2",
        primary: "#D7C9B5", onPrimary: "#181613", accent: "#CC997D", onAccent: "#181613",
      },
    },
  },
  {
    id: "porcelain-gold",
    name: "Porcelain & Gold",
    description: "White canvas, confident near-black typography, and warm architectural gold",
    schemes: {
      light: {
        bg: "#FFFFFF", surface: "#F6F6F5", surfaceMuted: "#EEEEEB",
        border: "#D8D8D6", borderStrong: "#90908E", text: "#20201E", textMuted: "#5C5C57",
        primary: "#191919", onPrimary: "#FFFFFF", accent: "#986420", onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#161615", surface: "#242423", surfaceMuted: "#333331",
        border: "#555552", borderStrong: "#898986", text: "#F4F4F2", textMuted: "#BABAB5",
        primary: "#FFFFFF", onPrimary: "#191919", accent: "#D6A453", onAccent: "#191919",
      },
    },
  },
  {
    id: "champagne-espresso",
    name: "Champagne & Espresso",
    description: "Gallery white, warm ivory, dark espresso and brushed champagne accents",
    schemes: {
      light: { bg:"#FFFEFC",surface:"#FAF6EE",surfaceMuted:"#EEE6DA",border:"#E1D7C8",borderStrong:"#A49A89",text:"#191511",textMuted:"#665B4F",primary:"#191511",onPrimary:"#FFFEFC",accent:"#8A601E",onAccent:"#FFFFFF" },
      dark: { bg:"#15110F",surface:"#201914",surfaceMuted:"#30251C",border:"#423629",borderStrong:"#817362",text:"#FCF5E9",textMuted:"#C6B9A6",primary:"#FCF5E9",onPrimary:"#191511",accent:"#E1B977",onAccent:"#201914" },
    },
  },
  {
    id: "midnight-luxury",
    name: "Midnight Luxury",
    description: "Obsidian espresso atmosphere, warm ivory stone contrast, and brushed champagne gold",
    schemes: {
      light: {
        bg: "#F6F2EA",
        surface: "#ECE5D8",
        surfaceMuted: "#E2D9C8",
        border: "#D3C8B5",
        borderStrong: "#958872",
        text: "#181512",
        textMuted: "#5A5247",
        primary: "#181512",
        onPrimary: "#F6F2EA",
        accent: "#8C6528",
        onAccent: "#FFFFFF",
      },
      dark: {
        bg: "#0D0B09",
        surface: "#16130F",
        surfaceMuted: "#211C16",
        border: "#332B21",
        borderStrong: "#6E5D46",
        text: "#F3EDE2",
        textMuted: "#B8AD9B",
        primary: "#DFBA7B",
        onPrimary: "#14100B",
        accent: "#D9B273",
        onAccent: "#14100B",
      },
    },
  },
];

const SPACING_PADDING_MAP: Record<SectionSpacing, string> = {
  default: "clamp(3.75rem, 6.5vw, 5.75rem)",
  roomy: "clamp(4.75rem, 8vw, 7rem)",
  spacious: "clamp(6rem, 10vw, 8.75rem)",
};

export function findV3Palette(paletteId: string | undefined): V3PaletteTokens {
  return V3_PALETTES.find((p) => p.id === paletteId) ?? V3_PALETTES[0];
}

export function resolveV3Fonts(design: DesignConfigV3): {
  displayFont: string;
  bodyFont: string;
} {
  const { displayFont, bodyFont } = resolveV3ActiveFonts(design);
  return { displayFont, bodyFont };
}

function resolveSchemeColors(design: DesignConfigV3, scheme: SiteTheme) {
  if (design.brandTheme) {
    const preset = findThemePreset(design.brandTheme.preset);
    if (preset) {
      const tokens = resolveTokens(preset.tokens[scheme], {
        primary: design.brandTheme.primary,
        accent: design.brandTheme.accent,
      });
      return {
        bg: tokens.page,
        surface: tokens.surface,
        surfaceMuted: tokens.surface,
        border: tokens.border,
        borderStrong: tokens.muted,
        text: tokens.text,
        textMuted: tokens.muted,
        primary: tokens.primary,
        onPrimary: onColour(tokens.primary),
        accent: tokens.accent,
        onAccent: onColour(tokens.accent),
      };
    }
  }
  const palette = findV3Palette(design.paletteId);
  return palette.schemes[scheme];
}

export interface ResolvedV3DesignVars {
  scheme: SiteTheme;
  displayFont: string;
  bodyFont: string;
  vars: Record<string, string>;
}

/**
 * Resolve complete scoped CSS variables for the rendered v3 website container.
 * Sets explicit `--v3-*` tokens plus neutral bridge variables so nested elements never
 * inherit platform or template leakage.
 */
export function resolveV3DesignVars(design: DesignConfigV3): ResolvedV3DesignVars {
  const scheme: SiteTheme = design.theme === "dark" ? "dark" : "light";
  const current = resolveSchemeColors(design, scheme);
  const inverse = resolveSchemeColors(design, scheme === "dark" ? "light" : "dark");
  const activeFonts = resolveV3ActiveFonts(design);
  const { displayFont, bodyFont, pairing } = activeFonts;

  const vars: Record<string, string> = {
    "--v3-bg": current.bg,
    "--v3-surface": current.surface,
    "--v3-surface-muted": current.surfaceMuted,
    "--v3-border": current.border,
    "--v3-border-strong": current.borderStrong,
    "--v3-text": current.text,
    "--v3-text-muted": current.textMuted,
    "--v3-bg-inverse": inverse.bg,
    "--v3-text-inverse": inverse.text,
    "--v3-primary": current.primary,
    "--v3-on-primary": current.onPrimary,
    "--v3-accent": current.accent,
    "--v3-on-accent": current.onAccent,
    "--v3-font-display": displayFont,
    "--v3-font-body": bodyFont,
    "--v3-font-heading": activeFonts.headingFont,
    "--v3-font-accent": activeFonts.accentFont,
    ...(design.typography?.displayWeight !== undefined ? { "--v3-display-weight": String(design.typography.displayWeight) } : {}),
    ...(design.typography?.headingWeight !== undefined ? { "--v3-heading-weight": String(design.typography.headingWeight) } : {}),
    "--v3-font-headline": design.typography?.displayFontId ? displayFont : (pairing.headline ?? displayFont),
    "--v3-font-condensed": pairing.condensed ?? bodyFont,
    "--v3-font-serif": pairing.serif ?? displayFont,
    "--v3-content-max": "80rem",
    "--v3-section-py": SPACING_PADDING_MAP.default,
    // Keep legacy styleClasses/utilities aligned if nested rules read --color-* inside v3 scope.
    "--color-surface-page": current.bg,
    "--color-surface-subtle": current.surface,
    "--color-surface-muted": current.surfaceMuted,
    "--color-text-primary": current.text,
    "--color-text-muted": current.textMuted,
    "--color-border-subtle": current.border,
  };

  return { scheme, displayFont, bodyFont, vars };
}

/**
 * Compute per-section CSS custom properties from SectionStyle (`tone` + `spacing`).
 * Returns undefined when no section-level override is needed.
 */
export function resolveV3SectionVars(
  design: DesignConfigV3,
  style: SectionStyle | undefined,
): Record<string, string> | undefined {
  if (!style) return undefined;
  const vars: Record<string, string> = {};

  if (style.spacing && style.spacing !== "default") {
    vars["--v3-section-py"] = SPACING_PADDING_MAP[style.spacing];
  }

  const baseScheme: SiteTheme = design.theme === "dark" ? "dark" : "light";
  if (style.tone === "soft") {
    const c = resolveSchemeColors(design, baseScheme);
    vars["--v3-bg"] = c.surface;
    vars["--v3-surface"] = c.surfaceMuted;
    vars["--color-surface-page"] = c.surface;
  } else if (style.tone === "muted") {
    const c = resolveSchemeColors(design, baseScheme);
    vars["--v3-bg"] = c.surfaceMuted;
    vars["--v3-surface"] = c.bg;
    vars["--color-surface-page"] = c.surfaceMuted;
  } else if (style.tone === "contrast") {
    const invertedScheme: SiteTheme = baseScheme === "dark" ? "light" : "dark";
    const inv = resolveSchemeColors(design, invertedScheme);
    const rev = resolveSchemeColors(design, baseScheme);
    vars["--v3-bg"] = inv.bg;
    vars["--v3-surface"] = inv.surface;
    vars["--v3-surface-muted"] = inv.surfaceMuted;
    vars["--v3-border"] = inv.border;
    vars["--v3-border-strong"] = inv.borderStrong;
    vars["--v3-text"] = inv.text;
    vars["--v3-text-muted"] = inv.textMuted;
    vars["--v3-bg-inverse"] = rev.bg;
    vars["--v3-text-inverse"] = rev.text;
    vars["--v3-primary"] = inv.primary;
    vars["--v3-on-primary"] = inv.onPrimary;
    vars["--v3-accent"] = inv.accent;
    vars["--v3-on-accent"] = inv.onAccent;
    vars["--color-surface-page"] = inv.bg;
    vars["--color-text-primary"] = inv.text;
  }

  return Object.keys(vars).length > 0 ? vars : undefined;
}

/** Replace safe brand tokens (`{{name}}`, `{{phone}}`, `{{email}}`, `{{address}}`, `{{hours}}`) in a single pass. */
export function interpolateBrandTokens(text: string, brand: BrandV3): string {
  if (!text || !text.includes("{{")) return text;
  return text.replace(/\{\{(name|phone|email|address|hours)\}\}/g, (_match, key: string) => {
    switch (key) {
      case "name":
        return brand.name;
      case "phone":
        return brand.phone;
      case "email":
        return brand.email;
      case "address":
        return brand.address ?? "";
      case "hours":
        return brand.hours ?? "";
      default:
        return "";
    }
  });
}
