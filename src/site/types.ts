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

export type TemplateId = "smithdental";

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
  | "footer";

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

export interface VariantSpec {
  id: string;
  label: string;
  props: PropSpec[];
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
}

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
}

/** Colour scheme of the published site. Stored in the document so it is saved and undoable. */
export type SiteTheme = "light" | "dark";

/** Which layout is rendered. Editor/view state only; never stored in the document. */
export type SiteViewport = "desktop" | "tablet" | "mobile";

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
  brand: Brand;
  sections: SectionInstance[];
}
