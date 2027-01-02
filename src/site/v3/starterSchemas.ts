import { SURFACE_FINISH_OPTIONS, PHOTO_SCRIM_OPTION } from "./themeFinishes";
// Foundational v3 component schema definitions across Core, Industry, and Signature tiers.
// Pure schema metadata only (no rendering, no template-specific copy).

import { createV3Registry, type V3ComponentRegistry } from "./registry";
import type { ListItemV3, MediaAssetV3, SectionComponentMetaV3, SectionDataV3, VariantDefinitionV3 } from "./types";

import { LIGHTBOX_OPTIONS, PHOTO_HOVER_OPTION, SCROLL_PHOTO_OPTION, STORY_LAYOUT_OPTION } from "./interactionPresets";
import { CURATED_COMPOSITION_OPTIONS, NARRATIVE_ARRANGEMENT_OPTION, MOSAIC_ARRANGEMENT_OPTION, JOURNAL_ARRANGEMENT_OPTION } from "./composition";

const sculptedSurface = { key: "sculptedSurface", label: "Sculpted editorial composition", kind: "boolean", defaultValue: false } as const;

const editorialRail = (id: string, label: string, kind: "about" | "services" | "projects"): VariantDefinitionV3 => ({
  id, label, description: "Editorial typography and an accessible horizontal image rail",
  options: [
    ...(kind === "services" ? [{key:"showNumbers",label:"Show service numbers",kind:"boolean",defaultValue:true} as const] : []),
    ...(kind === "projects" ? [
      sculptedSurface,
      ...CURATED_COMPOSITION_OPTIONS,
        ...SURFACE_FINISH_OPTIONS,
      PHOTO_HOVER_OPTION, SCROLL_PHOTO_OPTION,
      {key:"showFilter",label:"Show category filters",kind:"boolean",defaultValue:true} as const,
      {key:"projectLayout",label:"Project layout",kind:"select",choices:[{value:"rail",label:"Horizontal rail"},{value:"grid",label:"Photo grid"}],defaultValue:"rail"} as const,
    ] : []),
  ],
  fields: [
    {key:"eyebrow",label:"Panel label",kind:"text",required:false},
    {key:"heading",label:"Heading",kind:"text",required:true,prose:true},
    {key:"highlight",label:"Highlighted heading phrase",kind:"text",required:false},
    {key:"body",label:"Introduction",kind:"multiline",required:false},
    ...(kind !== "projects" ? [{key:"ctaLabel",label:"Action label",kind:"text",required:false} as const] : []),
    ...(kind === "projects" ? [{key:"allLabel",label:"All categories label",kind:"text",required:false} as const] : []),
    ...(kind === "services" ? [{key:"secondaryBody",label:"Supporting text",kind:"multiline",required:false} as const] : []),
    ...(kind === "about" ? [
      {key:"media",label:"Studio photograph",kind:"media",artDirection:"crop",required:true} as const,
      {key:"statement",label:"Editorial statement",kind:"multiline",required:false} as const,
      {key:"statementHighlight",label:"Muted statement phrase",kind:"text",required:false} as const,
      {key:"tags",label:"Photo captions",kind:"list",minItems:0,maxItems:4,itemFields:[
        {key:"label",label:"Caption",kind:"text",required:true},
      ]} satisfies VariantDefinitionV3["fields"][number],
    ] : []),
    {key:"items",label:"Image cards",kind:"list",minItems:1,maxItems:12,itemFields:[
      {key:"title",label:"Title",kind:"text",required:true},
      {key:"description",label:"Description",kind:"multiline",required:false},
      {key:"image",label:"Photo",kind:"media",artDirection:"crop",required:true},
      ...(kind === "projects" ? [{key:"alternateImage",label:"Alternate photograph (optional)",kind:"media",artDirection:"crop",required:false} as const] : []),
      ...(kind === "projects" ? [{key:"category",label:"Category",kind:"text",required:false} as const] : []),
      {key:"link",label:"Destination",kind:"link",required:false},
    ]},
  ],
  buttons: kind === "projects" ? [] : [{id:"cta",label:"Panel action",labelKey:"ctaLabel",defaults:{style:"outline",size:"small"},
    onInverse: kind === "services", supports:["style","shape","size","color","icon","link"]}],
});

export const CORE_HEADER_SCHEMA: SectionComponentMetaV3 = {
  type: "core.header",
  label: "Site Header",
  tier: "core",
  role: "header",
  variants: [
    {
      id: "navigation",
      label: "Navigation Header",
      description: "Brand mark, structured navigation links, and optional primary action button",
      options: [
        { key: "sticky", label: "Sticky header", kind: "boolean", defaultValue: true },
        { key: "showPhone", label: "Show phone number", kind: "boolean", defaultValue: false },
        { key: "wordmarkScale", label: "Wordmark scale", kind: "select", choices: [{ value: "standard", label: "Standard" }, { value: "prominent", label: "Prominent" }], defaultValue: "standard" },
      ],
      fields: [
        { key: "tagline", label: "Brand tagline", kind: "text", required: false },
        { key: "ctaLabel", label: "Primary button label", kind: "text", required: false },
        { key: "ctaLink", label: "Primary button link", kind: "link", required: false },
      ],
      buttons: [
        {
          id: "cta",
          label: "Header action",
          labelKey: "ctaLabel",
          defaults: { style: "solid", size: "medium" },
          supports: ["style", "shape", "size", "color", "icon", "link"],
        },
      ],
    },
    {
      id: "minimal",
      label: "Minimal Header",
      description: "Brand mark with compact single-level links",
      options: [
        { key: "sticky", label: "Sticky header", kind: "boolean", defaultValue: false },
        {
          key: "taglineLayout",
          label: "Tagline placement",
          kind: "select",
          choices: [
            { value: "hidden", label: "Hidden" },
            { value: "stacked", label: "Stacked below brand" },
            { value: "inline", label: "Inline beside brand" },
          ],
          defaultValue: "hidden",
        },
        {
          key: "mobileToggleStyle",
          label: "Mobile menu icon",
          kind: "select",
          choices: [
            { value: "bordered", label: "Bordered" },
            { value: "minimal", label: "Minimal" },
          ],
          defaultValue: "bordered",
        },
        { key: "pillNavigation", label: "Floating pill navigation", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "tagline", label: "Brand subtitle", kind: "text", required: false },
        { key: "ctaLabel", label: "Action label", kind: "text", required: false },
        { key: "ctaLink", label: "Action link", kind: "link", required: false },
      ],
      buttons: [
        {
          id: "cta",
          label: "Header action",
          labelKey: "ctaLabel",
          defaults: { style: "outline", size: "small" },
          supports: ["style", "shape", "size", "color", "icon", "link"],
        },
      ],
    },
    {
      id: "floating-glass",
      label: "Header — Floating Glass",
      description: "Centered translucent navigation pill, compact wordmark and editable circular utility links.",
      options: [
        { key: "chromePresentation", label: "Navigation composition", kind: "select", defaultValue: "glass-pill", choices: [{ value: "glass-pill", label: "Floating glass pill" }, { value: "editorial-bar", label: "Rectangular editorial bar" }] },
        { key: "sticky", label: "Sticky header outside overlay", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "utilityLinks", label: "Circular utility links", kind: "list", minItems: 0, maxItems: 3, itemFields: [
          { key: "label", label: "Action label", kind: "text", required: true },
          { key: "iconStyle", label: "Icon", kind: "select", defaultValue: "arrow", choices: [{value:"search",label:"Explore"},{value:"collection",label:"Collection"},{value:"message",label:"Enquiry"},{value:"info",label:"Information"},{value:"arrow",label:"Arrow"}] },
          { key: "link", label: "Destination", kind: "link", required: true },
        ] },
      ],
    },
    {
      id: "editorial-centered",
      label: "Atelier — Centered Editorial",
      description: "Centered brand wordmark paired with balanced navigation rail and restrained action button",
      options: [
        { key: "sticky", label: "Sticky header", kind: "boolean", defaultValue: false },
        { key: "showPhone", label: "Show phone number", kind: "boolean", defaultValue: false },
        { key: "showDivider", label: "Show editorial divider", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "tagline", label: "Left descriptor", kind: "text", required: false },
        { key: "ctaLabel", label: "Action button label", kind: "text", required: false },
        { key: "ctaLink", label: "Action button link", kind: "link", required: false },
      ],
      buttons: [
        {
          id: "cta",
          label: "Header action",
          labelKey: "ctaLabel",
          defaults: { style: "outline", size: "small" },
          supports: ["style", "shape", "size", "color", "icon", "link"],
        },
      ],
    },
    {
      id: "inset-frame",
      label: "Frame — Inset Architectural",
      description: "Inset architectural navigation bar with intentional margin whitespace and crisp grid partitions",
      options: [
        { key: "sticky", label: "Sticky header", kind: "boolean", defaultValue: true },
        { key: "showPhone", label: "Show phone number", kind: "boolean", defaultValue: false },
        { key: "showDividers", label: "Show vertical rules", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "ctaLabel", label: "Action button label", kind: "text", required: false },
        { key: "ctaLink", label: "Action button link", kind: "link", required: false },
      ],
      buttons: [
        {
          id: "cta",
          label: "Header action",
          labelKey: "ctaLabel",
          defaults: { style: "solid", size: "small" },
          supports: ["style", "shape", "size", "color", "icon", "link"],
        },
      ],
    },
    {
      id: "editorial-strip",
      label: "Header — Editorial Poster Strip",
      description: "Sticky condensed uppercase wordmark, centered navigation with active underline, and optional utility link",
      options: [
        { key: "sticky", label: "Sticky header", kind: "boolean", defaultValue: true },
        { key: "showWordmarkMark", label: "Show degree mark", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "primaryLabel", label: "Utility link label", kind: "text", required: false },
        { key: "primaryLink", label: "Utility link destination", kind: "link", required: false },
        { key: "secondaryLabel", label: "Accent action label", kind: "text", required: false },
        { key: "secondaryLink", label: "Accent action destination", kind: "link", required: false },
      ],
    },
  ],
};

