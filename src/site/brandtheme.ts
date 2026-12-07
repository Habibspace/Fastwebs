// Brand & theme presets: pure data rules shared by every template.
//
// A template declares its own presets (complete colour identities, one set per light and dark tone).
// A website can pick one preset and override Primary and Accent. Everything here is a pure function:
// the engine renders from it, the editor validates with it, and tests check it.
//
// Validation is the single source of truth for "accepted", "accepted with limits" and "not accepted".

import type { BrandTheme } from "./sharedTypes";

export type BrandScheme = "light" | "dark";
export type BrandStatus = "ok" | "warning" | "error";

/** The colours a preset sets for one tone. Hex values, "#rrggbb". */
export interface BrandTokens {
  page: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  primary: string;
  accent: string;
}

/** How the theme list groups a theme. "Base" holds the site's own tones and the original palette. */
export type ThemeCategory = "Base" | "Professional" | "Warm" | "Fresh" | "Bold" | "Quiet";

/** The display face shown in a theme's specimen. Only the preview uses it; the site keeps its own typography. */
export type ThemeSpecimen = "sans" | "serif";

/** A theme in the one global collection. Themes change colour values only; they never add or rename tokens. */
export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  category: ThemeCategory;
  specimen: ThemeSpecimen;
  tokens: Record<BrandScheme, BrandTokens>;
}

/** Overrides a website may set on top of a preset. Absent means "use the preset's colour". */
export type BrandOverrides = Pick<BrandTheme, "primary" | "accent">;

export interface BrandCheck {
  pair: string;
  ratio: number;
  needed: number;
  status: BrandStatus;
}

export interface BrandEvaluation {
  status: BrandStatus;
  /** One line that names the worst pair, e.g. "Primary fill on page: 2.4:1, needs 3:1." */
  message: string;
  checks: BrandCheck[];
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const INK = "#14111A";
const WHITE = "#FFFFFF";

export function isHexColour(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a "#rrggbb" colour. */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG contrast ratio between two "#rrggbb" colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Text colour that reads best on a fill: white or the ink colour. */
export function onColour(fill: string): string {
  return contrastRatio(fill, WHITE) >= contrastRatio(fill, INK) ? WHITE : INK;
}

export function resolveTokens(base: BrandTokens, overrides: BrandOverrides): BrandTokens {
  return {
    ...base,
    primary: overrides.primary ?? base.primary,
    accent: overrides.accent ?? base.accent,
  };
}

/**
 * Required pairs for one tone. Ordered so the most important readability problem is named first.
 * - Primary is a fill (buttons, borders, focus). It must be visible on the page in both tones, and
 *   the text on it must be readable. It is never used as text on the page: one colour cannot be
 *   4.5:1 as text on both a light and a dark page.
 * - Accent is a highlight. Accent text on the page and accent fills are accepted with a stated limit.
 * - Text on accent must always be readable.
 */
function evaluateTokens(t: BrandTokens): { status: BrandStatus; checks: BrandCheck[] } {
  const checks: BrandCheck[] = [
    check("Text on primary", contrastRatio(onColour(t.primary), t.primary), 4.5, "error"),
    check("Primary fill on page", contrastRatio(t.primary, t.page), 3, "error"),
    check("Accent text on page", contrastRatio(t.accent, t.page), 4.5, "warning"),
    check("Accent fill on page", contrastRatio(t.accent, t.page), 3, "warning"),
    check("Text on accent", contrastRatio(onColour(t.accent), t.accent), 4.5, "error"),
  ];
  return { status: worst(checks), checks };
}

function check(pair: string, ratio: number, needed: number, failStatus: BrandStatus): BrandCheck {
  return { pair, ratio, needed, status: ratio >= needed ? "ok" : failStatus };
}

const RANK: Record<BrandStatus, number> = { ok: 0, warning: 1, error: 2 };

function worst(checks: BrandCheck[]): BrandStatus {
  return checks.reduce<BrandStatus>((acc, c) => (RANK[c.status] > RANK[acc] ? c.status : acc), "ok");
}

/**
 * Check a preset with overrides in both tones. The result is the worst status across tones, and the
 * message names the worst failing pair, so the editor can say exactly what needs attention.
 */
export function evaluateBrandColours(preset: ThemePreset, overrides: BrandOverrides): BrandEvaluation {
  const tones: BrandScheme[] = ["light", "dark"];
  let worstTone: { scheme: BrandScheme; status: BrandStatus; checks: BrandCheck[] } | undefined;
  for (const scheme of tones) {
    const { status, checks } = evaluateTokens(resolveTokens(preset.tokens[scheme], overrides));
    if (worstTone === undefined || RANK[status] > RANK[worstTone.status]) worstTone = { scheme, status, checks };
  }
  if (worstTone === undefined || worstTone.status === "ok") {
    return { status: "ok", message: "All colour checks pass.", checks: worstTone?.checks ?? [] };
  }
  const first = worstTone.checks.find((c) => c.status === worstTone.status) as BrandCheck;
  // Name the tone by the page it is on, so a dark identity never reads as "light".
  const toneName = luminance(preset.tokens[worstTone.scheme].page) > 0.3 ? "Light page" : "Dark page";
  return {
    status: worstTone.status,
    message: `${toneName} · ${first.pair}: ${first.ratio.toFixed(1)}:1, needs ${first.needed}:1.`,
    checks: worstTone.checks,
  };
}

/** The CSS variables a website root sets so the generic brand palette block can read them. */
export function brandCssVars(preset: ThemePreset, overrides: BrandOverrides): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const scheme of ["light", "dark"] as BrandScheme[]) {
    const t = resolveTokens(preset.tokens[scheme], overrides);
    vars[`--brand-${scheme}-page`] = t.page;
    vars[`--brand-${scheme}-surface`] = t.surface;
    vars[`--brand-${scheme}-border`] = t.border;
    vars[`--brand-${scheme}-text`] = t.text;
    vars[`--brand-${scheme}-muted`] = t.muted;
    vars[`--brand-${scheme}-primary`] = t.primary;
    vars[`--brand-${scheme}-accent`] = t.accent;
    vars[`--brand-${scheme}-on-primary`] = onColour(t.primary);
    vars[`--brand-${scheme}-on-accent`] = onColour(t.accent);
  }
  return vars;
}
