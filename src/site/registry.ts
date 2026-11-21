// Section registry: the curated, closed list of section types and variants.
// Pure data (no React). Users can only pick from these; no arbitrary code.
// Each variant's props are the editable contract for that section.
//
// The variant ids are declared once in SECTION_VARIANT_IDS. The registry, the desktop renderers
// and the mobile renderers are all typed against that table, so a variant cannot exist in one
// place and be missing from another without a TypeScript error.

import type {
  ButtonGroupSpec,
  ButtonSlotSpec,
  PitchField,
  PropKind,
  PropSpec,
  SectionType,
  VariantSpec,
} from "./types";

/** Every section type and its variant ids. The single source of truth for variants. */
export const SECTION_VARIANT_IDS = {
  header: ["dropdown", "simple"],
  hero: ["split-form", "split-image", "split-photo", "centered", "full-bleed"],
  stats: ["four-up"],
  services: ["three-cards", "six-cards", "split-list"],
  about: ["split-details"],
  team: ["three-cards"],
  testimonials: ["three-column", "quote-cards", "single"],
  cta: ["centered", "band", "split"],
  location: ["info-split", "visit-actions"],
  footer: ["simple", "minimal", "multi-column"],
  menu: ["categories"],
  gallery: ["mosaic"],
  page: ["title"],
  intro: ["statement"],
  features: ["columns"],
  properties: ["cards", "index"],
  facts: ["table"],
  articles: ["grid"],
  faq: ["accordion"],
  offices: ["columns"],
  form: ["enquiry"],
} as const satisfies Record<SectionType, readonly string[]>;

export type VariantIdOf<T extends SectionType> = (typeof SECTION_VARIANT_IDS)[T][number];

export interface TypedVariantSpec<T extends SectionType> extends Omit<VariantSpec, "id"> {
  id: VariantIdOf<T>;
}

export interface TypedSectionSpec<T extends SectionType> {
  type: T;
  label: string;
  /** Pinned to the top or bottom of every page: exactly one, never moved, duplicated or deleted. */
  placement?: "top" | "bottom";
  /** Every page keeps at least one section of this type. Pinned sections are always required. */
  required?: boolean;
  variants: TypedVariantSpec<T>[];
}

/** Icons a card can show. The renderer maps each key to an icon; a test keeps both lists equal. */
export const ICON_CHOICES = [
  { id: "stethoscope", label: "Stethoscope" },
  { id: "microscope", label: "Microscope" },
  { id: "baby", label: "Baby" },
  { id: "building", label: "Building" },
  { id: "home", label: "Home" },
  { id: "hardhat", label: "Hard hat" },
  { id: "flame", label: "Flame" },
  { id: "leaf", label: "Leaf" },
  { id: "wine", label: "Wine" },
  { id: "utensils", label: "Cutlery" },
  { id: "chef-hat", label: "Chef hat" },
  { id: "coffee", label: "Coffee" },
] as const;
export type IconChoiceId = (typeof ICON_CHOICES)[number]["id"];

/** One line per variant, keyed "<type>/<variant>". A test requires an entry for every variant. */
export const VARIANT_DESCRIPTIONS: Record<string, string> = {
  "header/dropdown": "Logo, links and a button; links open as a menu on small screens",
  "header/simple": "Logo with plain links and a button",
  "hero/split-form": "Headline beside a short enquiry form",
  "hero/split-image": "Headline and buttons beside an image placeholder",
  "hero/split-photo": "Headline and buttons beside your own photo",
  "hero/centered": "Centered headline and description with buttons",
  "hero/full-bleed": "Headline and buttons over a full-width photograph",
  "menu/categories": "Three menu categories side by side, with dish names, descriptions and prices",
  "gallery/mosaic": "Four photographs: one large, three smaller",
  "location/visit-actions": "Address and hours beside a photo, with directions and call buttons",
  "stats/four-up": "Four key figures in a row",
  "services/three-cards": "Three icon cards",
  "services/six-cards": "A grid of six services",
  "services/split-list": "Heading on one side, services listed on the other",
  "about/split-details": "Photo beside three supporting points",
  "team/three-cards": "Three team members with photos and bios",
  "testimonials/three-column": "Three reviews side by side",
  "testimonials/quote-cards": "Three reviews as separate cards",
  "testimonials/single": "One large highlighted review",
  "cta/centered": "A centered card with one call to action",
  "cta/band": "A full-width band with one call to action",
  "cta/split": "Call to action beside a contact field",
  "location/info-split": "Address and hours beside a photo",
  "page/title": "A page's title, with a small label and an optional side note",
  "intro/statement": "A large statement beside one or two paragraphs",
  "features/columns": "Three or four numbered columns, each with a title and text",
  "properties/cards": "Property cards with a photo, name, place, price and a link to its page",
  "properties/index": "A numbered list of properties, each linking to its page",
  "facts/table": "Label and value rows, in two columns",
  "articles/grid": "Article cards with a category filter",
  "faq/accordion": "Questions that open to show their answer",
  "offices/columns": "Up to four columns of contact lines, for offices or opening hours",
  "form/enquiry": "An enquiry form drawn for appearance; it does not submit",
  "footer/simple": "Brand, links and social icons",
  "footer/minimal": "Brand and links only",
  "footer/multi-column": "Brand with two columns of links",
};

