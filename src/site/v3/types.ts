import type { EnquiryDelivery } from "../forms/delivery";
// Fastwebs v3 Website Document contract.
// Pure TypeScript types and constants (no React, no DOM, erasableSyntaxOnly-compliant).
//
// Core model:
// - Templates act as blueprints that materialize an independent WebsiteDocumentV3.
// - Pages are first-class objects (including home) with page-level chrome overrides.
// - Header, footer, navigation, and optional mobile action bar belong to global chrome.
// - Section data uses strict schema-defined scalars, structured media/links, and bounded repeatable lists.

import type {
  Brand,
  BrandTheme,
  ButtonAlign,
  ButtonColor,
  ButtonDirection,
  ButtonGap,
  ButtonGroupConfig,
  ButtonGroupSpec,
  ButtonIconId,
  ButtonShape,
  ButtonSize,
  ButtonSlotSpec,
  ButtonStyle,
  ButtonWidth,
  SectionStyle,
  SiteHeadingFont,
  SiteTheme,
} from "../sharedTypes";

export const SCHEMA_VERSION_V3 = 3 as const;

export const MAX_PAGES_V3 = 50;
export const MAX_SECTIONS_PER_PAGE_V3 = 40;
export const MAX_NAV_ITEMS_V3 = 12;
export const MAX_NAV_CHILDREN_V3 = 8;
export const MAX_LIST_ITEMS_CAP_V3 = 100;
export const MAX_LINK_VALUE_V3 = 500;
export const MAX_TEXT_LENGTH_V3 = 2000;
export const MAX_MULTILINE_LENGTH_V3 = 10000;
export const MAX_URL_LENGTH_V3 = 2000;
export const MAX_DATA_URL_LENGTH_V3 = 1_500_000;

export const V3_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
export const V3_SLUG_PATTERN = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/;

// ---- Provenance & Brand --------------------------------------------------------

export interface WebsiteProvenanceV3 {
  blueprintId: string;
  blueprintVersion: number;
  industryCategory: string;
  createdAt: string;
}

export const LOGO_MODES_V3 = ["text", "image", "both"] as const;
export type LogoModeV3 = (typeof LOGO_MODES_V3)[number];

export interface BrandV3 extends Brand {
  /** Explicit messaging number. Never inferred from the telephone field. */
  whatsapp?: string;
  address?: string;
  hours?: string;
  logo?: MediaAssetV3;
  logoMode?: LogoModeV3;
}

/** Optional, bounded overrides; absence retains the authored typography. */
export interface TypographyOverridesV3 {
  displayFontId?: string;
  headingFontId?: string;
  bodyFontId?: string;
  accentFontId?: string;
  scale?: "compact" | "balanced" | "expressive";
  displayWeight?: number;
  headingWeight?: number;
  tracking?: "tight" | "natural" | "open";
  leading?: "compact" | "balanced" | "relaxed";
}

export interface DesignConfigV3 {
  theme: SiteTheme;
  paletteId?: string;
  brandTheme?: BrandTheme;
  fontPairingId?: string;
  headingFont?: SiteHeadingFont;
  typography?: TypographyOverridesV3;
}

// ---- Structured Field Values ---------------------------------------------------

export const LINK_TYPES_V3 = ["page", "section", "url", "phone", "email"] as const;
export type LinkTypeV3 = (typeof LINK_TYPES_V3)[number];

export interface LinkTargetV3 {
  type: LinkTypeV3;
  /** Target pageId (for "page"), sectionId (for "section"), URL/path, phone string, or email string. */
  value: string;
  /** Optional target pageId when type is "section" on another page. */
  pageId?: string;
}

export interface FocalPointV3 {
  x: number;
  y: number;
}

export type MediaDeviceV3 = "desktop" | "tablet" | "mobile";
export interface MediaDeviceOverrideV3 {
  url?: string;
  focalPoint?: FocalPointV3;
  fit?: "cover" | "contain";
  ratio?: "square" | "portrait" | "landscape" | "wide";
}

