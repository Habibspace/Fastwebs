import type {
  LinkTargetV3, MediaAssetV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3,
} from "../../site/v3/types";

const to = (page: string): LinkTargetV3 => ({ type: "page", value: `page-${page}` });
const img = (filename: string, alt: string): MediaAssetV3 => ({
  url: `/v3-assets/habib-folio/${filename}`, alt, focalPoint: { x: .5, y: .5 },
});
const portrait = img("portrait.webp", "Illustrative portrait of a designer wearing a black T-shirt");
const projects = [
  { id: "fieldwork", title: "Fieldwork Interiors", category: "Web design", summary: "A quieter storefront for thoughtfully made furniture.", image: img("fieldwork.svg", "Two screens of a warm, minimal furniture storefront"), brief: "Make a collection of everyday objects feel considered without making the store harder to browse." },
  { id: "common-ground", title: "Common Ground", category: "Brand identity", summary: "A warm identity for an independent coffee studio.", image: img("common-ground.svg", "Coffee studio monogram, type and packaging artwork"), brief: "Create a friendly visual voice that works at café scale, from a single bag label to a full menu." },
  { id: "studio-index", title: "Studio Index", category: "Product design", summary: "A clear digital home for an independent maker.", image: img("studio-index.svg", "Contrasting desktop and phone portfolio interface mockups"), brief: "Give a body of work a simple structure that lets the projects do the talking." },
  { id: "form-and-field", title: "Form & Field", category: "Brand identity", summary: "A refined system for a design-led interiors practice.", image: img("form-and-field.svg", "Pared-back visual identity sheet for an interiors practice"), brief: "Build a flexible mark and typographic system that feel as precise as the studio’s work." },
];
const services = [
  { id: "web", title: "Web design", description: "Responsive websites with clear hierarchy, purposeful layouts, and room for distinctive art direction.", image: projects[0].image },
  { id: "brand", title: "Brand identity", description: "Marks, typography, and colour systems that hold together across real applications.", image: projects[1].image },
  { id: "product", title: "Product design", description: "Practical, carefully structured interfaces for web and mobile.", image: projects[2].image },
];
const timeline = [
  { id: "independent", title: "Independent Designer", company: "Independent practice", period: "2023 – Present", description: "Lead work from early conversations through prototypes and delivery, across brand and digital projects." },
  { id: "studio", title: "Digital Designer", company: "Example design studio", period: "2021 – 2023", description: "Designed responsive sites, built component systems, and prepared clear handoffs with engineers." },
  { id: "junior", title: "Junior Visual Designer", company: "Example creative team", period: "2019 – 2021", description: "Developed editorial graphics, brand applications, and early interface concepts." },
];