const text = (key: string, label: string, pitch?: PitchField): PropSpec => ({
  key,
  label,
  kind: "text",
  pitch,
});
const multiline = (key: string, label: string, pitch?: PitchField): PropSpec => ({
  key,
  label,
  kind: "multiline",
  pitch,
});
const icon = (key: string, label: string): PropSpec => ({ key, label, kind: "icon" });

const HERO_COPY: PropSpec[] = [
  text("eyebrow", "Eyebrow", "eyebrow"),
  text("heading", "Headline", "headline"),
  multiline("description", "Description", "heroDescription"),
];

// ---- Button slots -------------------------------------------------------------
// A layout declares each button it draws and which settings Build Mode may change. The defaults are
// the look the template shipped with, so a button nobody touched renders exactly as before.
const ALL_BUTTON_OPTIONS: ButtonSlotSpec["supports"] = ["style", "shape", "size", "icon", "width", "color", "link"];
const slot = (
  id: string,
  label: string,
  labelKey: string,
  style: ButtonSlotSpec["defaults"]["style"],
  size: ButtonSlotSpec["defaults"]["size"],
  more: { onInverse?: boolean; supports?: ButtonSlotSpec["supports"] } = {},
): ButtonSlotSpec => ({
  id,
  label,
  labelKey,
  defaults: { style, size },
  onInverse: more.onInverse,
  supports: more.supports ?? ALL_BUTTON_OPTIONS,
});
const HEADER_BUTTONS: ButtonSlotSpec[] = [
  slot("cta", "Header button", "ctaLabel", "solid", "medium", { supports: ["style", "shape", "size", "icon", "color", "link"] }),
];
const HERO_BUTTONS: ButtonSlotSpec[] = [
  slot("primary", "Primary button", "primaryLabel", "solid", "large"),
  slot("secondary", "Secondary button", "secondaryLabel", "outline", "large"),
];
const HERO_BUTTON_GROUPS = (align: ButtonGroupSpec["defaultAlign"]): ButtonGroupSpec[] => [
  { id: "actions", label: "Hero buttons", slots: ["primary", "secondary"], defaultAlign: align, supports: ["order", "gap", "direction", "align"] },
];
const CTA_CARD_BUTTONS: ButtonSlotSpec[] = [
  slot("primary", "Primary button", "primaryLabel", "solid", "large", { onInverse: true }),
  slot("secondary", "Secondary button", "secondaryLabel", "outline", "large", { onInverse: true }),
];
const CTA_BAND_BUTTONS: ButtonSlotSpec[] = [slot("primary", "Button", "primaryLabel", "soft", "large")];
const HERO_INVERSE_BUTTONS: ButtonSlotSpec[] = [
  slot("primary", "Primary button", "primaryLabel", "solid", "large", { onInverse: true }),
  slot("secondary", "Secondary button", "secondaryLabel", "outline", "large", { onInverse: true }),
];
const VISIT_BUTTONS: ButtonSlotSpec[] = [
  slot("directions", "Directions button", "directionsLabel", "outline", "medium"),
  slot("call", "Call button", "callLabel", "solid", "medium"),
];
// Two categories' worth of menu rows: "Category 1 item 2 name" etc. Items with no name are skipped on the page.
const MENU_CATEGORY_PROPS = (c: 1 | 2 | 3): PropSpec[] => [
  text(`cat${c}Title`, `Category ${c} title`),
  text(`cat${c}Item1Name`, `Category ${c} item 1 name`),
  text(`cat${c}Item1Desc`, `Category ${c} item 1 description`),
  text(`cat${c}Item1Price`, `Category ${c} item 1 price`),
  text(`cat${c}Item2Name`, `Category ${c} item 2 name`),
  text(`cat${c}Item2Desc`, `Category ${c} item 2 description`),
  text(`cat${c}Item2Price`, `Category ${c} item 2 price`),
  text(`cat${c}Item3Name`, `Category ${c} item 3 name`),
  text(`cat${c}Item3Desc`, `Category ${c} item 3 description`),
  text(`cat${c}Item3Price`, `Category ${c} item 3 price`),
  text(`cat${c}Item4Name`, `Category ${c} item 4 name`),
  text(`cat${c}Item4Desc`, `Category ${c} item 4 description`),
  text(`cat${c}Item4Price`, `Category ${c} item 4 price`),
];
const GALLERY_PHOTO = (n: 1 | 2 | 3 | 4): PropSpec[] => [
  text(`image${n}Src`, `Photo ${n} URL`),
  text(`image${n}Alt`, `Photo ${n} description (alt text)`),
];

