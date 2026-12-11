# Fastwebs v3 Template Authoring Reference

> **Purpose:** Complete, self-contained technical specification for authoring and registering new Fastwebs v3 website templates (`TemplateBlueprintV3`) using the existing shared schemas, renderers, design tokens, and platform discovery pipeline.
>
> All contracts, IDs, schemas, defaults, palettes, typography pairings, and asset paths below are taken directly from the current Fastwebs codebase.

---

## Table of Contents

1. [`TemplateBlueprintV3` & Related TypeScript Contracts](#1-templateblueprintv3--related-typescript-contracts)
2. [Complete Working Example: `MAISON_BLUEPRINT`](#2-complete-working-example-maison_blueprint)
3. [Registered & Rendered Section Types, Variants, Fields, Options & Buttons](#3-registered-and-rendered-section-types-variants-fields-options--buttons)
4. [Typography Pairings, Palettes & Theme Customization](#4-typography-pairings-palettes--theme-customization)
5. [Internal Links, Section-Anchor Navigation, Media & Pitch Mode Bindings](#5-internal-links-section-anchor-navigation-media--pitch-mode-bindings)
6. [Minimal Registration Procedure & Automatic Platform Support](#6-minimal-registration-procedure--automatic-platform-support)
7. [Reusable Image Assets & Public Paths](#7-reusable-image-assets--public-paths)

---

## 1. `TemplateBlueprintV3` & Related TypeScript Contracts

### 1.1 Core Document & Blueprint Types (`src/site/v3/types.ts`)

```ts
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
  address?: string;
  hours?: string;
  logo?: MediaAssetV3;
  logoMode?: LogoModeV3;
}

export interface DesignConfigV3 {
  theme: SiteTheme;
  paletteId?: string;
  brandTheme?: BrandTheme;
  fontPairingId?: string;
  headingFont?: SiteHeadingFont;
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

export interface MediaAssetV3 {
  url: string;
  alt: string;
  focalPoint?: FocalPointV3;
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

export interface SectionInstanceV3 {
  id: string;
  type: string;
  variant: string;
  options?: SectionOptionsV3;
  data: SectionDataV3;
  style?: SectionStyle;
  buttons?: Record<string, ButtonConfigV3>;
  buttonGroups?: Record<string, ButtonGroupConfig>;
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
```

### 1.2 Shared Brand, Style, Theme & Button Types (`src/site/sharedTypes.ts`)

```ts
export interface Brand {
  name: string;
  phone: string;
  email: string;
  /** Optional social profiles. Absent or empty means the site shows none. A full address or a handle. */
  linkedin?: string;
  instagram?: string;
  facebook?: string;
}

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

export type ButtonOption = "style" | "shape" | "size" | "icon" | "width" | "color" | "link";
export type ButtonGroupOption = "order" | "gap" | "direction" | "align";

export interface ButtonSlotSpec {
  id: string;
  label: string;
  labelKey: string;
  defaults: { style: ButtonStyle; size: ButtonSize };
  onInverse?: boolean;
  supports: ButtonOption[];
}

export interface ButtonGroupSpec {
  id: string;
  label: string;
  slots: string[];
  defaultAlign: ButtonAlign;
  supports: ButtonGroupOption[];
}

export type ButtonStyle = "solid" | "outline" | "ghost" | "soft" | "link";
export type ButtonShape = "square" | "rounded" | "pill";
export type ButtonSize = "small" | "medium" | "large";
export type ButtonWidth = "auto" | "full";
export type ButtonAlign = "left" | "center" | "right";
export type ButtonColor = "brand" | "accent" | "neutral" | "custom";
export type ButtonIconId = "arrow-right" | "phone" | "calendar" | "mail" | "check" | "external" | "map-pin";
export type ButtonGap = "tight" | "default" | "roomy";
export type ButtonDirection = "row" | "column";

export interface ButtonGroupConfig {
  /** Slot ids, a permutation of the group's slots. */
  order?: string[];
  gap?: ButtonGap;
  direction?: ButtonDirection;
  align?: ButtonAlign;
}

export type SiteTheme = "light" | "dark";

export interface BrandTheme {
  preset: string;
  /** "#rrggbb". Overrides the preset's Primary in both tones. */
  primary?: string;
  /** "#rrggbb". Overrides the preset's Accent in both tones. */
  accent?: string;
}
```

### 1.3 Registration Metadata Types (`src/site/v3/blueprintRegistry.ts` & `src/templates/registry.ts`)

```ts
export interface V3BlueprintRegistrationOptions {
  /** Set to false to keep a blueprint registered internally without listing it in public templates. Defaults to true. */
  available?: boolean;
  /** Optional static preview image shown on template cards to keep catalogue views lightweight. */
  thumbnailUrl?: string;
  /** Optional style distinction shown when an industry has multiple templates (e.g., "Editorial"). */
  styleLabel?: string;
  /** Optional short sector label; defaults to blueprint.industryCategory. */
  sectorLabel?: string;
  /** Optional business noun used in client messaging (e.g., "studio"). */
  businessNoun?: string;
  /** Optional schema registry override used for structural validation. */
  registry?: V3ComponentRegistry;
}
```

### 1.4 Strict Validation & Normalization Rules (`src/site/v3/validate.ts`, `src/site/v3/normalize.ts`)

When `registerV3Blueprint` runs, it materializes and strictly validates the blueprint via `parseWebsiteDocumentV3`:
1. **Closed object shapes:** Unknown keys on any top-level field, `provenance`, `brand`, `design`, `chrome`, `mobileActionBar`, `navItem`, `page`, `page.chrome`, `section`, `section.options`, `section.data`, `listItem`, `media`, `focalPoint`, `link`, `button`, `buttonGroup`, or `pitchBinding` are rejected.
2. **ID & Slug formats:**
   - All `blueprint.id`, `page.id`, `section.id`, `navItem.id`, `listItem.id`, and `pitchBindings` keys must match `/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/` (1–80 chars, starts alphanumeric).
   - All IDs must be unique per namespace: `page.id` unique across pages; `page.slug` unique across pages; `section.id` unique across `chrome.header`, `chrome.footer`, and all `pages[].sections`; `navItem.id` unique across all top-level and child nav items; `listItem.id` unique within its list.
   - `page.slug` must match `/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/` (e.g. `"/"`, `"/studio"`, `"/work/residential"`).
3. **Pages & Home requirement:**
   - At least 1 page, max `50` pages; max `40` sections per page.
   - `homePageId` must reference an existing page whose `kind` is `"home"`.
4. **Role matching:**
   - `chrome.header` must use a component with `role: "header"` (`core.header`).
   - `chrome.footer` must use a component with `role: "footer"` (`core.footer`).
   - `pages[].sections` must only use components with `role: "body"`.
5. **Brand constraints:**
   - `brand.name` (string, `<= 2000`), `brand.phone` (string, `<= 200`), and `brand.email` (string, `<= 320`) are all required keys on `defaultBrand` (empty strings are structurally allowed, though non-empty values are recommended).
   - `address`, `hours`, `linkedin`, `instagram`, `facebook` are optional strings (`<= 2000`).
   - `brand.logo?: MediaAssetV3` and `brand.logoMode?: "text" | "image" | "both"` are optional identity settings. Empty `{ url: "", alt: "" }` logo objects are normalized away (`normalizeBrandV3`), and rendering falls back to text whenever a logo image cannot be displayed.
6. **Buttons & Normalization:**
   - A `ButtonConfigV3` on a section can only configure slot IDs declared on the variant's `buttons` and option keys included in that slot's `supports`.
   - If `color === "custom"`, `customColor` (`/^#[0-9a-f]{6}$/i`) must be provided together; if `color !== "custom"`, `customColor` must not be set.
   - During `normalizeButtonConfigV3`, default values are stripped (`slot.defaults.style`, `slot.defaults.size`, `DEFAULT_SHAPE = "rounded"`, `DEFAULT_WIDTH = "auto"`). **Note:** In `V3Button.tsx`, an absent `shape` defaults visually to `"square"`, whereas `"rounded"` is stripped during normalization; if you want sharp architectural buttons, set `shape: "square"` explicitly (it is preserved), and `"pill"` is preserved.
7. **Section options & style:**
   - Options are validated against `variant.options` types/ranges; options equal to `defaultValue` are normalized out.
   - `section.style` values `"default"` are normalized out.

---

## 2. Complete Working Example: `MAISON_BLUEPRINT`

Source: `src/site/v3/maisonBlueprint.ts`

```ts
// First commercial-quality v3 template blueprint: Maison (Architecture & Interior Design).
// Design personality: Quiet luxury, architectural precision, editorial sophistication, timeless minimalism.
// Uses strictly existing v3 schemas, typography pairings (Quiet Luxury), and palette tokens (Ivory & Forest)
// to materialize an independent 5-page WebsiteDocumentV3.

import { materializeBlueprint, type MaterializeOptionsV3 } from "./blueprint";
import type { TemplateBlueprintV3, WebsiteDocumentV3 } from "./types";

export const MAISON_BLUEPRINT: TemplateBlueprintV3 = {
  id: "maison-architecture",
  version: 1,
  name: "Maison",
  description:
    "Quiet-luxury architecture and interior design studio website with five curated pages and editorial photography.",
  industryCategory: "Architecture & Interior Design",
  defaultBrand: {
    name: "Maison",
    phone: "+1 (805) 555-0148",
    email: "studio@maisonarchitecture.example",
    address: "418 East Cota Street, Suite B\nSanta Barbara, CA 93101",
    hours: "Monday – Friday · 9:00 AM – 6:00 PM\nPrivate consultations by appointment",
    instagram: "maison.architecture",
    linkedin: "maison-architecture-interiors",
  },
  design: {
    theme: "light",
    paletteId: "ivory-forest",
    fontPairingId: "quiet-luxury",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "sec-maison-header",
      type: "core.header",
      variant: "editorial-centered",
      options: {
        sticky: false,
        showPhone: false,
        showDivider: true,
      },
      data: {
        tagline: "Architecture & Interior Design",
        ctaLabel: "Enquire",
        ctaLink: { type: "page", value: "page-contact" },
      },
      buttons: {
        cta: {
          style: "outline",
          shape: "square",
          size: "small",
          link: { type: "page", value: "page-contact" },
        },
      },
    },
    footer: {
      id: "sec-maison-footer",
      type: "core.footer",
      variant: "editorial-signature",
      options: {
        showSocials: true,
        showRules: true,
      },
      data: {
        summary:
          "An architecture and interior design practice dedicated to serene light, honest stone, and quietly enduring residences.",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: [
          { id: "ql-maison-home", label: "Home", target: { type: "page", value: "page-home" } },
          { id: "ql-maison-studio", label: "Studio", target: { type: "page", value: "page-studio" } },
          { id: "ql-maison-projects", label: "Projects", target: { type: "page", value: "page-projects" } },
          { id: "ql-maison-services", label: "Services", target: { type: "page", value: "page-services" } },
          { id: "ql-maison-contact", label: "Contact", target: { type: "page", value: "page-contact" } },
        ],
      },
    },
    navigation: [
      { id: "nav-maison-home", label: "Home", target: { type: "page", value: "page-home" } },
      { id: "nav-maison-studio", label: "Studio", target: { type: "page", value: "page-studio" } },
      { id: "nav-maison-projects", label: "Projects", target: { type: "page", value: "page-projects" } },
      { id: "nav-maison-services", label: "Services", target: { type: "page", value: "page-services" } },
      { id: "nav-maison-contact", label: "Contact", target: { type: "page", value: "page-contact" } },
    ],
    mobileActionBar: {
      enabled: true,
      phoneAction: true,
      primaryLabel: "Book Consultation",
      primaryTarget: { type: "page", value: "page-contact" },
    },
  },
  pages: [
    // ---- 1. HOME -----------------------------------------------------------------
    {
      id: "page-home",
      slug: "/",
      title: "Home",
      kind: "home",
      sections: [
        {
          id: "sec-maison-hero-home",
          type: "core.hero",
          variant: "editorial-mosaic",
          options: { showEyebrow: true, showCaptions: true },
          data: {
            eyebrow: "Santa Barbara · Lisbon",
            heading: "Quiet architecture shaped by light and permanence",
            body: "{{name}} designs timeless private residences and composed interior environments—honoring natural limestone, warm white oak, and calm spatial restraint.",
            primaryCtaLabel: "Explore Projects",
            secondaryCtaLabel: "The Studio",
            media: {
              url: "/v3-assets/maison/maison-hero-salon.jpg",
              alt: "Sunlit limewash townhouse living room with monolithic travertine coffee table, white oak banquette, and muted olive linen chair",
              focalPoint: { x: 0.5, y: 0.5 },
            },
            caption: "Residence Solaire, Montecito — limewash plaster & honed travertine",
            secondaryMedia: {
              url: "/v3-assets/maison/maison-hero-detail.jpg",
              alt: "Fluted white oak credenza holding a travertine marble plinth, matte bronze sculptural vessel, and ceramic olive vase",
              focalPoint: { x: 0.5, y: 0.48 },
            },
            secondaryCaption: "Atelier detail — fluted white oak & patinated bronze",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              icon: { name: "arrow-right", position: "right" },
              link: { type: "page", value: "page-projects" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: { type: "page", value: "page-studio" },
            },
          },
          buttonGroups: {
            actions: {
              order: ["primary", "secondary"],
              gap: "default",
              direction: "row",
              align: "left",
            },
          },
        },
        {
          id: "sec-maison-manifesto",
          type: "core.about",
          variant: "manifesto",
          style: { tone: "soft", spacing: "roomy" },
          options: { showEyebrow: true, alignment: "asymmetric" },
          data: {
            eyebrow: "Architectural Philosophy",
            heading: "Spaces that quiet the eye and deepen with age",
            body: "True architectural luxury requires very little ornament. By calibrating proportion, daylight angles, and tactile mineral surfaces, each home develops a quiet cadence that settles gracefully into its landscape.",
            secondaryBody:
              "Our practice accepts a limited number of residential commissions annually so every detail—from solar orientation to custom bronze door pulls—receives partner-led continuity.",
            ctaLabel: "Read About the Studio",
          },
          buttons: {
            cta: {
              style: "outline",
              shape: "square",
              size: "medium",
              link: { type: "page", value: "page-studio" },
            },
          },
        },
        {
          id: "sec-maison-featured-works",
          type: "core.gallery",
          variant: "curated-mosaic",
          style: { tone: "default", spacing: "roomy" },
          options: { showEyebrow: true, showIntro: true, showCaptions: true },
          data: {
            eyebrow: "Selected Commissions",
            heading: "Studies in stone, daylight, and repose",
            intro:
              "Four residential works balancing climatic clarity, tactile warmth, and unhurried indoor-outdoor thresholds.",
            items: [
              {
                id: "gal-maison-solaire",
                title: "Villa Solaire",
                caption: "Coastal Santa Barbara · Honed travertine, olive courtyard & bronze glazing",
                image: {
                  url: "/v3-assets/sections/gallery-villa-pool.jpg",
                  alt: "Honed travertine architectural pavilion beside a still reflecting pool and mature olive tree",
                  focalPoint: { x: 0.5, y: 0.52 },
                },
                link: { type: "section", value: "sec-maison-projects-journal", pageId: "page-projects" },
              },
              {
                id: "gal-maison-mesa",
                title: "Sanctuary at Mesa Road",
                caption: "Carmel-by-the-Sea · Warm limewash walls & monolithic limestone hearth",
                image: {
                  url: "/v3-assets/heroes/muse-interior-tall.jpg",
                  alt: "Minimalist warm limewash living salon with sculptural stone plinth and tailored linen seating",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "section", value: "sec-maison-projects-journal", pageId: "page-projects" },
              },
              {
                id: "gal-maison-chiado",
                title: "Chiado Reading House",
                caption: "Lisbon · Quarter-sawn white oak millwork & filtered morning daylight",
                image: {
                  url: "/v3-assets/sections/gallery-timber-library.jpg",
                  alt: "White oak architectural reading room and limestone hearth bathed in soft window light",
                  focalPoint: { x: 0.5, y: 0.48 },
                },
                link: { type: "section", value: "sec-maison-projects-journal", pageId: "page-projects" },
              },
              {
                id: "gal-maison-comporta",
                title: "Casa da Luz",
                caption: "Alentejo Coast · Sculpted spiral stair in hand-troweled lime plaster",
                image: {
                  url: "/v3-assets/sections/gallery-staircase-light.jpg",
                  alt: "Sweeping monolithic lime plaster staircase illuminated by high architectural clerestory light",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "section", value: "sec-maison-projects-journal", pageId: "page-projects" },
              },
            ],
          },
        },
        {
          id: "sec-maison-disciplines-preview",
          type: "core.services",
          variant: "visual-portfolio",
          style: { tone: "soft", spacing: "roomy" },
          options: {
            layoutStyle: "editorial-grid",
            aspectRatio: "portrait",
            showEyebrow: true,
          },
          data: {
            eyebrow: "Three Disciplines",
            heading: "A singular creative hand from site to furnishings",
            intro:
              "Architecture, interior architecture, and bespoke object design conceived simultaneously under one roof.",
            items: [
              {
                id: "svc-maison-arch",
                title: "Architectural Design",
                description:
                  "Feasibility studies, spatial massing, coastal permitting, and full architectural detailing from first sketch through handover.",
                image: {
                  url: "/v3-assets/sections/portfolio-service-spatial.jpg",
                  alt: "Architectural timber study model alongside honed travertine and patinated bronze material samples",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-services" },
              },
              {
                id: "svc-maison-interiors",
                title: "Interior Architecture",
                description:
                  "Serene room sequences, stone quarry selection, natural limewash palettes, and tailored upholstery curation.",
                image: {
                  url: "/v3-assets/sections/portfolio-service-interiors.jpg",
                  alt: "Minimalist dining room with bespoke solid oak table, woven chairs, and pale limewash walls",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-services" },
              },
              {
                id: "svc-maison-objects",
                title: "Bespoke Millwork & Objects",
                description:
                  "Quarter-sawn white oak cabinetry, cast bronze lighting sconces, and custom architectural furniture crafted with master ateliers.",
                image: {
                  url: "/v3-assets/sections/portfolio-service-objects.jpg",
                  alt: "Custom patinated bronze wall sconce mounted over honed travertine and walnut millwork",
                  focalPoint: { x: 0.5, y: 0.45 },
                },
                link: { type: "page", value: "page-services" },
              },
            ],
          },
        },
        {
          id: "sec-maison-patron-reflection",
          type: "core.testimonials",
          variant: "signature-quote",
          style: { tone: "default", spacing: "roomy" },
          options: { showEyebrow: true, showPortrait: true, align: "left" },
          data: {
            eyebrow: "Illustrative Client Perspective",
            quote:
              "Living inside a {{name}} residence feels effortless. Every doorway frames either the olive courtyard or the horizon, and the materials only become warmer as the seasons turn.",
            author: "Henrik & Clara Lindholm (Illustrative Example)",
            role: "Private coastal residence · Representative sample reflection",
            portrait: {
              url: "/v3-assets/sections/testimonial-founder-portrait.jpg",
              alt: "Quiet editorial portrait beside a sunlit limewash wall representing a fictional residential patron",
              focalPoint: { x: 0.5, y: 0.32 },
            },
          },
        },
        {
          id: "sec-maison-home-cta",
          type: "core.cta",
          variant: "cinematic-invitation",
          options: { showEyebrow: true, align: "center" },
          data: {
            eyebrow: "Private Commissions",
            heading: "Considering a new residence or architectural renewal?",
            body: "We welcome enquiries regarding coastal estates, vineyard retreats, and serene urban townhouses for the upcoming architectural calendar.",
            primaryCtaLabel: "Arrange a Consultation",
            secondaryCtaLabel: "View Capabilities",
            media: {
              url: "/v3-assets/sections/cta-twilight-sanctuary.jpg",
              alt: "Warmly illuminated cedar and stone sanctuary pavilion seen across a tranquil terrace at dusk",
              focalPoint: { x: 0.5, y: 0.55 },
            },
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "accent",
              icon: { name: "arrow-right", position: "right" },
              link: { type: "page", value: "page-contact" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: { type: "page", value: "page-services" },
            },
          },
          buttonGroups: {
            actions: {
              order: ["primary", "secondary"],
              gap: "default",
              direction: "row",
              align: "center",
            },
          },
        },
      ],
    },

    // ---- 2. STUDIO ---------------------------------------------------------------
    {
      id: "page-studio",
      slug: "/studio",
      title: "Studio",
      kind: "standard",
      sections: [
        {
          id: "sec-maison-hero-studio",
          type: "core.hero",
          variant: "framed-cinematic",
          options: { showEyebrow: true, frameSurface: "mat" },
          data: {
            eyebrow: "The Studio · Est. 2016",
            heading: "Grounded in site, refined by restraint",
            body: "Led by architectural partners dividing time between California and Portugal, {{name}} unites classical spatial proportion with contemporary tectonic calm.",
            primaryCtaLabel: "Commission Enquiry",
            secondaryCtaLabel: "Selected Projects",
            media: {
              url: "/v3-assets/maison/maison-studio-pavilion.jpg",
              alt: "Contemporary limestone and warm ivory plaster villa courtyard framed by olive and cypress trees around a dark reflecting basin",
              focalPoint: { x: 0.5, y: 0.52 },
            },
            caption: "Villa Mirador Courtyard — Santa Barbara Foothills · Golden afternoon study",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              icon: { name: "arrow-right", position: "right" },
              link: { type: "page", value: "page-contact" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: { type: "page", value: "page-projects" },
            },
          },
          buttonGroups: {
            actions: {
              order: ["primary", "secondary"],
              gap: "default",
              direction: "row",
              align: "left",
            },
          },
        },
        {
          id: "sec-maison-studio-story",
          type: "core.about",
          variant: "editorial-narrative",
          style: { tone: "soft", spacing: "roomy" },
          options: { mediaPosition: "left", showEyebrow: true, showCaption: true },
          data: {
            eyebrow: "Practice & Materiality",
            heading: "Material honesty begins long before construction",
            body: "From the earliest site walk, we record prevailing coastal winds, winter sun angles, and surrounding native flora. Rather than imposing a fixed signature, each residence grows from regional stone quarries, weathered timber species, and enduring masonry traditions.",
            secondaryBody:
              "Every drawing set is accompanied by physical travertine slabs, hand-brushed limewash boards, and full-scale joinery mock-ups curated inside our sunlit studio library.",
            ctaLabel: "Explore Full Capabilities",
            media: {
              url: "/v3-assets/sections/about-narrative-courtyard.jpg",
              alt: "Sunlit limestone courtyard archway opening onto a quiet white oak bench",
              focalPoint: { x: 0.5, y: 0.5 },
            },
            caption: "Limestone threshold & hand-dressed white oak bench · Studio Material Study",
          },
          buttons: {
            cta: {
              style: "outline",
              shape: "square",
              size: "medium",
              link: { type: "page", value: "page-services" },
            },
          },
        },
        {
          id: "sec-maison-studio-ethos",
          type: "core.about",
          variant: "manifesto",
          style: { tone: "contrast", spacing: "spacious" },
          options: { showEyebrow: true, alignment: "editorial-offset" },
          data: {
            eyebrow: "Studio Ethos",
            heading: "Fewer commissions, deeper authorship",
            body: "We believe architecture is most resonant when the same principals who sketch the initial floor plan are walking the framing site beside the stone mason eighteen months later.",
            secondaryBody:
              "By limiting active engagements to six private residences each year, our architects and interior designers maintain unhurried clarity from feasibility study through final art placement.",
            ctaLabel: "Speak with {{name}}",
          },
          buttons: {
            cta: {
              style: "outline",
              shape: "square",
              size: "medium",
              link: { type: "page", value: "page-contact" },
            },
          },
        },
      ],
    },

    // ---- 3. PROJECTS -------------------------------------------------------------
    {
      id: "page-projects",
      slug: "/projects",
      title: "Projects",
      kind: "collection",
      sections: [
        {
          id: "sec-maison-hero-projects",
          type: "core.hero",
          variant: "asymmetric-statement",
          options: { mediaSide: "right", showEyebrow: true },
          data: {
            eyebrow: "Architectural Monograph",
            heading: "Selected Works & Interiors",
            body: "Private residences, serene hospitality sanctuaries, and sensitive historic restorations across coastal California, Portugal, and Northern Italy.",
            primaryCtaLabel: "Browse Journal",
            secondaryCtaLabel: "Commission Enquiry",
            media: {
              url: "/v3-assets/heroes/avant-sculpture.jpg",
              alt: "Sculptural travertine stone block and arched brushed bronze architectural aperture in warm sunlight",
              focalPoint: { x: 0.5, y: 0.5 },
            },
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              icon: { name: "arrow-right", position: "right" },
              link: { type: "section", value: "sec-maison-projects-journal", pageId: "page-projects" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: { type: "page", value: "page-contact" },
            },
          },
          buttonGroups: {
            actions: {
              order: ["primary", "secondary"],
              gap: "default",
              direction: "row",
              align: "left",
            },
          },
        },
        {
          id: "sec-maison-projects-journal",
          type: "core.gallery",
          variant: "project-journal",
          style: { tone: "default", spacing: "roomy" },
          options: {
            showEyebrow: true,
            showIntro: true,
            showMetadata: true,
            alternateLayout: true,
          },
          data: {
            eyebrow: "Built & In Progress",
            heading: "A curated folio of residential architecture",
            intro:
              "Each commission unites building massing, interior architecture, bespoke millwork, and botanical courtyards under a singular material discipline.",
            items: [
              {
                id: "proj-maison-solaire",
                title: "Villa Solaire",
                metadata: "Santa Barbara · 6,400 sq ft · Completed",
                caption:
                  "A single-storey limestone and olive-garden compound arranged around three shaded water courts, detailed in blackened bronze glazing and warm Douglas fir soffits.",
                image: {
                  url: "/v3-assets/heroes/canvas-hospitality.jpg",
                  alt: "Coastal limestone colonnade and reflecting water court glowing softly at twilight",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-contact" },
              },
              {
                id: "proj-maison-altavista",
                title: "Casa Alta Vista",
                metadata: "Big Sur Coast · 4,800 sq ft · Completed",
                caption:
                  "Monolithic board-formed concrete planes anchored into coastal headlands, paired with wide glazed galleries opening toward Pacific fog and eucalyptus groves.",
                image: {
                  url: "/v3-assets/heroes/monument-architecture.jpg",
                  alt: "Cantilevered architectural stone and concrete residence overlooking coastal terrain",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-contact" },
              },
              {
                id: "proj-maison-oliveto",
                title: "Tenuta Oliveto",
                metadata: "Val d’Orcia · Restoration · Completed",
                caption:
                  "Careful architectural conservation of an eighteenth-century hillside compound using hand-troweled slaked lime, reclaimed pietra serena, and slim steel apertures.",
                image: {
                  url: "/v3-assets/sections/gallery-villa-pool.jpg",
                  alt: "Restored limestone courtyard house beside still lap pool and ancient olive tree",
                  focalPoint: { x: 0.5, y: 0.52 },
                },
                link: { type: "page", value: "page-contact" },
              },
              {
                id: "proj-maison-kensington",
                title: "Kensington Stone House",
                metadata: "London · Interior Architecture · Completed",
                caption:
                  "Quiet townhouse refurbishment uniting acoustic plaster ceilings, unlacquered brass hardware, bespoke linen wall panels, and sculpted travertine basins.",
                image: {
                  url: "/v3-assets/heroes/muse-material-detail.jpg",
                  alt: "Ceramic vessel and brushed brass table lamp resting on honed limestone surface",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-contact" },
              },
              {
                id: "proj-maison-convento",
                title: "Convento da Luz",
                metadata: "Lisbon · Adaptive Reuse · In Design",
                caption:
                  "Transforming a serene heritage building in central Lisbon into a private cultural residence anchored by a sculptural daylight stair.",
                image: {
                  url: "/v3-assets/sections/gallery-staircase-light.jpg",
                  alt: "Sculpted monolithic lime plaster staircase illuminated by overhead natural daylight",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-contact" },
              },
            ],
          },
        },
        {
          id: "sec-maison-projects-cta",
          type: "core.cta",
          variant: "grand-statement",
          style: { tone: "soft", spacing: "roomy" },
          options: { showEyebrow: true, align: "left" },
          data: {
            eyebrow: "Next Commission",
            heading: "Invite {{name}} to walk your land or townhouse",
            body: "Private feasibility consultations and monograph dossiers are available across North America and Europe.",
            primaryCtaLabel: "Request a Consultation",
            secondaryCtaLabel: "Explore Services",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              icon: { name: "arrow-right", position: "right" },
              link: { type: "page", value: "page-contact" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: { type: "page", value: "page-services" },
            },
          },
          buttonGroups: {
            actions: {
              order: ["primary", "secondary"],
              gap: "default",
              direction: "row",
              align: "left",
            },
          },
        },
      ],
    },

    // ---- 4. SERVICES -------------------------------------------------------------
    {
      id: "page-services",
      slug: "/services",
      title: "Services",
      kind: "standard",
      sections: [
        {
          id: "sec-maison-hero-services",
          type: "core.hero",
          variant: "split-photo",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "Practice Scope",
            heading: "Integrated architecture, interiors, and bespoke craft",
            body: "Rather than dividing exterior structure from interior atmosphere, {{name}} shepherds every layer of your home—ensuring quiet coherence down to the hardware under your hand.",
            primaryCtaLabel: "Scope of Work",
            secondaryCtaLabel: "Commission FAQ",
            media: {
              url: "/v3-assets/sections/portfolio-service-objects.jpg",
              alt: "Custom patinated bronze sconce against honed travertine and walnut architectural joinery",
              focalPoint: { x: 0.5, y: 0.45 },
            },
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              icon: { name: "arrow-right", position: "right" },
              link: { type: "section", value: "sec-maison-services-index", pageId: "page-services" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: { type: "section", value: "sec-maison-services-faq", pageId: "page-services" },
            },
          },
          buttonGroups: {
            actions: {
              order: ["primary", "secondary"],
              gap: "default",
              direction: "row",
              align: "left",
            },
          },
        },
        {
          id: "sec-maison-services-index",
          type: "core.services",
          variant: "editorial-index",
          style: { tone: "soft", spacing: "roomy" },
          options: { showEyebrow: true, showNumbers: true },
          data: {
            eyebrow: "Commission Phases",
            heading: "Capabilities & Architectural Directory",
            intro:
              "Structured creative stewardship designed to protect spatial clarity, schedule certainty, and tactile craft.",
            items: [
              {
                id: "srv-idx-feasibility",
                title: "Site Feasibility & Masterplanning",
                description:
                  "Pre-acquisition site evaluation, solar and wind modeling, coastal zoning strategy, and architectural compound massing.",
                link: { type: "page", value: "page-contact" },
              },
              {
                id: "srv-idx-architecture",
                title: "Full Architectural Design",
                description:
                  "Schematic design, design development, structural and MEP coordination, municipal permitting, and envelope detailing.",
                link: { type: "page", value: "page-contact" },
              },
              {
                id: "srv-idx-interiors",
                title: "Interior Architecture & Millwork",
                description:
                  "Spatial rhythm, mineral limewash specification, quarry stone selection, quarter-sawn oak cabinetry, and circadian lighting.",
                link: { type: "page", value: "page-projects" },
              },
              {
                id: "srv-idx-furniture",
                title: "Furnishings, Textiles & Art",
                description:
                  "Custom architectural furniture commissions, vintage European sourcing, Belgian linen upholstery, and gallery placement.",
                link: { type: "page", value: "page-contact" },
              },
              {
                id: "srv-idx-stewardship",
                title: "Construction Administration",
                description:
                  "Partner-led site visits, stone and plaster mock-up approvals, contractor tendering guidance, and white-glove installation.",
                link: { type: "page", value: "page-studio" },
              },
            ],
          },
        },
        {
          id: "sec-maison-services-visual",
          type: "core.services",
          variant: "visual-portfolio",
          style: { tone: "default", spacing: "roomy" },
          options: {
            layoutStyle: "asymmetric-lead",
            aspectRatio: "landscape",
            showEyebrow: true,
          },
          data: {
            eyebrow: "Atelier Specialties",
            heading: "Material & spatial disciplines",
            intro:
              "Three hallmarks uniting engineering discipline with unhurried sensory warmth.",
            items: [
              {
                id: "srv-vis-lime",
                title: "Limewash & Honed Stone Monoliths",
                description:
                  "Hand-troweled slaked lime plasters paired with vein-cut Roman travertine and European limestone detailed without synthetic trim.",
                image: {
                  url: "/v3-assets/sections/portfolio-service-spatial.jpg",
                  alt: "Architectural wood study model alongside travertine, stone, and bronze finish samples",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-contact" },
              },
              {
                id: "srv-vis-daylight",
                title: "Daylight & Acoustic Calm",
                description:
                  "Deep recessed window reveals, concealed plaster drapery pockets, and acoustic lime finishes tuned for tranquil living.",
                image: {
                  url: "/v3-assets/sections/portfolio-service-interiors.jpg",
                  alt: "Minimalist oak dining interior bathed in soft filtered morning daylight",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-projects" },
              },
              {
                id: "srv-vis-bronze",
                title: "Patinated Bronze & Cabinetry",
                description:
                  "Custom architectural ironmongery and unlacquered bronze fixtures crafted to develop a rich living patina over decades.",
                image: {
                  url: "/v3-assets/heroes/muse-material-detail.jpg",
                  alt: "Handmade ceramic vessel and brushed bronze lamp resting on honed stone shelf",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "page", value: "page-studio" },
              },
            ],
          },
        },
        {
          id: "sec-maison-services-faq",
          type: "core.faq",
          variant: "accordion",
          style: { tone: "soft", spacing: "roomy" },
          data: {
            heading: "Frequently Asked Questions",
            items: [
              {
                id: "faq-maison-timing",
                question: "At what stage should we approach {{name}}?",
                answer:
                  "Ideally prior to land acquisition or architectural demolition. Early feasibility reviews clarify solar orientation, coastal zoning setbacks, structural opportunities, and realistic budgets before key decisions are fixed.",
              },
              {
                id: "faq-maison-scope",
                question: "Does the practice handle both ground-up architecture and interior renewals?",
                answer:
                  "Yes. Roughly half of our commissions are ground-up residences, while the remainder involve sensitive heritage restorations, townhouse renewals, and comprehensive interior architecture.",
              },
              {
                id: "faq-maison-builders",
                question: "How are builders, landscape architects, and artisans selected?",
                answer:
                  "We collaborate closely with vetted master builders, structural engineers, stone quarries, and landscape practices across California and Europe, guiding competitive bidding transparently alongside our clients.",
              },
              {
                id: "faq-maison-timeline",
                question: "What is a typical timeline for a private residence?",
                answer:
                  "Architectural design, interior detailing, and municipal approvals typically span 8 to 12 months, followed by 14 to 22 months of construction and bespoke furnishing installation depending on site topography.",
              },
            ],
          },
        },
      ],
    },

    // ---- 5. CONTACT --------------------------------------------------------------
    {
      id: "page-contact",
      slug: "/contact",
      title: "Contact",
      kind: "standard",
      sections: [
        {
          id: "sec-maison-contact-directory",
          type: "core.contact",
          variant: "studio-directory",
          style: { tone: "default", spacing: "roomy" },
          options: {
            showEyebrow: true,
            showAddress: true,
            showPhone: true,
            showEmail: true,
            showHours: true,
            showPhoto: true,
          },
          data: {
            eyebrow: "Atelier Directory",
            heading: "Begin a quiet conversation",
            body: "Private studio visits and preliminary commission discussions are arranged by appointment through our Santa Barbara atelier.",
            ctaLabel: "Complete Enquiry Form",
            directionsLabel: "Review Selected Projects",
            directionsLink: { type: "page", value: "page-projects" },
            media: {
              url: "/v3-assets/sections/gallery-timber-library.jpg",
              alt: "Sunlit Maison architectural material library in custom white oak and pale limestone",
              focalPoint: { x: 0.5, y: 0.48 },
            },
          },
          buttons: {
            cta: {
              style: "outline",
              shape: "square",
              size: "medium",
              link: { type: "section", value: "sec-maison-contact-enquiry", pageId: "page-contact" },
            },
          },
        },
        {
          id: "sec-maison-contact-enquiry",
          type: "core.contact",
          variant: "editorial-enquiry",
          style: { tone: "muted", spacing: "roomy" },
          options: {
            showEyebrow: true,
            showBrandDetails: true,
            showPhoneField: true,
            requirePhone: false,
            showSubjectField: true,
          },
          data: {
            eyebrow: "Commission Enquiry",
            heading: "Share your site, programme, and horizon",
            body: "Tell us briefly about your residence or architectural brief. Our studio principals review every enquiry personally.",
            nameLabel: "Your Name",
            emailLabel: "Email Address",
            phoneLabel: "Telephone",
            subjectLabel: "Location & Scope",
            messageLabel: "Project Notes",
            submitLabel: "Validate Enquiry Preview",
            demoNotice:
              "Demonstration preview only — this enquiry form validates input locally in the browser and does not send or store submissions.",
          },
        },
      ],
    },
  ],
  pitchBindings: {
    heroEyebrow: {
      pageId: "page-home",
      sectionId: "sec-maison-hero-home",
      fieldPath: "eyebrow",
      label: "Studio locations",
    },
    headline: {
      pageId: "page-home",
      sectionId: "sec-maison-hero-home",
      fieldPath: "heading",
      label: "Home hero headline",
    },
    heroBody: {
      pageId: "page-home",
      sectionId: "sec-maison-hero-home",
      fieldPath: "body",
      label: "Home introduction copy",
    },
    heroPrimaryCta: {
      pageId: "page-home",
      sectionId: "sec-maison-hero-home",
      fieldPath: "primaryCtaLabel",
      label: "Primary hero button",
    },
    manifestoHeadline: {
      pageId: "page-home",
      sectionId: "sec-maison-manifesto",
      fieldPath: "heading",
      label: "Studio manifesto headline",
    },
    serviceArchitecture: {
      pageId: "page-home",
      sectionId: "sec-maison-disciplines-preview",
      fieldPath: "items[0].title",
      label: "Primary discipline",
    },
    serviceInteriors: {
      pageId: "page-home",
      sectionId: "sec-maison-disciplines-preview",
      fieldPath: "items[1].title",
      label: "Interior discipline",
    },
    serviceObjects: {
      pageId: "page-home",
      sectionId: "sec-maison-disciplines-preview",
      fieldPath: "items[2].title",
      label: "Bespoke craft discipline",
    },
    homeCtaHeadline: {
      pageId: "page-home",
      sectionId: "sec-maison-home-cta",
      fieldPath: "heading",
      label: "Invitation headline",
    },
    studioHeadline: {
      pageId: "page-studio",
      sectionId: "sec-maison-hero-studio",
      fieldPath: "heading",
      label: "Studio page headline",
    },
    contactHeadline: {
      pageId: "page-contact",
      sectionId: "sec-maison-contact-directory",
      fieldPath: "heading",
      label: "Contact page headline",
    },
    contactBody: {
      pageId: "page-contact",
      sectionId: "sec-maison-contact-directory",
      fieldPath: "body",
      label: "Appointment instructions",
    },
  },
};

export function createMaisonWebsiteDocument(options: MaterializeOptionsV3 = {}): WebsiteDocumentV3 {
  return materializeBlueprint(MAISON_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_maison_architecture",
    createdAt: options.createdAt ?? "2026-02-01T12:00:00.000Z",
    ...options,
  });
}
```

---

## 3. Registered & Rendered Section Types, Variants, Fields, Options & Buttons

### 3.1 Inventory Summary

There are **15 rendered component types** and **39 rendered variants** wired in `defaultV3RendererRegistry` (`src/site/v3/starterRenderers.tsx`), out of **17 registered components** and **41 total variants** in `STARTER_V3_COMPONENTS`:

| Component `type` | Role | Rendered Variants (`id`) |
|---|---|---|
| `core.header` | `header` | `navigation`, `minimal`, `editorial-centered`, `inset-frame` |
| `core.footer` | `footer` | `simple`, `multi-column`, `monument-wordmark`, `editorial-signature` |
| `core.hero` | `body` | `split-photo`, `immersive`, `centered`, `typographic-monument`, `editorial-mosaic`, `human-portrait`, `framed-cinematic`, `asymmetric-statement`, `editorial-directory` |
| `core.about` | `body` | `manifesto`, `editorial-narrative`, `split-details` |
| `core.stats` | `body` | `metric-band` |
| `core.services` | `body` | `cards`, `list`, `editorial-index`, `visual-portfolio` |
| `core.team` | `body` | `cards` |
| `core.gallery` | `body` | `curated-mosaic`, `project-journal` |
| `core.articles` | `body` | `editorial-grid` |
| `core.testimonials` | `body` | `signature-quote`, `editorial-voices` |
| `core.cta` | `body` | `grand-statement`, `cinematic-invitation` |
| `core.contact` | `body` | `studio-directory`, `editorial-enquiry`, `multi-office` |
| `core.faq` | `body` | `accordion` |
| `core.legal` | `body` | `standard` |
| `industry.menu` | `body` | `categories` |

> **Important — Schema-Only / Unrendered Types in `starterSchemas.ts`:**
> `STARTER_V3_COMPONENTS` also declares two domain/signature placeholder schemas (`industry.practice-hours/split` and `signature.atelier-showcase/editorial`) that do **not** yet have renderers in `defaultV3RendererRegistry`. They are excluded from Build Mode's addable section list and would render `<UnknownSectionFallback>` if placed in a blueprint. **Only author blueprints with the 15 rendered types / 39 rendered variants listed above.**

### 3.2 Style Options Available on Every Section (`SectionStyle`)

From `src/site/style.ts`, every `SectionInstanceV3` supports optional `style?: SectionStyle`:
- `tone`: `"default"` (As designed) | `"soft"` (Slightly tinted surface) | `"muted"` (Stronger tinted surface) | `"contrast"` (Inverts light/dark scheme for this section only)
- `spacing`: `"default"` (`clamp(3.75rem, 6.5vw, 5.75rem)`) | `"roomy"` (`clamp(4.75rem, 8vw, 7rem)`) | `"spacious"` (`clamp(6rem, 10vw, 8.75rem)`)

*(Note: `V3Header` and `V3Footer` govern their own chrome surfaces/padding and use `PageChromeOverrideV3` rather than `SectionStyle`.)*

### 3.3 Button & Button Group Options (`src/site/buttons.ts`)

Closed choices for `ButtonConfigV3`:
- `style`: `"solid"` | `"outline"` | `"soft"` | `"ghost"` | `"link"`
- `shape`: `"square"` | `"rounded"` | `"pill"`
- `size`: `"small"` | `"medium"` | `"large"`
- `width`: `"auto"` | `"full"`
- `color`: `"brand"` | `"accent"` | `"neutral"` | `"custom"` (when `"custom"`, `customColor` `#rrggbb` is required)
- `icon`: `{ name: "arrow-right" | "calendar" | "phone" | "mail" | "check" | "external" | "map-pin", position: "left" | "right" }`
- `link`: `LinkTargetV3` (`{ type, value, pageId? }`)

Closed choices for `ButtonGroupConfig`:
- `order`: permutation of the group's declared `slots` (e.g., `["primary", "secondary"]`)
- `gap`: `"tight"` | `"default"` | `"roomy"`
- `direction`: `"row"` | `"column"`
- `align`: `"left"` | `"center"` | `"right"`

---

### 3.4 Complete Variant Reference (All 39 Rendered Variants)

Below are the exact `starterSchemas.ts` definitions and `studio/sampleData.ts` default starter presets for every rendered variant.

---

#### A. `core.header` (role: `"header"`, placed in `chrome.header`)

##### 1. `core.header/navigation`
- **Label:** Navigation Header — *Brand mark, structured navigation links, and optional primary action button*
- **Options:**
  - `sticky` (`boolean`, default `true`) — "Sticky header"
  - `showPhone` (`boolean`, default `false`) — "Show phone number"
- **Fields:**
  - `tagline` (`text`, optional) — "Brand tagline"
  - `ctaLabel` (`text`, optional) — "Primary button label"
  - `ctaLink` (`link`, optional) — "Primary button link"
- **Buttons:**
  - Slot `cta`: `labelKey: "ctaLabel"`, `defaults: { style: "solid", size: "medium" }`, `supports: ["style", "shape", "size", "color", "icon", "link"]`
- **Default Starter Preset (`sampleData.ts`):**
  - `options`: `{ sticky: true, showPhone: false }`
  - `data`: `{ tagline: "Architecture & Interiors", ctaLabel: "Practice & FAQ", ctaLink: { type: "page", value: "<pageId>" } }`
  - `buttons`: `{ cta: { style: "solid", shape: "square", size: "medium", link: { type: "page", value: "<pageId>" } } }`

##### 2. `core.header/minimal`
- **Label:** Minimal Header — *Brand mark with compact single-level links*
- **Options:**
  - `sticky` (`boolean`, default `false`) — "Sticky header"
- **Fields:**
  - `ctaLabel` (`text`, optional) — "Action label"
  - `ctaLink` (`link`, optional) — "Action link"
- **Buttons:**
  - Slot `cta`: `labelKey: "ctaLabel"`, `defaults: { style: "outline", size: "small" }`, `supports: ["style", "shape", "size", "color", "link"]`
- **Default Starter Preset:**
  - `options`: `{ sticky: false }`
  - `data`: `{ ctaLabel: "Inquire", ctaLink: { type: "page", value: "<pageId>" } }`
  - `buttons`: `{ cta: { style: "outline", shape: "square", size: "small", link: { type: "page", value: "<pageId>" } } }`

##### 3. `core.header/editorial-centered`
- **Label:** Atelier — Centered Editorial — *Centered brand wordmark paired with balanced navigation rail and restrained action button*
- **Options:**
  - `sticky` (`boolean`, default `false`) — "Sticky header"
  - `showPhone` (`boolean`, default `false`) — "Show phone number"
  - `showDivider` (`boolean`, default `true`) — "Show editorial divider"
- **Fields:**
  - `tagline` (`text`, optional) — "Left descriptor"
  - `ctaLabel` (`text`, optional) — "Action button label"
  - `ctaLink` (`link`, optional) — "Action button link"
- **Buttons:**
  - Slot `cta`: `labelKey: "ctaLabel"`, `defaults: { style: "outline", size: "small" }`, `supports: ["style", "shape", "size", "color", "icon", "link"]`
- **Default Starter Preset:**
  - `options`: `{ sticky: false, showPhone: false, showDivider: true }`
  - `data`: `{ tagline: "San Francisco · Milan", ctaLabel: "Inquire", ctaLink: { type: "page", value: "<pageId>" } }`
  - `buttons`: `{ cta: { style: "outline", shape: "square", size: "small", link: { type: "page", value: "<pageId>" } } }`

##### 4. `core.header/inset-frame`
- **Label:** Frame — Inset Architectural — *Inset architectural navigation bar with intentional margin whitespace and crisp grid partitions*
- **Options:**
  - `sticky` (`boolean`, default `true`) — "Sticky header"
  - `showPhone` (`boolean`, default `false`) — "Show phone number"
  - `showDividers` (`boolean`, default `true`) — "Show vertical rules"
- **Fields:**
  - `ctaLabel` (`text`, optional) — "Action button label"
  - `ctaLink` (`link`, optional) — "Action button link"
- **Buttons:**
  - Slot `cta`: `labelKey: "ctaLabel"`, `defaults: { style: "solid", size: "small" }`, `supports: ["style", "shape", "size", "color", "icon", "link"]`
- **Default Starter Preset:**
  - `options`: `{ sticky: true, showPhone: false, showDividers: true }`
  - `data`: `{ ctaLabel: "Commission", ctaLink: { type: "page", value: "<pageId>" } }`
  - `buttons`: `{ cta: { style: "solid", shape: "square", size: "small", link: { type: "page", value: "<pageId>" } } }`

---

#### B. `core.footer` (role: `"footer"`, placed in `chrome.footer`)

##### 5. `core.footer/simple`
- **Label:** Simple Footer — *Brand summary, contact details, legal links, and copyright*
- **Options:**
  - `showSocials` (`boolean`, default `true`) — "Show social links"
- **Fields:**
  - `summary` (`multiline`, optional) — "Footer summary"
  - `copyright` (`text`, **required**) — "Copyright line"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ showSocials: true }`
  - `data`: `{ summary: "Independent residential and cultural architecture practice across Oregon and the Northern Pacific coast.", copyright: "© 2026 {{name}}. All rights reserved." }`

##### 6. `core.footer/multi-column`
- **Label:** Multi-Column Footer — *Brand summary alongside structured footer link columns*
- **Options:**
  - `showSocials` (`boolean`, default `true`) — "Show social links"
  - `columns` (`number`, min `2`, max `4`, step `1`, default `3`) — "Link columns"
- **Fields:**
  - `summary` (`multiline`, optional) — "Footer summary"
  - `copyright` (`text`, **required**) — "Copyright line"
  - `quickLinks` (`list`, `minItems: 0`, `maxItems: 8`, optional) — "Quick links"
    - `label` (`text`, **required**) — "Link label"
    - `target` (`link`, **required**) — "Destination"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ showSocials: true, columns: 3 }`
  - `data`: `{ summary: "...", copyright: "© 2026 {{name}}. All rights reserved.", quickLinks: [{ id, label, target }, ...] }`

##### 7. `core.footer/monument-wordmark`
- **Label:** Footer — Monument — *Oversized responsive brand wordmark paired with balanced editorial navigation, contact block, and socials*
- **Options:**
  - `showSocials` (`boolean`, default `true`) — "Show social links"
  - `showContact` (`boolean`, default `true`) — "Show studio contact"
- **Fields:**
  - `summary` (`multiline`, optional) — "Footer summary"
  - `copyright` (`text`, **required**) — "Copyright line"
  - `quickLinks` (`list`, `minItems: 0`, `maxItems: 8`, optional) — "Quick links"
    - `label` (`text`, **required**) — "Link label"
    - `target` (`link`, **required**) — "Destination"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ showSocials: true, showContact: true }`
  - `data`: `{ summary: "...", copyright: "© 2026 {{name}}. ...", quickLinks: [...] }`

##### 8. `core.footer/editorial-signature`
- **Label:** Footer — Signature — *Centered luxury brand mark framed by crisp architectural hairlines, restrained navigation, and contact line*
- **Options:**
  - `showSocials` (`boolean`, default `true`) — "Show social links"
  - `showRules` (`boolean`, default `true`) — "Show hairline dividers"
- **Fields:**
  - `summary` (`multiline`, optional) — "Footer summary"
  - `copyright` (`text`, **required**) — "Copyright line"
  - `quickLinks` (`list`, `minItems: 0`, `maxItems: 8`, optional) — "Quick links"
    - `label` (`text`, **required**) — "Link label"
    - `target` (`link`, **required**) — "Destination"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ showSocials: true, showRules: true }`
  - `data`: `{ summary: "...", copyright: "© 2026 {{name}} · ...", quickLinks: [...] }`

---

#### C. `core.hero` (role: `"body"`)

##### 9. `core.hero/split-photo`
- **Label:** Split Photo — *Headline, supporting copy, action buttons, and focal photograph*
- **Options:**
  - `mediaPosition` (`select`: `"right"` | `"left"`, default `"right"`) — "Media placement"
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `media` (`media`, **required**) — "Hero image"
- **Buttons:**
  - `primary`: `labelKey: "primaryCtaLabel"`, `defaults: { style: "solid", size: "large" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
  - `secondary`: `labelKey: "secondaryCtaLabel"`, `defaults: { style: "outline", size: "large" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:**
  - `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `options`: `{ mediaPosition: "right", showEyebrow: true }`
  - `data.media`: `/v3-demo/atelier-split.jpg` (`focalPoint: { x: 0.5, y: 0.46 }`)

##### 10. `core.hero/immersive`
- **Label:** Immersive — *Full-bleed photographic canvas with dark contrast overlay and anchored typography*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `contentAlign` (`select`: `"bottom-left"` | `"center"`, default `"bottom-left"`) — "Text placement"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `media` (`media`, **required**) — "Hero photograph"
- **Buttons:**
  - `primary`: `labelKey: "primaryCtaLabel"`, `onInverse: true`, `defaults: { style: "solid", size: "large" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
  - `secondary`: `labelKey: "secondaryCtaLabel"`, `onInverse: true`, `defaults: { style: "outline", size: "large" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:**
  - `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, contentAlign: "bottom-left" }`
  - `data.media`: `/v3-demo/atelier-immersive.jpg` (`focalPoint: { x: 0.52, y: 0.5 }`)

##### 11. `core.hero/centered`
- **Label:** Centered — *Centered headline, description, and action buttons*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `density` (`select`: `"narrow"` | `"wide"`, default `"narrow"`) — "Copy width"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
- **Buttons:**
  - `primary`: `labelKey: "primaryCtaLabel"`, `defaults: { style: "solid", size: "large" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Migration hook:** Maps legacy `data.title` to `data.heading` if `heading` is missing.
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, density: "narrow" }`
  - `data`: `{ eyebrow: "Monograph · 2014–2026", heading: "Enduring spaces built around natural light", body: "...", primaryCtaLabel: "Request Monograph" }`

##### 12. `core.hero/typographic-monument`
- **Label:** Monument — Bold Typography — *Oversized Swiss-inspired display typography anchored above panoramic photography*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `headerLayout` (`select`: `"split"` ("Swiss split deck") | `"stacked"` ("Stacked column"), default `"split"`) — "Header grid"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `media` (`media`, **required**) — "Panoramic photograph"
- **Buttons:** `primary` (`solid`/`large`), `secondary` (`outline`/`large`), `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:** `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, headerLayout: "split" }`
  - `data.media`: `/v3-assets/heroes/monument-architecture.jpg`

##### 13. `core.hero/editorial-mosaic`
- **Label:** Muse — Editorial Mosaic — *Asymmetric two-photograph magazine spread with refined serif hierarchy and optional captions*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showCaptions` (`boolean`, default `true`) — "Show photo captions"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `media` (`media`, **required**) — "Primary portrait plate"
  - `caption` (`text`, optional) — "Primary photo caption"
  - `secondaryMedia` (`media`, **required**) — "Secondary detail plate"
  - `secondaryCaption` (`text`, optional) — "Secondary photo caption"
- **Buttons:** `primary` (`solid`/`large`), `secondary` (`outline`/`large`), `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:** `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, showCaptions: true }`
  - `data.media`: `/v3-assets/heroes/muse-interior-tall.jpg`, `data.secondaryMedia`: `/v3-assets/heroes/muse-material-detail.jpg`

##### 14. `core.hero/human-portrait`
- **Label:** Persona — Human First — *Warm portrait-led composition with approachable typography and optional practice trust note*
- **Options:**
  - `mediaPosition` (`select`: `"right"` | `"left"`, default `"right"`) — "Portrait placement"
  - `portraitFrame` (`select`: `"soft-arch"` ("Soft arch") | `"tailored"` ("Tailored frame"), default `"soft-arch"`) — "Portrait frame"
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `trustNote` (`text`, optional) — "Practice trust note"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `media` (`media`, **required**) — "Portrait photograph"
- **Buttons:** `primary` (`solid`/`large`), `secondary` (`outline`/`large`), `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:** `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `options`: `{ mediaPosition: "right", portraitFrame: "soft-arch", showEyebrow: true }`
  - `data.media`: `/v3-assets/heroes/persona-clinician.jpg` (`focalPoint: { x: 0.5, y: 0.3 }`)

##### 15. `core.hero/framed-cinematic`
- **Label:** Canvas — Framed Photography — *Wide framed photograph enclosed in architectural margins with editorial typography outside the frame*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `frameSurface` (`select`: `"mat"` ("Gallery mat") | `"hairline"` ("Hairline border"), default `"mat"`) — "Frame treatment"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `media` (`media`, **required**) — "Framed photograph"
  - `caption` (`text`, optional) — "Frame caption"
- **Buttons:** `primary` (`solid`/`large`), `secondary` (`outline`/`large`), `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:** `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, frameSurface: "mat" }`
  - `data.media`: `/v3-assets/heroes/canvas-hospitality.jpg`

##### 16. `core.hero/asymmetric-statement`
- **Label:** Avant — Asymmetric Statement — *Offset contemporary creative grid pairing sculpted display type with balanced graphic framing*
- **Options:**
  - `mediaSide` (`select`: `"right"` ("Offset right") | `"left"` ("Offset left"), default `"right"`) — "Sculptural media side"
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `media` (`media`, **required**) — "Sculptural photograph"
- **Buttons:** `primary` (`solid`/`large`), `secondary` (`outline`/`large`), `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:** `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `options`: `{ mediaSide: "right", showEyebrow: true }`
  - `data.media`: `/v3-assets/heroes/avant-sculpture.jpg`

##### 17. `core.hero/editorial-directory`
- **Label:** Editorial Directory — *Asymmetric editorial portrait paired with monumental display typography and an interactive 2x2 service directory*
- **Options:**
  - `showEyebrow` (`boolean`, default `false`) — "Show eyebrow"
  - `mediaPosition` (`select`: `"left"` ("Left") | `"right"` ("Right"), default `"left"`) — "Portrait placement"
  - `showPrimaryAction` (`boolean`, default `true`) — "Show action buttons"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, **required**) — "Description"
  - `media` (`media`, **required**) — "Editorial portrait"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `items` (`list`, `minItems: 1`, `maxItems: 8`) — "Directory links":
    - `title` (`text`, **required**) — "Link title"
    - `link` (`link`, **required**) — "Destination"
    - `emphasis` (`select`: `"normal"` ("Hairline rule") | `"featured"` ("Featured accent block"), default `"normal"`) — "Tile emphasis"
- **Buttons:** `primary` (`solid`/`large`), `secondary` (`outline`/`large`), `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:** `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `recommendedDesign`: `{ theme: "light", paletteId: "rose-editorial", fontPairingId: "fashion-editorial" }`
  - `options`: `{ showEyebrow: false, mediaPosition: "left", showPrimaryAction: true }`
  - `data.media`: `/v3-assets/serenity-glow/hero-beauty.jpg`

---

#### D. `core.about` (role: `"body"`)

##### 18. `core.about/manifesto`
- **Label:** Manifesto — Oversized Statement — *Dominant typographic studio manifesto paired with asymmetric supporting prose and optional action*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `alignment` (`select`: `"asymmetric"` ("Asymmetric split") | `"editorial-offset"` ("Offset statement"), default `"asymmetric"`) — "Statement grid"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Manifesto statement"
  - `body` (`multiline`, **required**) — "Supporting narrative"
  - `secondaryBody` (`multiline`, optional) — "Additional note"
  - `ctaLabel` (`text`, optional) — "Action button label"
- **Buttons:**
  - `cta`: `labelKey: "ctaLabel"`, `defaults: { style: "outline", size: "medium" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, alignment: "asymmetric" }`
  - `data`: `{ eyebrow: "Studio Philosophy · 01", heading: "Good design begins with a better question.", body: "...", secondaryBody: "...", ctaLabel: "Read Our Monograph" }`

##### 19. `core.about/editorial-narrative`
- **Label:** Narrative — Editorial Story — *Asymmetric storytelling layout uniting tall editorial photography, optional caption, and narrative prose*
- **Options:**
  - `mediaPosition` (`select`: `"left"` | `"right"`, default `"left"`) — "Photograph placement"
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showCaption` (`boolean`, default `true`) — "Show caption"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Story heading"
  - `body` (`multiline`, **required**) — "Primary narrative"
  - `secondaryBody` (`multiline`, optional) — "Secondary narrative"
  - `ctaLabel` (`text`, optional) — "Action button label"
  - `media` (`media`, **required**) — "Editorial photograph"
  - `caption` (`text`, optional) — "Photograph caption"
- **Buttons:**
  - `cta`: `labelKey: "ctaLabel"`, `defaults: { style: "outline", size: "medium" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Default Starter Preset:**
  - `options`: `{ mediaPosition: "left", showEyebrow: true, showCaption: true }`
  - `data.media`: `/v3-assets/sections/about-narrative-courtyard.jpg`

##### `core.about/split-details`
- **Label:** About — Split Highlights — *Structured highlight points paired side-by-side with a focal photograph*
- **Options:**
  - `mediaPosition` (`select`: `"right"` | `"left"`, default `"right"`) — "Photograph placement"
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, optional) — "Introduction"
  - `items` (`list`, `minItems: 1`, `maxItems: 8`) — "Highlight points"
    - `title` (`text`, **required**) — "Title"
    - `description` (`multiline`, **required**) — "Description"
  - `media` (`media`, **required**) — "Feature photograph"
  - `ctaLabel` (`text`, optional) — "Action button label"
- **Buttons:**
  - `cta`: `labelKey: "ctaLabel"`, `defaults: { style: "outline", size: "medium" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Migration hook:** Fills default `items` (from `body` if present) and fallback `media` (`/v3-assets/sections/portfolio-service-spatial.jpg`) when switching from `manifesto` or `editorial-narrative`.

---

#### `core.stats` (role: `"body"`)

##### `core.stats/metric-band`
- **Label:** Stats — Metric Band — *Structured horizontal strip showcasing key practice or studio figures with tabular alignment*
- **Options:**
  - `showEyebrow` (`boolean`, default `false`) — "Show eyebrow"
  - `columns` (`number`, min `2`, max `4`, step `1`, default `4`) — "Columns"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, optional) — "Optional heading"
  - `items` (`list`, `minItems: 1`, `maxItems: 8`) — "Key metrics"
    - `value` (`text`, **required**) — "Value / figure"
    - `label` (`text`, **required**) — "Label"
- **Buttons:** None

---

#### `core.team` (role: `"body"`)

##### `core.team/cards`
- **Label:** Team — Editorial Cards — *Multi-column portrait directory introducing practitioners, principals, or team specialists*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showPhotos` (`boolean`, default `true`) — "Show portraits" *(when `false` or when an item's `image` is omitted, skips `<V3Media>` cleanly so text-only practitioner credits remain scannable)*
  - `showBio` (`boolean`, default `true`) — "Show biographies"
  - `columns` (`number`, min `2`, max `4`, step `1`, default `3`) — "Columns"
  - `aspectRatio` (`select`: `"landscape"` ("Landscape (4:3)") | `"portrait"` ("Portrait (4:5)") | `"square"` ("Square (1:1)"), default `"landscape"`) — "Portrait proportion"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `intro` (`multiline`, optional) — "Introduction"
  - `items` (`list`, `minItems: 1`, `maxItems: 12`) — "Team members"
    - `image` (`media`, optional) — "Portrait photograph"
    - `name` (`text`, **required**) — "Full name"
    - `role` (`text`, **required**) — "Role or title"
    - `bio` (`multiline`, optional) — "Biography"
    - `link` (`link`, optional) — "Profile link"
- **Buttons:** None

---

#### E. `core.services` (role: `"body"`)

##### 20. `core.services/cards`
- **Label:** Service Cards — *Grid of service cards backed by a repeatable structured list*
- **Options:**
  - `columns` (`number`, min `2`, max `4`, step `1`, default `3`) — "Columns"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Section heading"
  - `items` (`list`, `minItems: 1`, `maxItems: 12`) — "Service items"
    - `icon` (`icon`, optional) — "Icon" *(accepted by schema; `V3Services.tsx` currently renders numeric indices `01`, `02`, ...)*
    - `title` (`text`, **required**) — "Title"
    - `description` (`multiline`, **required**) — "Description"
    - `link` (`link`, optional) — "Detail link"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ columns: 3 }`
  - `data`: `{ eyebrow: "Capabilities", heading: "Measured work from siting to custom millwork", items: [3 items] }`

##### 21. `core.services/list`
- **Label:** Service List — *Two-column split with section intro and structured service rows*
- **Options:** None
- **Fields:**
  - `heading` (`text`, **required**) — "Section heading"
  - `intro` (`multiline`, optional) — "Intro copy"
  - `items` (`list`, `minItems: 1`, `maxItems: 12`) — "Service items"
    - `title` (`text`, **required**) — "Title"
    - `description` (`multiline`, **required**) — "Description"
- **Buttons:** None
- **Default Starter Preset:**
  - `data`: `{ heading: "Architectural Disciplines", intro: "...", items: [3 items] }`

##### 22. `core.services/editorial-index`
- **Label:** Editorial Index — *Full-width typographic directory with large display service titles, numbered rules, and optional links*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showNumbers` (`boolean`, default `true`) — "Show index numbers"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Section heading"
  - `intro` (`multiline`, optional) — "Intro copy"
  - `items` (`list`, `minItems: 1`, `maxItems: 12`) — "Directory items"
    - `title` (`text`, **required**) — "Service title"
    - `description` (`multiline`, **required**) — "Description"
    - `link` (`link`, optional) — "Detail link"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, showNumbers: true }`
  - `data`: `{ eyebrow: "Capabilities Index", heading: "Disciplines shaped for quiet permanence.", intro: "...", items: [4 items] }`

##### 23. `core.services/visual-portfolio`
- **Label:** Visual Portfolio — *Photography-led service showcase with curated gallery grid or asymmetric lead layout*
- **Options:**
  - `layoutStyle` (`select`: `"editorial-grid"` ("Editorial Gallery Grid") | `"asymmetric-lead"` ("Featured Lead + Grid"), default `"editorial-grid"`) — "Grid composition"
  - `aspectRatio` (`select`: `"portrait"` ("Portrait (4:5)") | `"landscape"` ("Landscape (4:3)"), default `"portrait"`) — "Image aspect"
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Section heading"
  - `intro` (`multiline`, optional) — "Intro copy"
  - `itemLinkLabel` (`text`, optional) — "Item link label" *(defaults to `"View Service"` when omitted)*
  - `items` (`list`, `minItems: 1`, `maxItems: 12`) — "Portfolio services"
    - `image` (`media`, **required**) — "Service photograph"
    - `title` (`text`, **required**) — "Service title"
    - `description` (`multiline`, **required**) — "Description"
    - `meta` (`text`, optional) — "Meta or price note"
    - `link` (`link`, optional) — "Detail link"
- **Buttons:** None
- **Migration hook:** Fills missing `item.image` on variant switch using `/v3-assets/sections/portfolio-service-{spatial,interiors,objects}.jpg`.
- **Default Starter Preset:**
  - `options`: `{ layoutStyle: "editorial-grid", aspectRatio: "portrait", showEyebrow: true }`

---

#### F. `core.gallery` (role: `"body"`)

##### 24. `core.gallery/curated-mosaic`
- **Label:** Gallery — Curated Mosaic — *Asymmetric editorial gallery with varied photographic proportions, generous whitespace, and optional captions*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showIntro` (`boolean`, default `true`) — "Show introduction"
  - `showCaptions` (`boolean`, default `true`) — "Show captions"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Section heading"
  - `intro` (`multiline`, optional) — "Introduction"
  - `items` (`list`, `minItems: 1`, `maxItems: 12`) — "Gallery plates"
    - `image` (`media`, **required**) — "Photograph"
    - `title` (`text`, **required**) — "Title"
    - `caption` (`multiline`, optional) — "Caption"
    - `link` (`link`, optional) — "Destination"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, showIntro: true, showCaptions: true }`
  - 4 items using `gallery-villa-pool.jpg`, `gallery-timber-library.jpg`, `gallery-staircase-light.jpg`, `portfolio-service-interiors.jpg`

##### 25. `core.gallery/project-journal`
- **Label:** Gallery — Project Journal — *Alternating editorial project entries pairing large photography, unboxed metadata, and project narratives*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showIntro` (`boolean`, default `true`) — "Show introduction"
  - `showMetadata` (`boolean`, default `true`) — "Show metadata line"
  - `alternateLayout` (`boolean`, default `true`) — "Alternate image side"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Section heading"
  - `intro` (`multiline`, optional) — "Introduction"
  - `items` (`list`, `minItems: 1`, `maxItems: 12`) — "Journal entries"
    - `image` (`media`, **required**) — "Photograph"
    - `title` (`text`, **required**) — "Project title"
    - `metadata` (`text`, optional) — "Metadata line"
    - `caption` (`multiline`, optional) — "Project description"
    - `link` (`link`, optional) — "Destination"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, showIntro: true, showMetadata: true, alternateLayout: true }`

---

#### F2. `core.articles` (role: `"body"`)

##### `core.articles/editorial-grid`
- **Label:** Articles — Filterable Editorial Grid — *Categorized journal and editorial grid with category filter pills, photography, and publication dates*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showIntro` (`boolean`, default `true`) — "Show introduction"
  - `showFilter` (`boolean`, default `true`) — "Show category filter"
  - `columns` (`number`, min `2`, max `3`, step `1`, default `3`) — "Columns"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `intro` (`multiline`, optional) — "Introduction"
  - `items` (`list`, `minItems: 1`, `maxItems: 24`) — "Articles"
    - `image` (`media`, **required**) — "Article photograph"
    - `category` (`text`, **required**) — "Category"
    - `title` (`text`, **required**) — "Article title"
    - `date` (`text`, **required**) — "Publication date"
    - `excerpt` (`multiline`, optional) — "Summary"
    - `link` (`link`, optional) — "Article link"
- **Buttons:** None
- **Renderer note:** Interactive category filter preserves original array indices on `data-v3-field="items[<realIdx>].*"` so Build Mode click-to-edit remains exact even when filtered.

---

#### G. `core.testimonials` (role: `"body"`)

##### 26. `core.testimonials/signature-quote`
- **Label:** Testimonials — Signature Quote — *Expressive single editorial quote with typographic attribution and optional portrait*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showPortrait` (`boolean`, default `true`) — "Show portrait"
  - `align` (`select`: `"left"` | `"center"`, default `"left"`) — "Alignment"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `quote` (`multiline`, **required**) — "Quote"
  - `author` (`text`, **required**) — "Author"
  - `role` (`text`, optional) — "Role or affiliation"
  - `portrait` (`media`, optional) — "Portrait photograph"
- **Buttons:** None
- **Migration hook:** Promotes `items[0]` fields when switching from `editorial-voices`.
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, showPortrait: true, align: "left" }`
  - `data.portrait`: `/v3-assets/sections/testimonial-founder-portrait.jpg` (`focalPoint: { x: 0.5, y: 0.25 }`)

##### 27. `core.testimonials/editorial-voices`
- **Label:** Testimonials — Editorial Voices — *Multi-voice client and collaborator reflections structured with crisp architectural rules*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showPortrait` (`boolean`, default `true`) — "Show portraits"
  - `columns` (`number`, min `2`, max `3`, step `1`, default `2`) — "Columns"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `items` (`list`, `minItems: 1`, `maxItems: 12`) — "Testimonials"
    - `quote` (`multiline`, **required**) — "Quote"
    - `author` (`text`, **required**) — "Author"
    - `role` (`text`, optional) — "Role or affiliation"
    - `portrait` (`media`, optional) — "Portrait photograph"
- **Buttons:** None
- **Migration hook:** Wraps scalar `quote`/`author`/`role`/`portrait` into `items[0]` when switching from `signature-quote`.
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, showPortrait: true, columns: 2 }`

---

#### H. `core.cta` (role: `"body"`)

##### 28. `core.cta/grand-statement`
- **Label:** CTA — Grand Statement — *Bold typography-led invitation band with oversized headline and structured action slots*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `align` (`select`: `"left"` | `"center"`, default `"left"`) — "Alignment"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Headline"
  - `body` (`multiline`, optional) — "Supporting copy"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
- **Buttons:** `primary` (`solid`/`large`), `secondary` (`outline`/`large`), `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:** `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "left"`, `supports: ["order", "gap", "direction", "align"]`
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, align: "left" }`

##### 29. `core.cta/cinematic-invitation`
- **Label:** CTA — Cinematic Invitation — *Full-bleed atmospheric photography with dark directional scrim and inverse editorial action controls*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `align` (`select`: `"left"` | `"center"`, default `"center"`) — "Alignment"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Headline"
  - `body` (`multiline`, optional) — "Supporting copy"
  - `primaryCtaLabel` (`text`, **required**) — "Primary button label"
  - `secondaryCtaLabel` (`text`, optional) — "Secondary button label"
  - `media` (`media`, **required**) — "Atmospheric background"
- **Buttons:** `primary` (`onInverse: true`, `solid`/`large`), `secondary` (`onInverse: true`, `outline`/`large`), `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Button Groups:** `actions`: `slots: ["primary", "secondary"]`, `defaultAlign: "center"`, `supports: ["order", "gap", "direction", "align"]`
- **Migration hook:** Defaults missing `media` to `/v3-assets/sections/cta-twilight-sanctuary.jpg` (`focalPoint: { x: 0.5, y: 0.55 }`).
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, align: "center" }`
  - `data.media`: `/v3-assets/sections/cta-twilight-sanctuary.jpg`

---

#### I. `core.contact` (role: `"body"`)

##### 30. `core.contact/studio-directory`
- **Label:** Contact — Studio Directory — *Editorial directory presenting brand address, telephone, email, hours, and optional studio photograph*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showAddress` (`boolean`, default `true`) — "Show address"
  - `showPhone` (`boolean`, default `true`) — "Show telephone"
  - `showEmail` (`boolean`, default `true`) — "Show email"
  - `showHours` (`boolean`, default `true`) — "Show studio hours"
  - `showPhoto` (`boolean`, default `true`) — "Show photograph"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, optional) — "Introduction"
  - `ctaLabel` (`text`, optional) — "Action button label"
  - `directionsLabel` (`text`, optional) — "Directions label"
  - `directionsLink` (`link`, optional) — "Directions link"
  - `media` (`media`, optional) — "Studio photograph"
