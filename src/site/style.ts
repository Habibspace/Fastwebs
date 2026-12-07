// The closed set of visual choices a section or website can have. Pure data, shared by the
// document operations, validation, the renderer and the Build panel, so a value that is not
// listed here cannot be stored, loaded or rendered.

import type { SectionSpacing, SectionStyle, SectionTone, SiteHeadingFont } from "./sharedTypes";

export interface Choice<T extends string> {
  id: T;
  label: string;
  description: string;
}

export const SECTION_TONES: Choice<SectionTone>[] = [
  { id: "default", label: "Default", description: "As designed" },
  { id: "soft", label: "Soft", description: "Slightly tinted background" },
  { id: "muted", label: "Muted", description: "Stronger tinted background" },
  { id: "contrast", label: "Contrast", description: "Inverts the site theme for this section" },
];

export const SECTION_SPACINGS: Choice<SectionSpacing>[] = [
  { id: "default", label: "Default", description: "As designed" },
  { id: "roomy", label: "Roomy", description: "Extra space above and below" },
  { id: "spacious", label: "Spacious", description: "Generous space above and below" },
];

export const HEADING_FONTS: Choice<SiteHeadingFont>[] = [
  { id: "serif", label: "Serif", description: "Playfair Display headings" },
  { id: "sans", label: "Sans", description: "Clash Display headings" },
];

export const isSectionTone = (v: unknown): v is SectionTone => SECTION_TONES.some((c) => c.id === v);
export const isSectionSpacing = (v: unknown): v is SectionSpacing => SECTION_SPACINGS.some((c) => c.id === v);
export const isHeadingFont = (v: unknown): v is SiteHeadingFont => HEADING_FONTS.some((c) => c.id === v);

const STYLE_KEYS = ["tone", "spacing"];

/** Drop default values so only real choices are stored. Returns undefined when nothing is left. */
export function normalizeStyle(style: SectionStyle): SectionStyle | undefined {
  const out: SectionStyle = {};
  if (style.tone && style.tone !== "default") out.tone = style.tone;
  if (style.spacing && style.spacing !== "default") out.spacing = style.spacing;
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Validate stored style data. Anything that is not exactly a known choice is refused, never trimmed. */
export function parseSectionStyle(
  value: unknown,
): { ok: true; style: SectionStyle | undefined } | { ok: false; reason: string } {
  if (value === undefined) return { ok: true, style: undefined };
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, reason: "Malformed section style" };
  const obj = value as Record<string, unknown>;
  const extra = Object.keys(obj).find((k) => !STYLE_KEYS.includes(k));
  if (extra !== undefined) return { ok: false, reason: `Unknown style field "${extra}"` };
  if (obj.tone !== undefined && !isSectionTone(obj.tone)) return { ok: false, reason: "Unknown section tone" };
  if (obj.spacing !== undefined && !isSectionSpacing(obj.spacing)) return { ok: false, reason: "Unknown section spacing" };
  return {
    ok: true,
    style: normalizeStyle({ tone: obj.tone as SectionTone | undefined, spacing: obj.spacing as SectionSpacing | undefined }),
  };
}
