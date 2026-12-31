import { DEPTH_BACKGROUND, DEPTH_FOREGROUND } from "../depthLayer";
// Curated Alder Architecture sample presets & minimal isolated WebsiteDocumentV3 builder
// for Internal Section Studio.
// Pure TypeScript (zero React, zero DOM, zero Subframe dependencies).

import { cloneV3, normalizeSectionV3 } from "../normalize";
import type { V3ComponentRegistry } from "../registry";
import { defaultV3Registry } from "../starterSchemas";
import {
  SCHEMA_VERSION_V3,
  type BrandV3,
  type ButtonConfigV3,
  type ButtonGroupConfig,
  type ListItemV3,
  type PageChromeOverrideV3,
  type ScalarFieldDefV3,
  type ScalarFieldValueV3,
  type SectionDataV3,
  type SectionInstanceV3,
  type SectionOptionsV3,
  type VariantDefinitionV3,
  type WebsiteDocumentV3,
} from "../types";
import type { SiteTheme } from "../../sharedTypes";
import { parseWebsiteDocumentV3 } from "../validate";

const STUDIO_FALLBACK_CATEGORY = "Architecture & Interiors";
const STUDIO_FALLBACK_PALETTE_ID = "travertine-ink";
const STUDIO_FALLBACK_FONT_PAIRING_ID = "monograph-serif";
const STUDIO_FALLBACK_BRAND: BrandV3 = {
  name: "Alder Architecture",
  phone: "+1 (503) 555-0148",
  email: "studio@alderarchitecture.example",
  address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
  hours: "Mon–Fri · 9:00 AM – 6:00 PM",
  instagram: "@alderarchitecture",
  linkedin: "https://linkedin.com/company/alder-architecture",
};

export const STUDIO_PAGE_ID = "page-studio";
export const STUDIO_ABOUT_PAGE_ID = "page-about";

export const STUDIO_SAMPLE_MEDIA = [
  {
    id: "atelier-split",
    label: "Travertine Courtyard",
    url: "/v3-demo/atelier-split.jpg",
    alt: "Warm travertine and western red cedar courtyard pavilion framing an olive garden in late afternoon light",
  },
  {
    id: "atelier-immersive",
    label: "Coastal Pine Residence",
    url: "/v3-demo/atelier-immersive.jpg",
    alt: "Dusk view of a cantilevered board-formed concrete and warm cedar residence surrounded by coastal pines",
  },
  {
    id: "monument-architecture",
    label: "Concrete Pavilion",
    url: "/v3-assets/heroes/monument-architecture.jpg",
    alt: "Cantilevered raw architectural concrete pavilion casting crisp diagonal sunlight shadows across a limestone plaza",
  },
  {
    id: "muse-interior-tall",
    label: "Atelier Salon",
    url: "/v3-assets/heroes/muse-interior-tall.jpg",
    alt: "Minimalist limewash interior salon with sculptural chair, travertine plinth, and natural linen drapery",
  },
  {
    id: "muse-material-detail",
    label: "Material Study",
    url: "/v3-assets/heroes/muse-material-detail.jpg",
    alt: "Handcrafted ceramic vessel and warm brushed brass lamp on honed limestone beside walnut millwork",
  },
  {
    id: "persona-clinician",
    label: "Clinic Portrait",
    url: "/v3-assets/heroes/persona-clinician.jpg",
    alt: "Welcoming clinician portrait inside a sunlit oak and natural stone studio",
  },
  {
    id: "canvas-hospitality",
    label: "Villa Colonnade",
    url: "/v3-assets/heroes/canvas-hospitality.jpg",
    alt: "Limestone colonnade overlooking a serene reflecting pool and coastal hills in golden afternoon light",
  },
  {
    id: "avant-sculpture",
    label: "Travertine Form",
    url: "/v3-assets/heroes/avant-sculpture.jpg",
    alt: "Minimalist sculptural travertine block and brushed bronze arch resting against dark plaster",
  },
  {
    id: "about-narrative-courtyard",
    label: "Sunlit Courtyard Arch",
    url: "/v3-assets/sections/about-narrative-courtyard.jpg",
    alt: "Warm sunlit limestone courtyard archway and sculpted white oak bench in quiet Mediterranean light",
  },
  {
    id: "portfolio-service-spatial",
    label: "Studio Model & Stone",
    url: "/v3-assets/sections/portfolio-service-spatial.jpg",
    alt: "Architectural basswood scale model, honed travertine, and patinated bronze samples on an oak table",
  },
  {
    id: "portfolio-service-interiors",
    label: "Bespoke Dining Salon",
    url: "/v3-assets/sections/portfolio-service-interiors.jpg",
    alt: "Minimalist bespoke dining gallery with solid European oak table, linen seating, and soft limewash walls",
  },
  {
    id: "portfolio-service-objects",
    label: "Brass & Walnut Detail",
    url: "/v3-assets/sections/portfolio-service-objects.jpg",
    alt: "Custom patinated brass wall sconce casting soft light across honed travertine and fluted walnut",
  },
  {
    id: "gallery-villa-pool",
    label: "Travertine Pavilion",
    url: "/v3-assets/sections/gallery-villa-pool.jpg",
    alt: "Honed travertine pavilion beside a still reflecting pool and olive tree in warm afternoon light",
  },
  {
    id: "gallery-timber-library",
    label: "Oak Reading Salon",
    url: "/v3-assets/sections/gallery-timber-library.jpg",
    alt: "White oak and limestone architectural library with linen lounge chair in morning daylight",
  },
  {
    id: "gallery-staircase-light",
    label: "Plaster Stair Study",
    url: "/v3-assets/sections/gallery-staircase-light.jpg",
    alt: "Sculpted monolithic limewash plaster staircase and pale limestone steps bathed in crisp daylight",
  },
  {
    id: "cta-twilight-sanctuary",
    label: "Twilight Cedar Pavilion",
    url: "/v3-assets/sections/cta-twilight-sanctuary.jpg",
    alt: "Warmly illuminated cedar and glass sanctuary pavilion at twilight framed by coastal evergreens",
  },
  {
    id: "testimonial-founder-portrait",
    label: "Patron Portrait",
    url: "/v3-assets/sections/testimonial-founder-portrait.jpg",
    alt: "Editorial portrait of an architectural patron in charcoal linen beside a warm limewash wall",
  },
] as const;

export interface StudioVariantSamplePreset {
  options?: SectionOptionsV3;
  data: SectionDataV3;
  buttons?: Record<string, ButtonConfigV3>;
  buttonGroups?: Record<string, ButtonGroupConfig>;
  recommendedDesign?: {
    theme?: SiteTheme;
    paletteId: string;
    fontPairingId: string;
  };
  sampleBrand?: BrandV3;
}

