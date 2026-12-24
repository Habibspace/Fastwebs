import type { VariantDefinitionV3 } from "./types";

export const CUTOUT_HERO_VARIANT: VariantDefinitionV3 = {
  id: "cutout-stage",
  label: "Cutout Stage",
  description: "Centered type, a cutout portrait on an accent semicircle, floating actions, and optional side notes",
  options: [
    { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
    { key: "showNotes", label: "Show side notes", kind: "boolean", defaultValue: true },
  ],
  fields: [
    { key: "eyebrow", label: "Tagline", kind: "text", required: false },
    { key: "heading", label: "Headline", kind: "text", required: true, prose: true },
    { key: "profession", label: "Profession", kind: "text", required: true, prose: true },
    { key: "body", label: "Introduction", kind: "multiline", required: true },
    { key: "media", label: "Profile photograph", kind: "media", required: true },
    { key: "leftNote", label: "Left note", kind: "text", required: false },
    { key: "rightNote", label: "Right note", kind: "text", required: false },
    { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
    { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
  ],
  buttons: [
    { id: "primary", label: "Primary button", labelKey: "primaryCtaLabel", defaults: { style: "solid", size: "medium" }, supports: ["style", "shape", "size", "width", "color", "icon", "link"] },
    { id: "secondary", label: "Secondary button", labelKey: "secondaryCtaLabel", defaults: { style: "outline", size: "medium" }, supports: ["style", "shape", "size", "width", "color", "icon", "link"] },
  ],
  buttonGroups: [{ id: "actions", label: "Hero actions", slots: ["primary", "secondary"], defaultAlign: "center", supports: ["order", "gap", "direction", "align"] }],
};

export const PORTFOLIO_BOARD_VARIANT: VariantDefinitionV3 = {
  id: "portfolio-board",
  label: "Portfolio Board",
  description: "Two-up project covers with optional category filters, side-by-side pages, and detail links",
  options: [
    { key: "showFilters", label: "Show category filters", kind: "boolean", defaultValue: true },
    { key: "paged", label: "Show two at a time", kind: "boolean", defaultValue: false },
  ],
  fields: [
    { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
    { key: "intro", label: "Introduction", kind: "multiline", required: false },
    { key: "linkLabel", label: "More work button label", kind: "text", required: false },
    { key: "link", label: "More work button destination", kind: "link", required: false },
    { key: "items", label: "Projects", kind: "list", minItems: 1, maxItems: 12, itemFields: [
      { key: "title", label: "Project title", kind: "text", required: true },
      { key: "category", label: "Category", kind: "text", required: false },
      { key: "description", label: "Description", kind: "multiline", required: false },
      { key: "image", label: "Cover image", kind: "media", required: true },
      { key: "link", label: "Project page", kind: "link", required: false },
    ] },
  ],
};

export const EXPERIENCE_VARIANT: VariantDefinitionV3 = {
  id: "experience-timeline",
  label: "Experience Timeline",
  description: "Chronological roles, dates and details alternating around a functional timeline on desktop",
  fields: [
    { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
    { key: "description", label: "Introduction", kind: "multiline", required: false },
    { key: "items", label: "Roles", kind: "list", minItems: 1, maxItems: 12, itemFields: [
      { key: "title", label: "Role", kind: "text", required: true },
      { key: "company", label: "Studio or company", kind: "text", required: false },
      { key: "period", label: "Time period", kind: "text", required: true },
      { key: "description", label: "Responsibilities", kind: "multiline", required: false },
    ] },
  ],
};
