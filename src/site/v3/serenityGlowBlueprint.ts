// Commercial v3 template blueprint: Serenity Glow Studio (Beauty & Wellness).
// Single-page fashion-editorial beauty & wellness website using core.hero/editorial-directory,
// rose-editorial palette, and fashion-editorial (Bodoni Moda + DM Sans) typography pairing.

import { materializeBlueprint, type MaterializeOptionsV3 } from "./blueprint";
import type { LinkTargetV3, MediaAssetV3, TemplateBlueprintV3, WebsiteDocumentV3 } from "./types";

const anchor = (value: string): LinkTargetV3 => ({ type: "section", value, pageId: "page-home" });
const photo = (file: string, alt: string, x = 0.5, y = 0.5): MediaAssetV3 => ({
  url: `/v3-assets/serenity-glow/${file}.jpg`,
  alt,
  focalPoint: { x, y },
});
const STUDIO_PHONE = "+1 310 555 0192";
const phone: LinkTargetV3 = { type: "phone", value: STUDIO_PHONE };

const nav = [
  { id: "nav-services", label: "Services", target: anchor("sg-services") },
  { id: "nav-about", label: "About", target: anchor("sg-philosophy") },
  { id: "nav-pricing", label: "Pricing", target: anchor("sg-pricing") },
  { id: "nav-contact", label: "Contact", target: anchor("sg-contact") },
];

