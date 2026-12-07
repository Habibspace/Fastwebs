// Commercial v3 template blueprint: Crown & Blade (Barbershop & Grooming).
// Single-page barbershop website using existing v3 schemas, alabaster-bronze (light) palette,
// and swiss-grotesk typography pairing.

import { materializeBlueprint, type MaterializeOptionsV3 } from "./blueprint";
import type { LinkTargetV3, MediaAssetV3, TemplateBlueprintV3, WebsiteDocumentV3 } from "./types";

const anchor = (value: string): LinkTargetV3 => ({ type: "section", value, pageId: "page-home" });
const photo = (file: string, alt: string, x = 0.5, y = 0.5): MediaAssetV3 => ({
  url: `/v3-assets/crown-blade/${file}.jpg`,
  alt,
  focalPoint: { x, y },
});
const phone: LinkTargetV3 = { type: "phone", value: "+1 212 555 0142" };
const nav = [
  { id: "nav-services", label: "Services", target: anchor("cb-services") },
  { id: "nav-about", label: "Our craft", target: anchor("cb-about") },
  { id: "nav-gallery", label: "The cuts", target: anchor("cb-gallery") },
  { id: "nav-visit", label: "Visit", target: anchor("cb-contact") },
];

export const CROWN_BLADE_BLUEPRINT: TemplateBlueprintV3 = {
  id: "crown-blade",
  version: 1,
  name: "Crown & Blade",
  description:
    "A bold, single-page barbershop website with editorial typography, cinematic photography and a clear service menu.",
  industryCategory: "Barbershop & Grooming",
  defaultBrand: {
    name: "Crown & Blade",
    phone: "+1 212 555 0142",
    email: "hello@crownblade.example",
    address: "Your shop address\nNew York, NY",
    hours: "Tue–Fri · 10am–7pm\nSat · 9am–5pm\nSun–Mon · Closed",
  },
  design: { theme: "light", paletteId: "alabaster-bronze", fontPairingId: "swiss-grotesk" },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "cb-header",
      type: "core.header",
      variant: "inset-frame",
      options: { sticky: true, showDividers: true },
      data: { ctaLabel: "Book a chair", ctaLink: anchor("cb-contact") },
      buttons: { cta: { shape: "square", color: "accent", link: anchor("cb-contact") } },
    },
    footer: {
      id: "cb-footer",
      type: "core.footer",
      variant: "monument-wordmark",
      options: { showContact: true, showSocials: true },
      data: {
        summary: "Considered cuts. Clean fades. Good company.",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: nav.map((n) => ({ id: `footer-${n.id}`, label: n.label, target: n.target })),
      },
    },
    navigation: nav,
    mobileActionBar: {
      enabled: true,
      phoneAction: false,
      primaryLabel: "Book a chair",
      primaryTarget: anchor("cb-contact"),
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
          id: "cb-hero",
          type: "core.hero",
          variant: "typographic-monument",
          options: { headerLayout: "split", showEyebrow: true },
          data: {
            eyebrow: "THE MODERN BARBERSHOP",
            heading: "Look sharp. Live bold.",
            body: "Precision cuts, clean fades and timeless grooming. A chair worth coming back to.",
            primaryCtaLabel: "Book your chair",
            secondaryCtaLabel: "Explore services",
            media: photo("hero", "Warm walnut barbershop with black leather chairs and brass mirrors"),
          },
          buttons: {
            primary: {
              shape: "square",
              color: "accent",
              icon: { name: "arrow-right", position: "right" },
              link: anchor("cb-contact"),
            },
            secondary: { shape: "square", link: anchor("cb-services") },
          },
        },
        {
          id: "cb-services",
          type: "core.services",
          variant: "editorial-index",
          style: { tone: "soft" },
          options: { showEyebrow: true, showNumbers: true },
          data: {
            eyebrow: "01 / THE MENU",
            heading: "Good hair. No guesswork.",
            intro: "A considered menu of cuts and grooming rituals. Illustrative prices in USD; confirm with your barber.",
            items: [
              {
                id: "cut",
                title: "Signature haircut",
                description: "$35 · 40 min — Consultation, tailored cut and finished styling.",
              },
              {
                id: "fade",
                title: "Skin fade",
                description: "$40 · 45 min — Seamless transitions and a clean, precise finish.",
              },
              {
                id: "beard",
                title: "Beard sculpt",
                description: "$20 · 25 min — Shape, line-up and conditioning.",
              },
              {
                id: "shave",
                title: "Hot towel shave",
                description: "$30 · 30 min — Traditional razor shave with warm towels.",
              },
              {
                id: "ritual",
                title: "The full ritual",
                description: "$60 · 70 min — Signature haircut, beard sculpt and finishing care.",
              },
            ],
          },
        },
        {
          id: "cb-about",
          type: "core.about",
          variant: "editorial-narrative",
          options: { mediaPosition: "left", showCaption: false },
          data: {
            eyebrow: "02 / OUR CRAFT",
            heading: "More than a haircut.",
            body: "The best cut starts with a conversation. At {{name}}, we take the time to understand your hair, your style and how you wear it every day.",
            secondaryBody:
              "Classic technique meets a modern eye. No rush, no unnecessary fuss. Just thoughtful grooming and attention to the details.",
            media: photo("barber", "Barber concentrating on a precision scissor cut", 0.5, 0.35),
            ctaLabel: "Find your next cut",
          },
          buttons: { cta: { shape: "square", link: anchor("cb-services") } },
        },
        {
          id: "cb-gallery",
          type: "core.gallery",
          variant: "curated-mosaic",
          style: { tone: "muted" },
          options: { showEyebrow: true, showIntro: false, showCaptions: true },
          data: {
            eyebrow: "03 / THE LOOKBOOK",
            heading: "The details make the difference.",
            items: [
              {
                id: "gallery-fade",
                title: "The clean fade",
                image: photo("fade", "Side profile of a precise modern skin fade"),
              },
              {
                id: "gallery-classic",
                title: "The classic",
                image: photo("classic", "Textured classic swept-back haircut"),
              },
              {
                id: "gallery-beard",
                title: "The finishing touch",
                image: photo("beard", "Close-up of a neatly shaped beard and grooming detail"),
              },
            ],
          },
        },
        {
          id: "cb-faq",
          type: "core.faq",
          variant: "accordion",
          data: {
            heading: "Before you take a seat.",
            items: [
              {
                id: "faq-book",
                question: "How do I book?",
                answer: "Contact the shop directly to ask about appointments and available times.",
              },
              {
                id: "faq-style",
                question: "Not sure which cut to choose?",
                answer: "Bring a reference photo or talk through your preferences with your barber.",
              },
              {
                id: "faq-time",
                question: "How long should I allow?",
                answer: "The service menu includes indicative durations. Confirm timing when booking.",
              },
            ],
          },
        },
        {
          id: "cb-contact",
          type: "core.contact",
          variant: "studio-directory",
          style: { tone: "soft" },
          options: {
            showPhoto: true,
            showAddress: true,
            showHours: true,
            showPhone: true,
            showEmail: true,
          },
          data: {
            eyebrow: "04 / FIND US",
            heading: "Your chair awaits.",
            body: "Get in touch to arrange your next visit. This is a demonstration business; replace contact details before sharing with customers.",
            media: photo("shop", "Welcoming barbershop reception with warm lighting and walnut counter"),
            ctaLabel: "Call the shop",
          },
          buttons: { cta: { shape: "square", link: phone } },
        },
        {
          id: "cb-cta",
          type: "core.cta",
          variant: "grand-statement",
          style: { tone: "contrast" },
          options: { align: "center", showEyebrow: true },
          data: {
            eyebrow: "MAKE TIME FOR YOURSELF",
            heading: "A better cut starts here.",
            body: "Find your style. Make it yours.",
            primaryCtaLabel: "Plan your visit",
          },
          buttons: { primary: { shape: "square", color: "brand", link: anchor("cb-contact") } },
          buttonGroups: { actions: { align: "center" } },
        },
      ],
    },
  ],
  pitchBindings: {
    headline: { pageId: "page-home", sectionId: "cb-hero", fieldPath: "heading", label: "Hero headline" },
    heroBody: { pageId: "page-home", sectionId: "cb-hero", fieldPath: "body", label: "Hero description" },
    heroCta: { pageId: "page-home", sectionId: "cb-hero", fieldPath: "primaryCtaLabel", label: "Hero button" },
    ...Object.fromEntries(
      ["Signature haircut", "Skin fade", "Beard sculpt", "Hot towel shave", "Full ritual"].flatMap((label, i) => [
        [
          `service${i + 1}`,
          {
            pageId: "page-home",
            sectionId: "cb-services",
            fieldPath: `items[${i}].title`,
            label: `Service ${i + 1} name`,
          },
        ],
        [
          `service${i + 1}Details`,
          {
            pageId: "page-home",
            sectionId: "cb-services",
            fieldPath: `items[${i}].description`,
            label: `${label} price and details`,
          },
        ],
      ]),
    ),
    about: { pageId: "page-home", sectionId: "cb-about", fieldPath: "body", label: "About the shop" },
  },
};

export function createCrownBladeWebsiteDocument(options: MaterializeOptionsV3 = {}): WebsiteDocumentV3 {
  return materializeBlueprint(CROWN_BLADE_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_crown_blade",
    createdAt: options.createdAt ?? "2026-02-01T12:00:00.000Z",
    ...options,
  });
}