- **Buttons:**
  - `cta`: `labelKey: "ctaLabel"`, `defaults: { style: "outline", size: "medium" }`, `supports: ["style", "shape", "size", "width", "color", "icon", "link"]`
- **Default Starter Preset:**
  - All 6 boolean options `true`, `data.media`: `/v3-assets/sections/portfolio-service-spatial.jpg`

##### 31. `core.contact/editorial-enquiry`
- **Label:** Contact — Editorial Enquiry — *Accessible enquiry form layout with client-side validation and demonstration-only notice alongside studio details*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showBrandDetails` (`boolean`, default `true`) — "Show studio details"
  - `showPhoneField` (`boolean`, default `true`) — "Show telephone field"
  - `requirePhone` (`boolean`, default `false`) — "Require telephone"
  - `showSubjectField` (`boolean`, default `true`) — "Show scope field"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `body` (`multiline`, optional) — "Introduction"
  - `nameLabel` (`text`, **required**) — "Name field label"
  - `emailLabel` (`text`, **required**) — "Email field label"
  - `phoneLabel` (`text`, optional) — "Phone field label"
  - `subjectLabel` (`text`, optional) — "Project scope label"
  - `messageLabel` (`text`, **required**) — "Message field label"
  - `submitLabel` (`text`, **required**) — "Submit button label"
  - `demoNotice` (`multiline`, **required**) — "Demonstration notice"
- **Buttons:** None
- **Default Starter Preset:**
  - `options`: `{ showEyebrow: true, showBrandDetails: true, showPhoneField: true, requirePhone: false, showSubjectField: true }`
  - `data`: `{ eyebrow: "New Commission Brief", heading: "Initiate a project enquiry", body: "...", nameLabel: "Full Name", emailLabel: "Email Address", phoneLabel: "Telephone (Optional)", subjectLabel: "Commission Scope & Timeline", messageLabel: "Site & Project Notes", submitLabel: "Validate Enquiry Preview", demoNotice: "Demonstration preview only — submissions validate locally in your browser and are not transmitted or stored. Contact {{email}} directly for real studio enquiries." }`

##### `core.contact/multi-office`
- **Label:** Contact — Multi-Office Directory — *Multi-column office, studio, and opening hours directory for multi-location practices*
- **Options:**
  - `showEyebrow` (`boolean`, default `false`) — "Show eyebrow"
  - `columns` (`number`, min `2`, max `4`, step `1`, default `4`) — "Columns"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, optional) — "Optional heading"
  - `items` (`list`, `minItems: 1`, `maxItems: 8`) — "Locations & hours"
    - `title` (`text`, **required**) — "Column heading"
    - `line1` (`text`, **required**) — "Line 1"
    - `line2` (`text`, optional) — "Line 2"
    - `line3` (`text`, optional) — "Line 3"
- **Buttons:** None

---

#### J. `core.faq` (role: `"body"`)

##### 32. `core.faq/accordion`
- **Label:** Accordion — *Expandable question and answer list*
- **Options:** None
- **Fields:**
  - `heading` (`text`, **required**) — "Heading"
  - `items` (`list`, `minItems: 1`, `maxItems: 20`) — "Questions"
    - `question` (`text`, **required**) — "Question"
    - `answer` (`multiline`, **required**) — "Answer"
- **Buttons:** None
- **Default Starter Preset:**
  - `data`: `{ heading: "Studio Process & Commissions", items: [3 Q&A items] }`

---

#### K. `core.legal` (role: `"body"`)

##### `core.legal/standard`
- **Label:** Standard Clauses — *Structured clauses for privacy, terms, and policy pages*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Page heading"
  - `lastUpdated` (`text`, **required**) — "Last updated"
  - `reviewNote` (`multiline`, optional) — "Editorial notice" *(falls back to `page.notice` when omitted)*
  - `intro` (`multiline`, **required**) — "Introduction"
  - `clauses` (`list`, `minItems: 1`, `maxItems: 25`) — "Clauses"
    - `heading` (`text`, **required**) — "Clause heading"
    - `body` (`multiline`, **required**) — "Clause body"
- **Buttons:** None

---

#### L. `industry.menu` (tier: `"industry"`, sector: `"restaurant"`, role: `"body"`)

##### `industry.menu/categories`
- **Label:** Menu — Categorized Menu — *Grouped courses or drink categories with dish descriptions and dotted-leader pricing*
- **Options:**
  - `showEyebrow` (`boolean`, default `true`) — "Show eyebrow"
  - `showIntro` (`boolean`, default `true`) — "Show introduction"
  - `columns` (`number`, min `1`, max `3`, step `1`, default `3`) — "Columns"
- **Fields:**
  - `eyebrow` (`text`, optional) — "Eyebrow"
  - `heading` (`text`, **required**) — "Heading"
  - `intro` (`multiline`, optional) — "Introduction"
  - `items` (`list`, `minItems: 1`, `maxItems: 48`) — "Menu items"
    - `category` (`text`, **required**) — "Category"
    - `name` (`text`, **required**) — "Dish or drink name"
    - `description` (`multiline`, optional) — "Description"
    - `price` (`text`, optional) — "Price"
    - `dietary` (`text`, optional) — "Dietary note"
- **Buttons:** None
- **Renderer note:** Groups `items` by `category` while preserving original array indices on `data-v3-field="items[<idx>].*"`.

---

## 4. Typography Pairings, Palettes & Theme Customization

### 4.1 Native v3 Palettes (`V3_PALETTES` in `src/site/v3/theme.ts`)

If `design.paletteId` is omitted or unrecognized, the engine falls back to `"travertine-ink"` (`V3_PALETTES[0]`).

#### 1. `travertine-ink` — **Travertine & Ink**
*"Warm stone paper, mineral charcoal ink, and kiln-fired bronze"*
- **light:** `bg: "#F6F3EC"`, `surface: "#ECE7DC"`, `surfaceMuted: "#E2DBD0"`, `border: "#D5CEC0"`, `borderStrong: "#9B9384"`, `text: "#1B1916"`, `textMuted: "#59544C"`, `primary: "#1F2A24"`, `onPrimary: "#F8F6F1"`, `accent: "#8F4A2B"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#141311"`, `surface: "#1E1C19"`, `surfaceMuted: "#282521"`, `border: "#38332D"`, `borderStrong: "#6D6458"`, `text: "#F3EFE7"`, `textMuted: "#B7AFA2"`, `primary: "#D8CEBE"`, `onPrimary: "#141311"`, `accent: "#D9865B"`, `onAccent: "#141311"`

