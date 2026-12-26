// DAYRIDGE is an original, library-first solar concept with no Ecoriz assets or code.
import type { ButtonConfigV3, LinkTargetV3, MediaAssetV3, PageDocumentV3, SectionInstanceV3, TemplateBlueprintV3 } from "./types";

const page = (key: string): LinkTargetV3 => ({ type: "page", value: `page-${key}` });
const section = (value: string): LinkTargetV3 => ({ type: "section", pageId: "page-home", value });
const image = (name: string, alt: string, x: number, y: number): MediaAssetV3 =>
  ({ url: `/v3-assets/dayridge/${name}.webp`, alt, focalPoint: { x, y } });
const homeSolar = image("house", "Dark photovoltaic panels across a low timber and stucco home in afternoon sunlight", .66, .55);
const businessSolar = image("workshop", "Rows of solar panels on an industrial workshop roof", .5, .57);
const storage = image("storage", "Wall-mounted home battery and inverter in a daylight-filled utility room", .50, .48);
const quote = page("contact");
const button = (link: LinkTargetV3, style: "solid" | "outline" = "solid", bright = false): ButtonConfigV3 => ({
  link, style, shape: "pill", ...(bright ? { color: "custom", customColor: "#F5C652" } : {}),
});

const services = [
  { id: "solar", title: "Home solar", category: "Residential", image: homeSolar, description: "Turn an ordinary roof into your own source of electricity. Sized for your home, not for a sales target.",
    heading: "A brighter roof. A lighter bill.", intro: "We start with how your home uses power, then design around your roof, the shade it gets, and what’s likely to change over the next few years.",
    details: [["Start with the roof", "We look at orientation, shading, usable space, and the condition of your roof."], ["Plan for real life", "We size the array around your electricity use, with room to discuss an electric car or heat pump."], ["Know what to expect", "Your proposal sets out estimated production, assumptions, costs, and next steps."]] },
  { id: "battery", title: "Battery storage", category: "Energy storage", image: storage, description: "Save daytime generation for the evening, or keep selected essentials running during an outage.",
    heading: "Save a little daylight for later.", intro: "Storage is most useful when it solves a specific problem. We help you decide whether you want to use more of your solar power, reduce peak-hour demand, or add backup.",
    details: [["Evening use", "Store excess solar during the day and draw from it after the sun goes down."], ["Backup by design", "We’ll explain which circuits can stay on, and the loads and conditions that affect runtime."], ["Fit with existing solar", "We check equipment, electrical capacity, and the best route for an installation or upgrade."]] },
  { id: "business", title: "Business solar", category: "Commercial", image: businessSolar, description: "Make the most of a roof that’s already working for you, from workshops to office and retail spaces.",
    heading: "Put your roof on the payroll.", intro: "A busy daytime site is a natural fit for solar. We design around your operating hours, demand, roof access, and the practical needs of keeping the business open.",
    details: [["Read the load profile", "We compare daytime electricity use with estimated generation before recommending a system."], ["Keep work moving", "We discuss installation phasing, access, and any planned interruptions up front."], ["Make a clear decision", "Review the system design and cost assumptions before committing."]] },
];
const nav = [
  { id: "nav-home", label: "Home", target: page("home") },
  { id: "nav-services", label: "Solutions", target: section("dayridge-services") },
  { id: "nav-work", label: "Our approach", target: section("dayridge-process") },
  { id: "nav-contact", label: "Contact", target: quote },
];

const home: PageDocumentV3 = {
  id: "page-home", slug: "/", title: "Home", kind: "home", sections: [
    {
      id: "dayridge-hero", type: "core.hero", variant: "typographic-monument",
      options: { headerLayout: "split", showEyebrow: true },
      data: { eyebrow: "Solar + storage / for homes and businesses", heading: "Make daylight\ndo more.",
        body: "Solar and storage designed around how you use energy. Straight answers, thoughtful installation, and a clear plan from the first roof check.",
        primaryCtaLabel: "Plan my system", secondaryCtaLabel: "Explore solutions", media: homeSolar },
      buttons: { primary: button(quote, "solid", true), secondary: button(section("dayridge-services"), "outline") },
    },
    {
      id: "dayridge-services", type: "core.services", variant: "visual-portfolio",
      options: { showEyebrowRule: false, showItemNumbers: true, aspectRatio: "landscape", layoutStyle: "editorial-grid" },
      data: { eyebrow: "01 / What we do", heading: "Three ways to put daylight to work.", intro: "Start with solar, add storage, or plan a system around the demands of a working building.",
        itemLinkLabel: "Explore solution", items: services.map(s => ({ id: s.id, title: s.title, description: s.description, meta: s.category, image: s.image, link: page(s.id) })) },
    },
    {
      id: "dayridge-work", type: "core.project", variant: "editorial-case-study", motion: "fade-up",
      options: { showDetails: false, showCaption: true, splitLayout: true },
      style: { tone: "soft" },
      data: { eyebrow: "02 / A project concept", heading: "The working roof.", description: "A workshop roof can generate electricity right when the machines are running. This illustrative project shows the starting point: take a roof with good exposure, study a typical working day, and size the array to suit both.",
        caption: "Illustrative solar installation / commercial rooftop", media: businessSolar, ctaLabel: "Explore business solar" },
      buttons: { cta: button(page("business"), "outline") },
    },
    {
      id: "dayridge-process", type: "core.process", variant: "numbered-journey", motion: "stagger",
      options: { columns: 4, showNumbers: true, showRule: false },
      data: { eyebrow: "03 / The approach", heading: "From first light to switch-on.", description: "One team and a clear next step at every stage.",
        items: [
          { id: "learn", title: "Learn", description: "Tell us about your property, bills, and what you want to improve." },
          { id: "design", title: "Design", description: "We check the site and put your options, assumptions, and costs in writing." },
          { id: "install", title: "Install", description: "We agree on access and schedule before the installation starts." },
          { id: "handover", title: "Hand over", description: "We show you how the controls work and what to watch once you switch on." },
        ] },
    },
    {
      id: "dayridge-faq", type: "core.faq", variant: "editorial-accordion", options: { showEyebrowRule: false },
      data: { eyebrow: "04 / Good questions", heading: "Before you go solar", items: [
        { id: "shade", question: "Does my roof need full sun?", answer: "Not necessarily. Orientation, usable space and the pattern of shade all matter. A site review is the easiest way to see what makes sense." },
        { id: "battery", question: "Do I need a battery on day one?", answer: "No. Solar can work without a battery. If you might add one later, mention it early so the design can account for that option." },
        { id: "outage", question: "Will solar keep my power on during an outage?", answer: "A typical grid-tied solar array switches off during an outage. Backup takes compatible equipment and a system designed for the loads you want to run." },
      ] },
    },
    {
      id: "dayridge-next", type: "core.cta", variant: "grand-statement", style: { tone: "contrast" }, options: { showEyebrowRule: false, align: "center" }, buttonGroups: { actions: { align: "center" } },
      data: { eyebrow: "A good place to start", heading: "Let’s look at your roof.", body: "Tell us a little about your property, and we’ll help you work out what’s worth exploring.", primaryCtaLabel: "Request a quote" },
      buttons: { primary: button(quote, "solid", true) },
    },
  ],
};

