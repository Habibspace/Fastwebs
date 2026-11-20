// The one global theme collection, shared by every template. Add themes in this folder only:
// the two plain themes in base.ts, hand-made ones in curated.ts, generated ones as seeds in variations.ts.

import type { ThemeCategory, ThemePreset } from "../brandtheme";
import { BASE_THEMES } from "./base";
import { CURATED_THEMES } from "./curated";
import { deriveTheme } from "./derive";
import { VARIATION_SEEDS } from "./variations";

/** Display order of the theme list. "Base" holds the two plain themes, shown first without a heading. */
export const THEME_CATEGORIES: ThemeCategory[] = ["Base", "Professional", "Warm", "Fresh", "Bold", "Quiet"];

export const GLOBAL_THEME_PRESETS: ThemePreset[] = [...BASE_THEMES, ...CURATED_THEMES, ...VARIATION_SEEDS.map(deriveTheme)];

/** A theme by id, from the one global collection. Undefined for an unknown id (the template palette then applies). */
export function findThemePreset(id: string): ThemePreset | undefined {
  return GLOBAL_THEME_PRESETS.find((p) => p.id === id);
}