#### 2. `slate-stone` — **Slate & Stone**
*"Architectural plaster, deep graphite, and Nordic cobalt"*
- **light:** `bg: "#F4F5F7"`, `surface: "#EAEDF0"`, `surfaceMuted: "#DFE3E8"`, `border: "#CFD5DD"`, `borderStrong: "#8B95A3"`, `text: "#14191F"`, `textMuted: "#4E5866"`, `primary: "#1D3557"`, `onPrimary: "#FFFFFF"`, `accent: "#A4482D"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#0F1419"`, `surface: "#182028"`, `surfaceMuted: "#212B35"`, `border: "#303D4A"`, `borderStrong: "#627386"`, `text: "#EFF2F5"`, `textMuted: "#A5B0BD"`, `primary: "#D4E0ED"`, `onPrimary: "#0F1419"`, `accent: "#E28364"`, `onAccent: "#0F1419"`

#### 3. `alabaster-bronze` — **Alabaster & Bronze**
*"Linen ivory paper, espresso ink, and patinated brass"*
- **light:** `bg: "#FAF7F1"`, `surface: "#F2ECE1"`, `surfaceMuted: "#E7DFD0"`, `border: "#D9CFC0"`, `borderStrong: "#9B8F7C"`, `text: "#201B16"`, `textMuted: "#60574B"`, `primary: "#2C241E"`, `onPrimary: "#FAF7F1"`, `accent: "#7D562E"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#171410"`, `surface: "#221D17"`, `surfaceMuted: "#2D261E"`, `border: "#42382D"`, `borderStrong: "#7A6A58"`, `text: "#F5EFE5"`, `textMuted: "#BCAFA0"`, `primary: "#E5D7C3"`, `onPrimary: "#171410"`, `accent: "#CFA268"`, `onAccent: "#171410"`

