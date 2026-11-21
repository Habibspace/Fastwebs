// Website document contract.
// One SiteDocument = one client website. Pitch Mode and Build Mode edit this
// same object; editor mode and project status are NOT stored here.
//
// A template (TemplateId) is a reusable starting design. A website (websiteId)
// is one client site created from a template. Two websites can share a template
// but never share a websiteId, storage record, or content.

/** Current document schema. v1 (no websiteId) exists only in legacy drafts and is migrated on load. */
export const SCHEMA_VERSION = 2 as const;
export const LEGACY_SCHEMA_VERSION = 1 as const;

export type TemplateId = "smithdental" | "restaurant" | "legal" | "forma";

export type SectionType =
  | "header"
  | "hero"
  | "stats"
  | "services"
  | "about"
  | "team"
  | "testimonials"
  | "cta"
  | "location"
  | "footer"
  | "menu"
  | "gallery"
  | "page"
  | "intro"
  | "features"
  | "properties"
  | "facts"
  | "articles"
  | "faq"
  | "offices"
  | "form";

/**
 * text      – single line, plain string
 * multiline – paragraph, plain string
 * icon      – key from the ICONS map in render.tsx (e.g. "stethoscope")
 */
export type PropKind = "text" | "multiline" | "icon";

/** Semantic Pitch Mode fields. Each one maps to a prop (or brand field) by tag. */
export type PitchField =
  | "businessName"
  | "phone"
  | "eyebrow"
  | "headline"
  | "heroDescription"
  | "service1"
  | "service2"
  | "service3";

export interface PropSpec {
  key: string;
  label: string;
  kind: PropKind;
  pitch?: PitchField;
}

/** Which button settings a slot offers in Build Mode. */
export type ButtonOption = "style" | "shape" | "size" | "icon" | "width" | "color" | "link";
export type ButtonGroupOption = "order" | "gap" | "direction" | "align";

/** One button a layout renders. Its text is the prop named by labelKey, so Pitch Mode and Build Mode share it. */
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

export interface VariantSpec {
  id: string;
  label: string;
  props: PropSpec[];
  /** Buttons this layout renders. Absent means the layout has none. */
  buttons?: ButtonSlotSpec[];
  buttonGroups?: ButtonGroupSpec[];
}

export interface SectionSpec {
  type: SectionType;
  label: string;
  variants: VariantSpec[];
}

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
  /** Where the button goes. Safety is checked when it is rendered, so typing never produces a refused document. */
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

export interface SectionInstance {
  /** Stable id within the document. Used for selection, reset and undo. */
  id: string;
  type: SectionType;
  /** Variant id from the registry, e.g. "split-form". */
  variant: string;
  /** All values are strings. Text may contain {{name}}, {{phone}}, {{email}} tokens. */
  props: Record<string, string>;
  /** Absent means the section looks as the template designed it. Only non-default choices are stored. */
  style?: SectionStyle;
  /** Per-slot button settings (slot ids come from the layout). Only non-default settings are stored. */
  buttons?: Record<string, ButtonConfig>;
  /** Per-group button arrangement. */
  buttonGroups?: Record<string, ButtonGroupConfig>;
}

/** Colour scheme of the published site. Stored in the document so it is saved and undoable. */
export type SiteTheme = "light" | "dark";

/** Which layout is rendered. Editor/view state only; never stored in the document. */
export type SiteViewport = "desktop" | "tablet" | "mobile";

/**
 * The website's chosen colour preset and its overrides. Absent means the template's own palette.
 * `preset` is an id the template declares; the engine falls back to the template palette if it is unknown.
 */
export interface BrandTheme {
  preset: string;
  /** "#rrggbb". Overrides the preset's Primary in both tones. */
  primary?: string;
  /** "#rrggbb". Overrides the preset's Accent in both tones. */
  accent?: string;
}

export interface SiteDocument {
  schemaVersion: typeof SCHEMA_VERSION;
  /** Unique, stable identity of this website. Storage keys are derived from it, never from templateId. */
  websiteId: string;
  /** The template this website was created from. Fixed after creation. */
  templateId: TemplateId;
  /** Absent in older drafts: falls back to the template's default (see themes.ts). */
  theme?: SiteTheme;
  /** Absent means the template's heading typeface. */
  headingFont?: SiteHeadingFont;
  /** Absent means the template's own palette. See BrandTheme. */
  brandTheme?: BrandTheme;
  brand: Brand;
  sections: SectionInstance[];
  /**
   * The website's own text for template pages it has edited (keyed by the template's page name). A page is stored here
   * only once it has been edited; absent means the template's copy. The template's review note is never stored here.
   */
  pageCopy?: Record<string, PageCopy>;
}

/** The editable text of a template page: everything except its review note. */
export interface PageCopy {
  eyebrow: string;
  title: string;
  lastUpdated: string;
  intro: string;
  sections: { heading: string; body: string }[];
}