export const CORE_FOOTER_SCHEMA: SectionComponentMetaV3 = {
  type: "core.footer",
  label: "Site Footer",
  tier: "core",
  role: "footer",
  variants: [
    {
      id: "simple",
      label: "Simple Footer",
      description: "Brand summary, contact details, legal links, and copyright",
      options: [{ key: "showSocials", label: "Show social links", kind: "boolean", defaultValue: true }],
      fields: [
        { key: "summary", label: "Footer summary", kind: "multiline", required: false },
        { key: "copyright", label: "Copyright line", kind: "text", required: true },
      ],
    },
    {
      id: "multi-column",
      label: "Multi-Column Footer",
      description: "Brand summary alongside structured footer link columns",
      options: [
        { key: "showSocials", label: "Show social links", kind: "boolean", defaultValue: true },
        { key: "columns", label: "Link columns", kind: "number", min: 2, max: 4, step: 1, defaultValue: 3 },
      ],
      fields: [
        { key: "summary", label: "Footer summary", kind: "multiline", required: false },
        { key: "copyright", label: "Copyright line", kind: "text", required: true },
        {
          key: "quickLinks",
          label: "Quick links",
          kind: "list",
          minItems: 0,
          maxItems: 8,
          itemFields: [
            { key: "label", label: "Link label", kind: "text", required: true },
            { key: "target", label: "Destination", kind: "link", required: true },
          ],
        },
      ],
    },
    {
      id: "monument-wordmark",
      label: "Footer — Monument",
      description: "Oversized responsive brand wordmark paired with balanced editorial navigation, contact block, and socials",
      options: [
        sculptedSurface,
        { key: "wideWordmark", label: "Oversized fitted wordmark", kind: "boolean", defaultValue: false },
        { key: "showSocials", label: "Show social links", kind: "boolean", defaultValue: true },
        { key: "showContact", label: "Show studio contact", kind: "boolean", defaultValue: true },
        { key: "fadedTop", label: "Faded wordmark above directory", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "newsletterHeading", label: "Newsletter heading", kind: "text", required: false },
        { key: "privacyLabel", label: "Privacy label", kind: "text", required: false },
        { key: "privacyLink", label: "Privacy destination", kind: "link", required: false },
        { key: "termsLabel", label: "Terms label", kind: "text", required: false },
        { key: "termsLink", label: "Terms destination", kind: "link", required: false },
        { key: "summaryLabel", label: "Summary heading", kind: "text", required: false },
        { key: "linksLabel", label: "Links heading", kind: "text", required: false },
        { key: "contactLabel", label: "Contact heading", kind: "text", required: false },
        { key: "summary", label: "Footer summary", kind: "multiline", required: false },
        { key: "copyright", label: "Copyright line", kind: "text", required: true },
        {
          key: "quickLinks",
          label: "Quick links",
          kind: "list",
          minItems: 0,
          maxItems: 8,
          itemFields: [
            { key: "label", label: "Link label", kind: "text", required: true },
            { key: "target", label: "Destination", kind: "link", required: true },
          ],
        },
      ],
    },
    {
      id: "editorial-signature",
      label: "Footer — Signature",
      description: "Centered luxury brand mark framed by crisp architectural hairlines, restrained navigation, and contact line",
      options: [
        { key: "showSocials", label: "Show social links", kind: "boolean", defaultValue: true },
        { key: "showRules", label: "Show hairline dividers", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "summary", label: "Footer summary", kind: "multiline", required: false },
        { key: "copyright", label: "Copyright line", kind: "text", required: true },
        {
          key: "quickLinks",
          label: "Quick links",
          kind: "list",
          minItems: 0,
          maxItems: 8,
          itemFields: [
            { key: "label", label: "Link label", kind: "text", required: true },
            { key: "target", label: "Destination", kind: "link", required: true },
          ],
        },
      ],
    },
    {
      id: "compact-directory",
      label: "Footer — Compact Directory",
      description: "Clean light footer with brand mark, contact details, vertical navigation links, and bottom legal row",
      options: [
        { key: "showAddress", label: "Show address", kind: "boolean", defaultValue: true },
        { key: "showPhone", label: "Show phone number", kind: "boolean", defaultValue: true },
        { key: "showEmail", label: "Show email address", kind: "boolean", defaultValue: true },
        { key: "showBottomRule", label: "Show bottom divider", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "tagline", label: "Brand subtitle", kind: "text", required: false },
        { key: "copyright", label: "Copyright line", kind: "text", required: true },
        { key: "privacyLabel", label: "Privacy link label", kind: "text", required: false },
        { key: "privacyLink", label: "Privacy link destination", kind: "link", required: false },
        {
          key: "quickLinks",
          label: "Quick links",
          kind: "list",
          minItems: 0,
          maxItems: 8,
          itemFields: [
            { key: "label", label: "Link label", kind: "text", required: true },
            { key: "target", label: "Destination", kind: "link", required: true },
          ],
        },
      ],
    },
    {
      id: "poster-wordmark",
      label: "Footer — Poster Wordmark",
      description: "Full-bleed primary-color footer with journal signup preview, three sitemap columns, contact bar, and oversized watermark",
      options: [
        { key: "showNewsletter", label: "Show journal signup", kind: "boolean", defaultValue: true },
        { key: "showWatermark", label: "Show bottom watermark", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Signup eyebrow", kind: "text", required: false },
        { key: "heading", label: "Signup heading", kind: "text", required: false, prose: true },
        { key: "body", label: "Signup description", kind: "multiline", required: false },
        { key: "col1Heading", label: "Column 1 heading", kind: "text", required: false },
        { key: "col1Links", label: "Column 1 links (Label|pageId per line)", kind: "multiline", required: false },
        { key: "col2Heading", label: "Column 2 heading", kind: "text", required: false },
        { key: "col2Links", label: "Column 2 links (Label|pageId per line)", kind: "multiline", required: false },
        { key: "col3Heading", label: "Column 3 heading", kind: "text", required: false },
        { key: "col3Links", label: "Column 3 links (Label|pageId per line)", kind: "multiline", required: false },
        { key: "copyright", label: "Copyright line", kind: "text", required: true },
        { key: "watermark", label: "Watermark wordmark", kind: "text", required: false },
      ],
    },
  ],
};

export const CORE_HERO_SCHEMA: SectionComponentMetaV3 = {
  type: "core.hero",
  label: "Hero",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "split-feature",
      label: "Hero — Split Feature",
      description: "An editorial lead photograph, large type, quick links, and a compact feature card.",
      options: [
        { key: "composition", label: "Composition", kind: "select", choices: [{ value: "feature", label: "Split feature" }, { value: "wave", label: "Wave portrait" }], defaultValue: "feature" },
        { key: "waveMedia", label: "Wave photo layout", kind: "select", choices: [{ value: "portrait", label: "Offset portrait" }, { value: "background", label: "Full background" }], defaultValue: "portrait" },
        { key: "showFeature", label: "Show feature card", kind: "boolean", defaultValue: true },
        { key: "showWave", label: "Show wave edge", kind: "boolean", defaultValue: true },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: false },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key:"heading", label:"Headline", kind:"text", required:true, prose:true },
        { key:"body", label:"Introduction", kind:"multiline", required:false },
        { key:"media", label:"Lead photograph", kind:"media", artDirection:"crop", required:true },
        { key:"featureEyebrow", label:"Feature eyebrow", kind:"text", required:false },
        { key:"featureTitle", label:"Feature title", kind:"text", required:false },
        { key:"featureMedia", label:"Feature photograph", kind:"media", artDirection:"crop", required:false },
        { key:"featureLabel", label:"Feature link label", kind:"text", required:false },
        { key:"featureLink", label:"Feature destination", kind:"link", required:false },
        { key:"items", label:"Quick links", kind:"list", minItems:0, maxItems:5, itemFields:[
          { key:"title", label:"Label", kind:"text", required:true },
          { key:"link", label:"Destination", kind:"link", required:true },
        ] },
      ],
      buttons:[
        {id:"primary",label:"Primary button",labelKey:"primaryCtaLabel",defaults:{style:"solid",size:"medium"},supports:["style","shape","size","width","color","icon","link"]},
        {id:"secondary",label:"Secondary button",labelKey:"secondaryCtaLabel",defaults:{style:"outline",size:"medium"},supports:["style","shape","size","width","color","icon","link"]},
      ],
    },
    {
      id: "split-photo",
      label: "Split Photo",
      description: "Headline, supporting copy, action buttons, and focal photograph",
      options: [
        {
          key: "mediaPosition",
          label: "Media placement",
          kind: "select",
          choices: [
            { value: "right", label: "Right" },
            { value: "left", label: "Left" },
          ],
          defaultValue: "right",
        },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Hero image", kind: "media", artDirection: "crop", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "cinematic-video",
      label: "Cinematic Scroll Film",
      description: "Native desktop scroll scrubbing with an accessible static poster on touch devices and in the editor.",
      options: [
        { key: "scrubVideo", label: "Scrub film on desktop scroll", kind: "boolean", defaultValue: true },
        { key: "showProgress", label: "Show scroll hint and progress", kind: "boolean", defaultValue: true },
        { key: "contentAlign", label: "Text placement", kind: "select", defaultValue: "left", choices: [
          { value: "left", label: "Left" }, { value: "center", label: "Centered" },
        ] },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Opening headline", kind: "text", required: true, prose: true },
        { key: "body", label: "Supporting copy", kind: "multiline", required: false },
        { key: "closingTagline", label: "Closing tagline", kind: "text", required: false, prose: true },
        { key: "media", label: "Poster image and crop", kind: "media", artDirection: "crop", required: true },
        { key: "videoUrl", label: "Video URL", kind: "text", required: false, maxLength: 2048, placeholder: "https://example.com/film.mp4 (MP4 or WebM)" },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: false },
      ],
      buttons: [
        { id: "primary", label: "Primary button", labelKey: "primaryCtaLabel", defaults: { style: "outline", size: "medium" }, onInverse: true,
          supports: ["style", "shape", "size", "color", "icon", "link"] },
      ],
    },
    {
      id: "depth-layer",
      label: "Depth Layer",
      description: "Oversized typography passes behind an aligned foreground silhouette. Custom pairs must use the same uncropped canvas.",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "depthPosition", label: "Wordmark height", kind: "select", defaultValue: "balanced", choices: [
          { value: "high", label: "Higher" }, { value: "balanced", label: "Balanced" }, { value: "low", label: "Lower" },
        ] },
        { key: "wordScale", label: "Wordmark scale", kind: "select", defaultValue: "bold", choices: [
          { value: "compact", label: "Compact" }, { value: "bold", label: "Bold" }, { value: "monumental", label: "Monumental" },
        ] },
        { key: "heroOverlay", label: "Overlay strength", kind: "select", defaultValue: "balanced", choices: [
          { value: "light", label: "Light" }, { value: "balanced", label: "Balanced" }, { value: "strong", label: "Strong" },
        ] },
        { key: "confirmDepthPair", label: "Confirm both custom images use the same uncropped canvas", kind: "boolean", defaultValue: false },
        { key: "showArrival", label: "Wordmark arrival", kind: "boolean", defaultValue: false },
        { key: "framedComposition", label: "Framed photo with statistics", kind: "boolean", defaultValue: false },
        { key: "showcaseComposition", label: "Gallery showcase layout", kind: "boolean", defaultValue: false },
        { key: "showListingActions", label: "Show showcase favourite, bookmark and share", kind: "boolean", defaultValue: false },
        { key: "showcaseCircleAction", label: "Use a circular featured action", kind: "boolean", defaultValue: false },
        { key: "showBrandEmblem", label: "Show floating brand emblem", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "wordmark", label: "Oversized wordmark (blank uses business name)", kind: "text", maxLength: 26, required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Background photo and shared focal point", kind: "media", required: true },
        { key: "foreground", label: "Transparent cutout (same canvas; uses background crop)", kind: "media", required: false },
        { key: "showcaseIntro", label: "Showcase introduction", kind: "multiline", required: false },
        { key: "noteHeading", label: "Showcase note title", kind: "text", required: false },
        { key: "noteBody", label: "Showcase note", kind: "multiline", required: false },
        { key: "showcaseLocation", label: "Showcase location", kind: "text", maxLength: 64, required: false },
        { key: "showcaseFinderLabel", label: "Finder arrow accessible label", kind: "text", maxLength: 45, required: false },
        { key: "showcaseFinderTarget", label: "Finder arrow destination", kind: "link", required: false },
        { key: "showcaseTools", label: "Showcase toolbar shortcuts", kind: "list", minItems: 0, maxItems: 6, itemFields: [
          { key: "label", label: "Accessible label", kind: "text", required: true },
          { key: "icon", label: "Icon (home, search, collection, contact, buy or rent)", kind: "text", maxLength: 12, required: false },
          { key: "target", label: "Destination", kind: "link", required: true },
        ] },
        { key: "showcaseThumbnails", label: "Showcase thumbnail stack", kind: "list", minItems: 0, maxItems: 3, itemFields: [
          { key: "image", label: "Thumbnail", kind: "media", required: true },
        ] },
        { key: "showcaseFacts", label: "Showcase property facts", kind: "list", minItems: 0, maxItems: 4, itemFields: [
          { key: "label", label: "Fact", kind: "text", maxLength: 32, required: true },
          { key: "icon", label: "Icon (space, bed or bath)", kind: "text", maxLength: 12, required: false },
        ] },
        { key: "quickLinks", label: "Showcase quick links (first and last sit outside the centre dock)", kind: "list", minItems: 0, maxItems: 5, itemFields: [
          { key: "caption", label: "Small label (optional)", kind: "text", maxLength: 28, required: false },
          { key: "icon", label: "Icon (pin, home, collection, search, buy or rent)", kind: "text", maxLength: 12, required: false },
          { key: "alternateLabel", label: "Second choice label", kind: "text", maxLength: 30, required: false },
          { key: "alternateTarget", label: "Second choice destination", kind: "link", required: false },
          { key: "label", label: "Link label", kind: "text", required: true },
          { key: "target", label: "Destination", kind: "link", required: true },
        ] },
        { key: "metrics", label: "Hero statistics", kind: "list", minItems: 0, maxItems: 2, itemFields: [
          { key: "value", label: "Figure", kind: "text", required: true },
          { key: "label", label: "Caption", kind: "text", required: true },
        ] },
      ],
      buttons: [
        { id: "primary", label: "Primary button", labelKey: "primaryCtaLabel", defaults: { style: "solid", size: "medium" }, onInverse: true,
          supports: ["style", "shape", "size", "color", "icon", "link"] },
        { id: "secondary", label: "Secondary button", labelKey: "secondaryCtaLabel", defaults: { style: "outline", size: "medium" }, onInverse: true,
          supports: ["style", "shape", "size", "color", "icon", "link"] },
      ],
      buttonGroups: [{ id: "actions", label: "Hero actions", slots: ["primary", "secondary"], defaultAlign: "left", supports: ["order", "gap", "direction", "align"] }],
    },
    {
      id: "immersive",
      label: "Immersive",
      description: "Full-bleed photographic canvas with dark contrast overlay and anchored typography",
      options: [
        PHOTO_SCRIM_OPTION,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        {
          key: "contentAlign",
          label: "Text placement",
          kind: "select",
          choices: [
            { value: "bottom-left", label: "Bottom Left" },
            { value: "editorial-left", label: "Editorial Left" },
            { value: "center", label: "Centered" },
          ],
          defaultValue: "bottom-left",
        },
        { key: "showArrival", label: "Heading arrival", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Hero photograph", kind: "media", artDirection: "crop", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          onInverse: true,
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          onInverse: true,
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "centered",
      label: "Centered",
      description: "Centered headline, description, and action buttons",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        {
          key: "density",
          label: "Copy width",
          kind: "select",
          choices: [
            { value: "narrow", label: "Narrow" },
            { value: "wide", label: "Wide" },
          ],
          defaultValue: "narrow",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      migrateData: (data) => {
        if (typeof data.heading === "string" || typeof data.title !== "string") return data;
        return { ...data, heading: data.title };
      },
    },
    {
      id: "editorial-overlap",
      label: "Hero — Editorial Overlap",
      description: "Full-bleed split photographic cover with massive boundary-crossing display text, a decorative numeral and a vertical link rail.",
      options: [
        { key: "panelWidth", label: "Panel / photograph balance", kind: "select", defaultValue: "reference", choices: [{value:"reference",label:"44% editorial panel"},{value:"balanced",label:"49% balanced split"},{value:"wide",label:"54% expansive panel"}] },
        { key: "displayScale", label: "Display word scale", kind: "select", defaultValue: "reference", choices: [{value:"restrained",label:"Restrained"},{value:"reference",label:"Monumental"},{value:"extra",label:"Expressive"}] },
        { key: "panelTreatment", label: "Panel colour", kind: "select", defaultValue: "charcoal", choices: [{value:"charcoal",label:"Warm charcoal"},{value:"espresso",label:"Dark espresso"},{value:"theme",label:"Follow website palette"}] },
        { key: "showNumeral", label: "Show decorative numeral", kind: "boolean", defaultValue: true },
        { key: "showGlow", label: "Show atmospheric glow", kind: "boolean", defaultValue: true },
        { key: "showSideLinks", label: "Show side navigation / social links", kind: "boolean", defaultValue: true },
        { key: "mobileComposition", label: "Phone composition", kind: "select", defaultValue: "photo-led", choices: [{value:"photo-led",label:"Overlapping photo cover"},{value:"text-led",label:"Editorial title above image"}] },
      ],
      fields: [
        { key: "headingPrefix", label: "Smaller headline line", kind: "text", required: false, prose: true },
        { key: "heading", label: "Oversized display word", kind: "text", required: true, prose: true },
        { key: "backgroundNumeral", label: "Decorative numeral or mark", kind: "text", required: false },
        { key: "body", label: "Supporting editorial text", kind: "multiline", required: false },
        { key: "media", label: "Architectural photograph", kind: "media", artDirection: "crop", required: true },
        { key: "primaryCtaLabel", label: "Primary action label", kind: "text", required: true },
        { key: "sideLinks", label: "Side navigation and social links", kind: "list", minItems: 0, maxItems: 4, itemFields: [
          { key: "label", label: "Accessible link label", kind: "text", required: true },
          { key: "iconStyle", label: "Icon", kind: "select", defaultValue: "arrow", choices: [{value:"collection",label:"Gallery"},{value:"info",label:"Information"},{value:"message",label:"Enquiry"},{value:"arrow",label:"Arrow"},{value:"instagram",label:"Instagram"},{value:"facebook",label:"Facebook"},{value:"linkedin",label:"LinkedIn"}] },
          { key: "link", label: "Destination", kind: "link", required: true },
        ] },
      ],
      buttons: [{ id:"primary",label:"Primary action",labelKey:"primaryCtaLabel",onInverse:true,defaults:{style:"solid",size:"small"},supports:["style","shape","size","color","icon","link"] }],
    },
    {
      id: "product-spotlight",
      label: "Hero — Product Spotlight",
      description: "Rounded photographic editorial canvas with an oversized headline, translucent product disclosure, connected marker and collection links.",
      options: [
        { key: "showProductPanel", label: "Show product information", kind: "boolean", defaultValue: true },
        { key: "showAnnotation", label: "Show connected annotation", kind: "boolean", defaultValue: true },
        { key: "annotationX", label: "Annotation horizontal position", kind: "number", min: 5, max: 95, step: 1, defaultValue: 72 },
        { key: "annotationY", label: "Annotation vertical position", kind: "number", min: 10, max: 85, step: 1, defaultValue: 59 },
        { key: "showDescription", label: "Show editorial description", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "heading", label: "Headline", kind: "text", required: true, prose: true },
        { key: "body", label: "Editorial description", kind: "multiline", required: false },
        { key: "media", label: "Cinematic product photograph", kind: "media", artDirection: "crop", required: true },
        { key: "primaryCtaLabel", label: "Primary action label", kind: "text", required: true },
        { key: "productTitle", label: "Product information title", kind: "text", required: false },
        { key: "productNote", label: "Product information note", kind: "multiline", required: false },
        { key: "productPrice", label: "Illustrative product price", kind: "text", required: false },
        { key: "productLinkLabel", label: "Product action label", kind: "text", required: false },
        { key: "productLink", label: "Product destination", kind: "link", required: false },
        { key: "recordKey", label: "Product reference (matching product row ID)", kind: "text", required: false },
        { key: "quickLinks", label: "Collection pills", kind: "list", minItems: 0, maxItems: 8, itemFields: [
          { key: "label", label: "Collection label", kind: "text", required: true },
          { key: "link", label: "Destination", kind: "link", required: true },
        ] },
        { key: "utilityLinks", label: "Lower circular actions", kind: "list", minItems: 0, maxItems: 3, itemFields: [
          { key: "label", label: "Action label", kind: "text", required: true },
          { key: "iconStyle", label: "Icon", kind: "select", defaultValue: "arrow", choices: [{value:"search",label:"Explore"},{value:"collection",label:"Collection"},{value:"message",label:"Enquiry"},{value:"info",label:"Information"},{value:"arrow",label:"Arrow"}] },
          { key: "link", label: "Destination", kind: "link", required: true },
        ] },
      ],
      buttons: [{ id:"primary", label:"Primary action", labelKey:"primaryCtaLabel", onInverse:true, defaults:{style:"outline",size:"medium"}, supports:["style","shape","size","color","icon","link"] }],
    },
    {
      id: "campaign-poster",
      label: "Hero — Campaign Poster",
      description: "Oversized campaign typography beside an edge-to-edge image; independently composed at phone and tablet widths.",
      options: [
        { key: "mediaSide", label: "Photograph side", kind: "select", choices: [{ value: "right", label: "Right" }, { value: "left", label: "Left" }], defaultValue: "right" },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "accentLines", label: "Accent subsequent headline lines", kind: "boolean", defaultValue: true },
        { key: "uppercase", label: "Uppercase campaign headline", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Campaign eyebrow", kind: "text", required: false },
        { key: "heading", label: "Headline", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: false },
        { key: "media", label: "Campaign photograph", kind: "media", artDirection: "crop", required: true },
        { key: "caption", label: "Photo caption", kind: "text", required: false },
        { key: "primaryCtaLabel", label: "Primary action label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary action label", kind: "text", required: false },
      ],
      buttons: [
        { id: "primary", label: "Primary action", labelKey: "primaryCtaLabel", defaults: { style: "solid", size: "large" }, supports: ["style", "shape", "size", "width", "color", "icon", "link"] },
        { id: "secondary", label: "Secondary action", labelKey: "secondaryCtaLabel", defaults: { style: "outline", size: "large" }, supports: ["style", "shape", "size", "width", "color", "icon", "link"] },
      ],
      buttonGroups: [{ id: "actions", label: "Campaign actions", slots: ["primary", "secondary"], defaultAlign: "left", supports: ["order", "gap", "direction", "align"] }],
    },
    {
      id: "typographic-monument",
      label: "Monument — Bold Typography",
      description: "Oversized Swiss-inspired display typography anchored above panoramic photography",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        {
          key: "headerLayout",
          label: "Header grid",
          kind: "select",
          choices: [
            { value: "split", label: "Swiss split deck" },
            { value: "stacked", label: "Stacked column" },
          ],
          defaultValue: "split",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Panoramic photograph", kind: "media", artDirection: "crop", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "editorial-mosaic",
      label: "Muse — Editorial Mosaic",
      description: "Asymmetric two-photograph magazine spread with refined serif hierarchy and optional captions",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showCaptions", label: "Show photo captions", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Primary portrait plate", kind: "media", artDirection: "crop", required: true },
        { key: "caption", label: "Primary photo caption", kind: "text", required: false, prose: true },
        { key: "secondaryMedia", label: "Secondary detail plate", kind: "media", artDirection: "crop", required: true },
        { key: "secondaryCaption", label: "Secondary photo caption", kind: "text", required: false, prose: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "human-portrait",
      label: "Persona — Human First",
      description: "Warm portrait-led composition with approachable typography and optional practice trust note",
      options: [
        {
          key: "mediaPosition",
          label: "Portrait placement",
          kind: "select",
          choices: [
            { value: "right", label: "Right" },
            { value: "left", label: "Left" },
          ],
          defaultValue: "right",
        },
        {
          key: "portraitFrame",
          label: "Portrait frame",
          kind: "select",
          choices: [
            { value: "soft-arch", label: "Soft arch" },
            { value: "tailored", label: "Tailored frame" },
          ],
          defaultValue: "soft-arch",
        },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "trustNote", label: "Practice trust note", kind: "text", required: false, prose: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Portrait photograph", kind: "media", artDirection: "crop", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "curved-atelier",
      label: "Curved Atelier — Atmospheric Arch",
      description: "Obsidian ambient stage with warm amber glow, sweeping curved-arch photographic frame, and delicate circular top ornament",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showOrnament", label: "Show gold ring ornament", kind: "boolean", defaultValue: true },
        { key: "atmosphereGlow", label: "Ambient amber glow", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Interior photograph", kind: "media", artDirection: "crop", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "framed-cinematic",
      label: "Canvas — Framed Photography",
      description: "Wide framed photograph enclosed in architectural margins with editorial typography outside the frame",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        {
          key: "frameSurface",
          label: "Frame treatment",
          kind: "select",
          choices: [
            { value: "mat", label: "Gallery mat" },
            { value: "hairline", label: "Hairline border" },
          ],
          defaultValue: "mat",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Framed photograph", kind: "media", artDirection: "crop", required: true },
        { key: "caption", label: "Frame caption", kind: "text", required: false, prose: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "asymmetric-statement",
      label: "Avant — Asymmetric Statement",
      description: "Offset contemporary creative grid pairing sculpted display type with balanced graphic framing",
      options: [
        {
          key: "mediaSide",
          label: "Sculptural media side",
          kind: "select",
          choices: [
            { value: "right", label: "Offset right" },
            { value: "left", label: "Offset left" },
          ],
          defaultValue: "right",
        },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Sculptural photograph", kind: "media", artDirection: "crop", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "editorial-directory",
      label: "Editorial Directory",
      description: "Asymmetric editorial portrait paired with monumental display typography and an interactive 2x2 service directory",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: false },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        {
          key: "mediaPosition",
          label: "Portrait placement",
          kind: "select",
          choices: [
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
          ],
          defaultValue: "left",
        },
        { key: "showPrimaryAction", label: "Show action buttons", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Description", kind: "multiline", required: true },
        { key: "media", label: "Editorial portrait", kind: "media", artDirection: "crop", required: true },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        {
          key: "items",
          label: "Directory links",
          kind: "list",
          minItems: 1,
          maxItems: 8,
          itemFields: [
            { key: "title", label: "Link title", kind: "text", required: true },
            { key: "link", label: "Destination", kind: "link", required: true },
            {
              key: "emphasis",
              label: "Tile emphasis",
              kind: "select",
              choices: [
                { value: "normal", label: "Hairline rule" },
                { value: "featured", label: "Featured accent block" },
              ],
              defaultValue: "normal",
            },
          ],
        },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Hero actions",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        if (!Array.isArray(next.items) || next.items.length === 0) {
          next.items = [
            {
              id: "dir-item-1",
              title: "Signature Services",
              link: { type: "section", value: "" },
              emphasis: "normal",
            },
            {
              id: "dir-item-2",
              title: "Tailored Consultations",
              link: { type: "section", value: "" },
              emphasis: "featured",
            },
          ];
        }
        return next;
      },
    },
    {
      id: "contained-banner",
      label: "Hero — Contained Banner",
      description: "Rounded architectural photograph banner inside container margins with overlaid headline, subtitle, and pill CTA",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: false },
        {
          key: "contentAlign",
          label: "Content alignment",
          kind: "select",
          choices: [
            { value: "left", label: "Left" },
            { value: "center", label: "Centered" },
          ],
          defaultValue: "left",
        },
        {
          key: "scrimStrength",
          label: "Contrast scrim",
          kind: "select",
          choices: [
            { value: "none", label: "None" },
            { value: "subtle", label: "Subtle" },
            { value: "medium", label: "Medium" },
          ],
          defaultValue: "subtle",
        },
        {
          key: "cornerRadius",
          label: "Corner radius",
          kind: "select",
          choices: [
            { value: "rounded", label: "Rounded" },
            { value: "soft", label: "Soft" },
            { value: "square", label: "Square" },
          ],
          defaultValue: "rounded",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Headline", kind: "text", required: true, prose: true },
        { key: "body", label: "Subtitle", kind: "multiline", required: false },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: false },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Hero photograph", kind: "media", artDirection: "crop", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          onInverse: true,
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          onInverse: true,
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Buttons",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "poster-editorial",
      label: "Hero — Editorial Poster",
      description: "Two-row monumental condensed headline with floating product study cards and dedicated desktop/tablet/mobile compositions",
      fields: [
        { key: "headlineTop", label: "Top headline word", kind: "text", required: true, prose: true },
        { key: "headlineBottom", label: "Bottom headline word", kind: "text", required: true, prose: true },
        { key: "note", label: "Welcome note", kind: "multiline", required: false },
        { key: "primaryLabel", label: "Explore link label", kind: "text", required: false },
        { key: "primaryLink", label: "Explore link destination", kind: "link", required: false },
        { key: "rightMetaLabel", label: "Top-right study label", kind: "multiline", required: false },
        { key: "rightMetaCode", label: "Top-right study code", kind: "text", required: false },
        { key: "rightMedia", label: "Top-right study photo", kind: "media", artDirection: "crop", required: true },
        { key: "leftMetaLabel", label: "Middle-left study label", kind: "text", required: false },
        { key: "leftMetaSpec", label: "Middle-left study spec", kind: "text", required: false },
        { key: "leftMetaPrice", label: "Middle-left study price", kind: "text", required: false },
        { key: "leftMedia", label: "Middle-left study photo", kind: "media", artDirection: "crop", required: true },
        { key: "featureLabel", label: "Featured piece label", kind: "text", required: false },
        { key: "featureSpec", label: "Featured piece spec", kind: "text", required: false },
        { key: "featurePrice", label: "Featured piece price", kind: "text", required: false },
        { key: "featureMedia", label: "Featured piece photo", kind: "media", artDirection: "crop", required: true },
        { key: "arrivalsHeading", label: "New arrivals label", kind: "text", required: false },
        { key: "arrivalsIndex", label: "New arrivals index", kind: "text", required: false },
        {
          key: "items",
          label: "New arrivals photos",
          kind: "list",
          minItems: 0,
          maxItems: 2,
          itemFields: [
            { key: "image", label: "Photograph", kind: "media", artDirection: "crop", required: true },
            { key: "link", label: "Destination", kind: "link", required: false },
          ],
        },
      ],
    },
    {
      id: "poster-page-header",
      label: "Hero — Poster Page Header",
      description: "Oversized condensed subpage header paired with a right-aligned uppercase metadata stack",
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Page title", kind: "text", required: true, prose: true },
        { key: "metaLine1", label: "Metadata line 1", kind: "text", required: false },
        { key: "metaLine2", label: "Metadata line 2", kind: "text", required: false },
        { key: "metaLine3", label: "Metadata line 3", kind: "text", required: false },
      ],
    },
  ],
};

export const CORE_SERVICES_SCHEMA: SectionComponentMetaV3 = {
  type: "core.services",
  label: "Services",
  tier: "core",
  role: "body",
  variants: [
    {
      id:"link-tiles",
      label:"Navigation — Collection Links",
      description:"Compact collection picker or two-row navigation grid.",
      options:[sculptedSurface,{key:"layout", label:"Presentation", kind:"select", choices:[{value:"tiles",label:"Tiles"},{value:"finder",label:"Picker"},{value:"photo",label:"Photo cards"}], defaultValue:"tiles"},
        {key:"showPhotos",label:"Show card photos",kind:"boolean",defaultValue:true},
        {key:"showNumbers",label:"Show card numbers",kind:"boolean",defaultValue:false},
      ],
      fields:[
        {key:"heading",label:"Heading",kind:"text",required:true,prose:true},
        {key:"intro",label:"Card introduction",kind:"multiline",required:false},
        {key:"fieldLabel",label:"Picker label",kind:"text",required:false},
        {key:"placeholder",label:"Picker placeholder",kind:"text",required:false},
        {key:"ctaLabel",label:"Picker action",kind:"text",required:false},
        {key:"items",label:"Collections",kind:"list",minItems:1,maxItems:8,itemFields:[
          {key:"title",label:"Label",kind:"text",required:true},
          {key:"link",label:"Destination",kind:"link",required:true},
          {key:"description",label:"Card description",kind:"multiline",required:false},
          {key:"image",label:"Card photograph",kind:"media",artDirection:"crop",required:false},
          {key:"linkLabel",label:"Card link label",kind:"text",required:false},
        ]},
      ],
    },
    {
      id: "cards",
      label: "Service Cards",
      description: "Grid of service cards backed by a repeatable structured list",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 4, step: 1, defaultValue: 3 },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Section heading", kind: "text", required: true, prose: true },
        {
          key: "items",
          label: "Service items",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "icon", label: "Icon", kind: "icon", required: false },
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "title", label: "Title", kind: "text", required: true, prose: true },
            { key: "description", label: "Description", kind: "multiline", required: true },
            { key: "linkLabel", label: "Link label", kind: "text", required: false },
            { key: "link", label: "Detail link", kind: "link", required: false },
          ],
        },
      ],
    },
    {
      id: "list",
      label: "Service List",
      description: "Two-column split with section intro and structured service rows",
      options: [
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "heading", label: "Section heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Intro copy", kind: "multiline", required: false },
        {
          key: "items",
          label: "Service items",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "title", label: "Title", kind: "text", required: true, prose: true },
            { key: "description", label: "Description", kind: "multiline", required: true },
          ],
        },
      ],
    },
    {
      id: "editorial-index",
      label: "Editorial Index",
      description: "Full-width typographic directory with large display service titles, numbered rules, and optional links",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showNumbers", label: "Show index numbers", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Section heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Intro copy", kind: "multiline", required: false },
        {
          key: "items",
          label: "Directory items",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "title", label: "Service title", kind: "text", required: true, prose: true },
            { key: "description", label: "Description", kind: "multiline", required: true },
            { key: "linkLabel", label: "Link label", kind: "text", required: false },
            { key: "link", label: "Detail link", kind: "link", required: false },
          ],
        },
      ],
    },
    {
      id: "visual-portfolio",
      label: "Visual Portfolio",
      description: "Photography-led service showcase with curated gallery grid or asymmetric lead layout",
      options: [
        {
          key: "layoutStyle",
          label: "Grid composition",
          kind: "select",
          choices: [
            { value: "editorial-grid", label: "Editorial Gallery Grid" },
            { value: "asymmetric-lead", label: "Featured Lead + Grid" },
          ],
          defaultValue: "editorial-grid",
        },
        {
          key: "aspectRatio",
          label: "Image aspect",
          kind: "select",
          choices: [
            { value: "portrait", label: "Portrait (4:5)" },
            { value: "landscape", label: "Landscape (4:3)" },
          ],
          defaultValue: "portrait",
        },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Section heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Intro copy", kind: "multiline", required: false },
        { key: "itemLinkLabel", label: "Item link label", kind: "text", required: false },
        {
          key: "items",
          label: "Portfolio services",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "image", label: "Service photograph", kind: "media", artDirection: "crop", required: true },
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "title", label: "Service title", kind: "text", required: true, prose: true },
            { key: "description", label: "Description", kind: "multiline", required: true },
            { key: "meta", label: "Meta or price note", kind: "text", required: false },
            { key: "linkLabel", label: "Link label (optional override)", kind: "text", required: false },
            { key: "link", label: "Detail link", kind: "link", required: false },
          ],
        },
      ],
      migrateData: (data) => {
        if (!Array.isArray(data.items)) return data;
        const fallbackPhotos = [
          {
            url: "/v3-assets/sections/portfolio-service-spatial.jpg",
            alt: "Architectural studio model and travertine material samples on white oak table",
          },
          {
            url: "/v3-assets/sections/portfolio-service-interiors.jpg",
            alt: "Minimalist bespoke dining gallery with solid oak table and limewash walls",
          },
          {
            url: "/v3-assets/sections/portfolio-service-objects.jpg",
            alt: "Custom patinated brass sconce against honed travertine and walnut millwork",
          },
        ];
        const nextItems: ListItemV3[] = data.items
          .filter(
            (raw): raw is ListItemV3 =>
              Boolean(raw) &&
              typeof raw === "object" &&
              !Array.isArray(raw) &&
              typeof (raw as { id?: unknown }).id === "string",
          )
          .map((item, idx) => {
            if (item.image && typeof item.image === "object") return item;
            const fallback = fallbackPhotos[idx % fallbackPhotos.length];
            return {
              ...item,
              image: {
                url: fallback.url,
                alt: typeof item.title === "string" && item.title.trim() ? item.title.trim() : fallback.alt,
                focalPoint: { x: 0.5, y: 0.5 },
              },
            };
          });
        return { ...data, items: nextItems };
      },
    },
    {
      id: "showcase-carousel",
      label: "Services — Showcase Carousel",
      description: "Asymmetric editorial intro paired with vertical rounded photographic cards and optional carousel controls",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: false },
        { key: "showControls", label: "Show carousel arrows", kind: "boolean", defaultValue: true },
        {
          key: "aspectRatio",
          label: "Card proportion",
          kind: "select",
          choices: [
            { value: "portrait", label: "Portrait (3:4)" },
            { value: "square", label: "Square (1:1)" },
            { value: "landscape", label: "Landscape (4:3)" },
          ],
          defaultValue: "portrait",
        },
        {
          key: "cardRadius",
          label: "Card corners",
          kind: "select",
          choices: [
            { value: "rounded", label: "Rounded" },
            { value: "square", label: "Square" },
          ],
          defaultValue: "rounded",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Showcase cards",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "image", label: "Photograph", kind: "media", artDirection: "crop", required: true },
            { key: "title", label: "Title", kind: "text", required: true, prose: true },
            { key: "meta", label: "Count / metadata", kind: "text", required: false },
            { key: "description", label: "Description", kind: "multiline", required: false },
            { key: "linkLabel", label: "Link label", kind: "text", required: false },
            { key: "link", label: "Link destination", kind: "link", required: false },
          ],
        },
      ],
      migrateData: (data) => {
        if (!Array.isArray(data.items)) return data;
        const fallbackPhotos = [
          {
            url: "/v3-assets/prostranstvo/catalog-offices.webp",
            alt: "Minimalist glass and concrete commercial office tower",
          },
          {
            url: "/v3-assets/prostranstvo/catalog-warehouses.webp",
            alt: "Steel-blue logistics and warehouse facility facade",
          },
          {
            url: "/v3-assets/prostranstvo/catalog-land.webp",
            alt: "Aerial view of commercial land plots",
          },
        ];
        const nextItems: ListItemV3[] = data.items
          .filter(
            (raw): raw is ListItemV3 =>
              Boolean(raw) &&
              typeof raw === "object" &&
              !Array.isArray(raw) &&
              typeof (raw as { id?: unknown }).id === "string",
          )
          .map((item, idx) => {
            if (item.image && typeof item.image === "object") return item;
            const fallback = fallbackPhotos[idx % fallbackPhotos.length];
            return {
              ...item,
              image: {
                url: fallback.url,
                alt: typeof item.title === "string" && item.title.trim() ? item.title.trim() : fallback.alt,
                focalPoint: { x: 0.5, y: 0.5 },
              },
            };
          });
        return { ...data, items: nextItems };
      },
    },
    {
      id: "category-showcase",
      label: "Services — Category Directory Showcase",
      description: "Interactive numbered serif category list paired with a sticky editorial preview card",
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "badgePrefix", label: "Preview badge prefix", kind: "text", required: false },
        { key: "ctaLabel", label: "Explore verb", kind: "text", required: false },
        {
          key: "items",
          label: "Categories",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "indexLabel", label: "Index", kind: "text", required: false },
            { key: "title", label: "Category name", kind: "text", required: true },
            { key: "countLabel", label: "Count badge", kind: "text", required: false },
            { key: "featuredTitle", label: "Featured title", kind: "text", required: false },
            { key: "featuredSubtitle", label: "Featured subtitle", kind: "text", required: false },
            { key: "priceLabel", label: "Starting price label", kind: "text", required: false },
            { key: "image", label: "Preview photograph", kind: "media", artDirection: "crop", required: true },
            { key: "link", label: "Destination", kind: "link", required: false },
          ],
        },
      ],
    },
    editorialRail("image-rail","Services — Editorial Image Rail","services"),
  ],
};

