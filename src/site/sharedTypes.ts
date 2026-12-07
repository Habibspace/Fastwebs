// Shared domain types for Fastwebs websites, branding, buttons, section styles, themes, and viewports.
// Pure TypeScript types and constants (no React, no DOM, erasableSyntaxOnly-compliant).

export interface Brand {
  name: string;
  phone: string;
  email: string;
  /** Optional social profiles. Absent or empty means the site shows none. A full address or a handle. */
  linkedin?: string;
  instagram?: string;
  facebook?: string;
}

/** The optional social profile fields of Brand, in display order. */
export const SOCIAL_KEYS = ["linkedin", "instagram", "facebook"] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];

/** Section background and text tone. "contrast" inverts the site theme for this section only. */
export type SectionTone = "default" | "soft" | "muted" | "contrast";
/** Extra vertical space around a section. */
export type SectionSpacing = "default" | "roomy" | "spacious";

/** Constrained per-section look. Only these named choices exist; there is no free-form CSS. */
export interface SectionStyle {
  tone?: SectionTone;
  spacing?: SectionSpacing;
}

/** Heading typeface for the whole website. Absent means the template's own choice. */
export type SiteHeadingFont = "serif" | "sans";

/** Colour scheme of the published site. */
export type SiteTheme = "light" | "dark";

/** Which layout is rendered. Editor/view state only; never stored in the document. */
export type SiteViewport = "desktop" | "tablet" | "mobile";

/**
 * The website's chosen colour preset and its overrides.
 * `preset` is an id in the theme catalogue; overrides apply to primary and accent roles.
 */
export interface BrandTheme {
  preset: string;
  /** "#rrggbb". Overrides the preset's Primary in both tones. */
  primary?: string;
  /** "#rrggbb". Overrides the preset's Accent in both tones. */
  accent?: string;
}

export type ButtonStyle = "solid" | "outline" | "ghost" | "soft" | "link";
export type ButtonShape = "square" | "rounded" | "pill";
export type ButtonSize = "small" | "medium" | "large";
export type ButtonWidth = "auto" | "full";
export type ButtonAlign = "left" | "center" | "right";
export type ButtonColor = "brand" | "accent" | "neutral" | "custom";
export type ButtonIconId = "arrow-right" | "phone" | "calendar" | "mail" | "check" | "external" | "map-pin";
export type ButtonLinkType = "section" | "url" | "phone" | "email";
export type ButtonGap = "tight" | "default" | "roomy";
export type ButtonDirection = "row" | "column";

/** Which button settings a slot offers in Build Mode. */
export type ButtonOption = "style" | "shape" | "size" | "icon" | "width" | "color" | "link";
export type ButtonGroupOption = "order" | "gap" | "direction" | "align";

/** One button a layout renders. Its text is stored alongside section data. */
export interface ButtonSlotSpec {
  id: string;
  label: string;
  labelKey: string;
  /** The look the template designed. Stored settings only ever record differences from this. */
  defaults: { style: ButtonStyle; size: ButtonSize };
  /** The slot sits on a dark/brand surface, so the same style uses the inverse palette. */
  onInverse?: boolean;
  supports: ButtonOption[];
}

/** Buttons a layout places together. Order, spacing and arrangement are configured per group. */
export interface ButtonGroupSpec {
  id: string;
  label: string;
  /** Slot ids in the designed order. */
  slots: string[];
  defaultAlign: ButtonAlign;
  supports: ButtonGroupOption[];
}

/** Stored settings for one button. Absent keys mean "as the template designed it". */
export interface ButtonConfig {
  style?: ButtonStyle;
  shape?: ButtonShape;
  size?: ButtonSize;
  width?: ButtonWidth;
  color?: ButtonColor;
  /** Only with color "custom": "#rrggbb". */
  customColor?: string;
  icon?: { name: ButtonIconId; position: "left" | "right" };
  /** Where the button goes. */
  link?: { type: ButtonLinkType; value: string };
}

/** Stored arrangement of one button group. */
export interface ButtonGroupConfig {
  /** Slot ids, a permutation of the group's slots. */
  order?: string[];
  gap?: ButtonGap;
  direction?: ButtonDirection;
  align?: ButtonAlign;
}
