// Migrated v3 template blueprint: Forma (Architecture & Real Estate / Warm Gallery Paper & Vermilion).
// Preserves Forma's quiet gallery editorial identity, all 6 pages (/, /studio, /residences,
// /casa-sol, /journal, /contact), existing photography, interactive Journal category filter,
// 4-column studio offices ledger, and enquiry form preview.

import {
  materializeBlueprint,
  type LinkTargetV3,
  type MaterializeOptionsV3,
  type MediaAssetV3,
  type TemplateBlueprintV3,
  type WebsiteDocumentV3,
} from "../../site/v3";
import { FORMA_IMAGES as IMG } from "./assets";

const pageRef = (value: string): LinkTargetV3 => ({ type: "page", value });
const sectionRef = (value: string, pageId: string): LinkTargetV3 => ({
  type: "section",
  value,
  pageId,
});

const photo = (url: string, alt: string, x = 0.5, y = 0.5): MediaAssetV3 => ({
  url,
  alt,
  focalPoint: { x, y },
});

const FORMA_PHONE = "+1 (415) 555-0150";
const FORMA_EMAIL = "hello@forma.example";

const nav = [
  { id: "nav-studio", label: "STUDIO", target: pageRef("page-studio") },
  { id: "nav-residences", label: "RESIDENCES", target: pageRef("page-residences") },
  { id: "nav-journal", label: "JOURNAL", target: pageRef("page-journal") },
  { id: "nav-contact", label: "CONTACT", target: pageRef("page-contact") },
];