#### 4. `obsidian-ivory` — **Obsidian & Ivory**
*"High-contrast monograph ink with warm bone surfaces"*
- **light:** `bg: "#F8F7F4"`, `surface: "#EFECE6"`, `surfaceMuted: "#E4E0D8"`, `border: "#D3CEC4"`, `borderStrong: "#8B867D"`, `text: "#121211"`, `textMuted: "#55534D"`, `primary: "#121211"`, `onPrimary: "#F8F7F4"`, `accent: "#9E3B28"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#111110"`, `surface: "#1B1B19"`, `surfaceMuted: "#262522"`, `border: "#373632"`, `borderStrong: "#6D6B64"`, `text: "#F5F3EE"`, `textMuted: "#ADA9A0"`, `primary: "#F5F3EE"`, `onPrimary: "#111110"`, `accent: "#E47E68"`, `onAccent: "#111110"`

#### 5. `ivory-forest` — **Ivory & Forest** *(used by Maison)*
*"Warm ivory plaster, sculpted sand, muted olive, deep forest, and near-black ink"*
- **light:** `bg: "#F5F2EA"`, `surface: "#EDE7DA"`, `surfaceMuted: "#E4DBC9"`, `border: "#D7C9B5"`, `borderStrong: "#777B65"`, `text: "#1C201D"`, `textMuted: "#565A48"`, `primary: "#353B32"`, `onPrimary: "#F5F2EA"`, `accent: "#5D614D"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#1C201D"`, `surface: "#262B25"`, `surfaceMuted: "#353B32"`, `border: "#444B40"`, `borderStrong: "#777B65"`, `text: "#F5F2EA"`, `textMuted: "#CCC3B2"`, `primary: "#D7C9B5"`, `onPrimary: "#1C201D"`, `accent: "#A7AC93"`, `onAccent: "#1C201D"`