const STUDIO_VARIANT_PRESETS: Record<string, StudioVariantSamplePreset> = {
  "core.about/statement-rail": {
    data: {
      eyebrow:"01 / About", heading:"An independent studio", highlight:"independent",
      media:{url:STUDIO_SAMPLE_MEDIA[2]!.url,alt:STUDIO_SAMPLE_MEDIA[2]!.alt}, statement:"Spaces that pay attention to light, materials, and everyday life.",
      items:[{id:"editorial-first",title:"A house for daylight",description:"A courtyard connects the rooms.",image:{url:STUDIO_SAMPLE_MEDIA[0]!.url,alt:STUDIO_SAMPLE_MEDIA[0]!.alt}}],
    },
  },
  "core.services/image-rail": {
    data: {
      eyebrow:"02 / Services", heading:"From idea to final product", highlight:"idea",
      secondaryBody:"Carefully considered spaces, from the first sketch to the last detail.",
      items:[{id:"service-architecture",title:"Architecture",description:"Beautiful, practical places.",image:{url:STUDIO_SAMPLE_MEDIA[2]!.url,alt:STUDIO_SAMPLE_MEDIA[2]!.alt}},
        {id:"service-interior",title:"Interiors",description:"Quiet and richly textured.",image:{url:STUDIO_SAMPLE_MEDIA[3]!.url,alt:STUDIO_SAMPLE_MEDIA[3]!.alt}}],
    },
  },
  "core.project/filter-rail": {
    data: {
      eyebrow:"03 / Portfolio", heading:"Projects with a point of view", highlight:"point of view",
      items:[{id:"project-exterior",title:"The garden house",category:"Residential",image:{url:STUDIO_SAMPLE_MEDIA[0]!.url,alt:STUDIO_SAMPLE_MEDIA[0]!.alt}},
        {id:"project-interior",title:"An afternoon salon",category:"Interiors",image:{url:STUDIO_SAMPLE_MEDIA[3]!.url,alt:STUDIO_SAMPLE_MEDIA[3]!.alt}}],
    },
  },

  "core.features/split-benefits": {
    data: {
      eyebrow: "WHY CHOOSE US",
      heading: "Thoughtful service. Exceptional care.",
      description: "A considered approach to every detail, with your needs at the centre.",
      media: {
        url: "/v3-assets/sections/about-narrative-courtyard.jpg",
        alt: "Sunlit limestone courtyard archway and oak bench",
      },
      items: [
        { id: "benefit-1", title: "Personal attention", description: "Solutions shaped around your individual needs." },
        { id: "benefit-2", title: "Clear communication", description: "Know what to expect at every step." },
        { id: "benefit-3", title: "Lasting quality", description: "Careful attention to the details that matter." },
      ],
    },
  },
  "core.process/numbered-journey": {
    data: {
      eyebrow: "OUR PROCESS",
      heading: "A simpler way forward.",
      description: "From the first conversation to the final details, we make every step clear.",
      items: [
        { id: "step-1", title: "Connect", description: "Tell us what you need." },
        { id: "step-2", title: "Discover", description: "We explore the right approach together." },
        { id: "step-3", title: "Create", description: "We put the agreed plan into action." },
        { id: "step-4", title: "Deliver", description: "We refine the details and complete the work." },
      ],
    },
  },
  "core.process/media-steps": {
    options: { showEyebrow: false, showIntro: true, showBadge: true, showDividers: true, mediaPosition: "left" },
    data: {
      heading: "How we work",
      description: "A transparent, advisor-led process designed to take your team from brief to handover without friction.",
      badgeText: "Free consultation",
      media: {
        url: "/v3-assets/prostranstvo/process-architecture.webp",
        alt: "Modern white architectural building corner against steel-blue sky",
        focalPoint: { x: 0.5, y: 0.5 },
      },
      items: [
        {
          id: "proc-1",
          icon: "message",
          title: "Consultation & needs analysis",
          description: "We clarify your operational brief, target districts, timeline, and budget range.",
        },
        {
          id: "proc-2",
          icon: "search",
          title: "Search & property shortlist",
          description: "We source verified offices, warehouses, or land plots tailored to your criteria.",
        },
        {
          id: "proc-3",
          icon: "sliders",
          title: "Viewings & valuation",
          description: "We coordinate site tours and provide transparent technical and market assessments.",
        },
        {
          id: "proc-4",
          icon: "file-check",
          title: "Due diligence & documentation",
          description: "We review ownership records, zoning terms, and commercial lease agreements.",
        },
        {
          id: "proc-5",
          icon: "handshake",
          title: "Transaction & handover",
          description: "We support negotiations through closing and remain available after move-in.",
        },
      ],
    },
  },
  "core.logos/monochrome-row": {
    options: { showHeading: false, monochrome: true, mobileLayout: "scroll" },
    data: {
      items: [
        { id: "logo-1", name: "Northgate", image: { url: "/v3-assets/prostranstvo/logo-northgate.svg", alt: "Northgate" } },
        { id: "logo-2", name: "Keller Co", image: { url: "/v3-assets/prostranstvo/logo-keller.svg", alt: "Keller Co" } },
        { id: "logo-3", name: "Meridian", image: { url: "/v3-assets/prostranstvo/logo-meridian.svg", alt: "Meridian" } },
        { id: "logo-4", name: "VergeLab", image: { url: "/v3-assets/prostranstvo/logo-verge.svg", alt: "VergeLab" } },
        { id: "logo-5", name: "AtlasPark", image: { url: "/v3-assets/prostranstvo/logo-atlas.svg", alt: "AtlasPark" } },
      ],
    },
  },
  "core.hero/contained-banner": {
    options: { showEyebrow: false, contentAlign: "left", scrimStrength: "subtle", cornerRadius: "rounded" },
    data: {
      heading: "Real estate for business",
      body: "Leasing, sales, and advisory — from offices to logistics parks.",
      primaryCtaLabel: "Start a conversation",
      media: {
        url: "/v3-assets/prostranstvo/hero-facade.webp",
        alt: "Minimalist commercial glass and limestone building against steel-blue sky",
        focalPoint: { x: 0.72, y: 0.5 },
      },
    },
    buttons: {
      primary: { style: "solid", shape: "pill", size: "large" },
    },
  },
  "core.about/narrative-stats": {
    options: { showEyebrow: false, statColumns: "2" },
    data: {
      heading: "About us",
      body: "An advisory firm specializing in commercial property leasing, acquisition, and legal due diligence for growing companies.",
      items: [
        { id: "stat-1", value: "10+", label: "years on the market" },
        { id: "stat-2", value: "1000+", label: "successful deals" },
        { id: "stat-3", value: "4000+", label: "properties in database" },
        { id: "stat-4", value: "95%", label: "client satisfaction" },
      ],
    },
  },
  "core.services/showcase-carousel": {
    options: { showEyebrow: false, showControls: true, aspectRatio: "portrait", cardRadius: "rounded" },
    data: {
      heading: "Property catalogue",
      intro: "A curated portfolio of spaces built for operational clarity.",
      items: [
        {
          id: "cat-1",
          title: "Offices",
          meta: "4,000+ spaces",
          image: {
            url: "/v3-assets/prostranstvo/catalog-offices.webp",
            alt: "Minimalist white concrete and glass office tower",
            focalPoint: { x: 0.5, y: 0.45 },
          },
        },
        {
          id: "cat-2",
          title: "Warehouses & industrial",
          meta: "1,000+ spaces",
          image: {
            url: "/v3-assets/prostranstvo/catalog-warehouses.webp",
            alt: "Modern steel-blue logistics warehouse facade",
            focalPoint: { x: 0.5, y: 0.5 },
          },
        },
        {
          id: "cat-3",
          title: "Commercial land",
          meta: "2,000+ plots",
          image: {
            url: "/v3-assets/prostranstvo/catalog-land.webp",
            alt: "Aerial view of commercial land plots",
            focalPoint: { x: 0.5, y: 0.5 },
          },
        },
      ],
    },
  },
  "core.testimonials/featured-card": {
    options: { showHeading: true, showPortrait: true, showQuoteMark: true, showArrows: true, showDots: true },
    data: {
      heading: "What our clients say",
      items: [
        {
          id: "sample-t-1",
          quote: "The team delivered a calm, well-structured search from our first brief to lease signature. We will gladly work with them again as we expand.",
          author: "Elena Martin (Illustrative)",
          role: "Operations Director · Sample client review",
          portrait: {
            url: "/v3-assets/prostranstvo/client-avatar.webp",
            alt: "Editorial portrait of an illustrative business client",
            focalPoint: { x: 0.5, y: 0.35 },
          },
        },
        {
          id: "sample-t-2",
          quote: "Every shortlisted site came with clear cost comparisons and honest risk notes. Their process kept our leadership team aligned.",
          author: "David Park (Illustrative)",
          role: "Head of Operations · Sample client review",
          portrait: {
            url: "/v3-assets/prostranstvo/client-david.webp",
            alt: "Editorial portrait of an illustrative operations executive",
            focalPoint: { x: 0.5, y: 0.25 },
          },
        },
        {
          id: "sample-t-3",
          quote: "Thoughtful negotiation and fast communication from initial tour through final handover.",
          author: "Claire Bennett (Illustrative)",
          role: "Managing Partner · Sample client review",
          portrait: {
            url: "/v3-assets/prostranstvo/client-claire.webp",
            alt: "Editorial portrait of an illustrative managing partner",
            focalPoint: { x: 0.5, y: 0.25 },
          },
        },
      ],
    },
  },
  "core.contact/enquiry-card": {
    options: { showPhoneField: true, requirePhone: false, inputStyle: "underline", cardWidth: "wide" },
    recommendedDesign: {
      theme: "light",
      paletteId: "steel-alabaster",
      fontPairingId: "modern-professional",
    },
    data: {
      heading: "Let's discuss your requirements",
      body: "Leave your details and our advisory desk will outline suitable options and next steps.",
      nameLabel: "Name",
      phoneLabel: "Phone",
      emailLabel: "Email",
      messageLabel: "Message",
      submitLabel: "Validate request",
      privacyNotice: "By submitting you acknowledge our",
      privacyLabel: "Privacy Policy",
      demoNotice: "Preview only — this form validates locally in your browser and is not connected to a backend.",
    },
  },
  "core.footer/compact-directory": {
    options: { showAddress: true, showPhone: true, showEmail: true, showBottomRule: true },
    data: {
      tagline: "Commercial Real Estate",
      copyright: "© 2026 {{name}}. All rights reserved.",
      privacyLabel: "Privacy Policy",
    },
  },
  "core.pricing/curated-packages": {
    data: {
      eyebrow: "TAILORED TO YOUR NEEDS",
      heading: "Exceptional service, clear pricing.",
      description: "Choose the experience that suits you.",
      items: [
        {
          id: "package-essential",
          title: "Essential",
          price: "$149",
          description: "The perfect starting point.",
          features: "Initial consultation\nCore service\nPersonal support",
          ctaLabel: "Get started",
          ctaLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "package-signature",
          title: "Signature",
          price: "$299",
          description: "Our complete experience.",
          features: "Everything in Essential\nTailored service\nPriority support",
          badge: "Most popular",
          ctaLabel: "Get started",
          ctaLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "package-bespoke",
          title: "Bespoke",
          price: "$499",
          description: "Designed entirely for you.",
          features: "Everything in Signature\nExtended service\nDedicated support",
          ctaLabel: "Get started",
          ctaLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
      ],
    },
  },
  "core.header/floating-glass": {
    data: { utilityLinks: [{ id:"tool-one",label:"Explore",iconStyle:"collection",link:{type:"page",value:STUDIO_ABOUT_PAGE_ID} }] },
  },
  "core.hero/editorial-overlap": {
    data:{headingPrefix:"Interior",heading:"Living",backgroundNumeral:"02",body:"Original architectural concepts, crafted for the way we live.",media:{url:"/v3-assets/heroes/canvas-hospitality.jpg",alt:"Illustrative architectural courtyard"},primaryCtaLabel:"Explore",sideLinks:[{id:"side-gallery",label:"Explore gallery",iconStyle:"collection",link:{type:"page",value:STUDIO_ABOUT_PAGE_ID}}]},
    buttons:{primary:{link:{type:"page",value:STUDIO_ABOUT_PAGE_ID}}},
  },
  "core.hero/product-spotlight": {
    data: {heading:"Considered light.",body:"An editorial product composition.",media:{url:"/v3-assets/heroes/canvas-hospitality.jpg",alt:"Architectural courtyard"},primaryCtaLabel:"Explore",productTitle:"Featured design",productNote:"Illustrative specification",productPrice:"Sample price",productLinkLabel:"Details",productLink:{type:"page",value:STUDIO_ABOUT_PAGE_ID},quickLinks:[{id:"ql-one",label:"Collection",link:{type:"page",value:STUDIO_ABOUT_PAGE_ID}}]},
    buttons:{primary:{link:{type:"page",value:STUDIO_ABOUT_PAGE_ID}}},
  },
  "core.gallery/editorial-products": {
    data: {heading:"Selected objects",intro:"A curated collection.",priceNotice:"Illustrative prices",items:[
      {id:"plate-one",title:"Object one",imageFit:"cover",price:"$125",category:"Collection",image:{url:"/v3-assets/sections/portfolio-service-spatial.jpg",alt:"Architectural study"},linkLabel:"Details",link:{type:"page",value:STUDIO_ABOUT_PAGE_ID}},
      {id:"plate-two",title:"Object two",imageFit:"cover",price:"$160",category:"Collection",image:{url:"/v3-assets/sections/portfolio-service-interiors.jpg",alt:"Editorial interior"},linkLabel:"Details",link:{type:"page",value:STUDIO_ABOUT_PAGE_ID}},
      {id:"plate-three",title:"Object three",imageFit:"cover",price:"$210",category:"Collection",image:{url:"/v3-assets/heroes/muse-material-detail.jpg",alt:"Material study"},linkLabel:"Details",link:{type:"page",value:STUDIO_ABOUT_PAGE_ID}},
    ]},
  },
  "core.project/glass-feature": {
    data:{heading:"Material & light",eyebrow:"The collection",body:"An editorial product feature in a layered room composition.",background:{url:"/v3-assets/heroes/canvas-hospitality.jpg",alt:"Quiet architectural scene"},media:{url:"/v3-assets/heroes/muse-material-detail.jpg",alt:"Material study"},ctaLabel:"Explore"},
    buttons:{cta:{link:{type:"page",value:STUDIO_ABOUT_PAGE_ID}}},
  },
  "core.hero/campaign-poster": {
    data: { eyebrow: "An independent studio", heading: "MAKE IT\nMATTER.", body: "A bold campaign composition built around one photograph.", media: { url: "/v3-assets/heroes/monument-architecture.jpg", alt: "Geometric concrete architecture" }, caption: "An editorial study", primaryCtaLabel: "Explore", secondaryCtaLabel: "Learn more" },
    buttons: { primary: { link: { type: "page", value: STUDIO_ABOUT_PAGE_ID } }, secondary: { link: { type: "page", value: STUDIO_ABOUT_PAGE_ID } } },
  },
  "core.process/timetable": {
    data: { eyebrow: "The programme", heading: "Find your session.", notice: "Illustrative programme, not live availability.", allLabel: "All days", items: [
      { id: "session-one", title: "Introductory workshop", day: "Monday", time: "09:30", duration: "45 min", instructor: "Workshop lead", category: "Foundation", level: "All levels", description: "An introduction to the programme.", linkLabel: "Enquire", link: { type: "page", value: STUDIO_ABOUT_PAGE_ID } },
      { id: "session-two", title: "Creative practice", day: "Wednesday", time: "14:00", duration: "60 min", instructor: "Studio lead", category: "Practice", description: "A guided session." },
    ] },
  },
  "core.project/offer-collection": {
    data: {
      eyebrow: "The collection",
      heading: "Places to make your own.",
      description: "Choose a considered setting for a moment away.",
      capacityLabel: "Guests", configurationLabel: "Beds", areaLabel: "Area", amenitiesLabel: "Included",
      items: [
        { id: "offer-one", title: "Courtyard suite", description: "An illustrative room with a private terrace.",
          image: { url: "/v3-assets/heroes/canvas-hospitality.jpg", alt: "A quiet architectural colonnade" },
          capacity: "2", configuration: "1 king", area: "42 m²", amenities: "Private terrace\nLounge",
          linkLabel: "Explore enquiry", link: { type: "page", value: STUDIO_ABOUT_PAGE_ID } },
        { id: "offer-two", title: "The garden residence", description: "An illustrative independent residence.",
          image: { url: "/v3-assets/sections/gallery-villa-pool.jpg", alt: "A villa by a pool" },
          capacity: "4", configuration: "2 bedrooms", area: "90 m²", amenities: "Garden\nLiving area",
          linkLabel: "Explore enquiry", link: { type: "page", value: STUDIO_ABOUT_PAGE_ID } },
      ],
    },
  },
  "core.project/editorial-case-study": {
    data: {
      eyebrow: "SELECTED WORK — 01",
      heading: "The Courtyard Residence.",
      description: "A quiet dialogue between natural materials, light and contemporary living.",
      media: {
        url: "/v3-assets/sections/gallery-villa-pool.jpg",
        alt: "Modern villa beside a courtyard swimming pool",
      },
      caption: "A considered relationship between architecture and landscape.",
      details: [
        { id: "project-location", label: "Location", value: "California, USA" },
        { id: "project-discipline", label: "Discipline", value: "Architecture & Interiors" },
        { id: "project-completed", label: "Completed", value: "2026" },
      ],
      ctaLabel: "Explore project",
      ctaLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
    },
  },
  "core.header/navigation": {
    options: { sticky: true, showPhone: false },
    data: {
      tagline: "Architecture & Interiors",
      ctaLabel: "Practice & FAQ",
      ctaLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
    },
    buttons: {
      cta: {
        style: "solid",
        shape: "square",
        size: "medium",
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
    },
  },
  "core.header/minimal": {
    options: { sticky: false },
    data: {
      ctaLabel: "Inquire",
      ctaLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
    },
    buttons: {
      cta: {
        style: "outline",
        shape: "square",
        size: "small",
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
    },
  },
  "core.header/editorial-centered": {
    options: { sticky: false, showPhone: false, showDivider: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "travertine-ink",
      fontPairingId: "quiet-luxury",
    },
    sampleBrand: {
      name: "Atelier Soren",
      phone: "+1 (415) 555-0162",
      email: "atelier@ateliersoren.example",
      address: "312 Jackson Street, San Francisco, CA 94111",
      hours: "By studio appointment",
    },
    data: {
      tagline: "San Francisco · Milan",
      ctaLabel: "Inquire",
      ctaLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
    },
    buttons: {
      cta: {
        style: "outline",
        shape: "square",
        size: "small",
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
    },
  },
  "core.header/inset-frame": {
    options: { sticky: true, showPhone: false, showDividers: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "obsidian-ivory",
      fontPairingId: "swiss-grotesk",
    },
    sampleBrand: {
      name: "Kuro Studio",
      phone: "+1 (323) 555-0181",
      email: "hello@kurostudio.example",
      address: "910 Mateo Street, Los Angeles, CA 90021",
      hours: "Mon–Fri · 10:00 AM – 6:30 PM",
    },
    data: {
      ctaLabel: "Commission",
      ctaLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
    },
    buttons: {
      cta: {
        style: "solid",
        shape: "square",
        size: "small",
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
    },
  },
  "core.footer/simple": {
    options: { showSocials: true },
    data: {
      summary:
        "Independent residential and cultural architecture practice across Oregon and the Northern Pacific coast.",
      copyright: "© 2026 {{name}}. All rights reserved.",
    },
  },
  "core.footer/multi-column": {
    options: { showSocials: true, columns: 3 },
    data: {
      summary:
        "A multidisciplinary residential and civic studio rooted in Pacific Northwest timber, natural limestone, and quiet daylight.",
      copyright: "© 2026 {{name}}. All rights reserved.",
      quickLinks: [
        { id: "ql-studio", label: "Selected Work", target: { type: "page", value: STUDIO_PAGE_ID } },
        { id: "ql-practice", label: "The Practice", target: { type: "page", value: STUDIO_ABOUT_PAGE_ID } },
        { id: "ql-contact", label: "Studio Inquiry", target: { type: "email", value: "studio@alderarchitecture.example" } },
      ],
    },
  },
  "core.footer/monument-wordmark": {
    options: { showSocials: true, showContact: true },
    recommendedDesign: {
      theme: "dark",
      paletteId: "obsidian-ivory",
      fontPairingId: "swiss-grotesk",
    },
    sampleBrand: {
      name: "Kinetik Form",
      phone: "+1 (212) 555-0142",
      email: "studio@kinetikform.example",
      address: "42 Crosby Street, Suite 4B\nNew York, NY 10013",
      hours: "Mon–Fri · 9:30 AM – 6:00 PM",
      instagram: "@kinetikform",
      linkedin: "kinetik-form-studio",
    },
    data: {
      summary:
        "Architectural interiors, bespoke exhibition spaces, and permanent material installations across North America and Europe.",
      copyright: "© 2026 {{name}}. Independent Architecture & Spatial Practice.",
      quickLinks: [
        { id: "ql-works", label: "Selected Works", target: { type: "page", value: STUDIO_PAGE_ID } },
        { id: "ql-practice", label: "Practice", target: { type: "page", value: STUDIO_ABOUT_PAGE_ID } },
        { id: "ql-journal", label: "Studio Monograph", target: { type: "url", value: "https://example.com/monograph" } },
      ],
    },
  },
  "core.footer/editorial-signature": {
    options: { showSocials: true, showRules: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "travertine-ink",
      fontPairingId: "quiet-luxury",
    },
    sampleBrand: {
      name: "Maison Verveine",
      phone: "+33 1 55 55 01 48",
      email: "concierge@maisonverveine.example",
      address: "18 Rue du Mail\n75002 Paris",
      hours: "Private appointments · Tuesday to Saturday",
      instagram: "@maisonverveine",
    },
    data: {
      summary:
        "Hospitality architecture, private sanctuaries, and tactile limestone interiors shaped for stillness and longevity.",
      copyright: "© 2026 {{name}} · All inquiries by private appointment.",
      quickLinks: [
        { id: "ql-atelier", label: "Atelier", target: { type: "page", value: STUDIO_PAGE_ID } },
        { id: "ql-residences", label: "Residences", target: { type: "page", value: STUDIO_ABOUT_PAGE_ID } },
        { id: "ql-correspondence", label: "Correspondence", target: { type: "email", value: "concierge@maisonverveine.example" } },
      ],
    },
  },
  "core.hero/split-photo": {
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
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        color: "neutral",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
    },
  },
  "core.hero/cinematic-video": {
    options: { scrubVideo: true, showProgress: true, contentAlign: "left" },
    data: { eyebrow: "Independent practice", heading: "A quieter kind of arrival.", body: "An immersive opener for stories with a strong sense of place.",
      closingTagline: "Stay a little longer.", primaryCtaLabel: "Explore the studio",
      media: { url: "/v3-assets/noctis/city-opens.webp", alt: "Blue-toned subway carriage" }, videoUrl: "/v3-assets/noctis/city-opens.mp4" },
    buttons: { primary: { style: "outline", link: { type: "page", value: STUDIO_ABOUT_PAGE_ID } } },
  },
  "core.hero/depth-layer": {
    sampleBrand: {
      name: "Solvane", phone: "+1 (202) 555-0147", email: "studio@solvane.example",
    },
    recommendedDesign: { theme: "light", paletteId: "travertine-ink", fontPairingId: "editorial-sans" },
    options: { showEyebrow: true, showArrival: true },
    data: {
      eyebrow: "Architecture · Design Practice",
      heading: "Architecture with a quieter presence.",
      body: "Homes shaped by their setting, built around the way you live.",
      primaryCtaLabel: "Explore the practice",
      secondaryCtaLabel: "Start a conversation",
      media: { url: DEPTH_BACKGROUND, alt: "A modern travertine courtyard residence lit warmly at dusk", focalPoint: { x: 0.56, y: 0.5 } },
      foreground: { url: DEPTH_FOREGROUND, alt: "Aligned architectural cutout from the background photograph" },
    },
    buttons: {
      primary: { style: "solid", shape: "pill", size: "medium", color: "custom", customColor: "#F3F0E9", icon: { name: "arrow-right", position: "right" }, link: { type: "page", value: STUDIO_ABOUT_PAGE_ID } },
      secondary: { style: "link", shape: "square", size: "medium", link: { type: "email", value: "studio@solvane.example" } },
    },
  },
  "core.hero/immersive": {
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
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
    },
  },
  "core.hero/centered": {
    options: { showEyebrow: true, density: "narrow" },
    data: {
      eyebrow: "Monograph · 2014–2026",
      heading: "Enduring spaces built around natural light",
      body: "An architectural practice dedicated to quiet material honesty, regional timber joinery, and restrained civic form.",
      primaryCtaLabel: "Request Monograph",
    },
    buttons: {
      primary: {
        style: "solid",
        shape: "square",
        size: "large",
        color: "brand",
        icon: { name: "arrow-right", position: "right" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
    },
  },
  "core.hero/typographic-monument": {
    options: { showEyebrow: true, headerLayout: "split" },
    recommendedDesign: {
      theme: "light",
      paletteId: "obsidian-ivory",
      fontPairingId: "swiss-grotesk",
    },
    sampleBrand: {
      name: "Kinetik Form",
      phone: "+1 (212) 555-0194",
      email: "studio@kinetikform.example",
      address: "84 Mercer Street, New York, NY 10012",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "Industrial & Spatial Design · New York",
      heading: "Ideas made impossible to ignore.",
      body: "Kinetik Form builds physical architecture, exhibition systems, and tactile brand environments engineered for unmistakable clarity.",
      primaryCtaLabel: "View Selected Works",
      secondaryCtaLabel: "Studio Capabilities",
      media: {
        url: "/v3-assets/heroes/monument-architecture.jpg",
        alt: "Cantilevered raw architectural concrete pavilion casting crisp diagonal sunlight shadows across a limestone plaza",
        focalPoint: { x: 0.5, y: 0.48 },
      },
    },
    buttons: {
      primary: {
        style: "solid",
        shape: "square",
        size: "large",
        color: "brand",
        icon: { name: "arrow-right", position: "right" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        color: "neutral",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
    },
  },
  "core.hero/editorial-mosaic": {
    options: { showEyebrow: true, showCaptions: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "travertine-ink",
      fontPairingId: "quiet-luxury",
    },
    sampleBrand: {
      name: "Atelier Soren",
      phone: "+1 (415) 555-0162",
      email: "atelier@ateliersoren.example",
      address: "312 Jackson Street, San Francisco, CA 94111",
      hours: "By studio appointment",
    },
    data: {
      eyebrow: "Interior Architecture · San Francisco",
      heading: "Spaces that feel like you.",
      body: "Atelier Soren composes calm residential interiors from limewash plaster, European white oak, and bespoke stone joinery shaped for unhurried living.",
      primaryCtaLabel: "Explore Residences",
      secondaryCtaLabel: "Material Library",
      media: {
        url: "/v3-assets/heroes/muse-interior-tall.jpg",
        alt: "Minimalist limewash interior salon with sculptural chair, travertine plinth, and natural linen drapery",
        focalPoint: { x: 0.5, y: 0.45 },
      },
      caption: "Plate 01 · Pacific Heights residence, limewash & linen",
      secondaryMedia: {
        url: "/v3-assets/heroes/muse-material-detail.jpg",
        alt: "Handcrafted ceramic vessel and warm brushed brass lamp on honed limestone beside walnut millwork",
        focalPoint: { x: 0.5, y: 0.5 },
      },
      secondaryCaption: "Plate 02 · Honed travertine & brushed brass study",
    },
    buttons: {
      primary: {
        style: "solid",
        shape: "square",
        size: "large",
        color: "brand",
        icon: { name: "arrow-right", position: "right" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        color: "neutral",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
    },
  },
  "core.hero/human-portrait": {
    options: { mediaPosition: "right", portraitFrame: "soft-arch", showEyebrow: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "alabaster-bronze",
      fontPairingId: "modern-professional",
    },
    sampleBrand: {
      name: "Linden Dental Studio",
      phone: "+1 (617) 555-0138",
      email: "care@lindendental.example",
      address: "118 Newbury Street, Boston, MA 02116",
      hours: "Mon–Fri · 8:00 AM – 5:30 PM",
    },
    data: {
      eyebrow: "Linden Dental Studio · Back Bay",
      heading: "Exceptional care. A more personal experience.",
      body: "Thoughtful preventive and restorative dentistry delivered in a calm, unhurried studio designed around comfort, clarity, and lasting oral health.",
      trustNote: "Preventive, restorative & family care · Welcoming new patients",
      primaryCtaLabel: "Book a Consultation",
      secondaryCtaLabel: "Meet Dr. Hannah Cole",
      media: {
        url: "/v3-assets/heroes/persona-clinician.jpg",
        alt: "Welcoming clinician portrait inside a sunlit oak and natural stone studio",
        focalPoint: { x: 0.5, y: 0.3 },
      },
    },
    buttons: {
      primary: {
        style: "solid",
        shape: "rounded",
        size: "large",
        color: "brand",
        icon: { name: "calendar", position: "left" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "rounded",
        size: "large",
        color: "neutral",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
    },
  },
  "core.hero/framed-cinematic": {
    options: { showEyebrow: true, frameSurface: "mat" },
    recommendedDesign: {
      theme: "light",
      paletteId: "alabaster-bronze",
      fontPairingId: "timeless-elegance",
    },
    sampleBrand: {
      name: "Villa Maris",
      phone: "+1 (805) 555-0175",
      email: "concierge@villamaris.example",
      address: "420 Coastline Terrace, Santa Barbara, CA 93101",
      hours: "Check-in 3:00 PM · Check-out 12:00 PM",
    },
    data: {
      eyebrow: "Coastal Sanctuary · Eighteen Suites",
      heading: "Somewhere to simply be.",
      body: "Set above quiet cypress terraces and limestone courts, Villa Maris offers sunlit suites, coastal dining, and unhurried days by the sea.",
      primaryCtaLabel: "Reserve Your Stay",
      secondaryCtaLabel: "Explore Suites",
      media: {
        url: "/v3-assets/heroes/canvas-hospitality.jpg",
        alt: "Limestone colonnade overlooking a serene reflecting pool and coastal hills in golden afternoon light",
        focalPoint: { x: 0.5, y: 0.52 },
      },
      caption: "East Courtyard Colonnade · Golden hour reflection pool & coastal terrace",
    },
    buttons: {
      primary: {
        style: "solid",
        shape: "square",
        size: "large",
        color: "brand",
        icon: { name: "arrow-right", position: "right" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        color: "neutral",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
    },
  },
  "core.hero/asymmetric-statement": {
    options: { mediaSide: "right", showEyebrow: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "obsidian-ivory",
      fontPairingId: "avant-editorial",
    },
    sampleBrand: {
      name: "Kuro Studio",
      phone: "+1 (323) 555-0181",
      email: "hello@kurostudio.example",
      address: "910 Mateo Street, Los Angeles, CA 90021",
      hours: "Mon–Fri · 10:00 AM – 6:30 PM",
    },
    data: {
      eyebrow: "Direction & Spatial Objects · Los Angeles",
      heading: "Different by design.",
      body: "Kuro Studio directs identity systems, architectural installations, and sculpted editions for cultural founders unwilling to blend into noise.",
      primaryCtaLabel: "Commission a Project",
      secondaryCtaLabel: "Archive",
      media: {
        url: "/v3-assets/heroes/avant-sculpture.jpg",
        alt: "Minimalist sculptural travertine block and brushed bronze arch resting against dark plaster",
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
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        color: "neutral",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
    },
  },
  "core.hero/editorial-directory": {
    options: { showEyebrow: false, mediaPosition: "left", showPrimaryAction: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "rose-editorial",
      fontPairingId: "fashion-editorial",
    },
    sampleBrand: {
      name: "Serenity Glow Studio",
      phone: "+1 (310) 555-0192",
      email: "hello@serenityglow.example",
      address: "428 North Canon Drive\nBeverly Hills, CA 90210",
      hours: "Tue–Sat · 9:30 AM – 6:30 PM",
    },
    data: {
      eyebrow: "Skin · Hair · Nails · Makeup",
      heading: "Beauty in Every Detail",
      body: "Step into a World of Elegance & Care",
      primaryCtaLabel: "Explore Treatments",
      secondaryCtaLabel: "Our Sanctuary",
      media: {
        url: "/v3-assets/serenity-glow/hero-beauty.jpg",
        alt: "Close-up editorial skincare profile portrait with luminous dewy skin and closed eyes in warm studio light",
        focalPoint: { x: 0.5, y: 0.45 },
      },
      items: [
        {
          id: "dir-hair",
          title: "Balayage & Haircare Treatments",
          link: { type: "page", value: STUDIO_PAGE_ID },
          emphasis: "normal",
        },
        {
          id: "dir-nails",
          title: "Nail Enhancements & Gel Polish",
          link: { type: "page", value: STUDIO_PAGE_ID },
          emphasis: "normal",
        },
        {
          id: "dir-skin",
          title: "Deep Cleansing & Rejuvenating Facials",
          link: { type: "page", value: STUDIO_PAGE_ID },
          emphasis: "featured",
        },
        {
          id: "dir-makeup",
          title: "Glamorous & Natural Makeup Looks",
          link: { type: "page", value: STUDIO_PAGE_ID },
          emphasis: "normal",
        },
      ],
    },
    buttons: {
      primary: {
        style: "solid",
        shape: "square",
        size: "large",
        color: "brand",
        icon: { name: "arrow-right", position: "right" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        color: "neutral",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
    },
  },
  "core.services/cards": {
    options: { columns: 3 },
    data: {
      eyebrow: "Capabilities",
      heading: "Measured work from siting to custom millwork",
      items: [
        {
          id: "svc-siting",
          title: "Site & Feasibility",
          description:
            "Topographic analysis, solar orientation studies, and coastal zoning coordination prior to land acquisition.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "svc-residences",
          title: "Private Residences",
          description:
            "Bespoke single-family homes and courtyard retreats detailed for multi-generational permanence.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "svc-civic",
          title: "Cultural Pavilions",
          description:
            "Small-scale galleries, winemaking estates, and tranquil hospitality environments rooted in craft.",
        },
      ],
    },
  },
  "core.about/manifesto": {
    options: { showEyebrow: true, alignment: "asymmetric" },
    recommendedDesign: {
      theme: "light",
      paletteId: "obsidian-ivory",
      fontPairingId: "swiss-grotesk",
    },
    sampleBrand: {
      name: "Kinetik Form",
      phone: "+1 (212) 555-0194",
      email: "studio@kinetikform.example",
      address: "84 Mercer Street, New York, NY 10012",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "Studio Philosophy · 01",
      heading: "Good design begins with a better question.",
      body: "Before we draw an elevation or specify a stone slab, we interrogate how a place should feel ten winters from now. Clarity comes from removing every gesture that only serves spectacle.",
      secondaryBody: "Working intentionally with ten commissions a year allows principals to stay close to siting, structural rhythm, and every hand-finished joint.",
      ctaLabel: "Read Our Monograph",
    },
    buttons: {
      cta: {
        style: "outline",
        shape: "square",
        size: "medium",
        icon: { name: "arrow-right", position: "right" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
    },
  },
  "core.about/editorial-narrative": {
    options: { mediaPosition: "left", showEyebrow: true, showCaption: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "travertine-ink",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Atelier Soren",
      phone: "+1 (415) 555-0162",
      email: "atelier@ateliersoren.example",
      address: "312 Jackson Street, San Francisco, CA 94111",
      hours: "By studio appointment",
    },
    data: {
      eyebrow: "Our Story · Founded 2014",
      heading: "Twelve years shaping sunlit sanctuaries in limestone and oak.",
      body: "Founded in San Francisco with workshops across the Mediterranean basin, {{name}} treats interior architecture as quiet choreography between daylight, shadow, and enduring natural materials.",
      secondaryBody: "Each room begins as a physical study in plaster, pale timber, and raw brass — tested against morning sun before full-scale millwork begins.",
      ctaLabel: "Visit the Studio",
      media: {
        url: "/v3-assets/sections/about-narrative-courtyard.jpg",
        alt: "Warm sunlit limestone courtyard archway and sculpted white oak bench in quiet Mediterranean light",
        focalPoint: { x: 0.5, y: 0.45 },
      },
      caption: "Plate 04 · Courtyard passage study in honed limestone & European white oak",
    },
    buttons: {
      cta: {
        style: "outline",
        shape: "square",
        size: "medium",
        icon: { name: "arrow-right", position: "right" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
    },
  },
  "core.about/split-details": {
    options: { mediaPosition: "right", showEyebrow: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "slate-stone",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Alder & Co.",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "Our Practice",
      heading: "Measured clarity at every step",
      body: "Thoughtful preparation and transparent guidance shape every stage of our work together.",
      items: [
        {
          id: "detail-clarity",
          title: "Plain language",
          description: "Written summaries and clear options before any major commitment begins.",
        },
        {
          id: "detail-craft",
          title: "Senior attention",
          description: "Experienced specialists stay directly involved from first consultation through completion.",
        },
        {
          id: "detail-continuity",
          title: "Built to last",
          description: "Disciplined materials, calm environments, and relationships designed around continuity.",
        },
      ],
      media: {
        url: "/v3-assets/sections/portfolio-service-spatial.jpg",
        alt: "Sunlight falling across warm timber table and architectural samples",
        focalPoint: { x: 0.5, y: 0.5 },
      },
    },
  },
  "core.stats/metric-band": {
    options: { showEyebrow: false, columns: 4 },
    recommendedDesign: {
      theme: "light",
      paletteId: "slate-stone",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "By the Numbers",
      heading: "",
      items: [
        { id: "stat-years", value: "15+ years", label: "Practice heritage" },
        { id: "stat-clients", value: "4,000+", label: "Clients served" },
        { id: "stat-rating", value: "4.9 rating", label: "Verified reviews" },
        { id: "stat-access", value: "Same-day", label: "Priority consultations" },
      ],
    },
  },
  "core.team/cards": {
    options: { showEyebrow: true, showBio: true, columns: 3, aspectRatio: "landscape" },
    recommendedDesign: {
      theme: "light",
      paletteId: "slate-stone",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Alder & Associates",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "Leadership",
      heading: "Meet the principals",
      intro: "An experienced team dedicated to calm communication and meticulous craft.",
      items: [
        {
          id: "team-1",
          image: {
            url: "/v3-assets/heroes/persona-clinician.jpg",
            alt: "Lead specialist smiling warmly in a naturally lit studio",
            focalPoint: { x: 0.5, y: 0.2 },
          },
          name: "Clara Bennett",
          role: "Managing Principal",
          bio: "Twelve years leading complex residential and specialist engagements with an emphasis on clarity.",
        },
        {
          id: "team-2",
          image: {
            url: "/v3-assets/crown-blade/barber.jpg",
            alt: "Senior partner portrait against warm neutral backdrop",
            focalPoint: { x: 0.5, y: 0.2 },
          },
          name: "David Park",
          role: "Senior Director",
          bio: "Focused on restorative planning, quiet detail, and unhurried client consultations.",
        },
        {
          id: "team-3",
          image: {
            url: "/v3-assets/serenity-glow/skin-ritual.jpg",
            alt: "Specialist practitioner portrait in soft daylight",
            focalPoint: { x: 0.5, y: 0.25 },
          },
          name: "Maya Lin",
          role: "Studio Lead",
          bio: "Dedicated to welcoming first-time visitors and building thoughtful long-term routines.",
        },
      ],
    },
  },
  "core.team/editorial-portraits": {
    options: {
      columns: 3,
      showEyebrow: true,
      showIntro: true,
      showPhotos: true,
      showBio: false,
      showItemNumbers: false,
      showLinks: true,
      aspectRatio: "tall",
    },
    recommendedDesign: {
      theme: "light",
      paletteId: "travertine-ink",
      fontPairingId: "quiet-luxury",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "THE PEOPLE BEHIND OUR WORK",
      heading: "Expertise with a human touch.",
      intro: "Different perspectives. Shared values. A commitment to exceptional work.",
      items: [
        {
          id: "team-olivia",
          image: {
            url: "/v3-assets/heroes/persona-clinician.jpg",
            alt: "Editorial portrait of Olivia Bennett, Founder & Director, in warm natural studio light",
            focalPoint: { x: 0.5, y: 0.25 },
          },
          name: "Olivia Bennett",
          role: "Founder & Director",
          bio: "Fifteen years leading residential, clinical, and bespoke studio commissions with calm clarity.",
          linkLabel: "View profile",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "team-daniel",
          image: {
            url: "/v3-assets/crown-blade/barber.jpg",
            alt: "Editorial portrait of Daniel Morgan, Senior Specialist, against a muted studio wall",
            focalPoint: { x: 0.5, y: 0.2 },
          },
          name: "Daniel Morgan",
          role: "Senior Specialist",
          bio: "Guides strategy, spatial detailing, and disciplined delivery across principal client engagements.",
          linkLabel: "View profile",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "team-sophia",
          image: {
            url: "/v3-assets/sections/testimonial-founder-portrait.jpg",
            alt: "Editorial portrait of Sophia Ellis, Client Experience, beside textured limewash plaster",
            focalPoint: { x: 0.5, y: 0.25 },
          },
          name: "Sophia Ellis",
          role: "Client Experience",
          bio: "Coordinates onboarding, scheduling, and attentive care at every step of the relationship.",
          linkLabel: "View profile",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
      ],
    },
  },
  "core.services/list": {
    data: {
      heading: "Architectural Disciplines",
      intro: "Integrated from schematic siting through furniture and bronze hardware specification.",
      items: [
        {
          id: "disc-master",
          title: "Architectural Design",
          description: "Comprehensive schematic design, permitting, structural coordination, and construction administration.",
        },
        {
          id: "disc-interiors",
          title: "Interior Architecture",
          description: "Spatial sequencing, acoustic plaster palettes, stone masonry, and custom lighting layouts.",
        },
        {
          id: "disc-millwork",
          title: "Custom Millwork & Objects",
          description: "Quarter-sawn white oak casework and bronze architectural details fabricated with local workshops.",
        },
      ],
    },
  },
  "core.services/editorial-index": {
    options: { showEyebrow: true, showNumbers: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "obsidian-ivory",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Atelier Soren",
      phone: "+1 (415) 555-0162",
      email: "atelier@ateliersoren.example",
      address: "312 Jackson Street, San Francisco, CA 94111",
      hours: "By studio appointment",
    },
    data: {
      eyebrow: "Capabilities Index",
      heading: "Disciplines shaped for quiet permanence.",
      intro: "Every commission moves fluidly between architecture, interior rooms, and bespoke object fabrication.",
      items: [
        {
          id: "idx-architecture",
          title: "Private Residential Architecture",
          description: "Full-scope architectural siting, massing studies, permitting, and construction observation from first sketch through handover.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "idx-interiors",
          title: "Bespoke Interior Direction",
          description: "Calm room sequences defined by limewash walls, honed stone surfaces, textile curation, and natural daylight.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "idx-hospitality",
          title: "Boutique Hospitality & Cultural",
          description: "Intimate destination properties, tasting rooms, and gallery environments built around regional craft.",
          link: { type: "page", value: STUDIO_PAGE_ID },
        },
        {
          id: "idx-editions",
          title: "Architectural Millwork & Hardware",
          description: "Site-specific white oak cabinetry, carved travertine basins, and patinated bronze fixtures produced with master fabricators.",
        },
      ],
    },
  },
  "core.services/visual-portfolio": {
    options: { layoutStyle: "editorial-grid", aspectRatio: "portrait", showEyebrow: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "travertine-ink",
      fontPairingId: "quiet-luxury",
    },
    sampleBrand: {
      name: "Atelier Soren",
      phone: "+1 (415) 555-0162",
      email: "atelier@ateliersoren.example",
      address: "312 Jackson Street, San Francisco, CA 94111",
      hours: "By studio appointment",
    },
    data: {
      eyebrow: "Practice & Scope",
      heading: "Three scales of architectural craft.",
      intro: "A single point of creative direction guiding spatial planning, interior finishes, and sculpted custom objects.",
      items: [
        {
          id: "vp-spatial",
          image: {
            url: "/v3-assets/sections/portfolio-service-spatial.jpg",
            alt: "Architectural basswood scale model, honed travertine, and patinated bronze samples on an oak table",
            focalPoint: { x: 0.5, y: 0.45 },
          },
          title: "Spatial Planning & Architecture",
          description: "Daylight studies, structural grids, and tactile scale models charting how every volume meets its landscape.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "vp-interiors",
          image: {
            url: "/v3-assets/sections/portfolio-service-interiors.jpg",
            alt: "Minimalist bespoke dining gallery with solid European oak table, linen seating, and soft limewash walls",
            focalPoint: { x: 0.5, y: 0.48 },
          },
          title: "Curated Interior Living",
          description: "Quietly proportioned living rooms and dining salons composed from limewash, oak, and unlacquered brass.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "vp-objects",
          image: {
            url: "/v3-assets/sections/portfolio-service-objects.jpg",
            alt: "Custom patinated brass wall sconce casting soft light across honed travertine and fluted walnut",
            focalPoint: { x: 0.5, y: 0.5 },
          },
          title: "Bespoke Fixtures & Millwork",
          description: "Tailored bronze luminaires, fluted timber casework, and stone monoliths crafted specifically for each address.",
          link: { type: "page", value: STUDIO_PAGE_ID },
        },
      ],
    },
  },
  "core.gallery/expanding-panels": {
    data: {
      heading: "Explore the collection",
      items: [
        { id:"pool", title:"The Pool Court", image:{ url:"/v3-assets/sections/gallery-villa-pool.jpg", alt:"Villa and pool courtyard" } },
        { id:"library", title:"Timber Library", image:{ url:"/v3-assets/sections/gallery-timber-library.jpg", alt:"A timber-lined library" } },
        { id:"stairs", title:"The Lightwell", image:{ url:"/v3-assets/sections/gallery-staircase-light.jpg", alt:"Staircase in natural light" } },
      ],
    },
  },
  "core.hero/split-feature": {
    data: {
      heading:"Find your next place.",
      body:"Considered spaces in remarkable settings.",
      media:{ url:"/v3-assets/sections/gallery-villa-pool.jpg", alt:"Villa and pool courtyard" },
      featureEyebrow:"In focus", featureTitle:"Explore the collection",
      featureMedia:{ url:"/v3-assets/sections/gallery-timber-library.jpg", alt:"A timber-lined library" },
      items:[],
    },
  },
  "core.services/link-tiles": {
    data: { heading:"Explore by collection", items:[
      {id:"all",title:"View all",link:{type:"page",value:STUDIO_PAGE_ID}},
      {id:"contact",title:"Get in touch",link:{type:"page",value:STUDIO_PAGE_ID}},
    ] },
  },
  "core.gallery/curated-mosaic": {
    options: { showEyebrow: true, showIntro: true, showCaptions: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "travertine-ink",
      fontPairingId: "quiet-luxury",
    },
    sampleBrand: {
      name: "Atelier Soren",
      phone: "+1 (415) 555-0162",
      email: "atelier@ateliersoren.example",
      address: "312 Jackson Street, San Francisco, CA 94111",
      hours: "By studio appointment",
    },
    data: {
      eyebrow: "Selected Plates · 2023–2026",
      heading: "Light, stone, and quiet proportion",
      intro:
        "A visual index of recent residential pavilions, courtyard rooms, and bespoke joinery photographed at natural solar intervals.",
      items: [
        {
          id: "gal-villa-pool",
          image: {
            url: "/v3-assets/sections/gallery-villa-pool.jpg",
            alt: "Honed travertine pavilion overlooking a still courtyard reflecting pool with an olive tree",
            focalPoint: { x: 0.5, y: 0.48 },
          },
          title: "Olea Courtyard Pavilion",
          caption: "Honed Roman travertine colonnade and still-water terrace framed for late afternoon shade.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "gal-timber-library",
          image: {
            url: "/v3-assets/sections/gallery-timber-library.jpg",
            alt: "Minimalist white oak architectural library room with linen chair and morning daylight",
            focalPoint: { x: 0.5, y: 0.45 },
          },
          title: "Napa Oak Reading Room",
          caption: "Quarter-sawn white oak millwork and limewash plaster alcove overlooking vineyard terraces.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "gal-staircase",
          image: {
            url: "/v3-assets/sections/gallery-staircase-light.jpg",
            alt: "Monolithic limewash plaster and pale limestone staircase illuminated by overhead daylight",
            focalPoint: { x: 0.5, y: 0.5 },
          },
          title: "Mercer Street Stair",
          caption: "Continuous sculpted plaster balustrade carved beneath a north-facing clerestory lantern.",
        },
        {
          id: "gal-salon",
          image: {
            url: "/v3-assets/sections/portfolio-service-interiors.jpg",
            alt: "Minimalist bespoke dining gallery with solid European oak table and soft limewash walls",
            focalPoint: { x: 0.5, y: 0.5 },
          },
          title: "Sonoma Dining Gallery",
          caption: "Custom five-meter European oak dining table paired with unlacquered brass hardware.",
        },
      ],
    },
  },
  "core.gallery/project-journal": {
    options: { showEyebrow: true, showIntro: true, showMetadata: true, alternateLayout: true },
    recommendedDesign: {
      theme: "light",
      paletteId: "warm-linen",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300, Portland, OR 97209",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "Monograph Log",
      heading: "Works documented in situ",
      intro:
        "Completed residential and cultural commissions recorded across seasonal daylight, material weathering, and site topography.",
      items: [
        {
          id: "pj-nehalem",
          image: {
            url: "/v3-assets/sections/gallery-villa-pool.jpg",
            alt: "Travertine courtyard residence beside calm reflecting basin",
            focalPoint: { x: 0.5, y: 0.5 },
          },
          title: "Dundee Hills Courtyard House",
          metadata: "2025 · Willamette Valley · Private Residence",
          caption:
            "Arranged around a sheltered central water court, low travertine walls temper valley winds while drawing winter sun deep into the living gallery.",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "pj-mercer",
          image: {
            url: "/v3-assets/sections/gallery-staircase-light.jpg",
            alt: "Sculpted limewash staircase with pale limestone treads in crisp daylight",
            focalPoint: { x: 0.5, y: 0.45 },
          },
          title: "Laurelhurst Timber & Plaster Annex",
          metadata: "2024 · Portland, Oregon · Adaptive Addition",
          caption:
            "A quiet two-level library and studio addition anchored by a monolithic plaster stair that acts as a daylight chimney across both floors.",
          link: { type: "page", value: STUDIO_PAGE_ID },
        },
        {
          id: "pj-library",
          image: {
            url: "/v3-assets/sections/gallery-timber-library.jpg",
            alt: "Quiet white oak reading salon with floor-to-ceiling joinery",
            focalPoint: { x: 0.5, y: 0.46 },
          },
          title: "Cascade Study & Archive",
          metadata: "2024 · Hood River · Study & Millwork",
          caption:
            "Floor-to-ceiling Oregon white oak shelving paired with acoustic wool upholstery and concealed brass reading luminaires.",
        },
      ],
    },
  },
  "core.testimonials/signature-quote": {
    options: { showEyebrow: true, showPortrait: true, align: "left" },
    recommendedDesign: {
      theme: "light",
      paletteId: "warm-linen",
      fontPairingId: "timeless-elegance",
    },
    sampleBrand: {
      name: "Maison Verveine",
      phone: "+33 1 55 55 01 48",
      email: "concierge@maisonverveine.example",
      address: "18 Rue du Mail, 75002 Paris",
      hours: "By appointment",
    },
    data: {
      eyebrow: "Sample Patron Reflection",
      quote:
        "From our earliest walk across the hillside parcel to the evening we first lit the hearth, every proportion felt inevitable—calm in winter mist and luminous in late summer.",
      author: "Hélène Marchand",
      role: "Illustrative Sample Patron · Willamette Courtyard Commission",
      portrait: {
        url: "/v3-assets/sections/testimonial-founder-portrait.jpg",
        alt: "Portrait of illustrative patron beside a warm limewash architectural wall",
        focalPoint: { x: 0.5, y: 0.25 },
      },
    },
  },
  "core.testimonials/editorial-voices": {
    options: { showEyebrow: true, showPortrait: true, columns: 2 },
    recommendedDesign: {
      theme: "light",
      paletteId: "slate-stone",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300, Portland, OR 97209",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "Illustrative Endorsements",
      heading: "Perspectives from collaborators and patrons",
      items: [
        {
          id: "voice-1",
          quote:
            "Their drawings carry a rare discipline: builders immediately understand every junction, leaving room on site for craft rather than improvisation.",
          author: "Thomas Lindberg",
          role: "Fictional General Contractor · Cascade Timberworks",
        },
        {
          id: "voice-2",
          quote:
            "We asked for a sanctuary that aged gracefully without ornament. Four seasons in, the cedar and limewash feel even quieter than opening day.",
          author: "Claire & Julian Vance",
          role: "Fictional Residential Patrons · Manzanita Cliff House",
          portrait: {
            url: "/v3-assets/sections/testimonial-founder-portrait.jpg",
            alt: "Editorial portrait against warm limewash plaster wall",
            focalPoint: { x: 0.5, y: 0.25 },
          },
        },
        {
          id: "voice-3",
          quote:
            "Working alongside their daylight team elevated our planting plan from backdrop to primary spatial threshold.",
          author: "Maren Solberg",
          role: "Fictional Landscape Architect · North Coast Ecology",
        },
        {
          id: "voice-4",
          quote:
            "Every material choice had an enduring reason behind it—never trend-driven, always anchored in climate and touch.",
          author: "David Chen",
          role: "Fictional Cultural Director · Laurelhurst Foundation",
        },
      ],
    },
  },
  "core.testimonials/review-grid": {
    options: {
      columns: 2,
      showEyebrow: true,
      showIntro: true,
      showRatings: true,
      showPortrait: false,
      showRole: true,
      showItemNumbers: false,
    },
    recommendedDesign: {
      theme: "light",
      paletteId: "warm-linen",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300, Portland, OR 97209",
      hours: "Mon–Fri · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "CLIENT EXPERIENCES",
      heading: "Good work. Lasting relationships.",
      items: [
        {
          id: "review-1",
          quote: "Every detail was considered. The entire experience felt effortless from beginning to end.",
          author: "Charlotte M.",
          role: "Private client",
          rating: "5",
        },
        {
          id: "review-2",
          quote: "A genuinely thoughtful team that understood exactly what we were looking for.",
          author: "James R.",
          role: "Business owner",
          rating: "5",
        },
        {
          id: "review-3",
          quote: "Professional, attentive and refreshingly easy to work with.",
          author: "Amelia T.",
          role: "Private client",
          rating: "4",
        },
        {
          id: "review-4",
          quote: "The results exceeded our expectations. We couldn't be happier.",
          author: "William S.",
          role: "Returning client",
          rating: "5",
        },
      ],
    },
  },
  "core.cta/grand-statement": {
    options: { showEyebrow: true, align: "left" },
    recommendedDesign: {
      theme: "light",
      paletteId: "obsidian-ivory",
      fontPairingId: "swiss-grotesk",
    },
    sampleBrand: {
      name: "Kinetik Form",
      phone: "+1 (212) 555-0142",
      email: "studio@kinetikform.example",
      address: "42 Crosby Street, New York, NY 10013",
      hours: "Mon–Fri · 9:30 AM – 6:00 PM",
    },
    data: {
      eyebrow: "2026–2027 Commissions Open",
      heading: "Begin a quiet architectural conversation",
      body:
        "We accept four residential and cultural commissions each year so principal partners remain deeply involved from site walk to handover.",
      primaryCtaLabel: "Schedule a Studio Call",
      secondaryCtaLabel: "Download Practice Dossier",
    },
    buttons: {
      primary: {
        style: "solid",
        shape: "square",
        size: "large",
        icon: { name: "arrow-right", position: "right" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        link: { type: "email", value: "studio@kinetikform.example" },
      },
    },
    buttonGroups: {
      actions: {
        align: "left",
        gap: "default",
        order: ["primary", "secondary"],
      },
    },
  },
  "core.cta/cinematic-invitation": {
    options: { showEyebrow: true, align: "center" },
    recommendedDesign: {
      theme: "dark",
      paletteId: "obsidian-ivory",
      fontPairingId: "quiet-luxury",
    },
    sampleBrand: {
      name: "Atelier Soren",
      phone: "+1 (415) 555-0162",
      email: "atelier@ateliersoren.example",
      address: "312 Jackson Street, San Francisco, CA 94111",
      hours: "By studio appointment",
    },
    data: {
      eyebrow: "Private Feasibility Studies",
      heading: "Shape a sanctuary built for generations",
      body:
        "Share your land survey or renovation brief to arrange an unhurried initial consultation with our senior architectural directors.",
      primaryCtaLabel: "Request Private Consultation",
      secondaryCtaLabel: "Explore Selected Works",
      media: {
        url: "/v3-assets/sections/cta-twilight-sanctuary.jpg",
        alt: "Warmly illuminated cedar and glass sanctuary pavilion at twilight framed by evergreens",
        focalPoint: { x: 0.5, y: 0.55 },
      },
    },
    buttons: {
      primary: {
        style: "solid",
        shape: "square",
        size: "large",
        icon: { name: "calendar", position: "left" },
        link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      },
      secondary: {
        style: "outline",
        shape: "square",
        size: "large",
        link: { type: "page", value: STUDIO_PAGE_ID },
      },
    },
    buttonGroups: {
      actions: {
        align: "center",
        gap: "default",
        order: ["primary", "secondary"],
      },
    },
  },
  "core.contact/editorial-contact": {
    data: {
      eyebrow: "GET IN TOUCH",
      heading: "Let’s talk about what’s next.",
      body: "Tell us a little about what you have in mind. We’ll help you find the right next step.",
      contactRows: [
        { id: "row-email", source: "email" },
        { id: "row-phone", source: "phone" },
        { id: "row-address", source: "address" },
        { id: "row-hours", source: "hours" },
      ],
    },
  },
  "core.contact/studio-directory": {
    options: {
      showEyebrow: true,
      showAddress: true,
      showPhone: true,
      showEmail: true,
      showHours: true,
      showPhoto: true,
    },
    recommendedDesign: {
      theme: "light",
      paletteId: "slate-stone",
      fontPairingId: "modern-professional",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
      hours: "Monday – Friday · 9:00 AM – 6:00 PM\nSaturdays by private appointment",
    },
    data: {
      eyebrow: "Correspondence & Visits",
      heading: "Visit the Portland studio",
      body:
        "Our material library and daylight modeling room are open to prospective patrons and collaborators by prior arrangement.",
      ctaLabel: "Write to the Studio",
      directionsLabel: "View studio overview",
      directionsLink: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
      media: {
        url: "/v3-assets/sections/portfolio-service-spatial.jpg",
        alt: "Architectural scale model and material samples on white oak table in Portland studio",
        focalPoint: { x: 0.5, y: 0.45 },
      },
      contactRows: [
        { id: "row-address", source: "address" },
        { id: "row-phone", source: "phone" },
        { id: "row-email", source: "email" },
        { id: "row-hours", source: "hours" },
      ],
    },
    buttons: {
      cta: {
        style: "outline",
        shape: "square",
        size: "medium",
        icon: { name: "mail", position: "left" },
        link: { type: "email", value: "studio@alderarchitecture.example" },
      },
    },
  },
  "core.contact/editorial-enquiry": {
    options: {
      showEyebrow: true,
      showBrandDetails: true,
      showPhoneField: true,
      requirePhone: false,
      showSubjectField: true,
    },
    recommendedDesign: {
      theme: "light",
      paletteId: "warm-linen",
      fontPairingId: "modern-editorial",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
      hours: "Monday – Friday · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "New Commission Brief",
      heading: "Initiate a project enquiry",
      body:
        "Outline your site location, approximate schedule, and architectural aspirations. Direct emails are answered within two studio days.",
      contactRows: [
        { id: "row-email", source: "email" },
        { id: "row-phone", source: "phone" },
        { id: "row-address", source: "address" },
      ],
      nameLabel: "Full Name",
      emailLabel: "Email Address",
      phoneLabel: "Telephone (Optional)",
      subjectLabel: "Commission Scope & Timeline",
      messageLabel: "Site & Project Notes",
      submitLabel: "Validate Enquiry Preview",
      demoNotice:
        "Demonstration preview only — submissions validate locally in your browser and are not transmitted or stored. Contact {{email}} directly for real studio enquiries.",
    },
  },
  "core.contact/multi-office": {
    options: { showEyebrow: false, columns: 4 },
    recommendedDesign: {
      theme: "light",
      paletteId: "paper-vermilion",
      fontPairingId: "monograph-serif",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
      hours: "Monday to Friday · 9:00 AM – 6:00 PM",
    },
    data: {
      items: [
        {
          id: "off-portland",
          title: "Portland Studio",
          line1: "418 NW 11th Ave, Suite 300, Portland",
          line2: "+1 (503) 555-0148",
          line3: "portland@alderarchitecture.example",
        },
        {
          id: "off-seattle",
          title: "Seattle Studio",
          line1: "214 First Avenue South, Seattle",
          line2: "+1 (206) 555-0192",
          line3: "seattle@alderarchitecture.example",
        },
        {
          id: "off-vancouver",
          title: "Vancouver Desk",
          line1: "145 West Georgia Street, Vancouver",
          line2: "+1 (604) 555-0171",
          line3: "vancouver@alderarchitecture.example",
        },
        {
          id: "off-hours",
          title: "Opening Hours",
          line1: "Monday to Friday, 9:00 to 18:00",
          line2: "Saturday by appointment",
        },
      ],
    },
  },
  "core.articles/editorial-grid": {
    options: { showEyebrow: true, showIntro: true, showFilter: true, columns: 3 },
    recommendedDesign: {
      theme: "light",
      paletteId: "paper-vermilion",
      fontPairingId: "monograph-serif",
    },
    sampleBrand: {
      name: "Alder Architecture",
      phone: "+1 (503) 555-0148",
      email: "studio@alderarchitecture.example",
      address: "418 NW 11th Ave, Suite 300\nPortland, OR 97209",
      hours: "Monday to Friday · 9:00 AM – 6:00 PM",
    },
    data: {
      eyebrow: "Journal & Essays",
      heading: "Notes on light, material, and place",
      intro: "Seasonal essays from our field architects covering natural stone weathering, passive solar orientation, and quiet domestic craft.",
      items: [
        {
          id: "art-stone",
          image: {
            url: "/v3-assets/sections/portfolio-service-spatial.jpg",
            alt: "Honed travertine blocks and architectural models on a studio worktable",
            focalPoint: { x: 0.5, y: 0.5 },
          },
          category: "Materials",
          title: "Why honed limestone ages gracefully",
          date: "12 March",
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "art-canopy",
          image: {
            url: "/v3-demo/atelier-immersive.jpg",
            alt: "Cedar residence nestled among evergreen conifers at dusk",
            focalPoint: { x: 0.5, y: 0.5 },
          },
          category: "Places",
          title: "Building around existing tree canopies",
          date: "28 February",
          link: { type: "page", value: STUDIO_PAGE_ID },
        },
        {
          id: "art-light",
          image: {
            url: "/v3-assets/sections/about-narrative-courtyard.jpg",
            alt: "Afternoon sunbeam across a limestone courtyard arch",
            focalPoint: { x: 0.5, y: 0.45 },
          },
          category: "Architecture",
          title: "Drawing every wall around afternoon light",
          date: "14 February",
        },
      ],
    },
  },
  "core.faq/editorial-accordion": {
    data: {
      eyebrow: "GOOD TO KNOW",
      heading: "Before we get started.",
      intro: "A few practical answers about working together.",
      items: [
        { id: "faq-start", question: "What happens at the first meeting?", answer: "We talk through what you need, what matters most, and what a realistic next step looks like." },
        { id: "faq-quote", question: "Will I know the cost before we begin?", answer: "Yes. We explain the scope and costs before you decide whether to move ahead." },
        { id: "faq-contact", question: "Can I ask something that isn't covered here?", answer: "Of course. Get in touch and tell us what you would like to know." },
      ],
    },
  },
  "core.faq/accordion": {
    data: {
      heading: "Studio Process & Commissions",
      items: [
        {
          id: "faq-timeline",
          question: "How early should we engage Alder Architecture?",
          answer:
            "Ideally before property closing or major site clearing so solar access, soil conditions, and permitting parameters inform feasibility.",
        },
        {
          id: "faq-scope",
          question: "Does the studio oversee interiors and landscape coordination?",
          answer:
            "Yes. Every residence includes full interior architectural detailing alongside a unified master plan developed with regional landscape architects.",
        },
        {
          id: "faq-schedule",
          question: "What is a typical schedule for a custom residence?",
          answer:
            "Schematic design and permitting across the Pacific Northwest generally span 7 to 10 months, followed by 14 to 20 months of construction.",
        },
      ],
    },
  },
  "core.legal/standard": {
    data: {
      heading: "Studio Terms & Privacy",
      lastUpdated: "January 2026",
      intro:
        "Standards governing architectural drawing ownership, site feasibility records, and private inquiry correspondence for {{name}}.",
      clauses: [
        {
          id: "clause-drawings",
          heading: "1. Architectural Instruments of Service",
          body: "All schematic studies, specifications, and daylight models remain the intellectual property of {{name}} unless otherwise assigned in writing.",
        },
        {
          id: "clause-privacy",
          heading: "2. Client & Project Confidentiality",
          body: "Site parcels, security specifications, and private family residence records are held strictly confidential throughout planning and occupancy.",
        },
      ],
    },
  },
  "industry.menu/categories": {
    options: { showEyebrow: true, showIntro: true, columns: 3 },
    recommendedDesign: {
      theme: "light",
      paletteId: "ember-hearth",
      fontPairingId: "atelier-sans",
    },
    sampleBrand: {
      name: "Harbor Hearth Kitchen",
      phone: "+1 (503) 555-0148",
      email: "table@harborhearth.example",
      address: "418 NW 11th Ave, Portland, OR 97209",
      hours: "Wed–Sun · 17:00 – 22:30",
    },
    data: {
      eyebrow: "Evening Menu",
      heading: "Seasonal dishes from the wood hearth",
      intro: "Ingredients arrive daily from regional growers. Plates are designed for sharing across the table.",
      items: [
        {
          id: "menu-1",
          category: "First Course",
          name: "Chilled oysters",
          description: "Green apple mignonette, coastal herb oil",
          price: "$18",
          dietary: "Gluten-free",
        },
        {
          id: "menu-2",
          category: "First Course",
          name: "Wood-roasted carrots",
          description: "Whipped tahini, toasted sesame, preserved citrus",
          price: "$14",
          dietary: "Vegan",
        },
        {
          id: "menu-3",
          category: "Main Plates",
          name: "Cedar-planked halibut",
          description: "Fennel broth, grilled leek, sea beans",
          price: "$34",
        },
        {
          id: "menu-4",
          category: "Main Plates",
          name: "Pasture-raised duck",
          description: "Sourdough jus, charred chicory, blackberry",
          price: "$36",
        },
        {
          id: "menu-5",
          category: "Desserts",
          name: "Spiced pear galette",
          description: "Cultured cream, buckwheat pastry",
          price: "$13",
        },
        {
          id: "menu-6",
          category: "Desserts",
          name: "Warm chocolate tart",
          description: "Smoked sea salt, roasted espresso cream",
          price: "$14",
        },
      ],
    },
  },
  "core.gallery/image-comparison": {
    data: {
      eyebrow: "DESIGN IN FOCUS", heading: "Two ways to shape a space",
      intro: "Compare the atmosphere and materials in two illustrative design studies. Use matching photographs to demonstrate an actual transformation.",
      beforeLabel: "Warm timber", afterLabel: "Light stone",
      before: { url: "/v3-assets/sections/gallery-timber-library.jpg", alt: "Illustrative interior with timber shelving and warm tones", focalPoint: {x:.5,y:.5} },
      after: { url: "/v3-assets/sections/gallery-staircase-light.jpg", alt: "Illustrative light stone interior and sculptural stairs", focalPoint: {x:.5,y:.5} },
      caption: "Illustrative alternatives, not photographs of the same property or a claimed before-and-after result.",
    },
  },
  "core.logos/credential-directory": {
    data: {
      heading: "Credentials and standards",
      description: "Show your actual qualifications and where clients can confirm them.",
      items: [
        { id:"credential-1", name:"Professional qualifications", detail:"List your relevant qualifications and issuing organization." },
        { id:"credential-2", name:"Licences and coverage", detail:"Add applicable registration or insurance details, where relevant." },
        { id:"credential-3", name:"Continuing development", detail:"Describe current professional training or accreditation." },
      ],
    },
  },
  "core.contact/service-areas": {
    data: {
      eyebrow:"COVERAGE", heading:"Local knowledge. Practical support.",
      intro:"Add the areas your team serves and the availability that applies in each location.",
      items:[
        {id:"area-1",name:"City centre",detail:"Specify neighbourhoods and service availability."},
        {id:"area-2",name:"Surrounding districts",detail:"List the districts covered by your team."},
        {id:"area-3",name:"Wider region",detail:"Explain any travel or appointment requirements."},
        {id:"area-4",name:"Other locations",detail:"Invite visitors to contact you for details."},
      ],
      ctaLabel:"Check availability",
    },
  },
  "core.features/amenity-directory": {
    data: {
      heading:"Make every visit comfortable", description:"A curated directory of facilities and services. Replace these examples with the amenities actually available.",
      media:{url:"/v3-assets/sections/portfolio-service-interiors.jpg",alt:"Illustrative warmly furnished interior",focalPoint:{x:.5,y:.5}},
      items:[
        {id:"amenity-1",category:"Arrival",title:"Reception",description:"Add reception or check-in details."},
        {id:"amenity-2",category:"Arrival",title:"Parking and transport",description:"Explain actual parking and transport arrangements."},
        {id:"amenity-3",category:"Comfort",title:"Guest spaces",description:"Describe the available shared facilities."},
        {id:"amenity-4",category:"Comfort",title:"Accessibility",description:"State verified accessible features and contact details."},
        {id:"amenity-5",category:"Planning",title:"Special requests",description:"Explain how visitors can discuss their needs in advance."},
      ],
    },
  },
  "industry.practice-hours/split": {
    data: {
      heading: "Plan your visit",
      intro: "Find the usual opening hours and contact the practice before your visit.",
      address: "{{address}}",
      ctaLabel: "Request an appointment",
      directionsLabel: "Get directions",
      media: {
        url: "/v3-demo/atelier-split.jpg",
        alt: "Warm travertine courtyard reception at Alder Architecture",
        focalPoint: { x: 0.5, y: 0.5 },
      },
      hours: [
        { id: "hr-mon-thu", day: "Monday – Thursday", window: "9:00 AM – 6:00 PM" },
        { id: "hr-fri", day: "Friday", window: "9:00 AM – 4:00 PM" },
        { id: "hr-sat", day: "Saturday", window: "By appointment" },
      ],
    },
  },
  "signature.atelier-showcase/editorial": {
    options: { aspectRatio: "portrait" },
    data: {
      heading: "Selected Commissions",
      projects: [
        {
          id: "proj-nehalem",
          title: "Nehalem Ridge Pavilion",
          location: "Manzanita, Oregon",
          image: {
            url: "/v3-demo/atelier-immersive.jpg",
            alt: "Board-formed concrete and western red cedar coastal pavilion at dusk",
            focalPoint: { x: 0.52, y: 0.5 },
          },
          link: { type: "page", value: STUDIO_ABOUT_PAGE_ID },
        },
        {
          id: "proj-willamette",
          title: "Willamette Courtyard House",
          location: "Dundee Hills, Oregon",
          image: {
            url: "/v3-demo/atelier-split.jpg",
            alt: "Travertine courtyard residence with olive trees",
            focalPoint: { x: 0.5, y: 0.46 },
          },
          link: { type: "page", value: STUDIO_PAGE_ID },
        },
      ],
    },
  },
};

function defaultScalarValue(field: ScalarFieldDefV3, index = 0): ScalarFieldValueV3 {
  switch (field.kind) {
    case "text":
      return `${field.label} ${index + 1}`.trim();
    case "multiline":
      return `Sample ${field.label.toLowerCase()} copy crafted for layout verification.`;
    case "select":
      return field.defaultValue ?? field.choices[0]?.value ?? "";
    case "icon":
      return field.choices?.[0] ?? "check";
    case "media":
      return {
        url: STUDIO_SAMPLE_MEDIA[index % STUDIO_SAMPLE_MEDIA.length].url,
        alt: STUDIO_SAMPLE_MEDIA[index % STUDIO_SAMPLE_MEDIA.length].alt,
        focalPoint: { x: 0.5, y: 0.5 },
      };
    case "link": {
      const linkType = field.allowedTypes?.[0] ?? "page";
      if (linkType === "page") return { type: "page", value: STUDIO_PAGE_ID };
      if (linkType === "section") return { type: "section", value: "sec-studio", pageId: STUDIO_PAGE_ID };
      if (linkType === "phone") return { type: "phone", value: STUDIO_FALLBACK_BRAND.phone };
      if (linkType === "email") return { type: "email", value: STUDIO_FALLBACK_BRAND.email };
      return { type: "url", value: "https://example.com" };
    }
  }
}

export function buildFallbackStarterData(variant: VariantDefinitionV3): SectionDataV3 {
  const data: SectionDataV3 = {};
  for (const field of variant.fields) {
    if (field.kind === "list") {
      const count = Math.max(field.minItems ?? 0, 2);
      const capped = field.maxItems !== undefined ? Math.min(count, field.maxItems) : count;
      const items: ListItemV3[] = [];
      for (let i = 0; i < capped; i++) {
        const item: ListItemV3 = { id: `item-${i + 1}` };
        for (const sub of field.itemFields) {
          if (sub.required === false && i > 0) continue;
          item[sub.key] = defaultScalarValue(sub, i);
        }
        items.push(item);
      }
      if (items.length > 0 || (field.minItems ?? 0) > 0) {
        data[field.key] = items;
      }
      continue;
    }
    if (field.required !== false) {
      data[field.key] = defaultScalarValue(field, 0);
    }
  }
  return data;
}

export function getStudioStarterPreset(
  type: string,
  variant: VariantDefinitionV3,
): StudioVariantSamplePreset {
  const key = `${type}/${variant.id}`;
  const preset = STUDIO_VARIANT_PRESETS[key];
  if (preset) return cloneV3(preset);
  return {
    data: buildFallbackStarterData(variant),
  };
}

export function getStudioStarterData(
  type: string,
  variant: VariantDefinitionV3,
): SectionDataV3 {
  return getStudioStarterPreset(type, variant).data;
}

function buildSectionInstance(
  id: string,
  type: string,
  variant: VariantDefinitionV3,
  registry: V3ComponentRegistry,
): SectionInstanceV3 {
  const preset = getStudioStarterPreset(type, variant);
  return normalizeSectionV3(
    {
      id,
      type,
      variant: variant.id,
      ...(preset.options ? { options: preset.options } : {}),
      data: preset.data,
      ...(preset.buttons ? { buttons: preset.buttons } : {}),
      ...(preset.buttonGroups ? { buttonGroups: preset.buttonGroups } : {}),
    },
    registry,
  );
}

export interface CreateStudioDocumentOptions {
  schemaRegistry?: V3ComponentRegistry;
  theme?: SiteTheme;
  paletteId?: string;
  fontPairingId?: string;
  brand?: BrandV3;
  applyRecommendedSample?: boolean;
}

export interface StudioDocumentBundle {
  doc: WebsiteDocumentV3;
  pageId: string;
  sectionId: string;
  role: "header" | "footer" | "body";
}

/**
 * Create a minimal, valid WebsiteDocumentV3 isolating the requested component/variant
 * for inspection inside Section Studio using the real V3WebsiteRenderer and curated sample fixtures.
 */
export function createStudioDocumentForComponent(
  type: string,
  variantId: string,
  options: CreateStudioDocumentOptions = {},
): StudioDocumentBundle {
  const registry = options.schemaRegistry ?? defaultV3Registry;
  const component = registry.getComponent(type);
  const variant = registry.getVariant(type, variantId) ?? component?.variants[0];
  if (!component || !variant) {
    throw new Error(`Unknown v3 component or variant: ${type}/${variantId}`);
  }

  const preset = getStudioStarterPreset(component.type, variant);
  const useRecommended = options.applyRecommendedSample !== false;

  const headerVariant =
    component.role === "header"
      ? variant
      : registry.getVariant("core.header", "navigation") ?? registry.listComponents({ role: "header" })[0].variants[0];
  const headerType = component.role === "header" ? component.type : "core.header";

  const footerVariant =
    component.role === "footer"
      ? variant
      : registry.getVariant("core.footer", "multi-column") ?? registry.listComponents({ role: "footer" })[0].variants[0];
  const footerType = component.role === "footer" ? component.type : "core.footer";

  const headerSection = buildSectionInstance("studio-header", headerType, headerVariant, registry);
  const footerSection = buildSectionInstance("studio-footer", footerType, footerVariant, registry);

  const inspectedBodySection =
    component.role === "body"
      ? buildSectionInstance("sec-studio", component.type, variant, registry)
      : null;

  const chromeOverride: PageChromeOverrideV3 =
    component.role === "header"
      ? { header: "inherit", footer: "hidden" }
      : component.role === "footer"
        ? { header: "hidden", footer: "inherit" }
        : { header: "hidden", footer: "hidden" };

  const aboutHeroVariant = registry.getVariant("core.hero", "centered") ?? registry.listComponents({ role: "body" })[0].variants[0];
  const aboutHeroSection = buildSectionInstance("sec-about-reference", "core.hero", aboutHeroVariant, registry);

  const resolvedBrand =
    options.brand ??
    (useRecommended && preset.sampleBrand ? preset.sampleBrand : STUDIO_FALLBACK_BRAND);

  const resolvedTheme =
    options.theme ??
    (useRecommended && preset.recommendedDesign?.theme ? preset.recommendedDesign.theme : "light");

  const resolvedPaletteId =
    options.paletteId ??
    (useRecommended && preset.recommendedDesign?.paletteId
      ? preset.recommendedDesign.paletteId
      : STUDIO_FALLBACK_PALETTE_ID);

  const resolvedFontPairingId =
    options.fontPairingId ??
    (useRecommended && preset.recommendedDesign?.fontPairingId
      ? preset.recommendedDesign.fontPairingId
      : STUDIO_FALLBACK_FONT_PAIRING_ID);

  const candidate: WebsiteDocumentV3 = {
    schemaVersion: SCHEMA_VERSION_V3,
    websiteId: "site_v3_section_studio",
    provenance: {
      blueprintId: "alder-section-studio",
      blueprintVersion: 1,
      industryCategory: STUDIO_FALLBACK_CATEGORY,
      createdAt: "2026-01-15T12:00:00.000Z",
    },
    brand: cloneV3(resolvedBrand),
    design: {
      theme: resolvedTheme,
      paletteId: resolvedPaletteId,
      fontPairingId: resolvedFontPairingId,
    },
    chrome: {
      header: headerSection,
      footer: footerSection,
      navigation: [
        { id: "nav-studio", label: "Work", target: { type: "page", value: STUDIO_PAGE_ID } },
        { id: "nav-practice", label: "Practice", target: { type: "page", value: STUDIO_ABOUT_PAGE_ID } },
        {
          id: "nav-disciplines",
          label: "Disciplines",
          target: { type: "section", value: "sec-about-reference", pageId: STUDIO_ABOUT_PAGE_ID },
        },
        { id: "nav-contact", label: "Contact", target: { type: "email", value: resolvedBrand.email } },
      ],
    },
    homePageId: STUDIO_PAGE_ID,
    pages: [
      {
        id: STUDIO_PAGE_ID,
        slug: "/",
        title: "Studio Canvas",
        kind: "home",
        chrome: chromeOverride,
        sections: inspectedBodySection ? [inspectedBodySection] : [],
      },
      {
        id: STUDIO_ABOUT_PAGE_ID,
        slug: "/practice",
        title: "Practice Reference",
        kind: "standard",
        sections: [aboutHeroSection],
      },
    ],
  };

  const parsed = parseWebsiteDocumentV3(candidate);
  if (!parsed.ok) {
    throw new Error(`Invalid studio document generated for ${type}/${variant.id}: ${parsed.reason}`);
  }

  return {
    doc: parsed.doc,
    pageId: STUDIO_PAGE_ID,
    sectionId:
      component.role === "header"
        ? parsed.doc.chrome.header.id
        : component.role === "footer"
          ? parsed.doc.chrome.footer.id
          : parsed.doc.pages[0].sections[0].id,
    role: component.role,
  };
}