const detailPages = services.map<PageDocumentV3>(s => ({
  id: `page-${s.id}`, slug: `/${s.id}`, title: s.title, kind: "detail",
  sections: [
    { id: `dayridge-${s.id}-hero`, type: "core.hero", variant: "contained-banner",
      options: { showEyebrow: true, scrimStrength: "medium", cornerRadius: "soft" },
      data: { eyebrow: s.title, heading: s.heading, body: s.intro, media: s.image, primaryCtaLabel: "Ask about this system" },
      buttons: { primary: button(quote, "solid", true) },
    },
    { id: `dayridge-${s.id}-benefits`, type: "core.process", variant: "numbered-journey",
      options: { columns: 3, showNumbers: false, showRule: false },
      data: { eyebrow: "What we consider", heading: "The design decisions that matter.", items: s.details.map(([title, description], i) => ({ id: `detail-${i}`, title, description })) },
    },
  ] as SectionInstanceV3[],
}));

const contact: SectionInstanceV3 = {
  id: "dayridge-contact", type: "core.contact", variant: "enquiry-card",
  options: { cardWidth: "photo", inputStyle: "boxed", showPhoneField: true },
  data: { heading: "Let’s talk solar.", eyebrow: "Request a quote", body: "Your postcode, property type, and what you want out of solar are enough to start.",
    nameLabel: "Your name", emailLabel: "Email address", phoneLabel: "Phone (optional)",
    messageLabel: "What would you like to achieve?", submitLabel: "Request a quote", media: homeSolar, demoNotice: "Template preview. No enquiries are sent." },
};

export const DAYRIDGE_BLUEPRINT: TemplateBlueprintV3 = {
  id: "dayridge", version: 1, name: "Dayridge Solar", industryCategory: "Solar & Renewable Energy",
  description: "Original solar and battery website with wide architectural photography, dedicated solution pages and a focused quote flow.",
  defaultBrand: { name: "DAYRIDGE", logoMode: "both", logo: { url: "/v3-assets/dayridge/mark.svg", alt: "" }, email: "hello@dayridge.example", phone: "+1 (415) 555-0138" },
  design: { theme: "light", paletteId: "steel-alabaster", fontPairingId: "swiss-grotesk" },
  homePageId: "page-home", pages: [home, ...detailPages, { id: "page-contact", slug: "/contact", title: "Contact", kind: "detail", sections: [contact] }],
  chrome: {
    navigation: nav,
    header: { id: "dayridge-header", type: "core.header", variant: "minimal", options: { sticky: true, mobileToggleStyle: "minimal" }, data: { ctaLabel: "Get a quote" }, buttons: { cta: button(quote, "solid", true) } },
    footer: { id: "dayridge-footer", type: "core.footer", variant: "compact-directory", options: { showAddress: false },
      data: { tagline: "Make daylight do more.", copyright: "© {{name}}", quickLinks: nav.map(({ id, ...rest }) => ({ id: `footer-${id}`, ...rest })) } },
  },
  pitchBindings: {
    headline: { pageId: "page-home", sectionId: "dayridge-hero", fieldPath: "heading", label: "Hero headline" },
    heroBody: { pageId: "page-home", sectionId: "dayridge-hero", fieldPath: "body", label: "Hero introduction" },
    serviceOne: { pageId: "page-home", sectionId: "dayridge-services", fieldPath: "items[0].title", label: "First solution" },
    serviceTwo: { pageId: "page-home", sectionId: "dayridge-services", fieldPath: "items[1].title", label: "Second solution" },
    serviceThree: { pageId: "page-home", sectionId: "dayridge-services", fieldPath: "items[2].title", label: "Third solution" },
  },
};