export interface MediaAssetV3 {
  url: string;
  alt: string;
  focalPoint?: FocalPointV3;
  responsive?: Partial<Record<MediaDeviceV3, MediaDeviceOverrideV3>>;
}

export type ScalarFieldValueV3 = string | MediaAssetV3 | LinkTargetV3;

export type ListItemV3 = { id: string } & Record<string, ScalarFieldValueV3>;

export type SectionDataValueV3 = ScalarFieldValueV3 | ListItemV3[];
export type SectionDataV3 = Record<string, SectionDataValueV3>;

// ---- Buttons in v3 -------------------------------------------------------------

export interface ButtonConfigV3 {
  style?: ButtonStyle;
  shape?: ButtonShape;
  size?: ButtonSize;
  width?: ButtonWidth;
  color?: ButtonColor;
  customColor?: string;
  icon?: { name: ButtonIconId; position: "left" | "right" };
  link?: LinkTargetV3;
}

// Re-export shared button styling types so v3 consumers can import from one place.
export type {
  ButtonAlign,
  ButtonColor,
  ButtonDirection,
  ButtonGap,
  ButtonGroupConfig,
  ButtonGroupSpec,
  ButtonIconId,
  ButtonShape,
  ButtonSize,
  ButtonSlotSpec,
  ButtonStyle,
  ButtonWidth,
};

// ---- Global Chrome & Page Overrides --------------------------------------------

export const HEADER_MODES_V3 = ["inherit", "overlay", "minimal", "hidden"] as const;
export type HeaderModeV3 = (typeof HEADER_MODES_V3)[number];

export const FOOTER_MODES_V3 = ["inherit", "minimal", "hidden"] as const;
export type FooterModeV3 = (typeof FOOTER_MODES_V3)[number];

export interface PageChromeOverrideV3 {
  header?: HeaderModeV3;
  footer?: FooterModeV3;
}

export interface NavItemV3 {
  id: string;
  label: string;
  target: LinkTargetV3;
  /** Maximum one nested level; children must not contain nested children. */
  children?: NavItemV3[];
}

export interface MobileActionBarConfigV3 {
  enabled: boolean;
  phoneAction?: boolean;
  primaryLabel?: string;
  primaryTarget?: LinkTargetV3;
}

export interface WebsiteChromeV3 {
  header: SectionInstanceV3;
  footer: SectionInstanceV3;
  navigation: NavItemV3[];
  mobileActionBar?: MobileActionBarConfigV3;
}

// ---- Sections & Pages ----------------------------------------------------------

export type SectionOptionsV3 = Record<string, string | number | boolean>;

export type EditorialEntranceV3 = "editorial-text-first" | "editorial-image-first";
export type SectionMotionV3 = "fade-in" | "fade-up" | "stagger" | EditorialEntranceV3;
export type SectionMotionOverrideV3 = SectionMotionV3 | "none";
export const ELEMENT_MOTION_SLOTS_V3 = ["heading", "body", "media"] as const;
export type ElementMotionEffectV3 = "fade-in" | "fade-up" | "reveal-left" | "reveal-right";
export type ElementMotionSlotV3 = (typeof ELEMENT_MOTION_SLOTS_V3)[number];
export type ElementMotionRecipeV3 = Partial<Record<ElementMotionSlotV3, ElementMotionEffectV3>>;