const HEADER_PROPS: PropSpec[] = [
  text("link1", "Nav link 1"),
  text("link2", "Nav link 2"),
  text("link3", "Nav link 3"),
  text("link4", "Nav link 4"),
  text("ctaLabel", "Header button"),
];

const REVIEW_PROPS = (n: 1 | 2 | 3): PropSpec[] => [
  multiline(`review${n}Quote`, `Review ${n} quote`),
  text(`review${n}Author`, `Review ${n} author`),
  text(`review${n}Role`, `Review ${n} role`),
];

const CARD_PROPS = (n: 1 | 2 | 3, pitch: PitchField): PropSpec[] => [
  icon(`card${n}Icon`, `Card ${n} icon`),
  text(`card${n}Title`, `Card ${n} title`, pitch),
  multiline(`card${n}Body`, `Card ${n} text`),
];

const MEMBER_PROPS = (n: 1 | 2 | 3): PropSpec[] => [
  text(`member${n}Image`, `Member ${n} photo URL`),
  text(`member${n}Name`, `Member ${n} name`),
  text(`member${n}Role`, `Member ${n} role`),
  multiline(`member${n}Bio`, `Member ${n} bio`),
];

const STAT_PROPS = (n: 1 | 2 | 3 | 4): PropSpec[] => [
  text(`stat${n}Value`, `Stat ${n} value`),
  text(`stat${n}Label`, `Stat ${n} label`),
];

const POINT_PROPS = (n: 1 | 2 | 3): PropSpec[] => [
  text(`item${n}Title`, `Point ${n} title`),
  multiline(`item${n}Body`, `Point ${n} text`),
];

const INFO_ROW_PROPS = (n: 1 | 2 | 3 | 4): PropSpec[] => [
  text(`row${n}Label`, `Row ${n} label`),
  text(`row${n}Value`, `Row ${n} value`),
];

const GRID_CARD_PROPS = (n: 1 | 2 | 3 | 4 | 5 | 6, pitch?: PitchField): PropSpec[] => [
  text(`card${n}Title`, `Card ${n} title`, pitch),
  multiline(`card${n}Body`, `Card ${n} text`),
];

const FOOTER_GROUP_LINKS = (g: 1 | 2): PropSpec[] => [
  text(`group${g}Link1`, `Column ${g} link 1`),
  text(`group${g}Link2`, `Column ${g} link 2`),
  text(`group${g}Link3`, `Column ${g} link 3`),
  text(`group${g}Link4`, `Column ${g} link 4`),
];

const FEATURE_ITEMS = (n: 1 | 2 | 3 | 4): PropSpec[] => [
  text(`item${n}Title`, `Column ${n} title`),
  multiline(`item${n}Body`, `Column ${n} text`),
];