#### 6. `rose-editorial` — **Rose & Editorial** *(used by Serenity Glow)*
*"Warm blush ivory canvas, deep espresso ink, and editorial rose crimson"*
- **light:** `bg: "#FDF4ED"`, `surface: "#F8E8E3"`, `surfaceMuted: "#F1DCD6"`, `border: "#E8CEC8"`, `borderStrong: "#B77E89"`, `text: "#242220"`, `textMuted: "#655550"`, `primary: "#A53C55"`, `onPrimary: "#FFFFFF"`, `accent: "#AD425B"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#1B1617"`, `surface: "#251E20"`, `surfaceMuted: "#302629"`, `border: "#433438"`, `borderStrong: "#7B5D65"`, `text: "#FAF4F1"`, `textMuted: "#CBB8B2"`, `primary: "#E9A3B3"`, `onPrimary: "#1B1617"`, `accent: "#F2B5C2"`, `onAccent: "#1B1617"`

#### 7. `ember-hearth` — **Ember & Hearth** *(used by Marigold & Oak)*
*"Warm cream linen, deep oak bark ink, and wood-fired terracotta"*
- **light:** `bg: "#FBF7F0"`, `surface: "#F5EEE3"`, `surfaceMuted: "#ECE2D2"`, `border: "#E4D8C7"`, `borderStrong: "#A8927E"`, `text: "#2F2018"`, `textMuted: "#655144"`, `primary: "#2F2018"`, `onPrimary: "#FBF7F0"`, `accent: "#A84C26"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#1C1410"`, `surface: "#281D17"`, `surfaceMuted: "#36281F"`, `border: "#46362C"`, `borderStrong: "#806C5C"`, `text: "#FAF0E2"`, `textMuted: "#CEB9A4"`, `primary: "#FAF0E2"`, `onPrimary: "#1C1410"`, `accent: "#E89664"`, `onAccent: "#1C1410"`

