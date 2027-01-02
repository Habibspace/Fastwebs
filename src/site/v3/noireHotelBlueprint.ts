// NOIRÉ is an original illustrative contemporary luxury-hotel concept built on the shared V3 engine.
import type {
  LinkTargetV3,
  ListItemV3,
  MediaAssetV3,
  PageDocumentV3,
  SectionInstanceV3,
  TemplateBlueprintV3,
} from "./types";

const page = (slug: string): LinkTargetV3 => ({ type: "page", value: `page-${slug}` });
const anchor = (slug: string, id: string): LinkTargetV3 => ({
  type: "section",
  pageId: `page-${slug}`,
  value: id,
});

const asset = (file: string, alt: string, x = 0.5, y = 0.5): MediaAssetV3 => ({
  url: `/v3-assets/noire-hotel/${file}.webp`,
  alt,
  focalPoint: { x, y },
});

const heroLounge = asset(
  "hero-lounge",
  "Moody contemporary luxury hotel lounge with dark charcoal paneled walls, low slate-taupe daybed, twin candle pedestal tables and warm amber architectural lighting",
  0.62,
  0.56,
);
const grandSuite = asset(
  "grand-suite",
  "Smoked-oak Grand Suite with Belgian ivory linen king bed, brushed brass bedside sconces and twilight city windows",
  0.55,
  0.52,
);
const signatureSuite = asset(
  "signature-suite",
  "Dark honed limestone Signature Suite bath sanctuary with matte-ivory oval soaking tub and glowing floor lanterns at dusk",
  0.5,
  0.54,
);
const diningRoom = asset(
  "dining-room",
  "Intimate hotel dining room with curved espresso velvet banquettes, fluted plaster walls, warm brass pendants and candlelit walnut tables",
  0.5,
  0.52,
);
const spaSanctuary = asset(
  "spa-sanctuary",
  "Subterranean basalt colonnade thermal pool with warm recessed uplighting, gentle steam and ivory linen loungers",
  0.5,
  0.52,
);
const arrivalExterior = asset(
  "arrival-exterior",
  "Monolithic dark charcoal limestone hotel courtyard at twilight with glowing golden windows, black reflecting basin and uplit olive trees",
  0.52,
  0.54,
);

const rooms: ListItemV3[] = [
  {
    id: "noire-grand",
    title: "Grand Suite",
    description:
      "A generous private retreat framed in smoked oak and Belgian linen, composed for quiet evenings and unhurried mornings.",
    image: grandSuite,
    capacity: "2 guests",
    configuration: "King bed",
    area: "58 m²",
    amenities: "Separate lounge\nBrushed brass lighting\nEvening turndown",
    linkLabel: "Enquire about this suite",
    link: page("contact"),
  },
  {
    id: "noire-signature",
    title: "Signature Suite",
    description:
      "An expressive sanctuary defined by honed dark limestone, a freestanding soaking tub and warm twilight views.",
    image: signatureSuite,
    capacity: "2 guests",
    configuration: "King bed",
    area: "72 m²",
    amenities: "Limestone bath sanctuary\nPrivate terrace\nPersonal host",
    linkLabel: "Enquire about this suite",
    link: page("contact"),
  },
  {
    id: "noire-residence",
    title: "The Residence",
    description:
      "A secluded multi-room stay crafted for longer visits, private gatherings and effortless residential calm.",
    image: arrivalExterior,
    capacity: "4 guests",
    configuration: "Two bedrooms",
    area: "118 m²",
    amenities: "Private salon\nDining space\nDedicated host",
    linkLabel: "Enquire about this stay",
    link: page("contact"),
  },
];