export const CORE_ABOUT_SCHEMA: SectionComponentMetaV3 = {
  type: "core.about",
  label: "About & Story",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "manifesto",
      label: "Manifesto — Oversized Statement",
      description: "Dominant typographic studio manifesto paired with asymmetric supporting prose and optional action",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        {
          key: "alignment",
          label: "Statement grid",
          kind: "select",
          choices: [
            { value: "asymmetric", label: "Asymmetric split" },
            { value: "editorial-offset", label: "Offset statement" },
          ],
          defaultValue: "asymmetric",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Manifesto statement", kind: "text", required: true, prose: true },
        { key: "body", label: "Supporting narrative", kind: "multiline", required: true },
        { key: "secondaryBody", label: "Additional note", kind: "multiline", required: false },
        { key: "ctaLabel", label: "Action button label", kind: "text", required: false },
      ],
      buttons: [
        {
          id: "cta",
          label: "Section action",
          labelKey: "ctaLabel",
          defaults: { style: "outline", size: "medium" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
    },
    {
      id: "editorial-narrative",
      label: "Narrative — Editorial Story",
      description: "Asymmetric storytelling layout uniting tall editorial photography, optional caption, and narrative prose",
      options: [
        SCROLL_PHOTO_OPTION,
        NARRATIVE_ARRANGEMENT_OPTION,
        sculptedSurface,
        ...CURATED_COMPOSITION_OPTIONS,
        ...SURFACE_FINISH_OPTIONS,
        {
          key: "mediaPosition",
          label: "Photograph placement",
          kind: "select",
          choices: [
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
          ],
          defaultValue: "left",
        },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showCaption", label: "Show caption", kind: "boolean", defaultValue: true },
        { key: "waveEdges", label: "Wave edges", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Story heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Primary narrative", kind: "multiline", required: true },
        { key: "secondaryBody", label: "Secondary narrative", kind: "multiline", required: false },
        { key: "ctaLabel", label: "Action button label", kind: "text", required: false },
        { key: "media", label: "Editorial photograph", kind: "media", artDirection: "frame", required: true },
        { key: "caption", label: "Photograph caption", kind: "text", required: false, prose: true },
      ],
      buttons: [
        {
          id: "cta",
          label: "Section action",
          labelKey: "ctaLabel",
          defaults: { style: "outline", size: "medium" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
    },
    {
      id: "split-details",
      label: "About — Split Highlights",
      description: "Structured highlight points paired side-by-side with a focal photograph",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        SCROLL_PHOTO_OPTION,
        {
          key: "mediaPosition",
          label: "Photograph placement",
          kind: "select",
          choices: [
            { value: "right", label: "Right" },
            { value: "left", label: "Left" },
          ],
          defaultValue: "right",
        },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Highlight points",
          kind: "list",
          minItems: 1,
          maxItems: 8,
          itemFields: [
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "title", label: "Title", kind: "text", required: true, prose: true },
            { key: "description", label: "Description", kind: "multiline", required: true },
          ],
        },
        { key: "media", label: "Feature photograph", kind: "media", artDirection: "frame", required: true },
        { key: "ctaLabel", label: "Action button label", kind: "text", required: false },
      ],
      buttons: [
        {
          id: "cta",
          label: "Section action",
          labelKey: "ctaLabel",
          defaults: { style: "outline", size: "medium" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        if (!Array.isArray(next.items) || next.items.length === 0) {
          const bodyText = typeof next.body === "string" ? next.body.trim() : "";
          next.items = [
            {
              id: "detail-1",
              title: "Considered standards",
              description: bodyText || "Clear communication, transparent expectations, and unhurried attention.",
            },
            {
              id: "detail-2",
              title: "Lasting care",
              description: "Built around enduring craft, careful execution, and long-term trust.",
            },
          ];
        }
        if (!next.media || typeof next.media !== "object") {
          next.media = {
            url: "/v3-assets/sections/portfolio-service-spatial.jpg",
            alt: "Light-filled studio interior",
            focalPoint: { x: 0.5, y: 0.5 },
          };
        }
        return next;
      },
    },
    {
      id: "narrative-stats",
      label: "About — Narrative & Stats",
      description: "Asymmetric two-column story paired with a clean 2×2 grid of large tabular statistics",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: false },
        {
          key: "statColumns",
          label: "Stat grid columns",
          kind: "select",
          choices: [
            { value: "2", label: "2×2 grid" },
            { value: "4", label: "Single row (4)" },
          ],
          defaultValue: "2",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Lead paragraph", kind: "multiline", required: true },
        { key: "secondaryBody", label: "Supporting paragraph", kind: "multiline", required: false },
        {
          key: "items",
          label: "Key statistics",
          kind: "list",
          minItems: 1,
          maxItems: 6,
          itemFields: [
            { key: "value", label: "Figure", kind: "text", required: true },
            { key: "label", label: "Caption", kind: "text", required: true },
          ],
        },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        if (!Array.isArray(next.items) || next.items.length === 0) {
          next.items = [
            { id: "stat-1", value: "10+", label: "years on the market" },
            { id: "stat-2", value: "1000+", label: "completed transactions" },
            { id: "stat-3", value: "4000+", label: "active listings" },
            { id: "stat-4", value: "95%", label: "returning clients" },
          ];
        }
        return next;
      },
    },
    editorialRail("statement-rail","About — Editorial Statement & Work","about"),
  ],
};

export const CORE_STATS_SCHEMA: SectionComponentMetaV3 = {
  type: "core.stats",
  label: "Key Figures & Stats",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "metric-band",
      label: "Stats — Metric Band",
      description: "Structured horizontal strip showcasing key practice or studio figures with tabular alignment",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: false },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 4, step: 1, defaultValue: 4 },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Optional heading", kind: "text", required: false, prose: true },
        {
          key: "items",
          label: "Key metrics",
          kind: "list",
          minItems: 1,
          maxItems: 8,
          itemFields: [
            { key: "value", label: "Value / figure", kind: "text", required: true },
            { key: "label", label: "Label", kind: "text", required: true },
          ],
        },
      ],
    },
  ],
};