const navigation = [
  { id: "nav-home", label: "Home", target: to("home") },
  { id: "nav-work", label: "My Work", target: to("work") },
  { id: "nav-services", label: "My Services", target: to("services") },
  { id: "nav-about", label: "About", target: to("about") },
  { id: "nav-contact", label: "Contact", target: to("contact") },
  { id: "nav-resume", label: "Resume", target: to("resume") },
];
const headings = (id: string, heading: string, body: string): SectionInstanceV3 => ({
  id, type: "core.about", variant: "manifesto", options: { showEyebrow: false, showEyebrowRule: false, alignment: "asymmetric" }, data: { heading, body },
});
const work = (id: string, featured: boolean): SectionInstanceV3 => ({
  id, type: "core.gallery", variant: "portfolio-board",
  elementMotion: { ...(featured ? {} : { heading: "fade-up" }), body: "fade-up" },
  options: { showFilters: !featured, paged: featured }, style: featured ? { tone: "contrast" } : {},
  data: { heading: featured ? "Selected work" : "Explore the work",
    intro: featured ? "A few projects across identity, digital products, and the web." : "Browse four fictional projects by discipline.",
    ...(featured ? { linkLabel: "All projects", link: to("work") } : {}),
    items: projects.map(p => ({ id: p.id, title: p.title, category: p.category, description: p.summary, image: p.image, link: to(p.id) })),
  },
});
const offers = (id: string): SectionInstanceV3 => ({
  id, type: "core.services", variant: "visual-portfolio",
  options: { showEyebrow: false, showEyebrowRule: false, showItemNumbers: false, layoutStyle: "editorial-grid", aspectRatio: "landscape" },
  data: { heading: "What I do", intro: "Three disciplines. One considered visual approach.", items: services.map(s => ({ ...s, link: to("contact"), linkLabel: "Ask about this service" })) },
});
const experience = (id: string): SectionInstanceV3 => ({
  id, type: "core.process", variant: "experience-timeline",
  elementMotion: { heading: "fade-up" },
  data: { heading: "Work experience", description: "Example career entries. Replace with your own experience and dates.", items: timeline },
});
const story = (id: string): SectionInstanceV3 => ({
  id, type: "core.about", variant: "editorial-narrative",
  elementMotion: { heading: "fade-up", media: "reveal-left" },
  options: { showEyebrowRule: false, showCaption: false },
  data: { eyebrow: "Behind the work", heading: "Clear thinking. Considered design.",
    body: "I work across identity, websites, and digital products. My process begins with understanding what people need and what the work should say.",
    secondaryBody: "From early direction to finished files, I keep the work collaborative and the decisions clear.",
    media: portrait,
  },
});
const invitation = (id: string): SectionInstanceV3 => ({
  id, type: "core.cta", variant: "grand-statement", options: { showEyebrow: false, showEyebrowRule: false },
  data: { heading: "Have a project in mind?", primaryCtaLabel: "Let’s talk" },
  buttons: { primary: { shape: "pill", link: to("contact") } },
});
const page = (id: string, title: string, kind: PageDocumentV3["kind"], sections: SectionInstanceV3[]): PageDocumentV3 => ({
  id: `page-${id}`, slug: id === "home" ? "/" : `/${id}`, title, kind, sections,
});
const homeHero: SectionInstanceV3 = {
  id: "folio-hero", type: "core.hero", variant: "cutout-stage",
  elementMotion: { heading: "fade-up", body: "fade-up" },
  data: { eyebrow: "Available for selected projects", heading: "Hello, I’m {{name}}", profession: "Digital Designer",
    body: "I design brands, websites, and digital products with a clear point of view.",
    media: portrait, leftNote: "Independent designer · Working worldwide", rightNote: "Brand · Web · Product",
    primaryCtaLabel: "View my work", secondaryCtaLabel: "Hire me" },
  buttons: { primary: { shape: "pill", link: to("work"), icon: { name: "arrow-right", position: "right" } },
    secondary: { shape: "pill", link: to("contact") } },
  buttonGroups: { actions: { order: ["primary", "secondary"], gap: "tight", direction: "row", align: "center" } },
};