/** A renderer capability, not a template default. */
export function normalizeElementMotionV3(value: unknown, type: string, variant: string): ElementMotionRecipeV3 | undefined {
  if (type !== "core.about" || (variant !== "editorial-narrative" && variant !== "statement-rail") || !value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const source = value as Record<string, unknown>;
  const recipe: ElementMotionRecipeV3 = {};
  for (const slot of ELEMENT_MOTION_SLOTS_V3) {
    const effect = Object.hasOwn(source, slot) ? source[slot] : undefined;
    if (effect === "fade-in" || effect === "fade-up" || effect === "reveal-left" || effect === "reveal-right") recipe[slot] = effect;
  }
  return Object.keys(recipe).length ? recipe : undefined;
}

export function supportsEditorialEntranceV3(type: string, variant: string): boolean {
  return (type === "core.about" && ["editorial-narrative", "statement-rail", "split-details"].includes(variant)) ||
    (type === "core.features" && variant === "split-benefits") ||
    (type === "core.project" && variant === "editorial-case-study") ||
    (type === "core.process" && variant === "media-steps");
}

export function supportsSectionStaggerV3(type: string, variant: string): boolean {
  return (type === "core.process" && ["numbered-journey", "media-steps"].includes(variant)) ||
    (type === "core.articles" && variant === "editorial-grid") ||
    (type === "core.gallery" && ["curated-mosaic", "project-journal"].includes(variant)) ||
    (type === "core.project" && variant === "filter-rail") ||
    (type === "core.features" && variant === "split-benefits");
}

/** Only a curated section needs an explicit None override. */
export function normalizeSectionMotionV3(value: unknown, type: string, variant: string, curated = false): SectionMotionOverrideV3 | undefined {
  if (value === "none" && curated) return value;
  if (value === "fade-in" || value === "fade-up") return value;
  if ((value === "editorial-text-first" || value === "editorial-image-first") && supportsEditorialEntranceV3(type, variant)) return value;
  return value === "stagger" && supportsSectionStaggerV3(type, variant) ? value : undefined;
}

export interface SectionInstanceV3 {
  id: string;
  type: string;
  variant: string;
  options?: SectionOptionsV3;
  data: SectionDataV3;
  style?: SectionStyle;
  motion?: SectionMotionOverrideV3;
  elementMotion?: ElementMotionRecipeV3;
  enquiryDelivery?: EnquiryDelivery;
  buttons?: Record<string, ButtonConfigV3>;
  buttonGroups?: Record<string, ButtonGroupConfig>;
}

export type SectionEntranceV3 =
  | { kind: "section"; preset: SectionMotionV3 }
  | { kind: "elements"; recipe: ElementMotionRecipeV3; choreography?: EditorialEntranceV3 };

export function resolveSectionEntranceV3(section: SectionInstanceV3): SectionEntranceV3 | undefined {
  const { type, variant } = section;
  const recipe = normalizeElementMotionV3(section.elementMotion, type, variant);
  const override = normalizeSectionMotionV3(section.motion, type, variant, Boolean(recipe));
  if (override === "none") return undefined;
  if (override === "editorial-text-first" || override === "editorial-image-first") return {
    kind: "elements", choreography: override,
    recipe: { heading: "fade-up", body: "fade-in", media: override === "editorial-image-first"
      ? (section.options?.mediaPosition === "right" || section.options?.imagePosition === "right" ? "reveal-right" : "reveal-left") : "fade-up" },
  };
  if (override) return { kind: "section", preset: override };
  return recipe ? { kind: "elements", recipe } : undefined;
}

export const PAGE_KINDS_V3 = ["home", "standard", "legal", "collection", "detail"] as const;
export type PageKindV3 = (typeof PAGE_KINDS_V3)[number];

export interface PageDocumentV3 {
  id: string;
  slug: string;
  title: string;
  kind: PageKindV3;
  notice?: string;
  chrome?: PageChromeOverrideV3;
  sections: SectionInstanceV3[];
}

export interface PitchBindingV3 {
  pageId: string;
  sectionId: string;
  fieldPath: string;
  label?: string;
}

export interface WebsiteDocumentV3 {
  schemaVersion: typeof SCHEMA_VERSION_V3;
  websiteId: string;
  provenance: WebsiteProvenanceV3;
  brand: BrandV3;
  design: DesignConfigV3;
  chrome: WebsiteChromeV3;
  homePageId: string;
  pages: PageDocumentV3[];
  /** Omitted means On; does not enable any unconfigured effect. */
  motion?: "off";
  pitchBindings?: Record<string, PitchBindingV3>;
}

// ---- Component Schema & Registry Contracts -------------------------------------

export const LIBRARY_TIERS_V3 = ["core", "industry", "signature"] as const;
export type LibraryTierV3 = (typeof LIBRARY_TIERS_V3)[number];

export const COMPONENT_ROLES_V3 = ["header", "footer", "body"] as const;
export type ComponentRoleV3 = (typeof COMPONENT_ROLES_V3)[number];

export interface SelectChoiceV3 {
  value: string;
  label: string;
}

export interface TextFieldDefV3 {
  key: string;
  label: string;
  kind: "text" | "multiline";
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  prose?: boolean;
}

export interface SelectFieldDefV3 {
  key: string;
  label: string;
  kind: "select";
  choices: readonly SelectChoiceV3[];
  defaultValue?: string;
  required?: boolean;
}

export interface IconFieldDefV3 {
  key: string;
  label: string;
  kind: "icon";
  choices?: readonly string[];
  required?: boolean;
}

export interface MediaFieldDefV3 {
  /** Art direction exposed only for supported rendered image fields. */
  artDirection?: "crop" | "frame";
  key: string;
  label: string;
  kind: "media";
  required?: boolean;
}

export interface LinkFieldDefV3 {
  key: string;
  label: string;
  kind: "link";
  allowedTypes?: readonly LinkTypeV3[];
  required?: boolean;
}

export type ScalarFieldDefV3 =
  | TextFieldDefV3
  | SelectFieldDefV3
  | IconFieldDefV3
  | MediaFieldDefV3
  | LinkFieldDefV3;

export function isProseTextField(
  field: { kind: string; prose?: boolean } | null | undefined,
): boolean {
  if (!field) return false;
  if (field.kind === "multiline") return true;
  return field.kind === "text" && field.prose === true;
}

export interface ListFieldDefV3 {
  key: string;
  label: string;
  kind: "list";
  minItems?: number;
  maxItems?: number;
  itemFields: readonly ScalarFieldDefV3[];
}

export type FieldDefV3 = ScalarFieldDefV3 | ListFieldDefV3;

export type LayoutOptionDefV3 =
  | {
      key: string;
      label: string;
      kind: "select";
      choices: readonly SelectChoiceV3[];
      defaultValue: string;
    }
  | {
      key: string;
      label: string;
      kind: "boolean";
      defaultValue: boolean;
    }
  | {
      key: string;
      label: string;
      kind: "number";
      min: number;
      max: number;
      step?: number;
      defaultValue: number;
    };

export interface VariantDefinitionV3 {
  id: string;
  label: string;
  description: string;
  deprecated?: boolean;
  replacedBy?: string;
  options?: readonly LayoutOptionDefV3[];
  fields: readonly FieldDefV3[];
  buttons?: readonly ButtonSlotSpec[];
  buttonGroups?: readonly ButtonGroupSpec[];
  /** Optional deterministic upgrade hook when switching variants or normalizing legacy variant shapes. */
  migrateData?: (data: SectionDataV3, fromVariant?: string) => SectionDataV3;
}

export interface SectionComponentMetaV3 {
  type: string;
  label: string;
  tier: LibraryTierV3;
  sector?: string;
  role: ComponentRoleV3;
  variants: readonly VariantDefinitionV3[];
}

// ---- Template Blueprint Contract -----------------------------------------------

export interface TemplateBlueprintV3 {
  id: string;
  version: number;
  name: string;
  description: string;
  industryCategory: string;
  defaultBrand: BrandV3;
  design: DesignConfigV3;
  chrome: WebsiteChromeV3;
  homePageId: string;
  pages: readonly PageDocumentV3[];
  /** Starter data keyed by "${type}/${variant}" used when adding sections or switching to new variants. */
  variantStarterData?: Record<string, SectionDataV3>;
  pitchBindings?: Record<string, PitchBindingV3>;
}

// ---- Parse & Salvage Outcomes --------------------------------------------------

export type ParseV3Result =
  | { ok: true; doc: WebsiteDocumentV3 }
  | { ok: false; unsupportedVersion?: boolean; reason: string };

export interface SalvageV3Report {
  pagesKept: number;
  pagesDropped: number;
  sectionsKept: number;
  sectionsDropped: number;
  listItemsDropped: number;
  fieldsRefilled: number;
  chromeRebuilt: boolean;
}

export type SalvageV3Result =
  | { ok: true; doc: WebsiteDocumentV3; report: SalvageV3Report }
  | { ok: false; reason: string };