export const CORE_TEAM_SCHEMA: SectionComponentMetaV3 = {
  type: "core.team",
  label: "Team & Practitioners",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "cards",
      label: "Team — Editorial Cards",
      description: "Multi-column portrait directory introducing practitioners, principals, or team specialists",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
        { key: "showPhotos", label: "Show portraits", kind: "boolean", defaultValue: true },
        { key: "showBio", label: "Show biographies", kind: "boolean", defaultValue: true },
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 4, step: 1, defaultValue: 3 },
        {
          key: "aspectRatio",
          label: "Portrait proportion",
          kind: "select",
          choices: [
            { value: "landscape", label: "Landscape (4:3)" },
            { value: "portrait", label: "Portrait (4:5)" },
            { value: "square", label: "Square (1:1)" },
          ],
          defaultValue: "landscape",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Team members",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "image", label: "Portrait photograph", kind: "media", artDirection: "crop", required: false },
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "name", label: "Full name", kind: "text", required: true },
            { key: "role", label: "Role or title", kind: "text", required: true, prose: true },
            { key: "bio", label: "Biography", kind: "multiline", required: false },
            { key: "linkLabel", label: "Link label", kind: "text", required: false },
            { key: "link", label: "Profile link", kind: "link", required: false },
          ],
        },
      ],
    },
    {
      id: "editorial-portraits",
      label: "Team — Editorial Portraits",
      description: "Asymmetric editorial portrait directory with large vertical framing, display headings, and understated profile links",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 4, step: 1, defaultValue: 3 },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showPhotos", label: "Show portraits", kind: "boolean", defaultValue: true },
        { key: "showBio", label: "Show biographies", kind: "boolean", defaultValue: false },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: false },
        { key: "showLinks", label: "Show links", kind: "boolean", defaultValue: true },
        {
          key: "aspectRatio",
          label: "Portrait proportion",
          kind: "select",
          choices: [
            { value: "tall", label: "Tall (3:4)" },
            { value: "portrait", label: "Portrait (4:5)" },
            { value: "square", label: "Square (1:1)" },
            { value: "landscape", label: "Landscape (4:3)" },
          ],
          defaultValue: "tall",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Team members",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "image", label: "Portrait photograph", kind: "media", artDirection: "crop", required: false },
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "name", label: "Full name", kind: "text", required: true },
            { key: "role", label: "Role or title", kind: "text", required: true, prose: true },
            { key: "bio", label: "Biography", kind: "multiline", required: false },
            { key: "linkLabel", label: "Link label", kind: "text", required: false },
            { key: "link", label: "Profile link", kind: "link", required: false },
          ],
        },
      ],
    },
  ],
};

