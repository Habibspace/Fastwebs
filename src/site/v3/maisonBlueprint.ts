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
          elementMotion: { heading: "fade-up", media: "reveal-left" },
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