#### 8. `navy-bronze` — **Navy & Bronze** *(used by Hale & Mercer)*
*"Warm ivory stationery, deep navy counsel ink, and restrained bronze accents"*
- **light:** `bg: "#FAF7F1"`, `surface: "#F4F0E7"`, `surfaceMuted: "#E9E3D6"`, `border: "#DDD5C5"`, `borderStrong: "#968C78"`, `text: "#101C33"`, `textMuted: "#505460"`, `primary: "#101C33"`, `onPrimary: "#FAF7F1"`, `accent: "#7A5426"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#0B1324"`, `surface: "#121E36"`, `surfaceMuted: "#1B2A46"`, `border: "#283858"`, `borderStrong: "#647492"`, `text: "#F6F1E6"`, `textMuted: "#B4BAC7"`, `primary: "#E9DFCE"`, `onPrimary: "#0B1324"`, `accent: "#D4AA73"`, `onAccent: "#101C33"`

#### 9. `paper-vermilion` — **Paper & Vermilion** *(used by Forma)*
*"Warm gallery paper, crisp monograph ink, and restrained vermilion accents"*
- **light:** `bg: "#EFEEEA"`, `surface: "#E6E4DF"`, `surfaceMuted: "#DCDAD4"`, `border: "#D5D3CD"`, `borderStrong: "#96948E"`, `text: "#161616"`, `textMuted: "#575550"`, `primary: "#161616"`, `onPrimary: "#EFEEEA"`, `accent: "#B63A24"`, `onAccent: "#FFFFFF"`
- **dark:** `bg: "#161616"`, `surface: "#202020"`, `surfaceMuted: "#2C2C2C"`, `border: "#3C3C3A"`, `borderStrong: "#787670"`, `text: "#EFEEEA"`, `textMuted: "#C2BFB8"`, `primary: "#EFEEEA"`, `onPrimary: "#161616"`, `accent: "#EE755C"`, `onAccent: "#161616"`