const gallery: ListItemV3[] = [
  {
    id: "g1",
    title: "The Salon",
    caption: "Deep charcoal paneling and warm afternoon stillness.",
    image: heroLounge,
  },
  {
    id: "g2",
    title: "The Grand Suite",
    caption: "Smoked oak, crisp linen and twilight quiet.",
    image: grandSuite,
  },
  {
    id: "g3",
    title: "The Bath Sanctuary",
    caption: "Honed limestone illuminated softly at dusk.",
    image: signatureSuite,
  },
  {
    id: "g4",
    title: "The Dining Room",
    caption: "Velvet banquettes and candlelit walnut tables.",
    image: diningRoom,
  },
  {
    id: "g5",
    title: "The Thermal Pool",
    caption: "Basalt colonnades and calm subterranean warmth.",
    image: spaSanctuary,
  },
  {
    id: "g6",
    title: "Evening Arrival",
    caption: "Amber light mirrored across the courtyard basin.",
    image: arrivalExterior,
  },
];

const pillSolid = (to: LinkTargetV3) => ({
  style: "solid" as const,
  shape: "pill" as const,
  size: "large" as const,
  link: to,
});

const solid = (to: LinkTargetV3) => ({
  style: "solid" as const,
  shape: "pill" as const,
  size: "large" as const,
  link: to,
});

const link = (to: LinkTargetV3) => ({
  style: "link" as const,
  shape: "square" as const,
  size: "medium" as const,
  icon: { name: "arrow-right" as const, position: "right" as const },
  link: to,
});

const editorial = (
  id: string,
  eyebrow: string,
  heading: string,
  body: string,
  media: MediaAssetV3,
  side: "left" | "right" = "right",
  tone: "default" | "soft" | "contrast" = "default",
): SectionInstanceV3 => ({
  id,
  type: "core.about",
  variant: "editorial-narrative",
  style: { tone, spacing: "roomy" },
  options: {
    mediaPosition: side,
    editorialLayout: "image-led",
    showEyebrow: true,
    showEyebrowRule: false,
    showCaption: false,
  },
  data: { eyebrow, heading, body, media },
  elementMotion: {
    heading: "fade-up",
    media: side === "left" ? "reveal-left" : "reveal-right",
  },
});

const invite = (
  id: string,
  heading: string,
  body: string,
  media: MediaAssetV3,
): SectionInstanceV3 => ({
  id,
  type: "core.cta",
  variant: "cinematic-invitation",
  style: { tone: "default", spacing: "roomy" },
  options: { showEyebrow: false, align: "center" },
  data: { heading, body, media, primaryCtaLabel: "Plan your stay" },
  buttons: { primary: { ...solid(page("contact")), color: "accent" as const } },
  motion: "fade-in",
});