export const HABIB_FOLIO_BLUEPRINT: TemplateBlueprintV3 = {
  id: "habib-folio", version: 1, name: "Habib Folio",
  description: "Orange-accent creative portfolio with a stage portrait, project boards, native case studies, and an editorial résumé.",
  industryCategory: "Creative Portfolio",
  defaultBrand: { name: "Alex Morgan", email: "hello@studio.example", phone: "+1 202 555 0142" },
  design: { theme: "light", paletteId: "studio-orange", fontPairingId: "poppins-studio" },
  homePageId: "page-home",
  chrome: {
    header: { id: "folio-header", type: "core.header", variant: "minimal", options: { sticky: false }, data: { tagline: "Independent Designer" } },
    footer: { id: "folio-footer", type: "core.footer", variant: "editorial-signature", options: { showRules: false, showSocials: false },
      data: { summary: "Independent design for the web, products, and brands.", copyright: "© {{name}}.",
        quickLinks: navigation.map(v => ({ ...v, id: "foot-" + v.id })) } },
    navigation,
  },
  pages: [
    page("home", "Home", "home", [homeHero, offers("folio-services"), experience("folio-experience"),
      headings("folio-approach", "Why work with me?", "Clear communication, thoughtful craft, and a practical process from first sketch to handoff."),
      work("folio-featured", true),
      { id: "folio-reviews", type: "core.testimonials", variant: "featured-card", options: { showPortrait: false }, data: {
        heading: "What collaborators say", items: [{ id: "sample-quote", quote: "A clear collaborator who turned a complicated brief into a simple, confident design.", author: "Sample testimonial", role: "Replace with a client quote" }],
      } }, invitation("folio-invite")]),
    page("work", "My Work", "collection", [work("folio-work", false)]),
    page("services", "My Services", "standard", [offers("folio-service-page"), invitation("folio-service-invite")]),
    page("about", "About", "standard", [story("folio-story"), experience("folio-about-experience"), invitation("folio-about-invite")]),
    page("contact", "Contact", "standard", [
      headings("folio-contact-intro", "Let’s make something considered.", "Introduce yourself, tell me about the project, and share your timing."),
      { id: "folio-form", type: "core.contact", variant: "editorial-enquiry", options: { showPhoneField: false, showEyebrow: false, showEyebrowRule: false, showAddress: false }, data: {
        heading: "Tell me about your project", body: "A short brief is enough to start.", nameLabel: "Your name", emailLabel: "Email", messageLabel: "Project details", submitLabel: "Send enquiry", demoNotice: "This demo form does not send messages.",
      } },
    ]),
    page("resume", "Resume", "standard", [
      headings("folio-cv-intro", "{{name}}", "Independent digital designer · Brand, web and product"),
      experience("folio-cv"),
      { id: "folio-skills", type: "core.process", variant: "numbered-journey", options: { columns: 3, showRule: false, showNumbers: false, showEyebrow: false }, data: {
        heading: "Core skills", items: services.map(s => ({ id: s.id, title: s.title, description: s.description })),
      } }, invitation("folio-cv-invite"),
    ]),
    ...projects.map(p => page(p.id, p.title, "detail", [
      { id: `case-${p.id}`, type: "core.project", variant: "editorial-case-study", options: { showEyebrow: false },
        data: { heading: p.title, description: p.summary, media: p.image, details: [{ id: "discipline", label: "Discipline", value: p.category }, { id: "status", label: "Project type", value: "Fictional concept" }] } },
      headings(`brief-${p.id}`, "The brief", p.brief),
      { id: `gallery-${p.id}`, type: "core.gallery", variant: "curated-mosaic", options: {
        showEyebrow: false, showEyebrowRule: false, showItemNumbers: false, showCaptions: true,
      }, data: { heading: "Design details", items: [
        { id: "cover", image: p.image, title: "Final composition", caption: "The concept presented as an editable portfolio showcase." },
        { id: "detail", image: img(`${p.id}-detail.svg`, `Close-up of the ${p.title} design system`), title: "A closer look", caption: "Colour, typography, and application details." },
      ] } },
    ])),
  ],
  pitchBindings: {
    tagline: { pageId: "page-home", sectionId: "folio-hero", fieldPath: "eyebrow", label: "Tagline" },
    headline: { pageId: "page-home", sectionId: "folio-hero", fieldPath: "heading", label: "Hero headline" },
    profession: { pageId: "page-home", sectionId: "folio-hero", fieldPath: "profession", label: "Profession" },
    intro: { pageId: "page-home", sectionId: "folio-hero", fieldPath: "body", label: "Hero introduction" },
    cta: { pageId: "page-home", sectionId: "folio-hero", fieldPath: "primaryCtaLabel", label: "Main CTA label" },
    ...Object.fromEntries(services.map((s, i) => [s.id, { pageId: "page-home", sectionId: "folio-services", fieldPath: `items[${i}].title`, label: `Featured service ${i + 1}` }])),
  },
};