export const SECTION_REGISTRY: { [T in SectionType]: TypedSectionSpec<T> } = {
  header: {
    type: "header",
    label: "Header",
    placement: "top",
    variants: [
      { id: "dropdown", label: "Dropdown nav", props: HEADER_PROPS, buttons: HEADER_BUTTONS },
      { id: "simple", label: "Simple nav", props: HEADER_PROPS, buttons: HEADER_BUTTONS },
    ],
  },
  hero: {
    type: "hero",
    label: "Hero",
    required: true,
    variants: [
      {
        id: "split-form",
        label: "Split with form",
        props: [
          ...HERO_COPY,
          text("highlight1", "Highlight 1"),
          text("highlight2", "Highlight 2"),
          text("highlight3", "Highlight 3"),
          text("formTitle", "Form title"),
          text("field1Label", "Field 1 label"),
          text("field1Placeholder", "Field 1 placeholder"),
          text("field2Label", "Field 2 label"),
          text("field2Placeholder", "Field 2 placeholder"),
          text("field3Label", "Field 3 label"),
          text("field3Placeholder", "Field 3 placeholder"),
          text("submitLabel", "Submit button"),
        ],
      },
      {
        id: "split-image",
        label: "Split with image",
        props: [
          ...HERO_COPY,
          text("primaryLabel", "Primary button"),
          text("secondaryLabel", "Secondary button"),
          text("mediaLabel", "Image placeholder label"),
        ],
        buttons: HERO_BUTTONS,
        buttonGroups: HERO_BUTTON_GROUPS("left"),
      },
      {
        id: "split-photo",
        label: "Split with photo",
        props: [
          ...HERO_COPY,
          text("primaryLabel", "Primary button"),
          text("secondaryLabel", "Secondary button"),
          text("imageUrl", "Photo URL"),
          text("photoAlt", "Photo description (alt text)"),
        ],
        buttons: HERO_BUTTONS,
        buttonGroups: HERO_BUTTON_GROUPS("left"),
      },
      {
        id: "centered",
        label: "Centered",
        props: [
          ...HERO_COPY,
          text("primaryLabel", "Primary button"),
          text("secondaryLabel", "Secondary button"),
        ],
        buttons: HERO_BUTTONS,
        buttonGroups: HERO_BUTTON_GROUPS("center"),
      },
      {
        id: "full-bleed",
        label: "Full-bleed photo",
        props: [
          ...HERO_COPY,
          text("primaryLabel", "Primary button"),
          text("secondaryLabel", "Secondary button"),
          text("imageUrl", "Photo URL"),
          text("photoAlt", "Photo description (alt text)"),
        ],
        buttons: HERO_INVERSE_BUTTONS,
        buttonGroups: HERO_BUTTON_GROUPS("left"),
      },
    ],
  },
  stats: {
    type: "stats",
    label: "Stats",
    variants: [
      {
        id: "four-up",
        label: "Four figures",
        props: [...STAT_PROPS(1), ...STAT_PROPS(2), ...STAT_PROPS(3), ...STAT_PROPS(4)],
      },
    ],
  },
  services: {
    type: "services",
    label: "Services",
    variants: [
      {
        id: "three-cards",
        label: "Three cards",
        props: [
          text("heading", "Section heading"),
          ...CARD_PROPS(1, "service1"),
          ...CARD_PROPS(2, "service2"),
          ...CARD_PROPS(3, "service3"),
        ],
      },
      {
        id: "six-cards",
        label: "Six cards",
        props: [
          text("eyebrow", "Eyebrow"),
          text("heading", "Section heading"),
          ...GRID_CARD_PROPS(1, "service1"),
          ...GRID_CARD_PROPS(2, "service2"),
          ...GRID_CARD_PROPS(3, "service3"),
          ...GRID_CARD_PROPS(4),
          ...GRID_CARD_PROPS(5),
          ...GRID_CARD_PROPS(6),
          text("linkLabel", "Card link label"),
        ],
      },
      {
        id: "split-list",
        label: "Split list",
        props: [
          text("heading", "Section heading"),
          text("item1", "Item 1", "service1"),
          text("item2", "Item 2", "service2"),
          text("item3", "Item 3", "service3"),
          text("item4", "Item 4"),
          text("mediaLabel", "Image placeholder label"),
        ],
      },
    ],
  },
  about: {
    type: "about",
    label: "About",
    variants: [
      {
        id: "split-details",
        label: "Photo with points",
        props: [
          text("eyebrow", "Eyebrow"),
          text("heading", "Heading"),
          ...POINT_PROPS(1),
          ...POINT_PROPS(2),
          ...POINT_PROPS(3),
          text("imageUrl", "Photo URL"),
          text("photoAlt", "Photo description (alt text)"),
        ],
      },
    ],
  },
  team: {
    type: "team",
    label: "Team",
    variants: [
      {
        id: "three-cards",
        label: "Three people",
        props: [text("eyebrow", "Eyebrow"), text("heading", "Heading"), ...MEMBER_PROPS(1), ...MEMBER_PROPS(2), ...MEMBER_PROPS(3)],
      },
    ],
  },
  testimonials: {
    type: "testimonials",
    label: "Testimonials",
    variants: [
      {
        id: "three-column",
        label: "Three columns",
        props: [
          text("heading", "Section heading"),
          ...REVIEW_PROPS(1),
          ...REVIEW_PROPS(2),
          ...REVIEW_PROPS(3),
        ],
      },
      {
        id: "quote-cards",
        label: "Quote cards",
        props: [
          text("eyebrow", "Eyebrow"),
          text("heading", "Section heading"),
          ...REVIEW_PROPS(1),
          ...REVIEW_PROPS(2),
          ...REVIEW_PROPS(3),
        ],
      },
      {
        id: "single",
        label: "Single highlight",
        props: [
          multiline("quote", "Quote"),
          text("authorName", "Author name"),
          text("authorRole", "Author role"),
        ],
      },
    ],
  },
  cta: {
    type: "cta",
    label: "Call to action",
    variants: [
      {
        id: "centered",
        label: "Centered card",
        props: [
          text("heading", "Heading"),
          multiline("description", "Description"),
          text("primaryLabel", "Primary button"),
          text("secondaryLabel", "Secondary button"),
        ],
        buttons: CTA_CARD_BUTTONS,
        buttonGroups: HERO_BUTTON_GROUPS("center").map((g) => ({ ...g, label: "Call to action buttons" })),
      },
      {
        id: "band",
        label: "Full-width band",
        props: [
          text("heading", "Heading"),
          multiline("description", "Description"),
          text("primaryLabel", "Primary button"),
        ],
        buttons: CTA_BAND_BUTTONS,
      },
      {
        id: "split",
        label: "Split with field",
        props: [
          text("heading", "Heading"),
          multiline("description", "Description"),
          text("fieldLabel", "Field label"),
          text("placeholder", "Field placeholder"),
          text("buttonLabel", "Button"),
        ],
      },
    ],
  },
  menu: {
    type: "menu",
    label: "Menu",
    variants: [
      {
        id: "categories",
        label: "Three categories",
        props: [
          text("eyebrow", "Eyebrow"),
          text("heading", "Heading"),
          multiline("intro", "Intro"),
          ...MENU_CATEGORY_PROPS(1),
          ...MENU_CATEGORY_PROPS(2),
          ...MENU_CATEGORY_PROPS(3),
        ],
      },
    ],
  },
  gallery: {
    type: "gallery",
    label: "Gallery",
    variants: [
      {
        id: "mosaic",
        label: "Photo mosaic",
        props: [
          text("eyebrow", "Eyebrow"),
          text("heading", "Heading"),
          ...GALLERY_PHOTO(1),
          ...GALLERY_PHOTO(2),
          ...GALLERY_PHOTO(3),
          ...GALLERY_PHOTO(4),
        ],
      },
    ],
  },
  location: {
    type: "location",
    label: "Location & hours",
    variants: [
      {
        id: "info-split",
        label: "Details with photo",
        props: [
          text("eyebrow", "Eyebrow"),
          text("heading", "Heading"),
          ...INFO_ROW_PROPS(1),
          ...INFO_ROW_PROPS(2),
          ...INFO_ROW_PROPS(3),
          ...INFO_ROW_PROPS(4),
          text("imageUrl", "Photo URL"),
          text("photoAlt", "Photo description (alt text)"),
        ],
      },
      {
        id: "visit-actions",
        label: "Details with actions",
        props: [
          text("eyebrow", "Eyebrow"),
          text("heading", "Heading"),
          ...INFO_ROW_PROPS(1),
          ...INFO_ROW_PROPS(2),
          ...INFO_ROW_PROPS(3),
          ...INFO_ROW_PROPS(4),
          text("directionsLabel", "Directions button"),
          text("callLabel", "Call button"),
          text("imageUrl", "Photo URL"),
          text("photoAlt", "Photo description (alt text)"),
        ],
        buttons: VISIT_BUTTONS,
      },
    ],
  },
  footer: {
    type: "footer",
    label: "Footer",
    placement: "bottom",
    variants: [
      {
        id: "simple",
        label: "Simple",
        props: [
          text("link1", "Link 1"),
          text("link2", "Link 2"),
          text("link3", "Link 3"),
          text("copyright", "Copyright line"),
        ],
      },
      {
        id: "minimal",
        label: "Minimal (no social icons)",
        props: [
          text("link1", "Link 1"),
          text("link2", "Link 2"),
          text("link3", "Link 3"),
          text("copyright", "Copyright line"),
        ],
      },
      {
        id: "multi-column",
        label: "Multi-column",
        props: [
          multiline("description", "Description"),
          text("group1Title", "Column 1 title"),
          ...FOOTER_GROUP_LINKS(1),
          text("group2Title", "Column 2 title"),
          ...FOOTER_GROUP_LINKS(2),
          text("contactTitle", "Contact title"),
          text("newsletterLabel", "Newsletter label"),
          text("newsletterPlaceholder", "Newsletter placeholder"),
          text("newsletterButton", "Newsletter button"),
          text("copyright", "Copyright line"),
          text("legalLink1", "Legal link 1"),
          text("legalLink2", "Legal link 2"),
        ],
      },
    ],
  },
  page: {
    type: "page",
    label: "Page title",
    variants: [
      {
        id: "title",
        label: "Title with side note",
        props: [text("eyebrow", "Eyebrow"), text("title", "Title"), multiline("note", "Side note")],
      },
    ],
  },
  intro: {
    type: "intro",
    label: "Statement",
    variants: [
      {
        id: "statement",
        label: "Statement with paragraphs",
        props: [text("statement", "Statement"), multiline("body1", "Paragraph 1"), multiline("body2", "Paragraph 2")],
      },
    ],
  },
  features: {
    type: "features",
    label: "Feature columns",
    variants: [
      {
        id: "columns",
        label: "Numbered columns (3 or 4)",
        props: [
          text("heading", "Heading"),
          ...FEATURE_ITEMS(1),
          ...FEATURE_ITEMS(2),
          ...FEATURE_ITEMS(3),
          ...FEATURE_ITEMS(4),
        ],
      },
    ],
  },
  properties: {
    type: "properties",
    label: "Properties",
    variants: [
      {
        id: "cards",
        label: "Property cards",
        props: [1, 2, 3].flatMap((n) => [
          text(`card${n}Image`, `Property ${n} photo URL`),
          text(`card${n}Alt`, `Property ${n} photo description`),
          text(`card${n}Name`, `Property ${n} name`, `service${n}` as PitchField),
          text(`card${n}Place`, `Property ${n} place`),
          text(`card${n}Price`, `Property ${n} price`),
          text(`card${n}Page`, `Property ${n} page (page name, optional)`),
        ]),
      },
      {
        id: "index",
        label: "Numbered index",
        props: [1, 2, 3, 4].flatMap((n) => [
          text(`row${n}Name`, `Entry ${n} name`),
          text(`row${n}Place`, `Entry ${n} place`),
          text(`row${n}Page`, `Entry ${n} page (page name, optional)`),
        ]),
      },
    ],
  },
  facts: {
    type: "facts",
    label: "Facts table",
    variants: [
      {
        id: "table",
        label: "Label and value rows",
        props: [text("heading", "Heading"), ...[1, 2, 3, 4, 5, 6].flatMap((n) => [text(`row${n}Label`, `Row ${n} label`), text(`row${n}Value`, `Row ${n} value`)])],
      },
    ],
  },
  articles: {
    type: "articles",
    label: "Article grid",
    variants: [
      {
        id: "grid",
        label: "Filterable article grid",
        props: [1, 2, 3, 4, 5, 6].flatMap((n) => [
          text(`article${n}Image`, `Article ${n} photo URL`),
          text(`article${n}Alt`, `Article ${n} photo description`),
          text(`article${n}Category`, `Article ${n} category`),
          text(`article${n}Title`, `Article ${n} title`),
          text(`article${n}Date`, `Article ${n} date`),
        ]),
      },
    ],
  },
  faq: {
    type: "faq",
    label: "Questions",
    variants: [
      {
        id: "accordion",
        label: "Expanding questions",
        props: [text("heading", "Heading"), ...[1, 2, 3, 4].flatMap((n) => [text(`question${n}`, `Question ${n}`), multiline(`answer${n}`, `Answer ${n}`)])],
      },
    ],
  },
  offices: {
    type: "offices",
    label: "Offices",
    variants: [
      {
        id: "columns",
        label: "Columns of contact lines",
        props: [1, 2, 3, 4].flatMap((n) => [
          text(`office${n}Title`, `Column ${n} title`),
          text(`office${n}Line1`, `Column ${n} line 1`),
          text(`office${n}Line2`, `Column ${n} line 2`),
          text(`office${n}Line3`, `Column ${n} line 3`),
        ]),
      },
    ],
  },
  form: {
    type: "form",
    label: "Enquiry form",
    variants: [
      {
        id: "enquiry",
        label: "Enquiry form (visual only)",
        props: [
          text("heading", "Heading"),
          multiline("intro", "Intro"),
          ...[1, 2, 3, 4, 5].map((n) => text(`field${n}`, `Field ${n} label`)),
          text("messageLabel", "Message label"),
          text("submitLabel", "Button"),
          multiline("note", "Note under the form"),
        ],
      },
    ],
  },
};