const pages: PageDocumentV3[] = [
  {
    id: "page-home",
    slug: "/",
    title: "Home",
    kind: "home",
    chrome: { header: "overlay" },
    sections: [
      {
        id: "nr-hero",
        type: "core.hero",
        variant: "curved-atelier",
        style: { spacing: "default" },
        options: {
          showEyebrow: true,
          showOrnament: true,
          atmosphereGlow: true,
        },
        data: {
          eyebrow: "A WORLD OF QUIET LUXURY",
          heading: "The art of\nexceptional\nliving.",
          body: "Discover a world of considered spaces, exceptional hospitality and moments designed to stay with you.",
          primaryCtaLabel: "Discover the hotel",
          media: heroLounge,
        },
        buttons: { primary: pillSolid(page("rooms")) },
      },
      {
        id: "nr-intro",
        type: "core.about",
        variant: "manifesto",
        style: { tone: "contrast", spacing: "roomy" },
        options: {
          showEyebrow: true,
          showEyebrowRule: false,
          alignment: "editorial-offset",
        },
        data: {
          eyebrow: "WELCOME TO NOIRÉ",
          heading: "A world apart.\nA feeling that stays.",
          body: "Beyond the noise of the city, Noiré is conceived as an intimate house of dark stone, warm light and calm proportion.",
          secondaryBody:
            "Every room invites stillness. Every detail reflects an unhurried commitment to comfort, craft and discreet service. This preview uses illustrative sample content ready to be replaced with your property's story.",
        },
      },
      {
        id: "nr-rooms",
        type: "core.project",
        variant: "offer-collection",
        style: { tone: "default", spacing: "roomy" },
        options: {
          offerLayout: "editorial",
          showIntro: true,
          showFacts: true,
          showAmenities: true,
          showRates: false,
        },
        data: {
          eyebrow: "SUITES & RESIDENCES",
          heading: "A place to call your own.",
          description:
            "Three distinctive ways to stay, each composed around privacy, tactile material and quiet twilight views. Details shown are illustrative.",
          capacityLabel: "Guests",
          configurationLabel: "Bed",
          areaLabel: "Area",
          amenitiesLabel: "In your suite",
          items: rooms,
        },
      },
      editorial(
        "nr-dining",
        "01 / DINING",
        "An evening, beautifully composed.",
        "Curved velvet banquettes, fluted plaster and candlelit tables set the tone for seasonal plates and unhurried conversation after dark.",
        diningRoom,
        "left",
        "contrast",
      ),
      {
        id: "nr-experiences",
        type: "core.features",
        variant: "amenity-directory",
        style: { tone: "default", spacing: "roomy" },
        options: { amenityLayout: "directory" },
        data: {
          heading: "More than a place to stay.",
          description:
            "An architectural sanctuary paired with attentive hospitality and calm rituals tailored to the pace of each guest.",
          media: arrivalExterior,
          items: [
            {
              id: "pool",
              category: "REST",
              title: "Subterranean thermal calm",
              description: "Basalt colonnades, warm water and serene evening lighting.",
            },
            {
              id: "service",
              category: "SERVICE",
              title: "Discreet personal hosting",
              description: "Thoughtful, unhurried hospitality shaped around your stay.",
            },
            {
              id: "moments",
              category: "DISCOVERY",
              title: "A quiet sense of place",
              description: "Curated local walks, private tables and evening rituals.",
            },
          ],
        },
      },
      editorial(
        "nr-wellness",
        "02 / WELLNESS",
        "Find your own stillness.",
        "Step beneath the courtyard into warm stone, hushed acoustics and unhurried restorative rituals designed to quiet the senses.",
        spaSanctuary,
        "right",
        "contrast",
      ),
      {
        id: "nr-gallery",
        type: "core.gallery",
        variant: "curated-mosaic",
        style: { tone: "default", spacing: "roomy" },
        options: {
          showEyebrow: false,
          showEyebrowRule: false,
          showItemNumbers: false,
          showIntro: true,
          showCaptions: true,
          editorialLayout: "feature-grid",
          lightbox: true,
          galleryTransition: "fade",
          photoHover: "zoom",
        },
        data: {
          heading: "A closer look at the details.",
          intro:
            "Architectural textures, softened dusk lighting and composed rooms across the imagined world of Noiré.",
          items: gallery,
        },
      },
      invite(
        "nr-invite",
        "Your stay begins here.",
        "Share your preferred dates to preview how enquiries flow in your finished hotel website.",
        arrivalExterior,
      ),
    ],
  },
  {
    id: "page-rooms",
    slug: "/rooms",
    title: "Stay",
    kind: "collection",
    sections: [
      {
        id: "nr-rooms-hero",
        type: "core.hero",
        variant: "framed-cinematic",
        style: { tone: "default", spacing: "roomy" },
        options: { showEyebrow: true, frameSurface: "hairline" },
        data: {
          eyebrow: "SUITES & RESIDENCES",
          heading: "Space to settle into.",
          body: "Private residential sanctuaries shaped by dark timber, brushed brass and quiet architectural proportion.",
          media: grandSuite,
          primaryCtaLabel: "Explore the collection",
        },
        buttons: { primary: link(anchor("rooms", "nr-room-list")) },
      },
      {
        id: "nr-room-list",
        type: "core.project",
        variant: "offer-collection",
        style: { tone: "contrast", spacing: "roomy" },
        options: {
          offerLayout: "editorial",
          showIntro: true,
          showFacts: true,
          showAmenities: true,
          showRates: false,
        },
        data: {
          eyebrow: "THE COLLECTION",
          heading: "Choose your atmosphere.",
          description:
            "Illustrative suite categories and floor areas. Replace with verified specifications, rates and booking links before publishing.",
          capacityLabel: "Guests",
          configurationLabel: "Bed",
          areaLabel: "Area",
          amenitiesLabel: "In your suite",
          items: rooms,
        },
      },
      invite(
        "nr-room-invite",
        "Make room for something memorable.",
        "Preview the enquiry experience with your preferred stay notes.",
        signatureSuite,
      ),
    ],
  },
  {
    id: "page-dining",
    slug: "/dining",
    title: "Dining",
    kind: "standard",
    sections: [
      {
        id: "nr-dining-hero",
        type: "core.hero",
        variant: "framed-cinematic",
        style: { tone: "default", spacing: "roomy" },
        options: { showEyebrow: true, frameSurface: "hairline" },
        data: {
          eyebrow: "DINING AT NOIRÉ",
          heading: "The pleasure of gathering.",
          body: "An intimate dining room shaped by low amber light, tactile velvet seating and thoughtful table service.",
          media: diningRoom,
          primaryCtaLabel: "Enquire about dining",
        },
        buttons: { primary: link(page("contact")) },
      },
      editorial(
        "nr-dining-story",
        "THE TABLE",
        "An experience shaped by detail.",
        "This illustrative dining chapter is ready for your chef's philosophy, seasonal menus, cellar notes and evening service hours.",
        diningRoom,
        "right",
        "contrast",
      ),
      invite(
        "nr-dining-invite",
        "A table is waiting.",
        "Enquire about private tables or evening dining.",
        arrivalExterior,
      ),
    ],
  },
  {
    id: "page-wellness",
    slug: "/wellness",
    title: "Wellness",
    kind: "standard",
    sections: [
      {
        id: "nr-wellness-hero",
        type: "core.hero",
        variant: "framed-cinematic",
        style: { tone: "default", spacing: "roomy" },
        options: { showEyebrow: true, frameSurface: "hairline" },
        data: {
          eyebrow: "WELLNESS & SPA",
          heading: "Return to your rhythm.",
          body: "A subterranean sanctuary of dark basalt, warm thermal water and restorative rituals.",
          media: spaSanctuary,
          primaryCtaLabel: "Explore wellness",
        },
        buttons: { primary: link(page("contact")) },
      },
      editorial(
        "nr-wellness-story",
        "A MOMENT TO PAUSE",
        "The luxury of doing less.",
        "Replace this illustrative narrative with your spa facilities, treatment menu, thermal circuit hours and reservation policy.",
        signatureSuite,
        "left",
        "contrast",
      ),
      invite(
        "nr-wellness-invite",
        "Take a little time for yourself.",
        "Ask about restorative treatments and thermal access.",
        spaSanctuary,
      ),
    ],
  },
  {
    id: "page-experiences",
    slug: "/experiences",
    title: "Experiences",
    kind: "standard",
    sections: [
      {
        id: "nr-exp-hero",
        type: "core.hero",
        variant: "framed-cinematic",
        style: { tone: "default", spacing: "roomy" },
        options: { showEyebrow: true, frameSurface: "hairline" },
        data: {
          eyebrow: "BEYOND THE SUITE",
          heading: "Discover the extraordinary.",
          body: "Thoughtful moments connect the hotel to its surroundings and lend every visit a quiet sense of story.",
          media: heroLounge,
          primaryCtaLabel: "Plan an experience",
        },
        buttons: { primary: link(page("contact")) },
      },
      {
        id: "nr-exp-list",
        type: "core.features",
        variant: "amenity-directory",
        style: { tone: "contrast", spacing: "roomy" },
        options: { amenityLayout: "directory" },
        data: {
          heading: "Moments worth remembering.",
          description:
            "Illustrative experience pillars ready to be tailored with local partnerships, guides and seasonal programming.",
          media: arrivalExterior,
          items: [
            {
              id: "culture",
              category: "DISCOVER",
              title: "Architecture & culture",
              description: "Explore galleries, historic landmarks and quiet neighbourhood walks.",
            },
            {
              id: "private",
              category: "PRIVATE",
              title: "Tailored itineraries",
              description: "Unrushed days shaped gently around individual interests.",
            },
            {
              id: "celebrate",
              category: "CELEBRATE",
              title: "Intimate occasions",
              description: "Atmospheric private salons and dining rooms for milestone gatherings.",
            },
          ],
        },
      },
      invite(
        "nr-exp-invite",
        "Make the most of every moment.",
        "Let us shape a stay with meaning and calm.",
        arrivalExterior,
      ),
    ],
  },
  {
    id: "page-gallery",
    slug: "/gallery",
    title: "Gallery",
    kind: "standard",
    sections: [
      {
        id: "nr-gallery-hero",
        type: "core.hero",
        variant: "centered",
        style: { tone: "default", spacing: "roomy" },
        options: { showEyebrow: true, density: "narrow" },
        data: {
          eyebrow: "THE NOIRÉ WORLD",
          heading: "A study in atmosphere.",
          body: "Six illustrative architectural studies capturing the light, material and evening quiet of the hotel.",
          primaryCtaLabel: "Explore suites",
        },
        buttons: { primary: link(page("rooms")) },
      },
      {
        id: "nr-gallery-mosaic",
        type: "core.gallery",
        variant: "curated-mosaic",
        style: { tone: "contrast", spacing: "roomy" },
        options: {
          showEyebrow: false,
          showEyebrowRule: false,
          showItemNumbers: false,
          showIntro: true,
          showCaptions: true,
          editorialLayout: "feature-grid",
          lightbox: true,
          galleryTransition: "fade",
          photoHover: "zoom",
        },
        data: {
          heading: "Collected moments.",
          intro: "Click any photograph to open the full editorial view.",
          items: gallery,
        },
      },
    ],
  },
  {
    id: "page-location",
    slug: "/location",
    title: "The hotel",
    kind: "standard",
    sections: [
      {
        id: "nr-location-hero",
        type: "core.hero",
        variant: "framed-cinematic",
        style: { tone: "default", spacing: "roomy" },
        options: { showEyebrow: true, frameSurface: "hairline" },
        data: {
          eyebrow: "THE HOTEL & ARRIVAL",
          heading: "Somewhere worth discovering.",
          body: "A composed dark-stone house conceived as a peaceful sanctuary. Replace with verified address and arrival notes before launch.",
          media: arrivalExterior,
          primaryCtaLabel: "Get in touch",
        },
        buttons: { primary: link(page("contact")) },
      },
      editorial(
        "nr-location-story",
        "A SENSE OF PLACE",
        "Rooted in quiet architecture.",
        "Add your verified street address, airport transfer times, valet details and curated neighbourhood recommendations here.",
        heroLounge,
        "left",
        "contrast",
      ),
    ],
  },
  {
    id: "page-contact",
    slug: "/contact",
    title: "Contact",
    kind: "standard",
    sections: [
      {
        id: "nr-contact-hero",
        type: "core.hero",
        variant: "centered",
        style: { tone: "default", spacing: "roomy" },
        options: { showEyebrow: true, density: "narrow" },
        data: {
          eyebrow: "CONTACT & RESERVATIONS",
          heading: "We look forward to welcoming you.",
          body: "This preview form is illustrative only and does not check live availability, send emails or confirm reservations.",
          primaryCtaLabel: "Start an enquiry",
        },
        buttons: { primary: link(anchor("contact", "nr-enquiry")) },
      },
      {
        id: "nr-contact-details",
        type: "core.contact",
        variant: "studio-directory",
        style: { tone: "contrast", spacing: "roomy" },
        options: {
          showEyebrow: false,
          showEyebrowRule: false,
          showPhoto: true,
          showAddress: true,
          showPhone: false,
          showHours: false,
        },
        data: {
          heading: "Get in touch.",
          body: "Replace these placeholder details with your hotel's verified address, telephone number and concierge email before publishing.",
          media: heroLounge,
          addressLabel: "Illustrative address · to be completed",
          contactEmailLabel: "Reservations email",
        },
      },
      {
        id: "nr-enquiry",
        type: "core.contact",
        variant: "enquiry-card",
        style: { tone: "default", spacing: "roomy" },
        options: {
          cardWidth: "photo",
          inputStyle: "underline",
          showPhoneField: false,
          requirePhone: false,
        },
        data: {
          eyebrow: "YOUR STAY",
          heading: "Tell us what you have in mind.",
          body: "Preview the guest enquiry experience below.",
          media: arrivalExterior,
          nameLabel: "Your name",
          emailLabel: "Email address",
          projectLabel: "Preferred dates (optional)",
          messageLabel: "Stay preferences",
          submitLabel: "Preview enquiry",
          demoNotice:
            "Template preview only. This form does not send enquiries, check availability or make reservations.",
        },
      },
    ],
  },
];