export const CORE_FAQ_SCHEMA: SectionComponentMetaV3 = {
  type: "core.faq",
  label: "Frequently Asked Questions",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "accordion",
      label: "Accordion",
      description: "Expandable question and answer list",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        {
          key: "items",
          label: "Questions",
          kind: "list",
          minItems: 1,
          maxItems: 20,
          itemFields: [
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "question", label: "Question", kind: "text", required: true },
            { key: "answer", label: "Answer", kind: "multiline", required: true },
          ],
        },
      ],
    },
    {
      id: "editorial-accordion",
      label: "FAQ — Editorial Accordion",
      description: "Centered editorial introduction above a compact question and answer list",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "photoAside", label: "Illustrated photo layout", kind: "boolean", defaultValue: false },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "media", label: "Supporting photograph", kind: "media", artDirection: "crop", required: false },
        { key: "caption", label: "Photograph caption", kind: "multiline", required: false },
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        {
          key: "items",
          label: "Questions",
          kind: "list",
          minItems: 1,
          maxItems: 20,
          itemFields: [
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "question", label: "Question", kind: "text", required: true },
            { key: "answer", label: "Answer", kind: "multiline", required: true },
          ],
        },
      ],
    },
  ],
};

export const CORE_LEGAL_SCHEMA: SectionComponentMetaV3 = {
  type: "core.legal",
  label: "Legal Document Body",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "standard",
      label: "Standard Clauses",
      description: "Structured clauses for privacy, terms, and policy pages",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Page heading", kind: "text", required: true, prose: true },
        { key: "lastUpdatedLabel", label: "Last updated label", kind: "text", required: false },
        { key: "lastUpdated", label: "Last updated", kind: "text", required: true },
        { key: "reviewNote", label: "Editorial notice", kind: "multiline", required: false },
        { key: "intro", label: "Introduction", kind: "multiline", required: true },
        {
          key: "clauses",
          label: "Clauses",
          kind: "list",
          minItems: 1,
          maxItems: 25,
          itemFields: [
            { key: "heading", label: "Clause heading", kind: "text", required: true, prose: true },
            { key: "body", label: "Clause body", kind: "multiline", required: true },
          ],
        },
      ],
    },
  ],
};

export const INDUSTRY_MENU_SCHEMA: SectionComponentMetaV3 = {
  type: "industry.menu",
  label: "Food & Drink Menu",
  tier: "industry",
  sector: "restaurant",
  role: "body",
  variants: [
    {
      id: "categories",
      label: "Menu — Categorized Menu",
      description: "Grouped courses or drink categories with dish descriptions and dotted-leader pricing",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "columns", label: "Columns", kind: "number", min: 1, max: 3, step: 1, defaultValue: 3 },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Menu items",
          kind: "list",
          minItems: 1,
          maxItems: 48,
          itemFields: [
            { key: "category", label: "Category", kind: "text", required: true },
            { key: "name", label: "Dish or drink name", kind: "text", required: true },
            { key: "description", label: "Description", kind: "multiline", required: false },
            { key: "price", label: "Price", kind: "text", required: false },
            { key: "dietary", label: "Dietary note", kind: "text", required: false },
          ],
        },
      ],
    },
  ],
};

export const INDUSTRY_CLINIC_HOURS_SCHEMA: SectionComponentMetaV3 = {
  type: "industry.practice-hours",
  label: "Practice Hours & Visits",
  tier: "industry",
  sector: "healthcare",
  role: "body",
  variants: [
    {
      id: "split",
      label: "Hours & Directions Split",
      description: "Practice hours list beside visit details and photograph",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "imagePosition", label: "Photograph position", kind: "select", defaultValue: "right", choices: [{ value: "left", label: "Left" }, { value: "right", label: "Right" }] },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "ctaLabel", label: "Appointment action", kind: "text", required: false },
        { key: "ctaLink", label: "Appointment destination", kind: "link", required: false },
        { key: "directionsLabel", label: "Directions label", kind: "text", required: false },
        { key: "directionsLink", label: "Directions destination", kind: "link", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "address", label: "Street address", kind: "multiline", required: true },
        { key: "media", label: "Location photograph", kind: "media", artDirection: "crop", required: true },
        {
          key: "hours",
          label: "Opening hours",
          kind: "list",
          minItems: 1,
          maxItems: 7,
          itemFields: [
            { key: "day", label: "Day", kind: "text", required: true },
            { key: "window", label: "Hours", kind: "text", required: true },
          ],
        },
      ],
      buttons: [{ id: "cta", label: "Appointment button", labelKey: "ctaLabel", defaults: { style: "solid", size: "large" }, supports: ["style", "shape", "size", "width", "color", "icon", "link"] }],

    },
  ],
};

export const SIGNATURE_ATELIER_SHOWCASE_SCHEMA: SectionComponentMetaV3 = {
  type: "signature.atelier-showcase",
  label: "Atelier Portfolio Showcase",
  tier: "signature",
  sector: "architecture",
  role: "body",
  variants: [
    {
      id: "editorial",
      label: "Editorial Folio",
      description: "Curated project plates with material notes and case study links",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "arrangement", label: "Portfolio arrangement", kind: "select", defaultValue: "editorial", choices: [{ value: "editorial", label: "Editorial stagger" }, { value: "grid", label: "Even gallery" }] },

        {
          key: "aspectRatio",
          label: "Plate aspect",
          kind: "select",
          choices: [
            { value: "portrait", label: "Portrait" },
            { value: "landscape", label: "Landscape" },
          ],
          defaultValue: "portrait",
        },
      ],
      fields: [
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "heading", label: "Folio heading", kind: "text", required: true, prose: true },
        {
          key: "projects",
          label: "Selected works",
          kind: "list",
          minItems: 1,
          maxItems: 8,
          itemFields: [
            { key: "title", label: "Project title", kind: "text", required: true, prose: true },
            { key: "notes", label: "Material or project notes", kind: "multiline", required: false },
            { key: "location", label: "Location", kind: "text", required: true },
            { key: "image", label: "Project plate", kind: "media", artDirection: "crop", required: true },
            { key: "link", label: "Project page", kind: "link", required: false },
          ],
        },
      ],
    },
  ],
};

export const CORE_GALLERY_SCHEMA: SectionComponentMetaV3 = {
  type: "core.gallery",
  label: "Gallery",
  tier: "core",
  role: "body",
  variants: [
    {
      id:"expanding-panels",
      label:"Gallery — Expanding Panels",
      description:"A wide image and compact neighbors that expand on hover, keyboard focus, or tap.",
      options:[
        { key:"hoverExpand", label:"Expand on pointer hover", kind:"boolean", defaultValue:true },
        { key:"showTitles", label:"Image labels", kind:"boolean", defaultValue:true },
      ],
      fields:[
        { key:"heading", label:"Heading", kind:"text", required:false, prose:true },
        { key:"items", label:"Gallery panels", kind:"list", minItems:1, maxItems:4, itemFields:[
          { key:"image", label:"Photograph", kind:"media", artDirection:"crop", required:true },
          { key:"title", label:"Panel label", kind:"text", required:true },
        ] },
      ],
    },
    {
      id: "curated-mosaic",
      label: "Gallery — Curated Mosaic",
      description: "Asymmetric editorial gallery with varied photographic proportions, generous whitespace, and optional captions",
      options: [
        SCROLL_PHOTO_OPTION,
        ...LIGHTBOX_OPTIONS,
        PHOTO_HOVER_OPTION,
        ...CURATED_COMPOSITION_OPTIONS,
        ...SURFACE_FINISH_OPTIONS,
        MOSAIC_ARRANGEMENT_OPTION,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showCaptions", label: "Show captions", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Section heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Gallery plates",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "image", label: "Photograph", kind: "media", artDirection: "crop", required: true },
            { key: "alternateImage", label: "Alternate photograph (optional)", kind: "media", artDirection: "crop", required: false },
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "title", label: "Title", kind: "text", required: true, prose: true },
            { key: "caption", label: "Caption", kind: "multiline", required: false },
            { key: "linkLabel", label: "Link label", kind: "text", required: false },
            { key: "link", label: "Destination", kind: "link", required: false },
          ],
        },
      ],
    },
    {
      id: "project-journal",
      label: "Gallery — Project Journal",
      description: "Alternating editorial project entries pairing large photography, unboxed metadata, and project narratives",
      options: [
        SCROLL_PHOTO_OPTION,
        ...LIGHTBOX_OPTIONS,
        PHOTO_HOVER_OPTION,
        ...CURATED_COMPOSITION_OPTIONS,
        ...SURFACE_FINISH_OPTIONS,
        JOURNAL_ARRANGEMENT_OPTION,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showMetadata", label: "Show metadata line", kind: "boolean", defaultValue: true },
        { key: "alternateLayout", label: "Alternate image side", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Section heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Journal entries",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "image", label: "Photograph", kind: "media", artDirection: "crop", required: true },
            { key: "alternateImage", label: "Alternate photograph (optional)", kind: "media", artDirection: "crop", required: false },
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "title", label: "Project title", kind: "text", required: true, prose: true },
            { key: "metadata", label: "Metadata line", kind: "text", required: false },
            { key: "caption", label: "Project description", kind: "multiline", required: false },
            { key: "linkLabel", label: "Link label", kind: "text", required: false },
            { key: "link", label: "Destination", kind: "link", required: false },
          ],
        },
      ],
    },
    {
      id: "editorial-products",
      label: "Gallery — Editorial Product Showcase",
      description: "Asymmetric three-plate collection rail, alternating product story or editorial collection grid with optional lightbox.",
      options: [
        { key: "productLayout", label: "Composition", kind: "select", choices: [{value:"offset",label:"Asymmetric rail"},{value:"alternating",label:"Alternating editorial"},{value:"grid",label:"Collection grid"}], defaultValue:"offset" },
        { key: "showPrice", label: "Show price", kind: "boolean", defaultValue: true },
        { key: "showDetails", label: "Show product details", kind: "boolean", defaultValue: false },
        { key: "showRailControls", label: "Show previous / next controls", kind: "boolean", defaultValue: true },
        ...LIGHTBOX_OPTIONS,
        PHOTO_HOVER_OPTION,
      ],
      fields: [
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "eyebrow", label: "Editorial label", kind: "text", required: false },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "featureKicker", label: "First plate caption", kind: "text", required: false },
        { key: "priceNotice", label: "Price context", kind: "text", required: false },
        { key: "ctaLabel", label: "Collection action", kind: "text", required: false },
        { key: "ctaLink", label: "Collection destination", kind: "link", required: false },
        { key: "items", label: "Products", kind: "list", minItems: 1, maxItems: 24, itemFields: [
          { key: "title", label: "Product name", kind: "text", required: true },
          { key: "category", label: "Category", kind: "text", required: false },
          { key: "price", label: "Price", kind: "text", required: false },
          { key: "description", label: "Description", kind: "multiline", required: false },
          { key: "specs", label: "Short specification", kind: "text", required: false },
          { key: "dimensions", label: "Dimensions", kind: "text", required: false },
          { key: "materials", label: "Materials", kind: "text", required: false },
          { key: "finish", label: "Finish", kind: "text", required: false },
          { key: "image", label: "Product photograph", kind: "media", artDirection: "crop", required: true },
          { key: "alternateImage", label: "Alternate photograph", kind: "media", artDirection: "crop", required: false },
          { key: "imageFit", label: "Photo framing", kind: "select", defaultValue: "cover", choices: [{value:"cover",label:"Crop to frame"},{value:"contain",label:"Whole object"}] },
          { key: "linkLabel", label: "Product action label", kind: "text", required: false },
          { key: "link", label: "Product destination", kind: "link", required: false },
        ] },
      ],
    },
    {
      id: "product-catalogue",
      label: "Gallery — Product Catalogue",
      description: "Interactive furniture & object catalogue with filtering, live search, sort, column switcher, Quick View modal, and local save toggle",
      options: [
        PHOTO_HOVER_OPTION,
        {
          key: "layout",
          label: "Display layout",
          kind: "select",
          choices: [
            { value: "carousel", label: "Home 4-card carousel" },
            { value: "grid", label: "Full searchable grid" },
          ],
          defaultValue: "carousel",
        },
      ],
      fields: [
        { key: "heading", label: "Heading", kind: "text", required: false, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "enquiryLink", label: "Enquiry button destination", kind: "link", required: false },
        { key: "footerCtaLabel", label: "Footer link label", kind: "text", required: false },
        { key: "footerCtaLink", label: "Footer link destination", kind: "link", required: false },
        {
          key: "items",
          label: "Catalogue pieces",
          kind: "list",
          minItems: 1,
          maxItems: 24,
          itemFields: [
            { key: "number", label: "Archive number", kind: "text", required: false },
            { key: "title", label: "Piece name", kind: "text", required: true },
            { key: "category", label: "Category", kind: "text", required: true },
            { key: "specs", label: "Short spec", kind: "text", required: false },
            { key: "price", label: "Price", kind: "text", required: true },
            { key: "availability", label: "Availability label", kind: "text", required: false },
            { key: "dimensions", label: "Dimensions", kind: "text", required: false },
            { key: "materials", label: "Materials", kind: "text", required: false },
            { key: "finish", label: "Finish", kind: "text", required: false },
            { key: "designer", label: "Designer", kind: "text", required: false },
            { key: "description", label: "Description", kind: "multiline", required: false },
            { key: "image", label: "Photograph", kind: "media", artDirection: "crop", required: true },
            { key: "alternateImage", label: "Alternate photograph (optional)", kind: "media", artDirection: "crop", required: false },
          ],
        },
      ],
    },
    {
      id: "room-hotspots",
      label: "Gallery — Room Studies with Hotspots",
      description: "Full-width room photography with interactive hotspot markers, room tabs, and architectural notes",
      options: [
        {
          key: "layout",
          label: "Display layout",
          kind: "select",
          choices: [
            { value: "feature", label: "Home carousel preview" },
            { value: "studio", label: "Full studio tabs & notes" },
          ],
          defaultValue: "feature",
        },
      ],
      fields: [
        { key: "heading", label: "Heading", kind: "text", required: false, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "footerCtaLabel", label: "Footer link label", kind: "text", required: false },
        { key: "footerCtaLink", label: "Footer link destination", kind: "link", required: false },
        {
          key: "items",
          label: "Room scenes",
          kind: "list",
          minItems: 1,
          maxItems: 8,
          itemFields: [
            { key: "title", label: "Room title", kind: "text", required: true },
            { key: "location", label: "Location", kind: "text", required: false },
            { key: "dateLabel", label: "Photo date", kind: "text", required: false },
            { key: "notes", label: "Architectural notes", kind: "multiline", required: false },
            { key: "hotspots", label: "Hotspots (Name|Spec|Price|x,y per line)", kind: "multiline", required: false },
            { key: "image", label: "Room photograph", kind: "media", required: true },
          ],
        },
      ],
    },
    {
      id: "image-comparison",
      label: "Gallery — Before & After Comparison",
      description: "Matched image pair with keyboard and touch comparison, or two editorial plates; both photos remain editable.",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "comparisonLayout", label: "Comparison presentation", kind: "select", defaultValue: "slider", choices: [{ value: "slider", label: "Interactive comparison" }, { value: "plates", label: "Side-by-side plates" }] },
        { key: "imageRatio", label: "Comparison frame", kind: "select", defaultValue: "wide", choices: [{ value: "landscape", label: "Landscape" }, { value: "wide", label: "Wide" }, { value: "square", label: "Square" }] },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "before", label: "First photograph", kind: "media", artDirection: "crop", required: true },
        { key: "after", label: "Second photograph", kind: "media", artDirection: "crop", required: true },
        { key: "beforeLabel", label: "First image label", kind: "text", required: true },
        { key: "afterLabel", label: "Second image label", kind: "text", required: true },
        { key: "caption", label: "Comparison caption", kind: "multiline", required: false },
      ],
    },

  ],
};