export const FORMA_BLUEPRINT: TemplateBlueprintV3 = {
  id: "forma",
  version: 1,
  name: "Forma",
  description:
    "A quiet, gallery-style site for an architecture studio and its residences, with a journal and an enquiry page.",
  industryCategory: "Architecture & Interior Design",
  defaultBrand: {
    name: "Forma",
    phone: FORMA_PHONE,
    email: FORMA_EMAIL,
    address: "Sample studio · Palma, Spain",
    hours: "Monday to Friday, 9:00 to 18:00",
  },
  design: {
    theme: "light",
    paletteId: "paper-vermilion",
    fontPairingId: "monograph-serif",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "forma-header",
      type: "core.header",
      variant: "navigation",
      options: { sticky: false, showPhone: false },
      data: {
        ctaLabel: "BOOK A VIEWING",
      },
      buttons: {
        cta: {
          style: "solid",
          shape: "square",
          size: "medium",
          link: pageRef("page-contact"),
        },
      },
    },
    footer: {
      id: "forma-footer",
      type: "core.footer",
      variant: "editorial-signature",
      options: { showSocials: false, showRules: true },
      data: {
        summary: "SPACES THAT MAKE A BRIGHTER TOMORROW\nARCHITECTURE / NATURE / PEOPLE",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: [
          { id: "footer-studio", label: "Studio", target: pageRef("page-studio") },
          { id: "footer-residences", label: "Residences", target: pageRef("page-residences") },
          { id: "footer-casa-sol", label: "Casa Sol", target: pageRef("page-casa-sol") },
          { id: "footer-journal", label: "Journal", target: pageRef("page-journal") },
          { id: "footer-contact", label: "Contact", target: pageRef("page-contact") },
        ],
      },
    },
    navigation: nav,
    mobileActionBar: {
      enabled: true,
      phoneAction: true,
      primaryLabel: "Book a Viewing",
      primaryTarget: pageRef("page-contact"),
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
          id: "forma-hero",
          type: "core.hero",
          variant: "split-photo",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "EXCEPTIONAL RESIDENCES FOR A MORE HUMAN TOMORROW.",
            heading: "HOMES SHAPED BY LIGHT.",
            body:
              "Every residence in the {{name}} collection is chosen for its architecture, its Mediterranean setting and the calm movement of daylight.",
            primaryCtaLabel: "BOOK A VIEWING",
            media: photo(
              IMG.house,
              "A bright modern house with a reflecting pool",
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
              link: pageRef("page-contact"),
            },
          },
        },
        {
          id: "forma-figures",
          type: "core.stats",
          variant: "metric-band",
          options: { showEyebrow: false, columns: 2 },
          style: { tone: "soft" },
          data: {
            items: [
              { id: "fig-residences", value: "03", label: "SELECTED EXAMPLES" },
              { id: "fig-awards", value: "02", label: "SAMPLE COUNTRIES" },
            ],
          },
        },
        {
          id: "forma-residences",
          type: "core.services",
          variant: "visual-portfolio",
          options: {
            layoutStyle: "editorial-grid",
            aspectRatio: "landscape",
            showEyebrow: true,
          },
          data: {
            eyebrow: "ILLUSTRATIVE COLLECTION",
            heading: "SELECTED RESIDENCES",
            itemLinkLabel: "EXPLORE",
            items: [
              {
                id: "res-casa-sol",
                image: photo(IMG.casaSol, "Example modern courtyard home with a pool"),
                title: "CASA SOL",
                description: "MALLORCA, SPAIN",
                meta: "SAMPLE €2.4M",
                link: pageRef("page-casa-sol"),
              },
              {
                id: "res-villa-roble",
                image: photo(IMG.villaRoble, "Example contemporary home among trees at dusk"),
                title: "VILLA ROBLE",
                description: "ALGARVE, PORTUGAL",
                meta: "SAMPLE €1.9M",
                link: sectionRef("forma-res-index", "page-residences"),
              },
              {
                id: "res-casa-blanca",
                image: photo(IMG.casaBlanca, "Fictional limestone room with a broad sculpted window"),
                title: "CASA BLANCA",
                description: "COSTA BRAVA, SPAIN",
                meta: "SAMPLE €3.1M",
                link: sectionRef("forma-res-index", "page-residences"),
              },
            ],
          },
        },
        {
          id: "forma-statement",
          type: "core.about",
          variant: "manifesto",
          options: { showEyebrow: false, alignment: "asymmetric" },
          style: { tone: "soft" },
          data: {
            heading:
              "We design homes that open to the light, the land and the people who live in them.",
            body:
              "Every residence in the {{name}} collection is chosen for its architecture, its setting and the way daylight moves through it across the day.",
          },
        },
        {
          id: "forma-cta",
          type: "core.cta",
          variant: "grand-statement",
          options: { showEyebrow: false, align: "center" },
          style: { tone: "contrast" },
          data: {
            heading: "Find the home that finds the light.",
            primaryCtaLabel: "BOOK A VIEWING",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: pageRef("page-contact"),
            },
          },
        },
      ],
    },
    {
      id: "page-studio",
      slug: "/studio",
      title: "Studio",
      kind: "standard",
      sections: [
        {
          id: "forma-studio-hero",
          type: "core.hero",
          variant: "split-photo",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow:
              "AN ARCHITECTURE AND DEVELOPMENT STUDIO SHAPING HOMES AROUND SUN, LAND AND THE PEOPLE WHO LIVE IN THEM.",
            heading: "DESIGN WITH THE LIGHT IN MIND.",
            body:
              "Architecture grounded in topography, natural stone and slow-ageing European timber.",
            primaryCtaLabel: "BOOK A VIEWING",
            media: photo(
              IMG.studio,
              "Illustrative timber-and-stone contemporary home in a planted landscape",
            ),
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: pageRef("page-contact"),
            },
          },
        },
        {
          id: "forma-studio-statement",
          type: "core.about",
          variant: "manifesto",
          options: { showEyebrow: false, alignment: "asymmetric" },
          style: { tone: "soft" },
          data: {
            heading:
              "A home should feel different at nine in the morning than at six in the evening, and better at both.",
            body:
              "We start every project with the site: where the sun rises, where the wind comes from, what the neighbours can see. The plan follows the light, not the other way round.",
            secondaryBody:
              "Materials are chosen to age well. Stone, timber and lime plaster that look better after ten summers than on the day the keys are handed over.",
          },
        },
        {
          id: "forma-studio-principles",
          type: "core.services",
          variant: "cards",
          options: { columns: 3 },
          data: {
            eyebrow: "Guiding Philosophy",
            heading: "Three principles behind every plan",
            items: [
              {
                id: "prin-light",
                title: "Light",
                description:
                  "Orientation, overhangs and openings are drawn before rooms are. Every space gets a time of day it is best at.",
              },
              {
                id: "prin-land",
                title: "Land",
                description:
                  "Houses sit into the slope instead of on top of it. Existing trees, rock and views stay part of the plan.",
              },
              {
                id: "prin-people",
                title: "People",
                description:
                  "We design for how a family actually lives: where coffee happens, where the kids do homework, where guests gather.",
              },
            ],
          },
        },
        {
          id: "forma-studio-full",
          type: "core.cta",
          variant: "cinematic-invitation",
          options: { showEyebrow: false, align: "center" },
          data: {
            heading: "THE SITE COMES FIRST. THE HOUSE COMES SECOND.",
            primaryCtaLabel: "VIEW RESIDENCES",
            media: photo(
              IMG.casaSol,
              "A modern courtyard residence with a pool and green lawn",
            ),
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: pageRef("page-residences"),
            },
          },
        },
        {
          id: "forma-studio-process",
          type: "core.services",
          variant: "cards",
          options: { columns: 4 },
          style: { tone: "soft" },
          data: {
            heading: "How we work",
            items: [
              {
                id: "proc-listen",
                title: "Listen",
                description:
                  "Site visits, long conversations, and a brief written in your words.",
              },
              {
                id: "proc-draw",
                title: "Draw",
                description:
                  "Sketches, models and sun studies until the plan feels inevitable.",
              },
              {
                id: "proc-build",
                title: "Build",
                description:
                  "Local craftspeople, regular site reviews and clear updates throughout.",
              },
              {
                id: "proc-handover",
                title: "Hand over",
                description:
                  "A finished home, a full walkthrough and support after you move in.",
              },
            ],
          },
        },
        {
          id: "forma-studio-team",
          type: "core.team",
          variant: "cards",
          options: {
            showEyebrow: false,
            showPhotos: false,
            showBio: false,
            columns: 3,
          },
          data: {
            heading: "Example studio team",
            items: [
              {
                id: "team-alma",
                name: "Sample architect",
                role: "FOUNDING ARCHITECT",
              },
              {
                id: "team-lukas",
                name: "Sample director",
                role: "DESIGN DIRECTOR",
              },
              {
                id: "team-ines",
                name: "Sample landscape lead",
                role: "LANDSCAPE LEAD",
              },
            ],
          },
        },
        {
          id: "forma-studio-cta",
          type: "core.cta",
          variant: "grand-statement",
          options: { showEyebrow: false, align: "center" },
          style: { tone: "contrast" },
          data: {
            heading: "Let us show you a home built around the light.",
            primaryCtaLabel: "BOOK A VIEWING",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: pageRef("page-contact"),
            },
          },
        },
      ],
    },
    {
      id: "page-residences",
      slug: "/residences",
      title: "Residences",
      kind: "standard",
      sections: [
        {
          id: "forma-res-hero",
          type: "core.hero",
          variant: "centered",
          options: { showEyebrow: true, density: "narrow" },
          data: {
            eyebrow: "COLLECTION",
            heading: "RESIDENCES OF DISTINCTION",
            body:
              "ILLUSTRATIVE RESIDENCES AND ARCHITECTURAL STUDIES. REPLACE WITH YOUR OWN LISTINGS.",
            primaryCtaLabel: "EXPLORE CASA SOL",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: pageRef("page-casa-sol"),
            },
          },
        },
        {
          id: "forma-res-index",
          type: "core.services",
          variant: "editorial-index",
          options: { showEyebrow: false, showNumbers: true },
          style: { tone: "soft" },
          data: {
            heading: "Illustrative residence directory",
            items: [
              {
                id: "idx-casa-sol",
                title: "CASA SOL",
                description: "MALLORCA, SPAIN · Example four suites, 14m infinity pool and olive terrace.",
                link: pageRef("page-casa-sol"),
              },
              {
                id: "idx-villa-roble",
                title: "VILLA ROBLE",
                description: "ALGARVE, PORTUGAL · Dark timber residence nestled beneath coastal pines.",
                link: sectionRef("forma-contact-form", "page-contact"),
              },
              {
                id: "idx-casa-blanca",
                title: "CASA BLANCA",
                description: "COSTA BRAVA, SPAIN · Limestone courtyard lounge framing Mediterranean views.",
                link: sectionRef("forma-contact-form", "page-contact"),
              },
              {
                id: "idx-casa-bosque",
                title: "CASA BOSQUE",
                description: "VALLDEMOSSA, SPAIN · Quiet woodland retreat in stone and European oak.",
                link: sectionRef("forma-contact-form", "page-contact"),
              },
              {
                id: "idx-casa-mar",
                title: "CASA MAR",
                description: "ALICANTE, SPAIN · Illustrative courtyard and pool concept.",
                link: sectionRef("forma-contact-form", "page-contact"),
              },
            ],
          },
        },
        {
          id: "forma-res-feature",
          type: "core.gallery",
          variant: "curated-mosaic",
          options: { showEyebrow: true, showIntro: false, showCaptions: true },
          data: {
            eyebrow: "CASA SOL",
            heading: "MALLORCA, SPAIN",
            items: [
              {
                id: "gal-sol-1",
                image: photo(IMG.casaSol, "Example modern courtyard home with a pool"),
                title: "South Pool Terrace",
                caption: "Illustrative study of a pool court and bright modern living spaces.",
                link: pageRef("page-casa-sol"),
              },
              {
                id: "gal-sol-2",
                image: photo(
                  IMG.interior,
                  "Fictional neutral living room with a curved timber wall",
                ),
                title: "Main Living Salon",
                caption: "Architectural visualization of warm timber and soft neutral furnishings.",
              },
              {
                id: "gal-sol-3",
                image: photo(IMG.villaRoble, "A contemporary home among trees at dusk"),
                title: "Pine Shade Pavilion",
                caption: "Example exterior framed by mature trees.",
              },
              {
                id: "gal-sol-4",
                image: photo(IMG.terrace, "A shaded outdoor terrace facing a pool"),
                title: "Covered Evening Loggia",
                caption: "Illustrative terrace with shaded seating beside the pool.",
              },
            ],
          },
        },
      ],
    },
    {
      id: "page-casa-sol",
      slug: "/casa-sol",
      title: "Casa Sol",
      kind: "standard",
      sections: [
        {
          id: "forma-sol-hero",
          type: "core.hero",
          variant: "centered",
          options: { showEyebrow: true, density: "narrow" },
          data: {
            eyebrow: "MALLORCA, SPAIN · SAMPLE €2.4M",
            heading: "CASA SOL",
            body:
              "Four bedroom suites composed of honed local stone, oak and floor-to-ceiling glass above the Mediterranean.",
            primaryCtaLabel: "BOOK A VIEWING",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: pageRef("page-contact"),
            },
          },
        },
        {
          id: "forma-sol-gallery",
          type: "core.gallery",
          variant: "curated-mosaic",
          options: { showEyebrow: false, showIntro: false, showCaptions: true },
          data: {
            heading: "Architectural Studies",
            items: [
              {
                id: "sol-plate-1",
                image: photo(IMG.house, "Example modern house seen across a reflecting pool"),
                title: "Reflection Pool",
                caption: "Illustrative elevation and reflective water, not a photograph of the listed home.",
              },
              {
                id: "sol-plate-2",
                image: photo(IMG.casaSol, "Example courtyard residence from the lawn"),
                title: "Terrace Approach",
                caption: "Example of open living spaces beside a courtyard lawn.",
              },
              {
                id: "sol-plate-3",
                image: photo(IMG.interior, "Fictional neutral living room with a curved timber wall"),
                title: "Living Gallery",
                caption: "A conceptual living-room study with soft forms and timber.",
              },
              {
                id: "sol-plate-4",
                image: photo(IMG.terrace, "A shaded outdoor terrace facing a pool"),
                title: "Summer Terrace",
                caption: "Example of a shaded outdoor terrace alongside a pool.",
              },
            ],
          },
        },
        {
          id: "forma-sol-story",
          type: "core.about",
          variant: "manifesto",
          options: { showEyebrow: false, alignment: "asymmetric" },
          style: { tone: "soft" },
          data: {
            heading:
              "A house built around the afternoon light, opening onto the terraces, the pool and the Mediterranean beyond.",
            body:
              "In this fictional property example, Casa Sol is composed of honed local stone, oak and floor-to-ceiling glass. Living spaces flow onto shaded terraces and an infinity pool, while four bedroom suites keep privacy and sea views in equal measure. Olive trees planted by the previous owners frame the approach and soften the architecture into its landscape.",
          },
        },
        {
          id: "forma-sol-highlights",
          type: "core.stats",
          variant: "metric-band",
          options: { showEyebrow: true, columns: 3 },
          data: {
            eyebrow: "AT A GLANCE",
            heading: "Illustrative residence highlights",
            items: [
              { id: "hl-pool", value: "14 M", label: "INFINITY POOL" },
              { id: "hl-olive", value: "1,200 M²", label: "OLIVE GROVE" },
              { id: "hl-views", value: "ALL SUITES", label: "SEA VIEWS" },
              { id: "hl-kitchen", value: "COVERED TERRACE", label: "SUMMER KITCHEN" },
              { id: "hl-garage", value: "TWO CARS", label: "PRIVATE GARAGE" },
            ],
          },
        },
        {
          id: "forma-sol-specs",
          type: "core.stats",
          variant: "metric-band",
          options: { showEyebrow: false, columns: 3 },
          style: { tone: "soft" },
          data: {
            heading: "SAMPLE SPECIFICATIONS",
            items: [
              { id: "spec-plot", value: "2,400 M²", label: "PLOT SIZE" },
              { id: "spec-built", value: "320 M²", label: "BUILT AREA" },
              { id: "spec-beds", value: "4 SUITES", label: "BEDROOMS" },
              { id: "spec-baths", value: "5", label: "BATHROOMS" },
              { id: "spec-year", value: "2022", label: "YEAR BUILT" },
              { id: "spec-energy", value: "A", label: "ENERGY RATING" },
            ],
          },
        },
        {
          id: "forma-sol-cta",
          type: "core.cta",
          variant: "grand-statement",
          options: { showEyebrow: false, align: "center" },
          style: { tone: "contrast" },
          data: {
            heading: "SEE CASA SOL IN PERSON",
            body:
              "ILLUSTRATIVE RESIDENCE · ENQUIRE VIA THE CONTACT PAGE",
            primaryCtaLabel: "BOOK A VIEWING",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: pageRef("page-contact"),
            },
          },
        },
        {
          id: "forma-sol-others",
          type: "core.services",
          variant: "visual-portfolio",
          options: {
            layoutStyle: "editorial-grid",
            aspectRatio: "landscape",
            showEyebrow: false,
          },
          data: {
            heading: "OTHER RESIDENCES",
            itemLinkLabel: "EXPLORE",
            items: [
              {
                id: "other-bosque",
                image: photo(
                  IMG.villaRoble,
                  "Example contemporary home among trees at dusk",
                ),
                title: "CASA BOSQUE",
                description: "VALLDEMOSSA, SPAIN",
                meta: "SAMPLE €1.9M",
                link: sectionRef("forma-res-index", "page-residences"),
              },
              {
                id: "other-blanca",
                image: photo(
                  IMG.casaBlanca,
                  "Fictional limestone room with a broad sculpted window",
                ),
                title: "CASA BLANCA",
                description: "COSTA BRAVA, SPAIN",
                meta: "SAMPLE €3.1M",
                link: sectionRef("forma-res-index", "page-residences"),
              },
              {
                id: "other-mar",
                image: photo(IMG.casaMar, "Fictional rounded residence beside a reflective pool"),
                title: "CASA MAR",
                description: "ALICANTE, SPAIN",
                meta: "SAMPLE €2.7M",
                link: sectionRef("forma-res-index", "page-residences"),
              },
            ],
          },
        },
      ],
    },
    {
      id: "page-journal",
      slug: "/journal",
      title: "Journal",
      kind: "standard",
      sections: [
        {
          id: "forma-journal-hero",
          type: "core.hero",
          variant: "centered",
          options: { showEyebrow: true, density: "narrow" },
          data: {
            eyebrow: "EDITORIAL NOTEBOOK",
            heading: "THE JOURNAL",
            body:
              "NOTES ON ARCHITECTURE, LIGHT AND THE PLACES WE CHOOSE TO CALL HOME.",
            primaryCtaLabel: "READ FEATURED ESSAY",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: sectionRef("forma-journal-featured", "page-journal"),
            },
          },
        },
        {
          id: "forma-journal-featured",
          type: "core.hero",
          variant: "split-photo",
          options: { mediaPosition: "right", showEyebrow: true },
          style: { tone: "soft" },
          data: {
            eyebrow: "FEATURED / ARCHITECTURE",
            heading: "Homes shaped by light",
            body:
              "How the angle of the sun decides where a wall ends and a room begins, and why the best houses are drawn around a single hour of the day.",
            primaryCtaLabel: "READ ARTICLE",
            media: photo(
              IMG.house,
              "A bright modern house with a reflecting pool",
            ),
          },
          buttons: {
            primary: {
              style: "outline",
              shape: "square",
              size: "medium",
              color: "brand",
              link: sectionRef("forma-journal-articles", "page-journal"),
            },
          },
        },
        {
          id: "forma-journal-articles",
          type: "core.articles",
          variant: "editorial-grid",
          options: {
            showEyebrow: false,
            showIntro: false,
            showFilter: true,
            columns: 3,
          },
          data: {
            heading: "Recent Dispatches",
            items: [
              {
                id: "art-stone",
                image: photo(
                  IMG.interior,
                  "Fictional neutral living room with a curved timber wall",
                ),
                category: "MATERIALS",
                title: "Why stone still outlasts every trend",
                date: "12 MARCH",
              },
              {
                id: "art-olive",
                image: photo(IMG.villaRoble, "A contemporary home among trees at dusk"),
                category: "PLACES",
                title: "Living among the olive groves",
                date: "28 FEBRUARY",
              },
              {
                id: "art-mornings",
                image: photo(IMG.casaSol, "Example courtyard home with a pool"),
                category: "LIVING",
                title: "The case for slower mornings",
                date: "14 FEBRUARY",
              },
              {
                id: "art-tree",
                image: photo(IMG.studio, "Illustrative contemporary timber-and-stone residence"),
                category: "ARCHITECTURE",
                title: "Building around the tree, not through it",
                date: "30 JANUARY",
              },
              {
                id: "art-geometry",
                image: photo(IMG.casaBlanca, "Fictional limestone room with a broad sculpted window"),
                category: "ARCHITECTURE",
                title: "The quiet geometry of white walls",
                date: "16 JANUARY",
              },
              {
                id: "art-terrace",
                image: photo(IMG.casaMar, "Fictional rounded residence beside a reflective pool"),
                category: "PLACES",
                title: "A terrace built for long afternoons",
                date: "2 JANUARY",
              },
            ],
          },
        },
        {
          id: "forma-journal-newsletter",
          type: "core.cta",
          variant: "grand-statement",
          options: { showEyebrow: false, align: "center" },
          style: { tone: "soft" },
          data: {
            heading: "Notes from {{name}}",
            body:
              "One considered letter, a few times a year. Write to {{email}} or request a private viewing calendar.",
            primaryCtaLabel: "BOOK A VIEWING",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: pageRef("page-contact"),
            },
          },
        },
      ],
    },
    {
      id: "page-contact",
      slug: "/contact",
      title: "Contact",
      kind: "standard",
      sections: [
        {
          id: "forma-contact-hero",
          type: "core.hero",
          variant: "split-photo",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "PRIVATE APPOINTMENTS",
            heading: "BOOK A VIEWING.",
            body:
              "TELL US WHICH ILLUSTRATIVE RESIDENCE CAUGHT YOUR EYE. THIS PREVIEW DOES NOT ARRANGE VIEWINGS.",
            primaryCtaLabel: "COMPLETE ENQUIRY",
            media: photo(
              IMG.studio,
              "Illustrative timber-and-stone contemporary home in a planted landscape",
            ),
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              link: sectionRef("forma-contact-form", "page-contact"),
            },
          },
        },
        {
          id: "forma-contact-form",
          type: "core.contact",
          variant: "editorial-enquiry",
          options: {
            showEyebrow: false,
            showBrandDetails: true,
            showPhoneField: true,
            requirePhone: false,
            showSubjectField: true,
          },
          style: { tone: "soft" },
          data: {
            heading: "Your enquiry",
            body:
              "Describe the residence and preferred dates. This template demonstrates a non-sending enquiry; no real viewings are scheduled.",
            nameLabel: "Full name",
            emailLabel: "Email",
            phoneLabel: "Phone",
            subjectLabel: "Residence of interest",
            messageLabel: "Message & preferred dates",
            submitLabel: "SEND ENQUIRY",
            demoNotice:
              "DESIGN PREVIEW. THIS FORM IS NOT CONNECTED TO A BACKEND.",
          },
        },
        {
          id: "forma-contact-offices",
          type: "core.contact",
          variant: "multi-office",
          options: { showEyebrow: false, columns: 4 },
          data: {
            items: [
              {
                id: "office-mallorca",
                title: "MALLORCA STUDIO",
                line1: "Sample studio · Palma, Spain",
                line2: "+1 (415) 555-0150",
                line3: "mallorca@example.com",
              },
              {
                id: "office-lisbon",
                title: "LISBON STUDIO",
                line1: "Sample studio · Lisbon, Portugal",
                line2: "+1 (415) 555-0151",
                line3: "lisbon@example.com",
              },
              {
                id: "office-london",
                title: "LONDON STUDIO",
                line1: "Sample studio · London, UK",
                line2: "+1 (415) 555-0152",
                line3: "london@example.com",
              },
              {
                id: "office-hours",
                title: "OPENING HOURS",
                line1: "Monday to Friday, 9:00 to 18:00",
                line2: "Saturday by appointment",
              },
            ],
          },
        },
        {
          id: "forma-contact-faq",
          type: "core.faq",
          variant: "accordion",
          style: { tone: "soft" },
          data: {
            heading: "Good to know",
            items: [
              {
                id: "faq-viewing",
                question: "How does a viewing work?",
                answer:
                  "We host private visits by appointment, usually lasting about an hour, with a walk through the home and its surroundings.",
              },
              {
                id: "faq-non-resident",
                question: "Can I buy as a non-resident?",
                answer:
                  "In most of our regions, yes. Rules differ by country, so we introduce you to a local legal adviser early on.",
              },
              {
                id: "faq-financing",
                question: "Do you help with financing?",
                answer:
                  "We can connect you with trusted lenders and advisers. We do not provide financial advice ourselves.",
              },
              {
                id: "faq-customs",
                question: "What local customs should I expect?",
                answer:
                  "Purchase timelines, deposits and notary practices vary by region. Your adviser will walk you through each step.",
              },
            ],
          },
        },
      ],
    },
  ],
  pitchBindings: {
    eyebrow: {
      pageId: "page-home",
      sectionId: "forma-hero",
      fieldPath: "eyebrow",
      label: "Hero eyebrow",
    },
    headline: {
      pageId: "page-home",
      sectionId: "forma-hero",
      fieldPath: "heading",
      label: "Hero headline",
    },
    heroDescription: {
      pageId: "page-home",
      sectionId: "forma-hero",
      fieldPath: "body",
      label: "Hero description",
    },
    service1: {
      pageId: "page-home",
      sectionId: "forma-residences",
      fieldPath: "items[0].title",
      label: "Residence 1",
    },
    service2: {
      pageId: "page-home",
      sectionId: "forma-residences",
      fieldPath: "items[1].title",
      label: "Residence 2",
    },
    service3: {
      pageId: "page-home",
      sectionId: "forma-residences",
      fieldPath: "items[2].title",
      label: "Residence 3",
    },
    statementHeading: {
      pageId: "page-home",
      sectionId: "forma-statement",
      fieldPath: "heading",
      label: "Statement headline",
    },
    ctaHeading: {
      pageId: "page-home",
      sectionId: "forma-cta",
      fieldPath: "heading",
      label: "CTA heading",
    },
  },
};

export function createFormaWebsiteDocument(
  options: MaterializeOptionsV3 = {},
): WebsiteDocumentV3 {
  return materializeBlueprint(FORMA_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_forma",
    createdAt: options.createdAt ?? "2026-03-01T12:00:00.000Z",
    ...options,
  });
}