export const NOIRE_HOTEL_BLUEPRINT: TemplateBlueprintV3 = {
  id: "noire-hotel",
  version: 1,
  name: "Noiré",
  industryCategory: "Luxury Hotel",
  description:
    "A contemporary luxury hotel template with an atmospheric curved-arch hero, alternating obsidian and warm ivory editorial chapters, suites, dining, wellness and gallery storytelling.",
  defaultBrand: {
    name: "Noiré",
    phone: "",
    email: "stay@noire.example",
    address: "Illustrative hotel location",
  },
  design: {
    theme: "dark",
    paletteId: "midnight-luxury",
    fontPairingId: "luxury-atelier",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "nr-header",
      type: "core.header",
      variant: "editorial-centered",
      options: { sticky: false, showDivider: false },
      data: {
        tagline: "CONTEMPORARY HOTEL",
        ctaLabel: "Reserve",
      },
      buttons: {
        cta: {
          style: "outline",
          shape: "pill",
          size: "small",
          link: page("contact"),
        },
      },
    },
    footer: {
      id: "nr-footer",
      type: "core.footer",
      variant: "editorial-signature",
      style: { tone: "default" },
      options: { showSocials: false, showRules: false },
      data: {
        summary: "A contemporary luxury hotel · Illustrative template concept",
        copyright: "© 2026 {{name}}. Illustrative preview.",
        quickLinks: [
          ["Stay", "rooms"],
          ["Dining", "dining"],
          ["Wellness", "wellness"],
          ["Experiences", "experiences"],
          ["Contact", "contact"],
        ].map(([label, slug]) => ({
          id: `foot-${slug}`,
          label: label!,
          target: page(slug!),
        })),
      },
    },
    navigation: [
      ["Stay", "rooms"],
      ["Dining", "dining"],
      ["Wellness", "wellness"],
      ["Experiences", "experiences"],
      ["Gallery", "gallery"],
      ["The hotel", "location"],
    ].map(([label, slug]) => ({
      id: `nav-${slug}`,
      label: label!,
      target: page(slug!),
    })),
  },
  pages,
  pitchBindings: {
    headline: {
      pageId: "page-home",
      sectionId: "nr-hero",
      fieldPath: "heading",
      label: "Hotel welcome headline",
    },
    heroBody: {
      pageId: "page-home",
      sectionId: "nr-hero",
      fieldPath: "body",
      label: "Hotel introduction",
    },
    serviceOne: {
      pageId: "page-rooms",
      sectionId: "nr-room-list",
      fieldPath: "items[0].title",
      label: "First room or suite",
    },
    serviceTwo: {
      pageId: "page-rooms",
      sectionId: "nr-room-list",
      fieldPath: "items[1].title",
      label: "Second room or suite",
    },
    serviceThree: {
      pageId: "page-rooms",
      sectionId: "nr-room-list",
      fieldPath: "items[2].title",
      label: "Third room or suite",
    },
  },
};
