// STILLFRAME uses only shared V3 sections, typography, navigation and motion.
import type { LinkTargetV3, ListItemV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";

const page = (name: string): LinkTargetV3 => ({ type: "page", value: `page-${name}` });
const photo = (name: string, alt: string, x = 0.5, y = 0.5) => ({
  url: `/v3-assets/stillframe/${name}.webp`, alt, focalPoint: { x, y },
});
const coast = photo("coast", "Hillside houses and limestone cliffs overlooking a Mediterranean bay", .44, .48);
const portrait = photo("editorial-dusk", "Windblown woman in a wool coat on a hillside at dusk", .78, .34);
const cloister = photo("cloister", "Late-afternoon sun falling across a sandstone cloister", .5, .49);
const boat = photo("boat", "Wooden fishing boat resting in a quiet bay at sunrise");
const lemons = photo("lemons", "Ripe lemons and dark leaves in warm natural light");
const hillside = photo("olive-hillside", "A lone olive tree on a sunlit hillside");
const photographer = photo("photographer", "A photographer seated with a camera in window light", .68, .38);

const projects = [
  { slug: "coastal-story", title: "The Coastal Story", category: "Travel", date: "2026", cover: coast, plates: [boat, lemons, hillside],
    intro: "A slow passage along the Mediterranean coast, where salt, stone and late light turn the ordinary into something worth keeping.",
    story: "The series follows the first hours of each day. Before the harbour fills, boats are still tethered and the hillside holds the last cool colours of night. The closing frames move inland, where lemon leaves and dry earth hold the heat long after sunset." },
  { slug: "quiet-geometry", title: "Quiet Geometry", category: "Architecture", date: "2025", cover: cloister, plates: [cloister, hillside],
    intro: "An architectural study in sandstone, repetition and the way light measures a room.",
    story: "Instead of recording the building as a whole, this study pays attention to the small variations inside a repeated form. The same arch becomes a different picture as each patch of light moves across the stone." },
  { slug: "between-the-wind", title: "Between the Wind", category: "People", date: "2026", cover: portrait, plates: [portrait, photographer],
    intro: "An outdoor editorial that leaves room for movement, found light and unguarded expressions.",
    story: "Nothing was asked to stay perfectly still. Wind and fading light set the pace. The resulting portraits are less about holding a pose than finding the brief moment when someone stops thinking about the camera." },
];

const projectItems: ListItemV3[] = projects.map((p) => ({
  id: `work-${p.slug}`, title: p.title, category: p.category, date: p.date,
  image: p.cover, linkLabel: `View ${p.title}`, link: page(p.slug),
}));

function invitation(id: string, heading: string): SectionInstanceV3 {
  return {
    id, type: "core.cta", variant: "grand-statement",
    style: { tone: "soft", spacing: "roomy" },
    options: { showEyebrow: false, showEyebrowRule: false },
    data: { heading, primaryCtaLabel: "Let’s work together", body: "Tell me what you’re making, where it will take us, and what you want the photographs to feel like." },
    buttons: { primary: { style: "link", shape: "square", size: "medium", icon: { name: "arrow-right", position: "right" }, link: page("contact") } },
  };
}

function narrative(id: string, heading: string, body: string, detailed = false): SectionInstanceV3 {
  return {
    id, type: "core.about", variant: "editorial-narrative",
    style: { tone: "soft", spacing: "roomy" },
    options: { mediaPosition: "right", showEyebrow: false, showEyebrowRule: false, showCaption: false },
    elementMotion: { heading: "fade-up", media: "reveal-right" },
    data: {
      heading, body, media: photographer,
      ...(detailed ? { secondaryBody: "My work moves between portraiture, architectural stories and travel. I favour natural light, small crews and leaving enough unscheduled time for the places and people in front of the camera to surprise me." } : { ctaLabel: "Meet the photographer" }),
    },
    ...(detailed ? {} : { buttons: { cta: { style: "link", link: page("about") } } }),
  };
}

const detailPages: PageDocumentV3[] = projects.map<PageDocumentV3>((p, index) => {
  const next = projects[(index + 1) % projects.length]!;
  const sections: SectionInstanceV3[] = [
      {
        id: `${p.slug}-intro`, type: "core.project", variant: "editorial-case-study",
        style: { spacing: "roomy" }, options: { splitLayout: true, showDetails: false },
        data: { eyebrow: `${p.category} / ${p.date}`, heading: p.title, description: p.intro, media: p.cover },
      },
      {
        id: `${p.slug}-plates`, type: "core.gallery", variant: "curated-mosaic",
        options: { showEyebrow: false, showEyebrowRule: false, showItemNumbers: false, showCaptions: false },
        motion: "fade-up",
        data: {
          heading: "The photographs", intro: p.story,
          items: p.plates.map((image, n) => ({ id: `plate-${n + 1}`, title: image.alt, image })),
        },
      },
      {
        id: `${p.slug}-next`, type: "core.cta", variant: "grand-statement",
        style: { tone: "contrast", spacing: "roomy" }, options: { showEyebrowRule: false },
        data: { eyebrow: "Next story", heading: next.title, primaryCtaLabel: "View next project", secondaryCtaLabel: "All work" },
        buttons: { primary: { style: "link", link: page(next.slug) }, secondary: { style: "link", link: page("portfolio") } },
      },
      invitation(`${p.slug}-invite`, "Have a story in mind?"),
  ];
  return { id: `page-${p.slug}`, slug: `/${p.slug}`, title: p.title, kind: "detail", sections };
});

export const STILLFRAME_BLUEPRINT: TemplateBlueprintV3 = {
  id: "stillframe", version: 1, name: "STILLFRAME", industryCategory: "Photography",
  description: "A cinematic photography portfolio with an editorial project index, native case studies and a studio enquiry page.",
  defaultBrand: { name: "STILLFRAME", phone: "", email: "hello@stillframe.example" },
  design: { theme: "light", paletteId: "ivory-terracotta", fontPairingId: "quiet-luxury" },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "still-header", type: "core.header", variant: "minimal",
      options: { sticky: false, mobileToggleStyle: "minimal" },
      data: { ctaLabel: "Let’s Work" },
      buttons: { cta: { style: "solid", color: "custom", customColor: "#D7C9B5", shape: "square", size: "small", link: page("contact") } },
    },
    footer: {
      id: "still-footer", type: "core.footer", variant: "editorial-signature",
      options: { showSocials: true, showRules: false },
      data: {
        summary: "Independent photography for people, places and stories.",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: ["portfolio", "about", "contact"].map((key) => ({ id: `foot-${key}`, label: key[0]!.toUpperCase() + key.slice(1), target: page(key) })),
      },
    },
    navigation: ["home", "portfolio", "about", "contact"].map((key) => ({ id: `nav-${key}`, label: key[0]!.toUpperCase() + key.slice(1), target: page(key) })),
  },
  pages: [
    {
      id: "page-home", slug: "/", title: "Home", kind: "home", chrome: { header: "overlay" },
      sections: [
        {
          id: "still-hero", type: "core.hero", variant: "immersive",
          options: { showEyebrow: false, contentAlign: "editorial-left", showArrival: true },
          data: {
            heading: "Photography for\nPeople, Places\n& Stories",
            body: "A visual studio creating honest, cinematic photography for brands, people and meaningful moments.",
            media: portrait, primaryCtaLabel: "Explore Work",
          },
          buttons: { primary: { style: "link", shape: "square", size: "large", icon: { name: "arrow-right", position: "right" }, link: page("portfolio") } },
        },
        {
          id: "still-selected", type: "core.articles", variant: "editorial-grid",
          style: { tone: "contrast", spacing: "roomy" }, options: { featureFirst: true, showFilter: false, showEyebrow: false },
          motion: "stagger",
          data: { heading: "Selected work", intro: "Three stories, shaped by the particular light of a place.", items: projectItems },
        },
        narrative("still-about-preview", "Behind the lens", "I’m Elias, an independent photographer drawn to the space between a documentary moment and a carefully composed image."),
        {
          id: "still-specialties", type: "core.services", variant: "editorial-index",
          style: { spacing: "roomy" }, options: { showEyebrow: false, showEyebrowRule: false, showNumbers: true },
          data: {
            heading: "What I photograph",
            items: [
              { id: "people", title: "People & editorial", description: "Quiet, expressive portraiture for individuals, publications and thoughtful brands." },
              { id: "places", title: "Places & architecture", description: "Images that communicate the feel of a place, as much as its form." },
              { id: "travel", title: "Travel & visual stories", description: "Patient observation, a strong point of view and a sequence that tells a story." },
            ],
          },
        },
        {
          id: "still-featured", type: "core.project", variant: "editorial-case-study",
          style: { tone: "soft", spacing: "roomy" }, options: { splitLayout: true, showDetails: false },
          data: { eyebrow: "Travel / 2026", heading: "The Coastal Story", description: projects[0]!.intro, media: coast, ctaLabel: "View the story" },
          buttons: { cta: { style: "link", link: page("coastal-story") } },
        },
        {
          id: "still-quote", type: "core.testimonials", variant: "signature-quote",
          style: { tone: "contrast", spacing: "roomy" }, options: { showEyebrow: false, showEyebrowRule: false, showPortrait: false, align: "center" },
          data: { quote: "I’m drawn to photographs that leave you with the feeling of having been somewhere.", author: "Elias Rowan", role: "Illustrative photographer profile" },
        },
        invitation("still-home-invite", "Let’s make something worth keeping."),
      ],
    },
    {
      id: "page-portfolio", slug: "/portfolio", title: "Portfolio", kind: "collection",
      sections: [
        {
          id: "still-portfolio", type: "core.articles", variant: "editorial-grid",
          style: { tone: "contrast", spacing: "roomy" }, options: { featureFirst: true, showFilter: true, showEyebrow: false },
          data: { heading: "Portfolio", intro: "Portraits with room to breathe, spaces shaped by light, and stories found on the road.", items: projectItems },
        },
        invitation("still-portfolio-invite", "Let’s make something together."),
      ],
    },
    ...detailPages,
    {
      id: "page-about", slug: "/about", title: "About", kind: "standard",
      sections: [
        narrative("still-about", "About the studio", "I’m Elias Rowan, the photographer behind {{name}}. I started out keeping a visual diary on long train journeys and have never lost the habit of looking twice.", true),
        {
          id: "still-about-numbers", type: "core.stats", variant: "metric-band", style: { tone: "soft" },
          options: { showEyebrow: false, columns: 3 },
          data: { items: [{ id: "years", value: "10+", label: "Sample years behind the camera" }, { id: "projects", value: "120+", label: "Sample project count" }, { id: "countries", value: "15", label: "Sample countries worked in" }] },
        },
        invitation("still-about-invite", "Let’s find the story in what you do."),
      ],
    },
    {
      id: "page-contact", slug: "/contact", title: "Contact", kind: "standard",
      sections: [
        {
          id: "still-contact", type: "core.contact", variant: "studio-directory", style: { tone: "soft", spacing: "roomy" },
          options: { showEyebrow: false, showEyebrowRule: false, showAddress: false, showPhone: false, showHours: false, showPhoto: false },
          data: { heading: "Contact", body: "Let’s create something together." },
        },
        {
          id: "still-enquiry", type: "core.contact", variant: "enquiry-card", style: { spacing: "roomy" },
          options: { showPhoneField: false, inputStyle: "boxed", cardWidth: "photo" },
          data: { heading: "Tell me what you have in mind.", body: "Share a little about the project, where it will take place, and when you’d like to shoot.", media: hillside, nameLabel: "Name", emailLabel: "Email", messageLabel: "Project brief", submitLabel: "Preview enquiry", demoNotice: "This is a template preview. The form validates your entries locally and does not send a message." },
        },
      ],
    },
  ],
  pitchBindings: {
    headline: { pageId: "page-home", sectionId: "still-hero", fieldPath: "heading", label: "Home headline" },
    heroBody: { pageId: "page-home", sectionId: "still-hero", fieldPath: "body", label: "Studio introduction" },
    serviceOne: { pageId: "page-home", sectionId: "still-specialties", fieldPath: "items[0].title", label: "First specialty" },
    serviceTwo: { pageId: "page-home", sectionId: "still-specialties", fieldPath: "items[1].title", label: "Second specialty" },
    serviceThree: { pageId: "page-home", sectionId: "still-specialties", fieldPath: "items[2].title", label: "Third specialty" },
  },
};
