// Internal development demonstration blueprint for Fastwebs Milestone 2A.
// Represents an independent Architecture & Interiors studio ("Alder Architecture")
// with two distinct pages, both Hero compositions, multi-column navigation, and real architectural photography.
// Never exposed to the public template catalogue.

import { materializeBlueprint, type MaterializeOptionsV3 } from "./blueprint";
import type { TemplateBlueprintV3, WebsiteDocumentV3 } from "./types";

export const DEMO_STUDIO_BLUEPRINT: TemplateBlueprintV3 = {
  id: "alder-atelier",
  version: 1,
  name: "Alder Architecture",
  description: "Architectural practice blueprint with editorial split and immersive full-bleed compositions.",
  industryCategory: "Architecture & Interiors",
  defaultBrand: {
    name: "Alder Architecture",
    phone: "+1 (503) 555-0148",
    email: "studio@alderarchitecture.example",
    address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
    hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    instagram: "@alderarchitecture",
    linkedin: "https://linkedin.com/company/alder-architecture",
  },
  design: {
    theme: "light",
    paletteId: "travertine-ink",
    fontPairingId: "monograph-serif",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "chrome-header",
      type: "core.header",
      variant: "navigation",
      options: { sticky: true, showPhone: false },
      data: {
        tagline: "Architecture & Interiors",
        ctaLabel: "Practice & FAQ",
        ctaLink: { type: "page", value: "page-about" },
      },
      buttons: {
        cta: {
          style: "solid",
          shape: "square",
          size: "medium",
          link: { type: "page", value: "page-about" },
        },
      },
    },
    footer: {
      id: "chrome-footer",
      type: "core.footer",
      variant: "multi-column",
      options: { showSocials: true, columns: 3 },
      data: {
        summary:
          "A multidisciplinary residential and civic studio rooted in Pacific Northwest timber, natural limestone, and quiet daylight.",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: [
          {
            id: "ql-home",
            label: "Selected Work",
            target: { type: "page", value: "page-home" },
          },
          {
            id: "ql-capabilities",
            label: "Capabilities",
            target: { type: "section", value: "sec-services", pageId: "page-home" },
          },
          {
            id: "ql-practice",
            label: "The Practice",
            target: { type: "page", value: "page-about" },
          },
          {
            id: "ql-process",
            label: "Commissions FAQ",
            target: { type: "section", value: "sec-about-faq", pageId: "page-about" },
          },
        ],
      },
    },
    navigation: [
      {
        id: "nav-home",
        label: "Studio",
        target: { type: "page", value: "page-home" },
      },
      {
        id: "nav-capabilities",
        label: "Capabilities",
        target: { type: "section", value: "sec-services", pageId: "page-home" },
      },
      {
        id: "nav-practice",
        label: "Practice",
        target: { type: "page", value: "page-about" },
        children: [
          {
            id: "nav-practice-story",
            label: "Studio Approach",
            target: { type: "section", value: "sec-hero-about", pageId: "page-about" },
          },
          {
            id: "nav-practice-faq",
            label: "Commissions FAQ",
            target: { type: "section", value: "sec-about-faq", pageId: "page-about" },
          },
        ],
      },
    ],
    mobileActionBar: {
      enabled: true,
      phoneAction: true,
      primaryLabel: "Commissions",
      primaryTarget: { type: "page", value: "page-about" },
    },
  },
  pages: [
    {
      id: "page-home",
      slug: "/",
      title: "Studio",
      kind: "home",
      sections: [
        {
          id: "sec-hero-home",
          type: "core.hero",
          variant: "split-photo",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "Portland · Seattle · Coastal Oregon",
            heading: "Quiet architecture shaped by daylight and stone",
            body: "Alder Architecture designs private residences, garden pavilions, and cultural interiors that belong effortlessly to their terrain.",
            primaryCtaLabel: "Explore the Practice",
            secondaryCtaLabel: "View Capabilities",
            media: {
              url: "/v3-demo/atelier-split.jpg",
              alt: "Warm travertine and western red cedar courtyard pavilion framing an olive garden in late afternoon light",
              focalPoint: { x: 0.5, y: 0.46 },
            },
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "brand",
              icon: { name: "arrow-right", position: "right" },
              link: { type: "page", value: "page-about" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              color: "neutral",
              link: { type: "section", value: "sec-services", pageId: "page-home" },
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
          id: "sec-services",
          type: "core.services",
          variant: "cards",
          options: { columns: 3 },
          style: { tone: "soft", spacing: "roomy" },
          data: {
            eyebrow: "Capabilities",
            heading: "Measured work from siting to custom millwork",
            items: [
              {
                id: "svc-siting",
                title: "Site & Feasibility",
                description:
                  "Topographic analysis, solar orientation studies, and coastal zoning coordination prior to land acquisition.",
                link: { type: "section", value: "sec-about-faq", pageId: "page-about" },
              },
              {
                id: "svc-residences",
                title: "Private Residences",
                description:
                  "Bespoke single-family homes and courtyard retreats detailed for multi-generational permanence.",
                link: { type: "page", value: "page-about" },
              },
              {
                id: "svc-civic",
                title: "Cultural Pavilions",
                description:
                  "Small-scale galleries, winemaking estates, and tranquil hospitality environments rooted in craft.",
              },
              {
                id: "svc-adaptive",
                title: "Adaptive Reuse",
                description:
                  "Sensitive structural renewals of mid-century residences, masonry warehouses, and timber barns.",
              },
              {
                id: "svc-interiors",
                title: "Interior Architecture",
                description:
                  "Coordinated spatial sequencing, acoustic plaster finishes, and tactile stone palettes.",
              },
              {
                id: "svc-millwork",
                title: "Custom Millwork",
                description:
                  "Quarter-sawn white oak cabinetry, bronze hardware schedules, and site-built architectural furniture.",
              },
            ],
          },
        },
      ],
    },
    {
      id: "page-about",
      slug: "/about",
      title: "Practice & Approach",
      kind: "standard",
      chrome: { header: "overlay" },
      sections: [
        {
          id: "sec-hero-about",
          type: "core.hero",
          variant: "immersive",
          options: { showEyebrow: true, contentAlign: "bottom-left" },
          data: {
            eyebrow: "The Practice · Founded 2014",
            heading: "Buildings made to weather every season with grace",
            body: "Every commission begins by listening to wind, canopy, and local masonry — working with regional craftspeople from schematic sketch through occupancy.",
            primaryCtaLabel: "Commissions Process",
            secondaryCtaLabel: "Return to Studio",
            media: {
              url: "/v3-demo/atelier-immersive.jpg",
              alt: "Dusk view of a cantilevered board-formed concrete and warm cedar residence surrounded by coastal pines",
              focalPoint: { x: 0.52, y: 0.5 },
            },
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              color: "accent",
              icon: { name: "arrow-right", position: "right" },
              link: { type: "section", value: "sec-about-faq", pageId: "page-about" },
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: { type: "page", value: "page-home" },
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
          id: "sec-about-faq",
          type: "core.faq",
          variant: "accordion",
          style: { tone: "default", spacing: "roomy" },
          data: {
            heading: "Studio Process & Commissions",
            items: [
              {
                id: "faq-timeline",
                question: "How early should we engage Alder Architecture?",
                answer:
                  "Ideally before property closing or major site clearing. Early feasibility studies help evaluate solar access, setback constraints, structural soil conditions, and realistic construction budgets before design commitments are locked.",
              },
              {
                id: "faq-scope",
                question: "Does the studio oversee interiors and landscape coordination?",
                answer:
                  "Yes. Every residence includes full interior architectural detailing — stone slabs, custom millwork, lighting fixtures, and hardware — alongside a unified master plan developed with regional landscape architects.",
              },
              {
                id: "faq-schedule",
                question: "What is a typical schedule for a custom residence?",
                answer:
                  "Schematic design and permitting across the Pacific Northwest generally span 7 to 10 months, followed by 14 to 20 months of construction administration alongside vetted master builders.",
              },
              {
                id: "faq-region",
                question: "Where do you take on new work?",
                answer:
                  "Our studio works throughout Oregon, Washington, Northern California, and select mountain regions where climate and local building trades align closely with our material palette.",
              },
            ],
          },
        },
      ],
    },
  ],
};

export function createDemoStudioDocument(options: MaterializeOptionsV3 = {}): WebsiteDocumentV3 {
  return materializeBlueprint(DEMO_STUDIO_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_alder_demo",
    createdAt: options.createdAt ?? "2026-01-15T12:00:00.000Z",
    ...options,
  });
}