const SECTION_TYPES = Object.keys(SECTION_REGISTRY) as SectionType[];
const spec = (t: SectionType): TypedSectionSpec<SectionType> => SECTION_REGISTRY[t] as TypedSectionSpec<SectionType>;

/** Types the registry pins to the top or bottom of the page. */
export const FIXED_SECTION_TYPES: SectionType[] = SECTION_TYPES.filter((t) => spec(t).placement !== undefined);
/** Types every page must keep at least one of. */
export const REQUIRED_SECTION_TYPES: SectionType[] = SECTION_TYPES.filter((t) => spec(t).placement !== undefined || spec(t).required);
/** The section type pinned to the top / bottom (the page chrome), if the registry declares one. */
export const TOP_SECTION_TYPE: SectionType | undefined = SECTION_TYPES.find((t) => spec(t).placement === "top");
export const BOTTOM_SECTION_TYPE: SectionType | undefined = SECTION_TYPES.find((t) => spec(t).placement === "bottom");

/** Own-property check. `in` would also accept inherited names such as "constructor". */
export function isKnownSectionType(type: unknown): type is SectionType {
  return typeof type === "string" && Object.hasOwn(SECTION_REGISTRY, type);
}

export function getVariant(type: SectionType, variantId: string): VariantSpec | undefined {
  if (!isKnownSectionType(type)) return undefined;
  return (SECTION_REGISTRY[type].variants as VariantSpec[]).find((v) => v.id === variantId);
}

export function getPropSpec(type: SectionType, variantId: string, key: string): PropSpec | undefined {
  return getVariant(type, variantId)?.props.find((p) => p.key === key);
}

/** Two props are interchangeable across variants when key and kind match. */
export function isCompatibleProp(a: PropSpec, b: PropSpec): boolean {
  return a.key === b.key && (a.kind as PropKind) === (b.kind as PropKind);
}

/** True when the id is a registered variant of the section type. */
export function isKnownVariant(type: string, variantId: string): boolean {
  if (!Object.hasOwn(SECTION_VARIANT_IDS, type)) return false;
  return (SECTION_VARIANT_IDS[type as SectionType] as readonly string[]).includes(variantId);
}
