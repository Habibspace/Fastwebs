// Migrated v3 template blueprint: Marigold & Oak (Restaurant / Warm Wood-Fired Editorial).
// Preserves Marigold & Oak's restaurant identity, all 12 categorized menu dishes with pricing,
// photography, kitchen team, guest notes, reservations CTA, and opening hours / directions.

import {
  materializeBlueprint,
  type LinkTargetV3,
  type MaterializeOptionsV3,
  type MediaAssetV3,
  type TemplateBlueprintV3,
  type WebsiteDocumentV3,
} from "../../site/v3";

const anchor = (value: string): LinkTargetV3 => ({ type: "section", value, pageId: "page-home" });
const RESTAURANT_PHONE = "+1 (555) 014-7720";
const phoneTarget: LinkTargetV3 = { type: "phone", value: RESTAURANT_PHONE };

const photo = (url: string, alt: string, x = 0.5, y = 0.5): MediaAssetV3 => ({
  url,
  alt,
  focalPoint: { x, y },
});

const nav = [
  { id: "nav-menu", label: "Menu", target: anchor("mo-menu") },
  { id: "nav-story", label: "Our story", target: anchor("mo-story") },
  { id: "nav-gallery", label: "Gallery", target: anchor("mo-gallery") },
  { id: "nav-visit", label: "Visit", target: anchor("mo-visit") },
];