export const SERENITY_GLOW_BLUEPRINT: TemplateBlueprintV3 = {
  id: "serenity-glow",
  version: 1,
  name: "Serenity Glow Studio",
  description:
    "Fashion-editorial single-page beauty and wellness studio website with tactile portrait photography, interactive service directory, and treatment menu.",
  industryCategory: "Beauty & Wellness",
  defaultBrand: {
    name: "Serenity Glow Studio",
    phone: STUDIO_PHONE,
    email: "hello@serenityglow.example",
    address: "Your studio address\nBeverly Hills, CA 90210",
    hours: "Tue–Sat · 9:30 AM – 6:30 PM\nSun–Mon · Closed",
  },
  design: {
    theme: "light",
    paletteId: "rose-editorial",
    fontPairingId: "fashion-editorial",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "sg-header",
      type: "core.header",
      variant: "minimal",
      options: { sticky: false },
      data: {},
    },
    footer: {
      id: "sg-footer",
      type: "core.footer",
      variant: "monument-wordmark",
      options: { showContact: true, showSocials: false },
      data: {
        summary:
          "Thoughtful hair artistry, restorative skin rituals, nail couture, and luminous occasion makeup in an unhurried sanctuary.",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: nav.map((n) => ({ id: `footer-${n.id}`, label: n.label, target: n.target })),
      },
    },
    navigation: nav,
    mobileActionBar: {
      enabled: true,
      phoneAction: true,
      primaryLabel: "Arrange your visit",
      primaryTarget: anchor("sg-contact"),
    },
  },
  pages: [
    {
      id: "page-home",
      slug: "/",
      title: "Home",
      kind: "home",
      sections: [
        {
          id: "sg-hero",
          type: "core.hero",
          variant: "editorial-directory",
          options: {
            showEyebrow: false,
            mediaPosition: "left",
            showPrimaryAction: false,
          },
          data: {
            heading: "Beauty in Every Detail",
            body: "Step into a World of Elegance & Care",
            primaryCtaLabel: "Explore Services",
            media: {
              ...photo(
                "hero-beauty",
                "Extreme close-up editorial skincare profile portrait with closed eyes, natural freckles, and luminous dewy skin",
                0.5,
                0.45,
              ),
              responsive: { tablet: { focalPoint: { x: 0.5, y: 0.21 } } },
            },
            items: [
              {
                id: "dir-hair",
                title: "Balayage & Haircare Treatments",
                link: anchor("sg-services"),
                emphasis: "normal",
              },
              {
                id: "dir-nails",
                title: "Nail Enhancements & Gel Polish",
                link: anchor("sg-services"),
                emphasis: "normal",
              },
              {
                id: "dir-skin",
                title: "Deep Cleansing & Rejuvenating Facials",
                link: anchor("sg-services"),
                emphasis: "featured",
              },
              {
                id: "dir-makeup",
                title: "Glamorous & Natural Makeup Looks",
                link: anchor("sg-services"),
                emphasis: "normal",
              },
            ],
          },
          buttons: {
            primary: { shape: "square", link: anchor("sg-services") },
          },
        },
        {
          id: "sg-philosophy",
          type: "core.about",
          variant: "manifesto",
          style: { tone: "soft" },
          options: { showEyebrow: true, alignment: "editorial-offset" },
          data: {
            eyebrow: "OUR PHILOSOPHY",
            heading: "Quiet care, tailored to your natural rhythm.",
            body: "At {{name}}, every appointment begins unhurried—pairing calm restorative touch with botanical formulations and refined artistry.",
            secondaryBody:
              "No crowded chairs, no formulaic routines. Only bespoke treatments designed for lasting radiance, barrier health, and effortless confidence.",
          },
        },
        {
          id: "sg-services",
          type: "core.services",
          variant: "visual-portfolio",
          options: {
            layoutStyle: "editorial-grid",
            aspectRatio: "portrait",
            showEyebrow: true,
          },
          data: {
            eyebrow: "THE ATELIER",
            heading: "Crafted disciplines in skin, hair, nails, and complexion.",
            intro:
              "Four dedicated studio pillars bringing together editorial craft, restorative care, and quiet luxury.",
            items: [
              {
                id: "svc-hair",
                title: "Hair Artistry",
                description:
                  "Hand-painted dimensional balayage, glossing toners, and restorative botanical scalp treatments.",
                image: photo(
                  "hair-artistry",
                  "Glossy brunette balayage hair flowing gently against a warm ivory studio backdrop",
                  0.5,
                  0.35,
                ),
                link: anchor("sg-pricing"),
              },
              {
                id: "svc-skin",
                title: "Skin Rituals",
                description:
                  "Deep pore detoxification, lymphatic sculpting massage, and barrier-renewing clinical facials.",
                image: photo(
                  "skin-ritual",
                  "Serene client enjoying a calm holistic facial massage wrapped in warm cream towels",
                  0.5,
                  0.45,
                ),
                link: anchor("sg-pricing"),
              },
              {
                id: "svc-nails",
                title: "Nail Couture",
                description:
                  "Structured sheer builder overlays, cuticle precision work, and understated Japanese gel finishes.",
                image: photo(
                  "nail-couture",
                  "Graceful hands with an understated sheer nude-rose manicure resting on blush linen",
                  0.5,
                  0.5,
                ),
                link: anchor("sg-pricing"),
              },
              {
                id: "svc-makeup",
                title: "Makeup Artistry",
                description:
                  "Luminous skin-first editorial complexion work and bespoke styling for weddings and evenings.",
                image: photo(
                  "makeup-artistry",
                  "Refined beauty portrait featuring radiant natural skin texture and soft rose-petal tones",
                  0.5,
                  0.35,
                ),
                link: anchor("sg-pricing"),
              },
            ],
          },
        },
        {
          id: "sg-pricing",
          type: "core.services",
          variant: "editorial-index",
          style: { tone: "soft" },
          options: { showEyebrow: true, showNumbers: true },
          data: {
            eyebrow: "TREATMENT MENU",
            heading: "Selected rituals & illustrative guides.",
            intro:
              "Illustrative starting guides in USD for {{name}}; confirm exact consultation timing and tailored service quotes prior to your visit.",
            items: [
              {
                id: "price-balayage",
                title: "Sculptural Balayage & Botanical Gloss",
                description:
                  "$240 · 150 min — Custom hand-painted dimension, bond care, and signature blowout finish.",
                link: anchor("sg-contact"),
              },
              {
                id: "price-facial",
                title: "Deep Cleansing & Rejuvenating Facial",
                description:
                  "$165 · 75 min — Ultrasonic pore refinement, buccal sculpting massage, and soothing infusion.",
                link: anchor("sg-contact"),
              },
              {
                id: "price-hydration",
                title: "Luminous Barrier Recovery Ritual",
                description:
                  "$145 · 60 min — Calming cryo-lymphatic therapy and peptide mask for dewy radiance.",
                link: anchor("sg-contact"),
              },
              {
                id: "price-nails",
                title: "Silk Builder Gel Manicure",
                description:
                  "$85 · 60 min — Detailed e-file cuticle refinement, strengthening base, and sheer rose coat.",
                link: anchor("sg-contact"),
              },
              {
                id: "price-makeup",
                title: "Editorial & Occasion Complexion",
                description:
                  "$150 · 75 min — Skin preparation, custom blush harmony, and weightless long-wear finish.",
                link: anchor("sg-contact"),
              },
            ],
          },
        },
        {
          id: "sg-studio",
          type: "core.about",
          variant: "editorial-narrative",
          style: { tone: "contrast" },
          options: { mediaPosition: "left", showEyebrow: true, showCaption: false },
          data: {
            eyebrow: "THE SANCTUARY",
            heading: "Light-filled stillness crafted for renewal.",
            body: "Warm limewash plaster, curved brass mirrors, and filtered morning light turn routine appointments into moments of calm.",
            secondaryBody:
              "Each suite is arranged for unhurried privacy, tactile comfort, and thoughtful one-on-one consultations.",
            media: photo(
              "studio",
              "Contemporary beauty studio interior with arched brass mirrors, dusty-rose seating, and warm travertine counters",
              0.5,
              0.5,
            ),
            ctaLabel: "Arrange your visit",
          },
          buttons: {
            cta: { shape: "square", link: anchor("sg-contact") },
          },
        },
        {
          id: "sg-contact",
          type: "core.contact",
          variant: "studio-directory",
          options: {
            showEyebrow: true,
            showAddress: true,
            showPhone: true,
            showEmail: true,
            showHours: true,
            showPhoto: false,
          },
          data: {
            eyebrow: "APPOINTMENTS",
            heading: "Reserve a quiet hour.",
            body: "Reach the studio desk directly to discuss treatments and availability. Sample business details shown for preview; customize before sharing with clients.",
            ctaLabel: "Call the studio",
          },
          buttons: {
            cta: { shape: "square", link: phone },
          },
        },
        {
          id: "sg-cta",
          type: "core.cta",
          variant: "grand-statement",
          style: { tone: "soft" },
          options: { align: "center", showEyebrow: true },
          data: {
            eyebrow: "BEGIN YOUR RITUAL",
            heading: "Thoughtful beauty, unhurried.",
            body: "Arrange a private consultation tailored to your skin, hair, and personal style.",
            primaryCtaLabel: "Arrange your visit",
          },
          buttons: {
            primary: { shape: "square", color: "brand", link: anchor("sg-contact") },
          },
          buttonGroups: {
            actions: { align: "center" },
          },
        },
      ],
    },
  ],
  pitchBindings: {
    headline: {
      pageId: "page-home",
      sectionId: "sg-hero",
      fieldPath: "heading",
      label: "Hero headline",
    },
    heroBody: {
      pageId: "page-home",
      sectionId: "sg-hero",
      fieldPath: "body",
      label: "Hero subtitle",
    },
    directory1: {
      pageId: "page-home",
      sectionId: "sg-hero",
      fieldPath: "items[0].title",
      label: "Directory link 1",
    },
    directory2: {
      pageId: "page-home",
      sectionId: "sg-hero",
      fieldPath: "items[1].title",
      label: "Directory link 2",
    },
    directory3: {
      pageId: "page-home",
      sectionId: "sg-hero",
      fieldPath: "items[2].title",
      label: "Featured directory link",
    },
    directory4: {
      pageId: "page-home",
      sectionId: "sg-hero",
      fieldPath: "items[3].title",
      label: "Directory link 4",
    },
    philosophyHeading: {
      pageId: "page-home",
      sectionId: "sg-philosophy",
      fieldPath: "heading",
      label: "Philosophy headline",
    },
    philosophyBody: {
      pageId: "page-home",
      sectionId: "sg-philosophy",
      fieldPath: "body",
      label: "Philosophy story",
    },
    ...Object.fromEntries(
      ["Hair Artistry", "Skin Rituals", "Nail Couture", "Makeup Artistry"].map((label, i) => [
        `pillar${i + 1}`,
        {
          pageId: "page-home",
          sectionId: "sg-services",
          fieldPath: `items[${i}].title`,
          label: `${label} pillar`,
        },
      ]),
    ),
    ...Object.fromEntries(
      ["Balayage", "Deep Facial", "Barrier Ritual", "Silk Gel Manicure", "Occasion Makeup"].flatMap(
        (label, i) => [
          [
            `treatment${i + 1}`,
            {
              pageId: "page-home",
              sectionId: "sg-pricing",
              fieldPath: `items[${i}].title`,
              label: `Treatment ${i + 1} title`,
            },
          ],
          [
            `treatment${i + 1}Details`,
            {
              pageId: "page-home",
              sectionId: "sg-pricing",
              fieldPath: `items[${i}].description`,
              label: `${label} pricing & details`,
            },
          ],
        ],
      ),
    ),
    studioHeading: {
      pageId: "page-home",
      sectionId: "sg-studio",
      fieldPath: "heading",
      label: "Studio section headline",
    },
    studioBody: {
      pageId: "page-home",
      sectionId: "sg-studio",
      fieldPath: "body",
      label: "About the studio",
    },
    contactHeading: {
      pageId: "page-home",
      sectionId: "sg-contact",
      fieldPath: "heading",
      label: "Appointments headline",
    },
    ctaLabel: {
      pageId: "page-home",
      sectionId: "sg-cta",
      fieldPath: "primaryCtaLabel",
      label: "Closing invitation CTA",
    },
  },
};

export function createSerenityGlowWebsiteDocument(
  options: MaterializeOptionsV3 = {},
): WebsiteDocumentV3 {
  return materializeBlueprint(SERENITY_GLOW_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_serenity_glow",
    createdAt: options.createdAt ?? "2026-03-01T12:00:00.000Z",
    ...options,
  });
}