export const CORE_TESTIMONIALS_SCHEMA: SectionComponentMetaV3 = {
  type: "core.testimonials",
  label: "Testimonials",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "signature-quote",
      label: "Testimonials — Signature Quote",
      description: "Expressive single editorial quote with typographic attribution and optional portrait",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showPortrait", label: "Show portrait", kind: "boolean", defaultValue: true },
        {
          key: "align",
          label: "Alignment",
          kind: "select",
          choices: [
            { value: "left", label: "Left" },
            { value: "center", label: "Centered" },
          ],
          defaultValue: "left",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "quote", label: "Quote", kind: "multiline", required: true },
        { key: "author", label: "Author", kind: "text", required: true },
        { key: "role", label: "Role or affiliation", kind: "text", required: false, prose: true },
        { key: "portrait", label: "Portrait photograph", kind: "media", artDirection: "crop", required: false },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        if (typeof next.quote !== "string" && Array.isArray(next.items) && next.items.length > 0) {
          const first = next.items[0] as ListItemV3 | undefined;
          if (first && typeof first === "object") {
            if (typeof first.quote === "string") next.quote = first.quote;
            if (typeof first.author === "string") next.author = first.author;
            if (typeof first.role === "string") next.role = first.role;
            if (first.portrait && typeof first.portrait === "object") {
              next.portrait = first.portrait as MediaAssetV3;
            }
          }
        }
        return next;
      },
    },
    {
      id: "editorial-voices",
      label: "Testimonials — Editorial Voices",
      description: "Multi-voice client and collaborator reflections structured with crisp architectural rules",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: true },
        { key: "showPortrait", label: "Show portraits", kind: "boolean", defaultValue: true },
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 3, step: 1, defaultValue: 2 },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        {
          key: "items",
          label: "Testimonials",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "quote", label: "Quote", kind: "multiline", required: true },
            { key: "author", label: "Author", kind: "text", required: true },
            { key: "role", label: "Role or affiliation", kind: "text", required: false, prose: true },
            { key: "portrait", label: "Portrait photograph", kind: "media", artDirection: "crop", required: false },
          ],
        },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        if (!Array.isArray(next.items) && typeof next.quote === "string" && typeof next.author === "string") {
          const item: ListItemV3 = {
            id: "voice-1",
            quote: next.quote,
            author: next.author,
          };
          if (typeof next.role === "string") item.role = next.role;
          if (next.portrait && typeof next.portrait === "object") {
            item.portrait = next.portrait as MediaAssetV3;
          }
          next.items = [item];
        }
        if (typeof next.heading !== "string" || !next.heading.trim()) {
          next.heading = "Client & Collaborator Reflections";
        }
        return next;
      },
    },
    {
      id: "review-grid",
      label: "Testimonials — Editorial Review Grid",
      description: "Centered editorial heading paired with hairline-ruled client reviews, optional star ratings, and clean attribution",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 3, step: 1, defaultValue: 2 },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showRatings", label: "Show ratings", kind: "boolean", defaultValue: true },
        { key: "showPortrait", label: "Show portraits", kind: "boolean", defaultValue: false },
        { key: "showRole", label: "Show role", kind: "boolean", defaultValue: true },
        { key: "showItemNumbers", label: "Item numbers", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Reviews",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "indexLabel", label: "Item marker (optional override)", kind: "text", required: false },
            { key: "rating", label: "Rating (1–5)", kind: "text", required: false },
            { key: "quote", label: "Quote", kind: "multiline", required: true },
            { key: "author", label: "Author", kind: "text", required: true },
            { key: "role", label: "Role or affiliation", kind: "text", required: false, prose: true },
            { key: "portrait", label: "Portrait photograph", kind: "media", artDirection: "crop", required: false },
          ],
        },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        if (!Array.isArray(next.items) && typeof next.quote === "string" && typeof next.author === "string") {
          const item: ListItemV3 = {
            id: "review-1",
            quote: next.quote,
            author: next.author,
          };
          if (typeof next.role === "string") item.role = next.role;
          if (next.portrait && typeof next.portrait === "object") {
            item.portrait = next.portrait as MediaAssetV3;
          }
          next.items = [item];
        }
        if (typeof next.heading !== "string" || !next.heading.trim()) {
          next.heading = "Good work. Lasting relationships.";
        }
        return next;
      },
    },
    {
      id: "featured-card",
      label: "Testimonials — Featured Card",
      description: "Clean section heading with a centered rounded testimonial card carousel, peeking adjacent cards, side arrows, and circular avatars",
      options: [
        { key: "showHeading", label: "Show heading", kind: "boolean", defaultValue: true },
        { key: "showPortrait", label: "Show portrait", kind: "boolean", defaultValue: true },
        { key: "showQuoteMark", label: "Show quote mark", kind: "boolean", defaultValue: true },
        { key: "showArrows", label: "Show side arrows", kind: "boolean", defaultValue: true },
        { key: "showDots", label: "Show slide dots", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "heading", label: "Section heading", kind: "text", required: false, prose: true },
        {
          key: "items",
          label: "Testimonials",
          kind: "list",
          minItems: 1,
          maxItems: 10,
          itemFields: [
            { key: "quote", label: "Quote", kind: "multiline", required: true },
            { key: "author", label: "Author name", kind: "text", required: true },
            { key: "role", label: "Role or company", kind: "text", required: false, prose: true },
            { key: "portrait", label: "Avatar portrait", kind: "media", artDirection: "crop", required: false },
          ],
        },
        { key: "quote", label: "Fallback quote", kind: "multiline", required: false },
        { key: "author", label: "Fallback author name", kind: "text", required: false },
        { key: "role", label: "Fallback role or company", kind: "text", required: false, prose: true },
        { key: "portrait", label: "Fallback avatar portrait", kind: "media", artDirection: "crop", required: false },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        if ((!Array.isArray(next.items) || next.items.length === 0) && typeof next.quote === "string" && next.quote.trim()) {
          next.items = [
            {
              id: "testimonial-1",
              quote: next.quote,
              author: typeof next.author === "string" ? next.author : "",
              role: typeof next.role === "string" ? next.role : "",
              ...(next.portrait && typeof next.portrait === "object" && !Array.isArray(next.portrait)
                ? { portrait: next.portrait }
                : {}),
            },
          ];
        }
        return next;
      },
    },
  ],
};