### 4.2 Typography Pairings (`V3_FONT_PAIRINGS` in `src/site/v3/typography.ts`)

Google Fonts used in active pairings are loaded dynamically on demand via `resolveV3GoogleFontsHref(design)`. Local fonts (`clash-display`, `general-sans`) and `index.html`-preloaded fonts (`playfair-display`, `jost`) need no extra request.

#### Curated Combinations (`curated: true`)

| `fontPairingId` | Label | Display Font (`displayFontId`) | Body Font (`bodyFontId`) |
|---|---|---|---|
| `quiet-luxury` | Quiet Luxury | `instrument-serif` (`"Instrument Serif", Georgia, serif`) | `instrument-sans` (`"Instrument Sans", system-ui, sans-serif`) |
| `modern-editorial` | Modern Editorial | `newsreader` (`"Newsreader", Georgia, serif`) | `manrope` (`"Manrope", system-ui, sans-serif`) |
| `timeless-elegance` | Timeless Elegance | `cormorant-garamond` (`"Cormorant Garamond", Georgia, serif`) | `dm-sans` (`"DM Sans", system-ui, sans-serif`) |
| `warm-artisan` | Warm Artisan | `fraunces` (`"Fraunces", Georgia, serif`) | `dm-sans` (`"DM Sans", system-ui, sans-serif`) |
| `modern-professional` | Modern Professional | `manrope` (`"Manrope", system-ui, sans-serif`) | `manrope` (`"Manrope", system-ui, sans-serif`) |
| `fashion-editorial` | Fashion Editorial | `bodoni-moda` (`"Bodoni Moda", Georgia, serif`) | `dm-sans` (`"DM Sans", system-ui, sans-serif`) |
| `swiss-grotesk` | Swiss Grotesk | `space-grotesk` (`"Space Grotesk", system-ui, sans-serif`) | `dm-sans` (`"DM Sans", system-ui, sans-serif`) |
| `avant-editorial` | Avant Editorial | `syne` (`"Syne", system-ui, sans-serif`) | `instrument-sans` (`"Instrument Sans", system-ui, sans-serif`) |

#### Starter / Legacy Pairings (`curated` omitted)

| `fontPairingId` | Label | Display Font (`displayFontId`) | Body Font (`bodyFontId`) |
|---|---|---|---|
| `monograph-serif` | Monograph Serif *(fallback default)* | `playfair-display` (`"Playfair Display", Georgia, serif`) | `jost` (`"Jost", "General Sans", system-ui, sans-serif`) |
| `editorial-sans` | Editorial Sans | `clash-display` (`"Clash Display", "General Sans", system-ui, sans-serif`) | `general-sans` (`"General Sans", system-ui, sans-serif`) |
| `atelier-sans` | Atelier Geometric | `clash-display` (`"Clash Display", "General Sans", system-ui, sans-serif`) | `jost` (`"Jost", "General Sans", system-ui, sans-serif`) |

*(Note: `V3_FONT_CATALOGUE` also lists `satoshi`, `cabinet-grotesk`, `switzer`, and `gambetta` as `status: "deferred"` — do not reference deferred fonts in new blueprints.)*

### 4.3 Supported Theme Customization

1. **Scoped CSS Custom Properties (`resolveV3DesignVars` & `resolveV3SectionVars`):**
   - Website root receives `--v3-bg`, `--v3-surface`, `--v3-surface-muted`, `--v3-border`, `--v3-border-strong`, `--v3-text`, `--v3-text-muted`, `--v3-bg-inverse`, `--v3-text-inverse`, `--v3-primary`, `--v3-on-primary`, `--v3-accent`, `--v3-on-accent`, `--v3-font-display`, `--v3-font-body`, `--v3-content-max` (`80rem`), `--v3-section-py`.
   - Per-section `SectionStyle` overrides `--v3-bg` / `--v3-surface` / `--v3-section-py` (`soft`, `muted`, `contrast`, `roomy`, `spacious`).
