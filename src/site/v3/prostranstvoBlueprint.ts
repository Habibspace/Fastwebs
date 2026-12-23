// Commercial Real Estate V3 template blueprint: Prostranstvo.
// Architectural minimalism: crisp white canvas, deep charcoal ink, soft neutral surfaces,
// restrained steel-blue accents, Manrope typography, and strictly reusable core V3 variants.

import { materializeBlueprint, type MaterializeOptionsV3 } from "./blueprint";
import type { TemplateBlueprintV3, WebsiteDocumentV3 } from "./types";

export const PROSTRANSTVO_BLUEPRINT: TemplateBlueprintV3 = {
  id: "prostranstvo",
  version: 1,
  name: "Prostranstvo",
  description:
    "Minimalist commercial real estate website featuring a rounded architectural hero, company statistics, partner strip, property catalogue, advisory process, testimonial card, and enquiry form.",
  industryCategory: "Commercial Real Estate",
  defaultBrand: {
    name: "Prostranstvo",
    phone: "+1 (312) 555-0194",
    email: "advisory@prostranstvo-realty.example",
    address: "215 West Monroe Street, Suite 1400\nChicago, IL 60606",
    hours: "Monday – Friday · 9:00 AM – 6:00 PM",
    logo: {
      url: "/v3-assets/prostranstvo/brand-mark.svg",
      alt: "Prostranstvo architectural mark",
    },
    logoMode: "both",
  },
  design: {
    theme: "light",
    paletteId: "steel-alabaster",
    fontPairingId: "modern-professional",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "sec-prostranstvo-header",
      type: "core.header",
      variant: "minimal",
      options: {
        sticky: false,
        taglineLayout: "stacked",
        mobileToggleStyle: "minimal",
      },
      data: {
        tagline: "Commercial Real Estate",
      },
    },
    footer: {
      id: "sec-prostranstvo-footer",
      type: "core.footer",
      variant: "compact-directory",
      options: {
        showAddress: true,
        showPhone: true,
        showEmail: true,
        showBottomRule: true,
      },
      data: {
        tagline: "Commercial Real Estate",
        copyright: "© 2026 {{name}}. All rights reserved.",
        privacyLabel: "Privacy Policy",
        privacyLink: { type: "page", value: "page-privacy" },
      },
    },
    navigation: [
      {
        id: "nav-prostranstvo-about",
        label: "About",
        target: { type: "section", value: "sec-prostranstvo-about", pageId: "page-home" },
      },
      {
        id: "nav-prostranstvo-catalogue",
        label: "Catalogue",
        target: { type: "section", value: "sec-prostranstvo-catalogue", pageId: "page-home" },
      },
      {
        id: "nav-prostranstvo-process",
        label: "Process",
        target: { type: "section", value: "sec-prostranstvo-process", pageId: "page-home" },
      },
      {
        id: "nav-prostranstvo-testimonials",
        label: "Testimonials",
        target: { type: "section", value: "sec-prostranstvo-testimonials", pageId: "page-home" },
      },
      {
        id: "nav-prostranstvo-contact",
        label: "Contact",
        target: { type: "section", value: "sec-prostranstvo-contact", pageId: "page-home" },
      },
    ],
  },
  pages: [
    {
      id: "page-home",
      slug: "/",
      title: "Home",
      kind: "home",
      sections: [
        // 1. Contained architectural image hero (static — no entrance motion)
        {
          id: "sec-prostranstvo-hero",
          type: "core.hero",
          variant: "contained-banner",
          options: {
            showEyebrow: false,
            contentAlign: "left",
            scrimStrength: "subtle",
            cornerRadius: "rounded",
          },
          data: {
            heading: "Real estate for business",
            body: "Leasing, sales, and property sourcing — from Class A offices to logistics hubs.",
            primaryCtaLabel: "Start a conversation",
            media: {
              url: "/v3-assets/prostranstvo/hero-facade.webp",
              alt: "Modern geometric limestone and dark steel commercial building rising against a calm steel-blue sky",
              focalPoint: { x: 0.72, y: 0.5 },
            },
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "pill",
              size: "large",
              link: { type: "section", value: "sec-prostranstvo-contact", pageId: "page-home" },
            },
          },
        },

        // 2. About + four large tabular statistics
        {
          id: "sec-prostranstvo-about",
          type: "core.about",
          variant: "narrative-stats",
          motion: "fade-up",
          options: {
            showEyebrow: false,
            statColumns: "2",
          },
          data: {
            heading: "About us",
            body: "We are an independent commercial real estate advisory helping growing businesses lease, acquire, and evaluate operational space. Our specialists handle every stage — from market screening and site inspections to full legal due diligence.",
            items: [
              { id: "stat-years", value: "10+", label: "years on the market" },
              { id: "stat-deals", value: "1000+", label: "completed transactions" },
              { id: "stat-listings", value: "4000+", label: "verified properties" },
              { id: "stat-clients", value: "95%", label: "returning clients" },
            ],
          },
        },

        // 3. Monochrome partner logos
        {
          id: "sec-prostranstvo-logos",
          type: "core.logos",
          variant: "monochrome-row",
          motion: "fade-in",
          options: {
            showHeading: false,
            monochrome: true,
            mobileLayout: "scroll",
          },
          data: {
            items: [
              {
                id: "partner-northgate",
                name: "Northgate",
                image: { url: "/v3-assets/prostranstvo/logo-northgate.svg", alt: "Northgate" },
              },
              {
                id: "partner-keller",
                name: "Keller Co",
                image: { url: "/v3-assets/prostranstvo/logo-keller.svg", alt: "Keller Co" },
              },
              {
                id: "partner-meridian",
                name: "Meridian",
                image: { url: "/v3-assets/prostranstvo/logo-meridian.svg", alt: "Meridian" },
              },
              {
                id: "partner-verge",
                name: "VergeLab",
                image: { url: "/v3-assets/prostranstvo/logo-verge.svg", alt: "VergeLab" },
              },
              {
                id: "partner-atlas",
                name: "AtlasPark",
                image: { url: "/v3-assets/prostranstvo/logo-atlas.svg", alt: "AtlasPark" },
              },
            ],
          },
        },

        // 4. Three-card commercial property catalogue
        {
          id: "sec-prostranstvo-catalogue",
          type: "core.services",
          variant: "showcase-carousel",
          motion: "fade-up",
          options: {
            showEyebrow: false,
            showControls: true,
            aspectRatio: "portrait",
            cardRadius: "rounded",
          },
          data: {
            heading: "Property catalogue",
            intro: "A wide selection of commercial spaces matched to your operations.",
            items: [
              {
                id: "cat-offices",
                title: "Offices",
                meta: "4,000+ spaces",
                image: {
                  url: "/v3-assets/prostranstvo/catalog-offices.webp",
                  alt: "Upward architectural view of a modern concrete and glass office tower",
                  focalPoint: { x: 0.5, y: 0.45 },
                },
                link: { type: "section", value: "sec-prostranstvo-contact", pageId: "page-home" },
              },
              {
                id: "cat-warehouses",
                title: "Warehouses & industrial spaces",
                meta: "1,000+ spaces",
                image: {
                  url: "/v3-assets/prostranstvo/catalog-warehouses.webp",
                  alt: "Minimalist steel-blue warehouse and logistics facility exterior",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "section", value: "sec-prostranstvo-contact", pageId: "page-home" },
              },
              {
                id: "cat-land",
                title: "Commercial land",
                meta: "2,000+ plots",
                image: {
                  url: "/v3-assets/prostranstvo/catalog-land.webp",
                  alt: "High-altitude aerial view of structured commercial land parcels",
                  focalPoint: { x: 0.5, y: 0.5 },
                },
                link: { type: "section", value: "sec-prostranstvo-contact", pageId: "page-home" },
              },
            ],
          },
        },

        // 5. Working process with architectural photo and five steps
        {
          id: "sec-prostranstvo-process",
          type: "core.process",
          variant: "media-steps",
          motion: "fade-up",
          options: {
            showEyebrow: false,
            showIntro: true,
            showBadge: true,
            showDividers: true,
            mediaPosition: "left",
          },
          data: {
            heading: "How we work",
            description: "We designed our advisory process to keep every transaction clear, disciplined, and transparent.",
            badgeText: "Free consultation",
            media: {
              url: "/v3-assets/prostranstvo/process-architecture.webp",
              alt: "Contemporary white corrugated and dark steel architectural building corner against a clear steel-blue sky",
              focalPoint: { x: 0.5, y: 0.5 },
            },
            items: [
              {
                id: "step-consult",
                icon: "message",
                title: "Consultation & needs analysis",
                description: "We define your space requirements, preferred districts, operational timeline, and target budget.",
              },
              {
                id: "step-shortlist",
                icon: "search",
                title: "Search & property selection",
                description: "We curate only verified offices, warehouses, and land plots that align with your objectives.",
              },
              {
                id: "step-tour",
                icon: "sliders",
                title: "Site viewings & valuation",
                description: "We coordinate guided inspections and prepare transparent market and technical comparisons.",
              },
              {
                id: "step-legal",
                icon: "file-check",
                title: "Verification & documentation",
                description: "We conduct thorough checks of title records, zoning status, and commercial lease terms.",
              },
              {
                id: "step-closing",
                icon: "handshake",
                title: "Transaction support",
                description: "We negotiate terms on your behalf and stay involved from agreement signature through handover.",
              },
            ],
          },
        },

        // 6. Client testimonial carousel (clearly marked illustrative sample content)
        {
          id: "sec-prostranstvo-testimonials",
          type: "core.testimonials",
          variant: "featured-card",
          motion: "fade-up",
          options: {
            showHeading: true,
            showPortrait: true,
            showQuoteMark: true,
            showArrows: true,
            showDots: true,
          },
          data: {
            heading: "What our clients say",
            items: [
              {
                id: "testimonial-elena",
                quote:
                  "The advisory team left a genuinely strong impression — structured, responsive, and focused on finding the right space rather than rushing a deal. We will gladly partner with them again as our footprint grows.",
                author: "Elena Martin (Illustrative Sample)",
                role: "Operations Director · Northgate Logistics",
                portrait: {
                  url: "/v3-assets/prostranstvo/client-avatar.webp",
                  alt: "Natural portrait of an illustrative business client in a charcoal blazer",
                  focalPoint: { x: 0.5, y: 0.3 },
                },
              },
              {
                id: "testimonial-david",
                quote:
                  "Within three weeks they narrowed thirty warehouse listings down to four fully vetted facilities with clear operating cost breakdowns. Their due diligence saved our team months of legwork.",
                author: "David Park (Illustrative Sample)",
                role: "Head of Operations · Meridian Warehousing",
                portrait: {
                  url: "/v3-assets/prostranstvo/client-david.webp",
                  alt: "Natural portrait of an illustrative logistics director in a knit charcoal blazer",
                  focalPoint: { x: 0.5, y: 0.25 },
                },
              },
              {
                id: "testimonial-claire",
                quote:
                  "Relocating an architectural studio requires very specific light, floor plate, and lease flexibility. Prostranstvo negotiated terms we did not think were achievable in a tight downtown market.",
                author: "Claire Bennett (Illustrative Sample)",
                role: "Managing Partner · Keller Advisory Group",
                portrait: {
                  url: "/v3-assets/prostranstvo/client-claire.webp",
                  alt: "Natural portrait of an illustrative managing partner in a navy jacket",
                  focalPoint: { x: 0.5, y: 0.25 },
                },
              },
              {
                id: "testimonial-marcus",
                quote:
                  "From our first briefing call through handover, communication stayed calm and transparent. Every technical and legal question was answered before we reached the signing table.",
                author: "Marcus Alvarez (Illustrative Sample)",
                role: "Chief Operating Officer · VergeLab Technologies",
                portrait: {
                  url: "/v3-assets/prostranstvo/client-marcus.webp",
                  alt: "Natural portrait of an illustrative technology executive in a slate overshirt",
                  focalPoint: { x: 0.5, y: 0.25 },
                },
              },
            ],
          },
        },

        // 7. Dark charcoal enquiry / contact card
        {
          id: "sec-prostranstvo-contact",
          type: "core.contact",
          variant: "enquiry-card",
          motion: "fade-up",
          options: {
            showPhoneField: true,
            requirePhone: false,
            inputStyle: "underline",
            cardWidth: "wide",
          },
          data: {
            heading: "Let's discuss your requirements",
            body: "Have a brief or question in mind? Share your details below and explore how our team can support your search.",
            nameLabel: "Name",
            phoneLabel: "Phone",
            emailLabel: "Email",
            messageLabel: "Message",
            submitLabel: "Submit request",
            privacyNotice: "By continuing you acknowledge our",
            privacyLabel: "Privacy Policy",
            privacyLink: { type: "page", value: "page-privacy" },
            demoNotice:
              "Preview form only — submissions validate locally in your browser and are not transmitted or stored. Contact {{email}} directly for live enquiries.",
          },
        },
      ],
    },
    {
      id: "page-privacy",
      slug: "/privacy",
      title: "Privacy Policy",
      kind: "standard",
      sections: [
        {
          id: "sec-prostranstvo-privacy",
          type: "core.legal",
          variant: "standard",
          options: {
            showEyebrow: false,
            showEyebrowRule: false,
          },
          data: {
            heading: "Privacy Policy",
            lastUpdatedLabel: "Last updated",
            lastUpdated: "March 2026",
            intro: "{{name}} respects your privacy and keeps sample preview interactions strictly inside your browser.",
            clauses: [
              {
                id: "clause-preview",
                heading: "Preview-Only Form Notice",
                body: "This template preview does not transmit, store, or process enquiries submitted through the sample contact form. All validation occurs locally inside your browser.",
              },
              {
                id: "clause-live",
                heading: "Publishing Your Live Site",
                body: "When publishing your own live website, replace this text with your company's privacy notice, data retention policy, and direct contact address ({{email}}).",
              },
            ],
          },
        },
      ],
    },
  ],
  pitchBindings: {
    heroHeading: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-hero",
      fieldPath: "heading",
      label: "Hero headline",
    },
    heroBody: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-hero",
      fieldPath: "body",
      label: "Hero subtitle",
    },
    heroCtaLabel: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-hero",
      fieldPath: "primaryCtaLabel",
      label: "Hero button label",
    },
    aboutHeading: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-about",
      fieldPath: "heading",
      label: "About heading",
    },
    aboutBody: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-about",
      fieldPath: "body",
      label: "About summary",
    },
    statYearsValue: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-about",
      fieldPath: "items[0].value",
      label: "Stat 1 figure",
    },
    statDealsValue: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-about",
      fieldPath: "items[1].value",
      label: "Stat 2 figure",
    },
    statListingsValue: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-about",
      fieldPath: "items[2].value",
      label: "Stat 3 figure",
    },
    statClientsValue: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-about",
      fieldPath: "items[3].value",
      label: "Stat 4 figure",
    },
    catalogueHeading: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-catalogue",
      fieldPath: "heading",
      label: "Catalogue heading",
    },
    categoryOffices: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-catalogue",
      fieldPath: "items[0].title",
      label: "Property category 1",
    },
    categoryWarehouses: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-catalogue",
      fieldPath: "items[1].title",
      label: "Property category 2",
    },
    categoryLand: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-catalogue",
      fieldPath: "items[2].title",
      label: "Property category 3",
    },
    processHeading: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-process",
      fieldPath: "heading",
      label: "Process heading",
    },
    testimonialQuote: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-testimonials",
      fieldPath: "items[0].quote",
      label: "Featured testimonial",
    },
    testimonialAuthor: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-testimonials",
      fieldPath: "items[0].author",
      label: "Client name",
    },
    contactHeading: {
      pageId: "page-home",
      sectionId: "sec-prostranstvo-contact",
      fieldPath: "heading",
      label: "Enquiry heading",
    },
  },
};

export function createProstranstvoWebsiteDocument(options: MaterializeOptionsV3 = {}): WebsiteDocumentV3 {
  return materializeBlueprint(PROSTRANSTVO_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_prostranstvo",
    createdAt: options.createdAt ?? "2026-03-01T12:00:00.000Z",
    ...options,
  });
}