export const CORE_CTA_SCHEMA: SectionComponentMetaV3 = {
  type: "core.cta",
  label: "Call to Action",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "grand-statement",
      label: "CTA — Grand Statement",
      description: "Bold typography-led invitation band with oversized headline and structured action slots",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        {
          key: "align",
          label: "Alignment",
          kind: "select",
          choices: [
            { value: "left", label: "Left" },
            { value: "center", label: "Centered" },
          ],
          defaultValue: "left",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Headline", kind: "text", required: true, prose: true },
        { key: "body", label: "Supporting copy", kind: "multiline", required: false },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Action buttons",
          slots: ["primary", "secondary"],
          defaultAlign: "left",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
    },
    {
      id: "cinematic-invitation",
      label: "CTA — Cinematic Invitation",
      description: "Full-bleed atmospheric photography with dark directional scrim and inverse editorial action controls",
      options: [
        PHOTO_SCRIM_OPTION,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        {
          key: "align",
          label: "Alignment",
          kind: "select",
          choices: [
            { value: "left", label: "Left" },
            { value: "center", label: "Centered" },
          ],
          defaultValue: "center",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Headline", kind: "text", required: true, prose: true },
        { key: "body", label: "Supporting copy", kind: "multiline", required: false },
        { key: "primaryCtaLabel", label: "Primary button label", kind: "text", required: true },
        { key: "secondaryCtaLabel", label: "Secondary button label", kind: "text", required: false },
        { key: "media", label: "Atmospheric background", kind: "media", artDirection: "crop", required: true },
      ],
      buttons: [
        {
          id: "primary",
          label: "Primary button",
          labelKey: "primaryCtaLabel",
          onInverse: true,
          defaults: { style: "solid", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
        {
          id: "secondary",
          label: "Secondary button",
          labelKey: "secondaryCtaLabel",
          onInverse: true,
          defaults: { style: "outline", size: "large" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
      buttonGroups: [
        {
          id: "actions",
          label: "Action buttons",
          slots: ["primary", "secondary"],
          defaultAlign: "center",
          supports: ["order", "gap", "direction", "align"],
        },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        const media = next.media as MediaAssetV3 | undefined;
        if (!media || typeof media.url !== "string" || !media.url.trim()) {
          next.media = {
            url: "/v3-assets/sections/cta-twilight-sanctuary.jpg",
            alt: "Warmly illuminated cedar and glass sanctuary pavilion at twilight",
            focalPoint: { x: 0.5, y: 0.55 },
          };
        }
        return next;
      },
    },
    {
      id: "manifesto-marquee",
      label: "CTA — Manifesto & Marquee",
      description: "Full-bleed primary-color serif manifesto with inline photography chips and scrolling ticker strip",
      options: [
        { key: "compactBand", label: "Compact editorial band", kind: "boolean", defaultValue: false },
        { key: "showTicker", label: "Show scrolling marquee strip", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "prefixBrand", label: "Italic brand lead", kind: "text", required: false },
        { key: "lead", label: "Opening phrase", kind: "text", required: true },
        { key: "highlight", label: "Underlined italic phrase", kind: "text", required: false },
        { key: "middle", label: "Phrase before first image", kind: "text", required: false },
        { key: "mediaLeft", label: "First inline image", kind: "media", artDirection: "crop", required: false },
        { key: "between", label: "Phrase between images", kind: "text", required: false },
        { key: "mediaRight", label: "Second inline image", kind: "media", artDirection: "crop", required: false },
        { key: "ending", label: "Closing phrase", kind: "text", required: false },
        {
          key: "items",
          label: "Marquee ticker phrases",
          kind: "list",
          minItems: 0,
          maxItems: 12,
          itemFields: [
            { key: "title", label: "Ticker phrase", kind: "text", required: true },
          ],
        },
      ],
    },
  ],
};

const CONTACT_BASE_VARIANTS: [VariantDefinitionV3, ...VariantDefinitionV3[]] = [
    {
      id: "studio-directory",
      label: "Contact — Studio Directory",
      description: "Editorial directory presenting brand address, telephone, email, hours, and optional studio photograph",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showAddress", label: "Show address", kind: "boolean", defaultValue: true },
        { key: "showPhone", label: "Show telephone", kind: "boolean", defaultValue: true },
        { key: "showEmail", label: "Show email", kind: "boolean", defaultValue: true },
        { key: "showHours", label: "Show studio hours", kind: "boolean", defaultValue: true },
        { key: "showPhoto", label: "Show photograph", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Introduction", kind: "multiline", required: false },
        { key: "ctaLabel", label: "Action button label", kind: "text", required: false },
        { key: "directionsLabel", label: "Directions label", kind: "text", required: false },
        { key: "directionsLink", label: "Directions link", kind: "link", required: false },
        { key: "media", label: "Studio photograph", kind: "media", artDirection: "crop", required: false },
        {
          key: "contactRows",
          label: "Contact details",
          kind: "list",
          minItems: 0,
          maxItems: 16,
          itemFields: [
            {
              key: "source",
              label: "Detail type",
              kind: "select",
              required: true,
              defaultValue: "custom",
              choices: [
                { value: "address", label: "Address (shared)" },
                { value: "phone", label: "Telephone (shared)" },
                { value: "email", label: "Email (shared)" },
                { value: "hours", label: "Hours (shared)" },
                { value: "linkedin", label: "LinkedIn (shared)" },
                { value: "instagram", label: "Instagram (shared)" },
                { value: "facebook", label: "Facebook (shared)" },
                { value: "custom", label: "Custom" },
              ],
            },
            { key: "label", label: "Label", kind: "text", required: false },
            { key: "value", label: "Value", kind: "text", required: false, prose: true },
            { key: "link", label: "Link", kind: "link", required: false },
          ],
        },
        { key: "addressLabel", label: "Address label", kind: "text", required: false },
        { key: "telephoneLabel", label: "Telephone label", kind: "text", required: false },
        { key: "contactEmailLabel", label: "Email label", kind: "text", required: false },
        { key: "hoursLabel", label: "Hours label", kind: "text", required: false },
      ],
      buttons: [
        {
          id: "cta",
          label: "Contact action",
          labelKey: "ctaLabel",
          defaults: { style: "outline", size: "medium" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
    },
    {
      id: "editorial-enquiry",
      label: "Contact — Editorial Enquiry",
      description: "Accessible enquiry form layout with client-side validation and demonstration-only notice alongside studio details",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showBrandDetails", label: "Show studio details", kind: "boolean", defaultValue: true },
        { key: "showEmail", label: "Show email", kind: "boolean", defaultValue: true },
        { key: "showPhone", label: "Show telephone", kind: "boolean", defaultValue: true },
        { key: "showAddress", label: "Show address", kind: "boolean", defaultValue: true },
        { key: "showPhoneField", label: "Show telephone field", kind: "boolean", defaultValue: true },
        { key: "requirePhone", label: "Require telephone", kind: "boolean", defaultValue: false },
        { key: "showSubjectField", label: "Show scope field", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Introduction", kind: "multiline", required: false },
        {
          key: "contactRows",
          label: "Contact details",
          kind: "list",
          minItems: 0,
          maxItems: 16,
          itemFields: [
            {
              key: "source",
              label: "Detail type",
              kind: "select",
              required: true,
              defaultValue: "custom",
              choices: [
                { value: "address", label: "Address (shared)" },
                { value: "phone", label: "Telephone (shared)" },
                { value: "email", label: "Email (shared)" },
                { value: "hours", label: "Hours (shared)" },
                { value: "linkedin", label: "LinkedIn (shared)" },
                { value: "instagram", label: "Instagram (shared)" },
                { value: "facebook", label: "Facebook (shared)" },
                { value: "custom", label: "Custom" },
              ],
            },
            { key: "label", label: "Label", kind: "text", required: false },
            { key: "value", label: "Value", kind: "text", required: false, prose: true },
            { key: "link", label: "Link", kind: "link", required: false },
          ],
        },
        { key: "nameLabel", label: "Name field label", kind: "text", required: true },
        { key: "emailLabel", label: "Email field label", kind: "text", required: true },
        { key: "phoneLabel", label: "Phone field label", kind: "text", required: false },
        { key: "subjectLabel", label: "Project scope label", kind: "text", required: false },
        { key: "messageLabel", label: "Message field label", kind: "text", required: true },
        { key: "submitLabel", label: "Submit button label", kind: "text", required: true },
        { key: "demoNotice", label: "Demonstration notice", kind: "multiline", required: true },
        { key: "contactEmailLabel", label: "Contact email label", kind: "text", required: false },
        { key: "telephoneLabel", label: "Telephone label", kind: "text", required: false },
        { key: "addressLabel", label: "Address label", kind: "text", required: false },
      ],
    },
    {
      id: "multi-office",
      label: "Contact — Multi-Office Directory",
      description: "Multi-column office, studio, and opening hours directory for multi-location practices",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: false },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 4, step: 1, defaultValue: 4 },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Optional heading", kind: "text", required: false, prose: true },
        {
          key: "items",
          label: "Locations & hours",
          kind: "list",
          minItems: 1,
          maxItems: 8,
          itemFields: [
            { key: "title", label: "Column heading", kind: "text", required: true, prose: true },
            { key: "line1", label: "Line 1", kind: "text", required: true, prose: true },
            { key: "line2", label: "Line 2", kind: "text", required: false, prose: true },
            { key: "line3", label: "Line 3", kind: "text", required: false },
          ],
        },
      ],
    },
];

export const CORE_CONTACT_SCHEMA: SectionComponentMetaV3 = {
  type: "core.contact",
  label: "Contact",
  tier: "core",
  role: "body",
  variants: [
    ...CONTACT_BASE_VARIANTS,
    {
      ...CONTACT_BASE_VARIANTS[0],
      id: "editorial-contact",
      label: "Contact — Editorial Contact",
      description: "Centered contact invitation with a ruled directory and optional studio photograph",
    },
    {
      id: "enquiry-card",
      label: "Contact — Enquiry Card",
      description: "Focused rounded enquiry card with minimal underline inputs, accessible validation, and honest preview-only notice",
      options: [
        sculptedSurface,
        { key: "showPhoneField", label: "Show phone field", kind: "boolean", defaultValue: true },
        { key: "requirePhone", label: "Require phone field", kind: "boolean", defaultValue: false },
        {
          key: "inputStyle",
          label: "Input style",
          kind: "select",
          choices: [
            { value: "underline", label: "Minimal underline" },
            { value: "boxed", label: "Boxed border" },
          ],
          defaultValue: "underline",
        },
        {
          key: "cardWidth",
          label: "Card layout",
          kind: "select",
          choices: [
            { value: "compact", label: "Compact centered" },
            { value: "wide", label: "Wide split" },
            { value: "photo", label: "Form and portrait" },
            { value: "scenic", label: "Scenic backdrop" },
          ],
          defaultValue: "wide",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Panel label", kind: "text", required: false },
        { key: "highlight", label: "Highlighted heading phrase", kind: "text", required: false },
        { key: "projectLabel", label: "Optional project information field", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "body", label: "Introduction", kind: "multiline", required: false },
        { key: "media", label: "Enquiry photograph", kind: "media", artDirection: "crop", required: false },
        { key: "nameLabel", label: "Name field label", kind: "text", required: true },
        { key: "phoneLabel", label: "Phone field label", kind: "text", required: false },
        { key: "emailLabel", label: "Email field label", kind: "text", required: true },
        { key: "messageLabel", label: "Message field label", kind: "text", required: true },
        { key: "submitLabel", label: "Submit button label", kind: "text", required: true },
        { key: "privacyNotice", label: "Privacy notice prefix", kind: "text", required: false },
        { key: "privacyLabel", label: "Privacy link label", kind: "text", required: false },
        { key: "privacyLink", label: "Privacy link destination", kind: "link", required: false },
        { key: "demoNotice", label: "Preview-only form notice", kind: "multiline", required: false },
      ],
    },
    {
      id: "service-areas",
      label: "Contact — Service Area Directory",
      description: "Clear local coverage, region details and a configurable availability action; no map embed or location tracking.",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "coverageLayout", label: "Coverage layout", kind: "select", defaultValue: "directory", choices: [{ value: "directory", label: "Editorial directory" }, { value: "grid", label: "Compact area grid" }] },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "items", label: "Service areas", kind: "list", minItems: 1, maxItems: 16, itemFields: [
          { key: "name", label: "Area / location", kind: "text", required: true },
          { key: "detail", label: "Coverage details", kind: "multiline", required: false },
          { key: "link", label: "Area information link", kind: "link", required: false },
        ] },
        { key: "ctaLabel", label: "Availability action", kind: "text", required: false },
        { key: "ctaLink", label: "Availability destination", kind: "link", required: false },
      ],
      buttons: [{ id: "cta", label: "Availability button", labelKey: "ctaLabel", defaults: { style: "solid", size: "large" }, supports: ["style", "shape", "size", "width", "color", "icon", "link"] }],
    },

  ],
};

export const CORE_ARTICLES_SCHEMA: SectionComponentMetaV3 = {
  type: "core.articles",
  label: "Articles & Journal",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "editorial-grid",
      label: "Articles — Filterable Editorial Grid",
      description: "Categorized journal and editorial grid with category filter pills, photography, and publication dates",
      options: [
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showEyebrowRule", label: "Eyebrow line", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showFilter", label: "Show category filter", kind: "boolean", defaultValue: true },
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 3, step: 1, defaultValue: 3 },
        { key: "featureFirst", label: "Wider first item", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Articles",
          kind: "list",
          minItems: 1,
          maxItems: 24,
          itemFields: [
            { key: "image", label: "Article photograph", kind: "media", artDirection: "crop", required: true },
            { key: "category", label: "Category", kind: "text", required: true },
            { key: "title", label: "Article title", kind: "text", required: true, prose: true },
            { key: "date", label: "Publication date", kind: "text", required: true },
            { key: "excerpt", label: "Summary", kind: "multiline", required: false },
            { key: "linkLabel", label: "Link label", kind: "text", required: false },
            { key: "link", label: "Article link", kind: "link", required: false },
          ],
        },
      ],
    },
  ],
};

export const CORE_FEATURES_SCHEMA: SectionComponentMetaV3 = {
  type: "core.features",
  label: "Features",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "split-benefits",
      label: "Image & Benefits",
      description: "Portrait photography alongside an editorial list of key benefits",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        SCROLL_PHOTO_OPTION,
        {
          key: "imagePosition",
          label: "Image position",
          kind: "select",
          choices: [
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
          ],
          defaultValue: "left",
        },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showNumbers", label: "Show numbers", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        { key: "media", label: "Photograph", kind: "media", artDirection: "frame", required: true },
        {
          key: "items",
          label: "Benefits",
          kind: "list",
          minItems: 1,
          maxItems: 6,
          itemFields: [
            { key: "title", label: "Title", kind: "text", required: true },
            { key: "description", label: "Description", kind: "multiline", required: false },
          ],
        },
      ],
    },
    {
      id: "swatch-dossier",
      label: "Features — Material Swatch Dossier",
      description: "Three-column provenance cards, four-column craft pillars, or interactive swatch dossier with preview-only sample box request",
      options: [
        {
          key: "layout",
          label: "Display layout",
          kind: "select",
          choices: [
            { value: "grid", label: "3-column provenance grid" },
            { value: "pillars", label: "4-column numbered pillars" },
            { value: "interactive", label: "Interactive swatch dossier" },
          ],
          defaultValue: "grid",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: false, prose: true },
        { key: "intro", label: "Introduction", kind: "multiline", required: false },
        { key: "footerCtaLabel", label: "Action link label", kind: "text", required: false },
        { key: "footerCtaLink", label: "Action link destination", kind: "link", required: false },
        { key: "sampleTitle", label: "Sample box heading", kind: "text", required: false },
        { key: "sampleBody", label: "Sample box description", kind: "multiline", required: false },
        {
          key: "items",
          label: "Materials / pillars",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "indexLabel", label: "Number", kind: "text", required: false },
            { key: "title", label: "Title", kind: "text", required: true },
            { key: "subhead", label: "Subhead", kind: "text", required: false },
            { key: "category", label: "Category", kind: "text", required: false },
            { key: "origin", label: "Origin", kind: "text", required: false },
            { key: "certification", label: "Certification", kind: "text", required: false },
            { key: "durability", label: "Durability", kind: "text", required: false },
            { key: "finish", label: "Finish", kind: "text", required: false },
            { key: "swatchColor", label: "Swatch hex color", kind: "text", required: false },
            { key: "spec", label: "Specification footer", kind: "text", required: false },
            { key: "care", label: "Care guide", kind: "multiline", required: false },
            { key: "description", label: "Description", kind: "multiline", required: false },
          ],
        },
      ],
    },
    {
      id: "amenity-directory",
      label: "Features — Grouped Amenities",
      description: "An editorial facilities and amenity directory grouped by editable category; useful for hospitality, healthcare and businesses.",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "amenityLayout", label: "Amenity arrangement", kind: "select", defaultValue: "directory", choices: [{ value: "directory", label: "Grouped directory" }, { value: "columns", label: "Grouped columns" }] },
      ],
      fields: [
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        { key: "media", label: "Optional facility photograph", kind: "media", artDirection: "frame", required: false },
        { key: "items", label: "Amenities", kind: "list", minItems: 1, maxItems: 18, itemFields: [
          { key: "category", label: "Group", kind: "text", required: true },
          { key: "title", label: "Amenity title", kind: "text", required: true },
          { key: "description", label: "Details", kind: "multiline", required: false },
        ] },
      ],
    },

  ],
};