export const MARIGOLD_OAK_BLUEPRINT: TemplateBlueprintV3 = {
  id: "restaurant",
  version: 1,
  name: "Marigold & Oak",
  description:
    "A warm, wood-fired restaurant site with a full menu, a photo gallery, reservations and visit details.",
  industryCategory: "Restaurant",
  defaultBrand: {
    name: "Marigold & Oak",
    phone: RESTAURANT_PHONE,
    email: "hello@marigoldoak.example",
    address: "12 Example Lane, Riverside",
    hours: "Dinner · Tue–Thu 17:30–22:00, Fri–Sat 17:00–23:00\nBrunch · Sun 11:00–15:00",
  },
  design: {
    theme: "light",
    paletteId: "ember-hearth",
    fontPairingId: "atelier-sans",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "mo-header",
      type: "core.header",
      variant: "navigation",
      options: { sticky: true, showPhone: false },
      data: {
        ctaLabel: "Reserve a table",
      },
      buttons: {
        cta: {
          style: "solid",
          shape: "square",
          size: "medium",
          link: anchor("mo-reserve"),
        },
      },
    },
    footer: {
      id: "mo-footer",
      type: "core.footer",
      variant: "multi-column",
      options: { showSocials: false, columns: 3 },
      data: {
        summary: "Wood-fired cooking in a small room with long tables. Dinner most nights, brunch on Sundays.",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: [
          { id: "footer-menu", label: "Menu", target: anchor("mo-menu") },
          { id: "footer-reserve", label: "Reservations", target: anchor("mo-reserve") },
          { id: "footer-story", label: "Our story", target: anchor("mo-story") },
          { id: "footer-gallery", label: "Gallery", target: anchor("mo-gallery") },
          { id: "footer-visit", label: "Visit & hours", target: anchor("mo-visit") },
        ],
      },
    },
    navigation: nav,
    mobileActionBar: {
      enabled: true,
      phoneAction: true,
      primaryLabel: "Reserve a table",
      primaryTarget: anchor("mo-reserve"),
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
          id: "mo-hero",
          type: "core.hero",
          variant: "immersive",
          options: { showEyebrow: true, contentAlign: "bottom-left" },
          data: {
            eyebrow: "Wood-fired · Seasonal · Riverside",
            heading: "Cooked over oak, shared at long tables",
            body:
              "A neighbourhood kitchen cooking everything over open oak fire. The menu changes with the farms, the room is candlelit, and there is always room for one more.",
            primaryCtaLabel: "View the menu",
            secondaryCtaLabel: "Reserve a table",
            media: photo(
              "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1800&q=80",
              "Wood-fired vegetables and grilled meat on a dark wooden table",
              0.5,
              0.5,
            ),
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: anchor("mo-menu"),
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: anchor("mo-reserve"),
            },
          },
          buttonGroups: {
            actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
          },
        },
        {
          id: "mo-story",
          type: "core.about",
          variant: "split-details",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "Our story",
            heading: "A small kitchen with a long memory",
            items: [
              {
                id: "story-oak",
                title: "Cooked over oak",
                description:
                  "Every dish touches the wood fire at least once, from the bread to the last ember-roasted pear.",
              },
              {
                id: "story-farms",
                title: "Grown close by",
                description:
                  "Most vegetables come from three farms within an hour, and the menu changes with what they bring in.",
              },
              {
                id: "story-weekly",
                title: "A short menu, reworked weekly",
                description:
                  "We cook a small menu and change it often, so regulars rarely order the same thing twice.",
              },
            ],
            media: photo(
              "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
              "Warm dining room with long wooden tables and hanging lights",
              0.5,
              0.5,
            ),
          },
        },
        {
          id: "mo-menu",
          type: "industry.menu",
          variant: "categories",
          options: { showEyebrow: true, showIntro: true, columns: 3 },
          style: { tone: "soft" },
          data: {
            eyebrow: "The menu",
            heading: "Small plates, big fire",
            intro:
              "Sharing is the default, and dishes arrive as they are ready. Tell us about allergies when you book.",
            items: [
              {
                id: "cat1-item1",
                category: "Small plates",
                name: "Charred leeks",
                description: "Hazelnut romesco, aged sherry vinegar",
                price: "$9",
              },
              {
                id: "cat1-item2",
                category: "Small plates",
                name: "Oak-roasted beets",
                description: "Whipped goat curd, citrus, dill",
                price: "$10",
              },
              {
                id: "cat1-item3",
                category: "Small plates",
                name: "Smoked trout toast",
                description: "Crème fraîche, pickled shallot",
                price: "$12",
              },
              {
                id: "cat1-item4",
                category: "Small plates",
                name: "Fire-blistered bread",
                description: "Cultured butter, sea salt, rosemary",
                price: "$6",
              },
              {
                id: "cat2-item1",
                category: "From the oak",
                name: "Hispi cabbage",
                description: "Smoked butter, toasted seeds",
                price: "$16",
              },
              {
                id: "cat2-item2",
                category: "From the oak",
                name: "Lamb shoulder",
                description: "Mint, yoghurt, charred onion",
                price: "$32",
              },
              {
                id: "cat2-item3",
                category: "From the oak",
                name: "Whole roast chicken",
                description: "Herb salsa, grilled lemon, flatbread",
                price: "$28",
              },
              {
                id: "cat2-item4",
                category: "From the oak",
                name: "Dry-aged ribeye",
                description: "Bone marrow, salsa verde, for two",
                price: "$68",
              },
              {
                id: "cat3-item1",
                category: "Sweet",
                name: "Honey cake",
                description: "Brown butter, crème fraîche",
                price: "$9",
              },
              {
                id: "cat3-item2",
                category: "Sweet",
                name: "Ember-roasted pear",
                description: "Oat crumble, vanilla cream",
                price: "$8",
              },
              {
                id: "cat3-item3",
                category: "Sweet",
                name: "Dark chocolate",
                description: "Sea salt, olive oil, hazelnut",
                price: "$9",
              },
              {
                id: "cat3-item4",
                category: "Sweet",
                name: "Affogato",
                description: "Espresso over vanilla gelato",
                price: "$6",
              },
            ],
          },
        },
        {
          id: "mo-services",
          type: "core.services",
          variant: "cards",
          options: { columns: 3 },
          data: {
            eyebrow: "House specialties",
            heading: "Signature dishes",
            items: [
              {
                id: "sig-lamb",
                title: "Wood-fired lamb",
                description: "Shoulder cooked for six hours over oak, served with mint and yoghurt.",
                link: anchor("mo-menu"),
              },
              {
                id: "sig-veg",
                title: "Garden vegetables",
                description: "Whatever came in that morning, blistered over the fire and finished with herbs.",
                link: anchor("mo-menu"),
              },
              {
                id: "sig-wine",
                title: "Wine by the glass",
                description: "Twelve bottles chosen by the team, with a card that changes with the menu.",
                link: anchor("mo-menu"),
              },
            ],
          },
        },
        {
          id: "mo-gallery",
          type: "core.gallery",
          variant: "curated-mosaic",
          options: { showEyebrow: true, showIntro: false, showCaptions: true },
          data: {
            eyebrow: "Gallery",
            heading: "From the pass and the dining room",
            items: [
              {
                id: "gal-1",
                image: photo(
                  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1400&q=80",
                  "A bowl of charred vegetables with fresh herbs",
                ),
                title: "Market vegetables from the pass",
                caption: "Early harvests blistered directly over white oak embers.",
              },
              {
                id: "gal-2",
                image: photo(
                  "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=1000&q=80",
                  "Steak and fries on a white plate",
                ),
                title: "Dry-aged cuts to share",
                caption: "Carved tableside with salsa verde and charred shallots.",
              },
              {
                id: "gal-3",
                image: photo(
                  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80",
                  "Dining room with pendant lights and wooden chairs",
                ),
                title: "The main dining room",
                caption: "Long oak tables set warmly ahead of evening service.",
              },
              {
                id: "gal-4",
                image: photo(
                  "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1400&q=80",
                  "Terrace tables overlooking the water",
                ),
                title: "Riverside terrace",
                caption: "Open for late afternoon aperitifs and Sunday brunch.",
              },
            ],
          },
        },
        {
          id: "mo-team",
          type: "core.team",
          variant: "cards",
          options: { showEyebrow: true, showBio: true, columns: 3, aspectRatio: "landscape" },
          data: {
            eyebrow: "The people",
            heading: "Meet the kitchen",
            items: [
              {
                id: "team-reyes",
                image: photo(
                  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
                  "Tomas Reyes, Head chef",
                  0.5,
                  0.2,
                ),
                name: "Tomas Reyes",
                role: "Head chef",
                bio: "Ten years on wood fires in Lisbon and Chicago. Writes the menu by hand every week.",
              },
              {
                id: "team-okafor",
                image: photo(
                  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80",
                  "Ada Okafor, Pastry chef",
                  0.5,
                  0.2,
                ),
                name: "Ada Okafor",
                role: "Pastry chef",
                bio: "Trained in London. The honey cake is hers, and it stays on the menu.",
              },
              {
                id: "team-lowry",
                image: photo(
                  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
                  "Ben Lowry, Front of house and wine",
                  0.5,
                  0.2,
                ),
                name: "Ben Lowry",
                role: "Front of house and wine",
                bio: "Pours, pairs and remembers your birthday. Ask him which bottle goes with the lamb.",
              },
            ],
          },
        },
        {
          id: "mo-testimonials",
          type: "core.testimonials",
          variant: "editorial-voices",
          options: { showEyebrow: true, showPortrait: false, columns: 3 },
          data: {
            eyebrow: "Guest notes",
            heading: "Regulars, in their own words",
            items: [
              {
                id: "guest-maya",
                quote: "The lamb alone is worth the trip. The team remembered our table from last year.",
                author: "Maya P.",
                role: "Regular since 2021",
              },
              {
                id: "guest-daniel",
                quote: "Loud, warm, and the honey cake ruined every other dessert for me.",
                author: "Daniel K.",
                role: "Came for a birthday",
              },
              {
                id: "guest-lena",
                quote: "Booked for a Tuesday and got the best table in the room. Honest, simple food.",
                author: "Lena S.",
                role: "Visited with family",
              },
            ],
          },
        },
        {
          id: "mo-reserve",
          type: "core.cta",
          variant: "grand-statement",
          options: { showEyebrow: false, align: "center" },
          data: {
            heading: "Book a table for the weekend",
            body:
              "Tables for two to six. We hold them for fifteen minutes past the booking time, and keep a few seats free for walk-ins at the bar.",
            primaryCtaLabel: "Reserve a table",
            secondaryCtaLabel: "Call the restaurant",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              link: { type: "url", value: "https://reservations.example/marigold-oak" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: phoneTarget,
            },
          },
          buttonGroups: {
            actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "center" },
          },
        },
        {
          id: "mo-visit",
          type: "core.contact",
          variant: "studio-directory",
          options: {
            showEyebrow: true,
            showAddress: true,
            showPhone: true,
            showEmail: true,
            showHours: true,
            showPhoto: true,
          },
          data: {
            eyebrow: "Visit us",
            heading: "Find the oak door on Example Lane",
            body: "Walk-ins are always welcome at the kitchen bar. Call ahead for groups of six or more.",
            ctaLabel: "Call the restaurant",
            directionsLabel: "Get directions",
            directionsLink: { type: "url", value: "https://maps.example/?q=12+Example+Lane+Riverside" },
            media: photo(
              "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
              "Wine glasses and plated dishes on a dinner table",
              0.5,
              0.5,
            ),
          },
          buttons: {
            cta: {
              style: "solid",
              shape: "square",
              size: "medium",
              icon: { name: "phone", position: "left" },
              link: phoneTarget,
            },
          },
        },
      ],
    },
  ],
  pitchBindings: {
    eyebrow: {
      pageId: "page-home",
      sectionId: "mo-hero",
      fieldPath: "eyebrow",
      label: "Hero eyebrow",
    },
    headline: {
      pageId: "page-home",
      sectionId: "mo-hero",
      fieldPath: "heading",
      label: "Hero headline",
    },
    heroDescription: {
      pageId: "page-home",
      sectionId: "mo-hero",
      fieldPath: "body",
      label: "Hero description",
    },
    service1: {
      pageId: "page-home",
      sectionId: "mo-services",
      fieldPath: "items[0].title",
      label: "Signature dish 1",
    },
    service2: {
      pageId: "page-home",
      sectionId: "mo-services",
      fieldPath: "items[1].title",
      label: "Signature dish 2",
    },
    service3: {
      pageId: "page-home",
      sectionId: "mo-services",
      fieldPath: "items[2].title",
      label: "Signature dish 3",
    },
    menuHeading: {
      pageId: "page-home",
      sectionId: "mo-menu",
      fieldPath: "heading",
      label: "Menu heading",
    },
    reserveHeading: {
      pageId: "page-home",
      sectionId: "mo-reserve",
      fieldPath: "heading",
      label: "Reservations heading",
    },
    visitHeading: {
      pageId: "page-home",
      sectionId: "mo-visit",
      fieldPath: "heading",
      label: "Visit heading",
    },
  },
};

export function createRestaurantWebsiteDocument(
  options: MaterializeOptionsV3 = {},
): WebsiteDocumentV3 {
  return materializeBlueprint(MARIGOLD_OAK_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_marigold_oak",
    createdAt: options.createdAt ?? "2026-03-01T12:00:00.000Z",
    ...options,
  });
}
