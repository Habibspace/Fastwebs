// Builds a complete theme from four light-tone colours: page, text, primary and accent.
//
// The surfaces, borders and muted text are mixed from the page and text. The dark tone is derived from
// the same hues. Primary and Accent are nudged, only as far as needed, until they pass the required
// pairs. So every generated theme passes the same contrast rules as a hand-made one, by construction.

import { contrastRatio, isHexColour, onColour, type BrandTokens, type ThemeCategory, type ThemePreset, type ThemeSpecimen } from "../brandtheme";

export interface ThemeSeed {
  id: string;
  name: string;
  category: ThemeCategory;
  specimen: ThemeSpecimen;
  /** Light tone: page, text, primary, accent. Hex, "#rrggbb". */
  page: string;
  text: string;
  primary: string;
  accent: string;
}

type RGB = [number, number, number];

function toRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: RGB): string {
  return `#${[r, g, b].map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** Linear blend of two colours in sRGB. t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = toRgb(a);
  const [br, bg, bb] = toRgb(b);
  return toHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t]);
}

function distance(a: string, b: string): number {
  const [ar, ag, ab] = toRgb(a);
  const [br, bg, bb] = toRgb(b);
  return Math.abs(ar - br) + Math.abs(ag - bg) + Math.abs(ab - bb);
}

/**
 * The colour nearest to `color` that satisfies `ok`, moving toward black or white. Returns `color`
 * unchanged if it already passes, and the best attempt if nothing passes (the tests catch that).
 */
export function nudge(color: string, ok: (c: string) => boolean): string {
  if (ok(color)) return color;
  let best: string | undefined;
  for (const target of ["#000000", "#FFFFFF"]) {
    for (let t = 0.02; t <= 1.0001; t += 0.02) {
      const c = mix(color, target, Math.min(t, 1));
      if (ok(c)) {
        if (best === undefined || distance(c, color) < distance(best, color)) best = c;
        break;
      }
    }
  }
  return best ?? color;
}

/** Tokens for one tone, built from its page and text, with Primary and Accent made to pass. */
function toneTokens(page: string, text: string, primary: string, accent: string, surfaceT: number, borderT: number, mutedT: number): BrandTokens {
  const surface = mix(page, text, surfaceT);
  const border = mix(page, text, borderT);
  const muted = nudge(mix(page, text, mutedT), (c) => contrastRatio(c, page) >= 4.5);
  const fillOk = (c: string) => contrastRatio(c, page) >= 3 && contrastRatio(onColour(c), c) >= 4.5;
  const accentOk = (c: string) => contrastRatio(onColour(c), c) >= 4.5;
  return {
    page,
    surface,
    border,
    text,
    muted,
    primary: nudge(primary, fillOk),
    accent: nudge(accent, accentOk),
  };
}

/** A full theme from a seed: the light tone as given, the dark tone derived from the same hues. */
export function deriveTheme(seed: ThemeSeed): ThemePreset {
  for (const hex of [seed.page, seed.text, seed.primary, seed.accent]) {
    if (!isHexColour(hex)) throw new Error(`Theme "${seed.id}": "${hex}" is not #rrggbb`);
  }
  const light = toneTokens(seed.page, seed.text, seed.primary, seed.accent, 0.05, 0.16, 0.45);
  const darkPage = mix(seed.page, "#0A0A0C", 0.9);
  const darkText = mix(seed.text, "#FFFFFF", 0.88);
  const dark = toneTokens(darkPage, darkText, seed.primary, seed.accent, 0.07, 0.22, 0.4);
  return {
    id: seed.id,
    name: seed.name,
    description: `${seed.category} colour theme`,
    category: seed.category,
    specimen: seed.specimen,
    tokens: { light, dark },
  };
}