export const CORE_PROCESS_SCHEMA: SectionComponentMetaV3 = {
  type: "core.process",
  label: "Process",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "timetable",
      label: "Timetable — Sessions & Programme",
      description: "A weekly programme grouped by day or an editorial session directory; no live availability or booking.",
      options: [
        { key: "scheduleLayout", label: "Presentation", kind: "select", choices: [{ value: "weekly", label: "Grouped timetable" }, { value: "directory", label: "Session directory" }], defaultValue: "weekly" },
        { key: "showDayFilter", label: "Show day selector", kind: "boolean", defaultValue: true },
        { key: "showDescriptions", label: "Show descriptions", kind: "boolean", defaultValue: true },
        { key: "showInstructor", label: "Show instructors", kind: "boolean", defaultValue: true },
        { key: "showLocation", label: "Show locations", kind: "boolean", defaultValue: true },
        { key: "showActions", label: "Show session actions", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        { key: "notice", label: "Schedule or demo notice", kind: "multiline", required: false },
        { key: "allLabel", label: "All days label", kind: "text", required: false },
        { key: "unscheduledLabel", label: "Missing day label", kind: "text", required: false },
        { key: "emptyLabel", label: "Empty programme message", kind: "text", required: false },
        { key: "items", label: "Sessions", kind: "list", minItems: 0, maxItems: 70, itemFields: [
          { key: "title", label: "Session name", kind: "text", required: true },
          { key: "category", label: "Discipline or category", kind: "text", required: false },
          { key: "level", label: "Level", kind: "text", required: false },
          { key: "description", label: "Description", kind: "multiline", required: false },
          { key: "day", label: "Day or date", kind: "text", required: false },
          { key: "time", label: "Start time", kind: "text", required: false },
          { key: "duration", label: "Duration", kind: "text", required: false },
          { key: "instructor", label: "Instructor", kind: "text", required: false },
          { key: "location", label: "Location", kind: "text", required: false },
          { key: "image", label: "Directory photograph", kind: "media", artDirection: "crop", required: false },
          { key: "linkLabel", label: "Action label", kind: "text", required: false },
          { key: "link", label: "Enquiry or external destination", kind: "link", required: false },
          { key: "recordKey", label: "Shared session reference (optional; same code checks matching facts)", kind: "text", required: false },
        ] },
      ],
    },
    {
      id: "numbered-journey",
      label: "Numbered Journey",
      description: "An editorial sequence with a responsive grid of ordered steps",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        sculptedSurface,
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 4, step: 1, defaultValue: 4 },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showNumbers", label: "Show numbers", kind: "boolean", defaultValue: true },
        { key: "showRule", label: "Show rule above steps", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Steps",
          kind: "list",
          minItems: 1,
          maxItems: 6,
          itemFields: [
            { key: "title", label: "Title", kind: "text", required: true },
            { key: "description", label: "Description", kind: "multiline", required: false },
          ],
        },
      ],
    },
    {
      id: "media-steps",
      label: "Process — Media & Steps",
      description: "Editorial heading with vertical architectural photo, optional circular badge, and icon-led process rows",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        STORY_LAYOUT_OPTION,
        SCROLL_PHOTO_OPTION,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: false },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showBadge", label: "Show callout badge", kind: "boolean", defaultValue: true },
        { key: "showDividers", label: "Show row dividers", kind: "boolean", defaultValue: true },
        {
          key: "mediaPosition",
          label: "Photograph position",
          kind: "select",
          choices: [
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
          ],
          defaultValue: "left",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        { key: "media", label: "Process photograph", kind: "media", artDirection: "crop", required: true },
        { key: "badgeText", label: "Circular badge label", kind: "text", required: false },
        {
          key: "items",
          label: "Process steps",
          kind: "list",
          minItems: 1,
          maxItems: 8,
          itemFields: [
            {
              key: "icon",
              label: "Step icon",
              kind: "icon",
              required: false,
              choices: [
                "message",
                "search",
                "sliders",
                "file-check",
                "handshake",
                "compass",
                "building",
                "check",
              ],
            },
            { key: "title", label: "Title", kind: "text", required: true },
            { key: "description", label: "Description", kind: "multiline", required: false },
          ],
        },
      ],
      migrateData: (data) => {
        const next: SectionDataV3 = { ...data };
        if (!next.media || typeof next.media !== "object") {
          next.media = {
            url: "/v3-assets/prostranstvo/process-architecture.webp",
            alt: "Minimalist architectural facade against steel-blue sky",
            focalPoint: { x: 0.5, y: 0.5 },
          };
        }
        return next;
      },
    },
  ],
};

export const CORE_LOGOS_SCHEMA: SectionComponentMetaV3 = {
  type: "core.logos",
  label: "Partner Logos",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "monochrome-row",
      label: "Logos — Monochrome Row",
      description: "Balanced monochrome row of partner or client marks with responsive mobile horizontal scrolling",
      options: [
        { key: "showHeading", label: "Show heading", kind: "boolean", defaultValue: false },
        { key: "monochrome", label: "Monochrome tone", kind: "boolean", defaultValue: true },
        {
          key: "mobileLayout",
          label: "Mobile layout",
          kind: "select",
          choices: [
            { value: "scroll", label: "Horizontal scroll" },
            { value: "wrap", label: "Wrap rows" },
          ],
          defaultValue: "scroll",
        },
      ],
      fields: [
        { key: "heading", label: "Heading", kind: "text", required: false, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Partner logos",
          kind: "list",
          minItems: 1,
          maxItems: 12,
          itemFields: [
            { key: "name", label: "Partner name", kind: "text", required: true },
            { key: "image", label: "Logo mark / wordmark", kind: "media", required: false },
            { key: "link", label: "Partner link", kind: "link", required: false },
          ],
        },
      ],
    },
    {
      id: "credential-directory",
      label: "Trust — Credentials Directory",
      description: "Editorial trust directory with optional mark, issuer, detail and verification link; no invented ratings or badges.",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "credentialLayout", label: "Credential layout", kind: "select", defaultValue: "directory", choices: [{ value: "directory", label: "Editorial directory" }, { value: "grid", label: "Compact grid" }] },
      ],
      fields: [
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        { key: "items", label: "Credentials", kind: "list", minItems: 1, maxItems: 12, itemFields: [
          { key: "name", label: "Credential name", kind: "text", required: true },
          { key: "issuer", label: "Issuer / organization", kind: "text", required: false },
          { key: "detail", label: "Details / credential ID", kind: "multiline", required: false },
          { key: "image", label: "Credential mark", kind: "media", required: false },
          { key: "linkLabel", label: "Verification link label", kind: "text", required: false },
          { key: "link", label: "Official verification link", kind: "link", required: false },
        ] },
      ],
    },

  ],
};

export const CORE_PRICING_SCHEMA: SectionComponentMetaV3 = {
  type: "core.pricing",
  label: "Pricing",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "curated-packages",
      label: "Curated Packages",
      description: "Editorial pricing panels with a featured package and optional per-package links",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "columns", label: "Columns", kind: "number", min: 2, max: 4, step: 1, defaultValue: 3 },
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showFeatures", label: "Show features", kind: "boolean", defaultValue: true },
        { key: "showBadges", label: "Show badges", kind: "boolean", defaultValue: true },
        {
          key: "highlightPackage",
          label: "Featured package",
          kind: "select",
          choices: [
            { value: "none", label: "None" },
            { value: "first", label: "First" },
            { value: "second", label: "Second" },
            { value: "third", label: "Third" },
            { value: "fourth", label: "Fourth" },
          ],
          defaultValue: "second",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        {
          key: "items",
          label: "Packages",
          kind: "list",
          minItems: 1,
          maxItems: 4,
          itemFields: [
            { key: "title", label: "Package name", kind: "text", required: true },
            { key: "price", label: "Price", kind: "text", required: true },
            { key: "priceSuffix", label: "Price suffix", kind: "text", required: false },
            { key: "description", label: "Description", kind: "multiline", required: false },
            { key: "features", label: "Features (one per line)", kind: "multiline", required: false },
            { key: "badge", label: "Badge", kind: "text", required: false },
            { key: "ctaLabel", label: "Button label", kind: "text", required: false },
            { key: "ctaLink", label: "Button destination", kind: "link", required: false },
          ],
        },
      ],
    },
  ],
};

export const CORE_PROJECT_SCHEMA: SectionComponentMetaV3 = {
  type: "core.project",
  label: "Featured Project",
  tier: "core",
  role: "body",
  variants: [
    {
      id: "editorial-case-study",
      label: "Editorial Case Study",
      description: "Immersive project photography with an editorial narrative and optional details",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        SCROLL_PHOTO_OPTION,
        sculptedSurface,
        { key: "showEyebrow", label: "Show eyebrow", kind: "boolean", defaultValue: true },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showDetails", label: "Show project details", kind: "boolean", defaultValue: true },
        { key: "showCaption", label: "Show caption", kind: "boolean", defaultValue: false },
        { key: "splitLayout", label: "Place image beside text", kind: "boolean", defaultValue: false },
        {
          key: "imageRatio",
          label: "Image ratio",
          kind: "select",
          choices: [
            { value: "landscape", label: "Landscape (4:3)" },
            { value: "wide", label: "Wide (16:9)" },
          ],
          defaultValue: "wide",
        },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        { key: "media", label: "Project photograph", kind: "media", artDirection: "frame", required: true },
        { key: "caption", label: "Photograph caption", kind: "text", required: false },
        {
          key: "details",
          label: "Project details",
          kind: "list",
          minItems: 0,
          maxItems: 6,
          itemFields: [
            { key: "label", label: "Label", kind: "text", required: true },
            { key: "value", label: "Value", kind: "text", required: true, prose: true },
          ],
        },
        { key: "ctaLabel", label: "Button label", kind: "text", required: false },
        { key: "ctaLink", label: "Button destination", kind: "link", required: false },
      ],
      buttons: [
        {
          id: "cta",
          label: "Project action",
          labelKey: "ctaLabel",
          defaults: { style: "link", size: "medium" },
          supports: ["style", "shape", "size", "width", "color", "icon", "link"],
        },
      ],
    },
    editorialRail("filter-rail","Projects — Filterable Photo Rail","projects"),
    {
      id: "glass-feature",
      label: "Project — Layered Glass Feature",
      description: "Architectural backdrop with a photographic inset and translucent product-copy panel.",
      options: [
        { key: "imagePosition", label: "Inset photo position", kind: "select", choices: [{value:"left",label:"Left"},{value:"right",label:"Right"}], defaultValue:"left" },
        { key: "showPrice", label: "Show price", kind: "boolean", defaultValue: true },
      ],
      fields: [
        { key: "heading", label: "Feature heading", kind: "text", required: true, prose: true },
        { key: "eyebrow", label: "Editorial label", kind: "text", required: false },
        { key: "body", label: "Feature copy", kind: "multiline", required: false },
        { key: "background", label: "Room photograph", kind: "media", artDirection: "crop", required: true },
        { key: "media", label: "Inset product photograph", kind: "media", artDirection: "crop", required: true },
        { key: "price", label: "Illustrative price", kind: "text", required: false },
        { key: "specs", label: "Short specification", kind: "text", required: false },
        { key: "recordKey", label: "Product reference (matching product row ID)", kind: "text", required: false },
        { key: "ctaLabel", label: "Feature action", kind: "text", required: false },
      ],
      buttons: [{id:"cta",label:"Feature action",labelKey:"ctaLabel",defaults:{style:"solid",size:"medium"},supports:["style","shape","size","color","icon","link"]}],
    },
    {
      id: "offer-collection",
      label: "Structured Offer — Editorial Collection",
      description: "Image-led accommodation, venue or retreat offers with editable facts, amenities and destinations.",
      options: [
        ...SURFACE_FINISH_OPTIONS,
        { key: "offerLayout", label: "Collection arrangement", kind: "select", defaultValue: "editorial", choices: [
          { value: "editorial", label: "Lead offer and supporting plates" },
          { value: "grid", label: "Balanced gallery" },
        ] },
        { key: "showIntro", label: "Show introduction", kind: "boolean", defaultValue: true },
        { key: "showFacts", label: "Show facts", kind: "boolean", defaultValue: true },
        { key: "showAmenities", label: "Show amenities", kind: "boolean", defaultValue: true },
        { key: "showRates", label: "Show configured rates", kind: "boolean", defaultValue: false },
      ],
      fields: [
        { key: "eyebrow", label: "Eyebrow", kind: "text", required: false },
        { key: "heading", label: "Collection heading", kind: "text", required: true, prose: true },
        { key: "description", label: "Introduction", kind: "multiline", required: false },
        { key: "capacityLabel", label: "Capacity fact label", kind: "text", required: false },
        { key: "configurationLabel", label: "Configuration fact label", kind: "text", required: false },
        { key: "areaLabel", label: "Size fact label", kind: "text", required: false },
        { key: "amenitiesLabel", label: "Amenities label", kind: "text", required: false },
        { key: "items", label: "Offers", kind: "list", minItems: 1, maxItems: 8, itemFields: [
          { key: "image", label: "Main photograph", kind: "media", artDirection: "frame", required: true },
          { key: "alternateImage", label: "Supporting photograph (optional)", kind: "media", artDirection: "frame", required: false },
          { key: "title", label: "Offer name", kind: "text", required: true, prose: true },
          { key: "description", label: "Description", kind: "multiline", required: false },
          { key: "capacity", label: "Capacity / guests", kind: "text", required: false },
          { key: "configuration", label: "Configuration / beds", kind: "text", required: false },
          { key: "area", label: "Size / area (include units)", kind: "text", required: false },
          { key: "amenities", label: "Amenities (one per line)", kind: "multiline", required: false },
          { key: "rate", label: "Optional rate (enable Show configured rates)", kind: "text", required: false },
          { key: "currency", label: "Currency (e.g. EUR)", kind: "text", required: false },
          { key: "rateNote", label: "Rate context (e.g. illustrative, per night)", kind: "text", required: false },
          { key: "linkLabel", label: "Action label", kind: "text", required: false },
          { key: "link", label: "Enquiry, details or owner-configured external destination", kind: "link", required: false },
        ] },
      ],
    },
  ],
};

export const STARTER_V3_COMPONENTS: readonly SectionComponentMetaV3[] = [
  CORE_HEADER_SCHEMA,
  CORE_FOOTER_SCHEMA,
  CORE_HERO_SCHEMA,
  CORE_ABOUT_SCHEMA,
  CORE_LOGOS_SCHEMA,
  CORE_STATS_SCHEMA,
  CORE_FEATURES_SCHEMA,
  CORE_PROCESS_SCHEMA,
  CORE_PRICING_SCHEMA,
  CORE_PROJECT_SCHEMA,
  CORE_SERVICES_SCHEMA,
  CORE_TEAM_SCHEMA,
  CORE_GALLERY_SCHEMA,
  CORE_ARTICLES_SCHEMA,
  CORE_TESTIMONIALS_SCHEMA,
  CORE_CTA_SCHEMA,
  CORE_CONTACT_SCHEMA,
  CORE_FAQ_SCHEMA,
  CORE_LEGAL_SCHEMA,
  INDUSTRY_MENU_SCHEMA,
  INDUSTRY_CLINIC_HOURS_SCHEMA,
  SIGNATURE_ATELIER_SHOWCASE_SCHEMA,
];

export const defaultV3Registry: V3ComponentRegistry = createV3Registry(STARTER_V3_COMPONENTS);