2. **Customer Editor Controls (`src/site/editor/v3/V3DesignPanel.tsx`):**
   - **Base color mode:** `design.theme` (`"light"` | `"dark"`).
   - **Palette selector:** Lists all 9 `V3_PALETTES` (`design.paletteId`) plus non-duplicate `GLOBAL_THEME_PRESETS` (`design.brandTheme`) grouped automatically under `Professional`, `Curated`, and remaining catalogue categories (`ThemeCard` / `PaletteCard` derive button colors dynamically from the active primary button role).
   - **Typography pairing selector:** `design.fontPairingId` across all registered `V3_FONT_PAIRINGS` (selecting a pairing clears `headingFont`). Catalogue specimen fonts (`resolveV3CatalogueGoogleFontsHref`) load only when the Typography tab opens; ordinary rendering loads only the active site pairing via `resolveV3GoogleFontsHref(design)`.
   - **Heading font override:** `design.headingFont` (`undefined` = pairing default | `"serif"` = Playfair Display | `"sans"` = Clash Display; body font remains the pairing's body font).
3. **Optional `design.brandTheme` Override (`BrandTheme` via `src/site/themeCatalogue/`):**
   - If `design.brandTheme` is set (`{ preset: string, primary?: "#rrggbb", accent?: "#rrggbb" }`), `resolveSchemeColors` resolves colors from `GLOBAL_THEME_PRESETS` (`findThemePreset(preset)`) and overrides `paletteId`. Available preset IDs in `GLOBAL_THEME_PRESETS`:
     - **Base:** `"plain-light"`, `"plain-dark"`
     - **Curated:** `"warm-heritage"`, `"natural-olive"`, `"midnight-luxury"`, `"fresh-vibrant"`
     - **Variations:** `"harbor-blue"`, `"slate-studio"`, `"corporate-navy"`, `"steel-teal"`, `"clean-grey"`, `"clinic-blue"`, `"terracotta-sun"`, `"saffron-market"`, `"clay-and-cream"`, `"honey-oak"`, `"copper-hearth"`, `"rosewood"`, `"mint-morning"`, `"lime-garden"`, `"aqua-pool"`, `"sage-and-sky"`, `"citrus-fresh"`, `"plum-velvet"`, `"electric-coral"`, `"indigo-light"`, `"ruby-gold"`, `"tangerine-pop"`, `"ivory-ink"`, `"stone-and-sand"`, `"pebble"`, `"linen-and-moss"`, `"graphite-mist"`
   - For standard v3 blueprints, prefer `design: { theme, paletteId, fontPairingId }`; new entries added to `V3_PALETTES`, `GLOBAL_THEME_PRESETS`, or `V3_FONT_PAIRINGS` surface automatically in editor controls.

---

## 5. Internal Links, Section-Anchor Navigation, Media & Pitch Mode Bindings

### 5.1 Links & Section-Anchor Navigation (`src/site/v3/blueprint.ts`, `linkHelpers.ts`, `validate.ts`)

Every link field and button link uses `LinkTargetV3`:
```ts
export interface LinkTargetV3 {
  type: "page" | "section" | "url" | "phone" | "email";
  value: string;
  pageId?: string;
}
```
Supported resolutions in `resolveV3LinkTarget(link, doc, currentPageId)`:
- **`"page"`**: `value` must equal a `PageDocumentV3.id` in `doc.pages`. Resolves to `page.slug` and navigates to that page (scrolling to top).
- **`"section"`**:
  - Same-page anchor: `{ type: "section", value: "<sectionId>" }` (defaults `pageId` to `currentPageId`) or `{ type: "section", value: "<sectionId>", pageId: "<samePageId>" }`. Smooth-scrolls to `#<sectionId>`.
  - Cross-page anchor: `{ type: "section", value: "<sectionId>", pageId: "<targetPageId>" }`. Navigates to `targetPageId` and scrolls to `<sectionId>`. Renders href as `#<sectionId>` (if `/` home) or `<slug>#<sectionId>`.
  - `value` must match an existing `section.id` on the resolved target page, or it resolves to `null` (non-navigable).
- **`"url"`**: Accepts `https://...`, `http://...`, or root-relative `/...` paths (rejects `//...`, `data:...`, `javascript:...`, control characters). External `http(s)` links open with `target="_blank" rel="noopener noreferrer"`.
- **`"phone"`**: Must match `/^\+?[\d(][\d\s().-]{2,28}$/` with at least 3 digits; builds `tel:<digits>`.
- **`"email"`**: Must match `/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/`; builds `mailto:<email>`.
- **Social handles (`brand.linkedin`, `instagram`, `facebook`)**: Accept either full `https://...` URLs or handles (`@handle` or `handle` — mapped to LinkedIn `/in/`, Instagram, or Facebook base URLs).

### 5.2 Navigation, Brand Identity & Global Chrome (`WebsiteChromeV3` & `PageChromeOverrideV3`)

- **`chrome.navigation`**: Up to `12` top-level `NavItemV3` entries. Each entry may have optional `children` (up to `8` child items). **Maximum 1 nested level** (children cannot have `children`). Empty arrays are valid (zero menu links). Individual visible menu labels expose `data-v3-field="nav.<id>.label"` for Build Mode inline double-click editing and sidebar Navigation inspector management (`SchemaNavigationEditor`).
- **Brand identity (`brand.logo` & `brand.logoMode`)**: Headers (`navigation`, `minimal`, `editorial-centered`, `inset-frame`) and footers (`simple`, `multi-column`) render `<V3BusinessLogo>` supporting `"text"`, `"image"`, or `"both"`, resolving private `storage://website-media/...` assets alongside `data-v3-field="brand.name"` and `data-v3-field="brand.logo"`.
- **Optional display defaults & ornament toggles (`src/site/v3/contentDefaults.ts`):** For optional labels (`indexLabel`, `linkLabel`, `itemLinkLabel`, FAQ `eyebrow`, Legal `lastUpdatedLabel`, Contact labels `addressLabel`/`telephoneLabel`/`contactEmailLabel`/`hoursLabel`), omitted (`undefined`) renders the canonical default/automatic value, whereas an explicit empty string `""` intentionally hides the label; clearing an optional field in Build operations stores `undefined` to restore defaults cleanly.
- **`chrome.mobileActionBar`**: Optional sticky mobile bottom action bar (`md:hidden`):
  ```ts
  {
    enabled: boolean;
    phoneAction?: boolean;       // renders "Call Studio" tel link if brand.phone is non-empty
    primaryLabel?: string;       // button label (<= 120 chars)
    primaryTarget?: LinkTargetV3;
  }
  ```
  When `enabled: true`, `V3Footer` automatically adds `pb-20 md:pb-10` clearance.
- **Per-page chrome overrides (`page.chrome`)**:
  - `header?: "inherit" | "overlay" | "minimal" | "hidden"` (`"overlay"` floats transparent gradient bar over hero and forces inverse white text/buttons).
  - `footer?: "inherit" | "minimal" | "hidden"` (`"minimal"` renders compact copyright + up to 4 nav links).

### 5.3 Media Configuration (`MediaAssetV3` & `V3Media.tsx`)

```ts
export interface MediaAssetV3 {
  url: string;
  alt: string;
  focalPoint?: { x: number; y: number };
}
```
- **Allowed `url` values:** Root-relative `/...` (not `//...`), `http(s)://...` (`<= 2000` chars), or raster `data:image/(png|jpeg|jpg|webp|gif);base64,...` (`<= MAX_DATA_URL_LENGTH_V3` = `1_500_000` chars, no control chars).
- **Editor drag-and-drop uploads (`ImageDropZone` / `src/site/editor/imageUpload.ts`):** Client-side uploads accept PNG, JPG, WebP, and GIF up to `15 MB` raw (`140 KB` passthrough; larger non-GIF files are canvas-resized to `1600px` / `1100px` WebP/JPEG/PNG; animated GIFs bypass canvas flattening up to `1_200_000` output chars / ~900 KB raw) and store the resulting data URL inside browser-local website JSON (`localStorage`). Because frozen `/draft#fw1...` snapshot links enforce `SNAPSHOT_MAX_FRAGMENT = 120_000` chars (`SNAPSHOT_MAX_JSON_BYTES = 2_000_000`), small inline images travel with snapshots, while multi-image or large uploaded photos reject cleanly rather than producing broken share links.
- **`alt`:** String (`<= 2000` chars). Always provide descriptive accessibility text.
- **`focalPoint`:** Normalized `0..1` coordinates (`x >= 0 && x <= 1`, `y >= 0 && y <= 1`). Defaults to `{ x: 0.5, y: 0.5 }`. Rendered via `object-cover` and CSS `objectPosition: "${x * 100}% ${y * 100}%"`.
- Missing, unsafe, or failed images render an architectural placeholder frame cleanly (never broken `<img>` icons).

### 5.4 Pitch Mode Bindings & Brand Token Interpolation (`src/site/v3/pitch.ts`, `src/site/v3/theme.ts`)

1. **Brand Token Interpolation (`interpolateBrandTokens`):**
   Any rendered text field, button label, summary, copyright, FAQ Q&A, etc. supports live substitution of:
   - `{{name}}` → `brand.name`
   - `{{phone}}` → `brand.phone`
   - `{{email}}` → `brand.email`
   - `{{address}}` → `brand.address ?? ""`
   - `{{hours}}` → `brand.hours ?? ""`

2. **`pitchBindings` Contract:**
   Blueprints declare quick-edit Pitch Mode fields via `pitchBindings?: Record<string, PitchBindingV3>`:
   ```ts
   export interface PitchBindingV3 {
     pageId: string;
     sectionId: string;
     fieldPath: string;
     label?: string;
   }
   ```
   - **Binding key:** Must match `V3_ID_PATTERN` (`/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/`).
   - **Target:** `(pageId, sectionId)` must point to a body section in `pages` (not `chrome.header` / `chrome.footer`).
   - **Supported `fieldPath` syntax (`parseV3PitchFieldPath`):**
     - Scalar text field: `<fieldKey>` matching `/^([a-zA-Z][a-zA-Z0-9_]*)$/` (e.g., `"eyebrow"`, `"heading"`, `"body"`, `"primaryCtaLabel"`).
     - List-item text field: `<listKey>[<index>].<itemFieldKey>` matching `/^([a-zA-Z][a-zA-Z0-9_]*)\[(\d+)\]\.([a-zA-Z][a-zA-Z0-9_]*)$/` (e.g., `"items[0].title"`).
   - **Field kind constraint:** The target field (or list item sub-field) in the section's schema **must** have `kind: "text"` or `kind: "multiline"`. Non-text fields (`media`, `link`, `select`, `icon`) cannot be bound in Pitch Mode.
   - Brand details (`name`, `phone`, `email`, `address`, `hours`, `linkedin`, `instagram`, `facebook`) are edited directly in Pitch Mode's Business Details form alongside `pitchBindings` and update `{{token}}` interpolations automatically.

---

## 6. Minimal Registration Procedure & Automatic Platform Support

Because Fastwebs discovers v3 templates centrally through `blueprintRegistry` and `src/templates/registry.ts`, registering a valid blueprint requires **only creating the blueprint file and adding one registration call in `src/templates/index.ts`**:

### Step 1: Author the Blueprint Module
Create a TypeScript file (e.g., `src/site/v3/myTemplateBlueprint.ts` or `src/templates/mytemplate/blueprint.ts`) exporting a `TemplateBlueprintV3` constant (and optionally a `create*WebsiteDocument` helper wrapping `materializeBlueprint`).
- Ensure every image referenced in the blueprint either exists under `public/v3-assets/...` (referenced as `/v3-assets/...`) or is a valid `https://...` URL.

### Step 2: Register Once in `src/templates/index.ts`
Import the blueprint and call `registerV3Blueprint` with `available: true`:

```ts
import { MY_TEMPLATE_BLUEPRINT } from "../site/v3/myTemplateBlueprint"; // or local path

registerV3Blueprint(MY_TEMPLATE_BLUEPRINT, {
  available: true,
  thumbnailUrl: "/v3-assets/...", // static fallback/loading placeholder image
  styleLabel: "Editorial",        // optional short style tag
  sectorLabel: "Architecture",    // optional; defaults to blueprint.industryCategory
  businessNoun: "studio",         // optional business noun used in client messaging
});
```
*(Optionally export the blueprint from `src/templates/index.ts` or `src/site/v3/index.ts` if external tests import it.)*

### Step 3: Verify Registration & Materialization
At module import time, `registerV3Blueprint` executes `materializeBlueprint` + `parseWebsiteDocumentV3` against `defaultV3Registry`.
- If valid and `available !== false`, `valid: true, available: true` is stored.
- If invalid, `valid` and `available` become `false` with `validationError` populated (never crashes startup, but excludes the template from the public catalogue).

### What Happens Automatically (Zero Additional Files Needed)
Once registered in `src/templates/index.ts`:
1. **Catalogue & Category Filtering (`src/templates/registry.ts`):** `listCatalogTemplates()` and `getCatalogTemplate(id)` immediately surface the template across landing page listings, `/templates` catalogue, and category filters.
2. **Interactive Hover-Scrolling Cards (`src/site/TemplatePreview.tsx` & `/site-frame/:id`):** `TemplateThumbnail` automatically mounts a scaled 1280px live iframe rendering the blueprint's home page (`page.kind === "home"`) using `V3WebsiteRenderer`, calculates scroll travel height dynamically, and scrolls smoothly to the bottom on hover. `thumbnailUrl` acts only as an initial loading placeholder or error fallback.
3. **Business-Name Personalization:** Entering a business name or details on the landing page / catalogue updates the live card preview (`applyBrandValuesToV3Document`) and seeds the created website document.
4. **Full Editor Support (`V3WebsiteEditor`):** Opening the template creates an independent `WebsiteDocumentV3` supporting Pitch Mode (`doc.pitchBindings` + `brand`), universal schema-driven Build Mode (section selection, field/list/button/option/style editing, variant switching, add/duplicate/reorder/remove sections across all pages, global header & footer), Design controls (`V3DesignPanel`), Pages navigation, undo/redo, local persistence (`websiteStorage.ts`), and Dashboard management.
5. **Snapshot Previews:** Snapshot sharing works automatically out of the box. *(Note: branded subdomain URLs `https://{business-slug}.fastwebs.in/preview` and `https://{business-slug}.fastwebs.in` are a documented future convention not yet wired to DNS/hosting.)*

---

## 7. Reusable Image Assets & Public Paths

All static image assets under `public/` are served at root-relative URLs (omit `public/`):

### 7.1 `public/v3-assets/maison/`
| Public URL Path | Label / Subject | Typical Use & `alt` Context |
|---|---|---|
| `/v3-assets/maison/maison-hero-salon.jpg` | Maison Hero Salon | Sunlit limewash townhouse living room with monolithic travertine coffee table, white oak banquette, and muted olive linen chair |
| `/v3-assets/maison/maison-hero-detail.jpg` | Maison Hero Detail | Fluted white oak credenza holding a travertine marble plinth, matte bronze sculptural vessel, and ceramic olive vase |
| `/v3-assets/maison/maison-studio-pavilion.jpg` | Maison Studio Pavilion | Contemporary limestone and warm ivory plaster villa courtyard framed by olive and cypress trees around a dark reflecting basin |

### 7.2 `public/v3-assets/heroes/`
| Public URL Path | Label / Subject | Typical Use & `alt` Context |
|---|---|---|
| `/v3-assets/heroes/monument-architecture.jpg` | Concrete Pavilion | Cantilevered raw architectural concrete pavilion casting crisp diagonal sunlight shadows across a limestone plaza (good for `typographic-monument` / `project-journal`) |
| `/v3-assets/heroes/muse-interior-tall.jpg` | Atelier Salon (Portrait) | Minimalist limewash interior salon with sculptural chair, travertine plinth, and natural linen drapery (good for `editorial-mosaic` primary / `curated-mosaic`) |
| `/v3-assets/heroes/muse-material-detail.jpg` | Material Study | Handcrafted ceramic vessel and warm brushed brass lamp on honed limestone beside walnut millwork (good for `editorial-mosaic` secondary / detail cards) |
| `/v3-assets/heroes/persona-clinician.jpg` | Clinic Portrait | Welcoming clinician portrait inside a sunlit oak and natural stone studio (good for `human-portrait`) |
| `/v3-assets/heroes/canvas-hospitality.jpg` | Villa Colonnade | Limestone colonnade overlooking a serene reflecting pool and coastal hills in golden afternoon light (good for `framed-cinematic` / hospitality) |
| `/v3-assets/heroes/avant-sculpture.jpg` | Travertine Form | Minimalist sculptural travertine block and brushed bronze arch resting against dark plaster (good for `asymmetric-statement`) |

### 7.3 `public/v3-assets/sections/`
| Public URL Path | Label / Subject | Typical Use & `alt` Context |
|---|---|---|
| `/v3-assets/sections/about-narrative-courtyard.jpg` | Sunlit Courtyard Arch | Warm sunlit limestone courtyard archway and sculpted white oak bench in quiet Mediterranean light (good for `core.about/editorial-narrative`) |
| `/v3-assets/sections/portfolio-service-spatial.jpg` | Studio Model & Stone | Architectural basswood scale model, honed travertine, and patinated bronze samples on an oak table (good for `visual-portfolio` / `studio-directory`) |
| `/v3-assets/sections/portfolio-service-interiors.jpg` | Bespoke Dining Salon | Minimalist bespoke dining gallery with solid European oak table, linen seating, and soft limewash walls (good for `visual-portfolio` / `curated-mosaic`) |
| `/v3-assets/sections/portfolio-service-objects.jpg` | Brass & Walnut Detail | Custom patinated brass wall sconce casting soft light across honed travertine and fluted walnut (good for `visual-portfolio` / `split-photo`) |
| `/v3-assets/sections/gallery-villa-pool.jpg` | Travertine Pavilion | Honed travertine pavilion beside a still reflecting pool and olive tree in warm afternoon light (good for `curated-mosaic` / `project-journal`) |
| `/v3-assets/sections/gallery-timber-library.jpg` | Oak Reading Salon | White oak and limestone architectural library with linen lounge chair in morning daylight (good for `curated-mosaic` / `studio-directory`) |
| `/v3-assets/sections/gallery-staircase-light.jpg` | Plaster Stair Study | Sculpted monolithic limewash plaster staircase and pale limestone steps bathed in crisp daylight (good for `curated-mosaic` / `project-journal`) |
| `/v3-assets/sections/cta-twilight-sanctuary.jpg` | Twilight Cedar Pavilion | Warmly illuminated cedar and glass sanctuary pavilion at twilight framed by coastal evergreens (good for `core.cta/cinematic-invitation`) |
| `/v3-assets/sections/testimonial-founder-portrait.jpg` | Patron Portrait | Editorial portrait of an architectural patron in charcoal linen beside a warm limewash wall (good for `core.testimonials/*`) |

### 7.4 `public/v3-demo/`
| Public URL Path | Label / Subject | Typical Use & `alt` Context |
|---|---|---|
| `/v3-demo/atelier-split.jpg` | Travertine Courtyard | Warm travertine and western red cedar courtyard pavilion framing an olive garden in late afternoon light (`split-photo` preset) |
| `/v3-demo/atelier-immersive.jpg` | Coastal Pine Residence | Dusk view of a cantilevered board-formed concrete and warm cedar residence surrounded by coastal pines (`immersive` preset) |

### 7.5 `public/v3-assets/serenity-glow/` (`SERENITY_GLOW_BLUEPRINT`)
| Public URL Path | Label / Subject | Typical Use & `alt` Context |
|---|---|---|
| `/v3-assets/serenity-glow/hero-beauty.jpg` | Serenity Glow Hero Portrait | Editorial skincare profile portrait in warm studio light (`serenity-glow` `core.hero/editorial-directory` & thumbnail) |
| `/v3-assets/serenity-glow/hair-artistry.jpg` | Hair Artistry | Flowing sunlit waves haircare portrait (`visual-portfolio` card) |
| `/v3-assets/serenity-glow/skin-ritual.jpg` | Skin Ritual | Radiant editorial skin care portrait (`visual-portfolio` card) |
| `/v3-assets/serenity-glow/nail-couture.jpg` | Nail Couture | Soft rose neutral manicure editorial detail (`visual-portfolio` card) |
| `/v3-assets/serenity-glow/makeup-artistry.jpg` | Makeup Artistry | Luminous bridal/editorial complexion study (`visual-portfolio` card) |
| `/v3-assets/serenity-glow/studio.jpg` | Sanctuary Studio | Serene warm minimalist beauty treatment sanctuary (`core.about/editorial-narrative`) |
