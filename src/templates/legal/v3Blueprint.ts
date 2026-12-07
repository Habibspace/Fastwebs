// Migrated v3 template blueprint: Hale & Mercer (Legal / Navy, Ivory & Bronze Editorial).
// Preserves Hale & Mercer's calm editorial law firm identity, 6 practice areas, signature
// contrast-tone Approach band, face-cropped attorney portraits, consultation booking actions,
// office directory, and both static legal pages (/privacy and /terms).

import {
  materializeBlueprint,
  type LinkTargetV3,
  type MaterializeOptionsV3,
  type MediaAssetV3,
  type TemplateBlueprintV3,
  type WebsiteDocumentV3,
} from "../../site/v3";

const anchor = (value: string): LinkTargetV3 => ({ type: "section", value, pageId: "page-home" });
const pageRef = (value: string): LinkTargetV3 => ({ type: "page", value });

const LEGAL_PHONE = "+1 (555) 014-8830";
const LEGAL_EMAIL = "hello@halemercer.example";
const phoneTarget: LinkTargetV3 = { type: "phone", value: LEGAL_PHONE };
const emailTarget: LinkTargetV3 = { type: "email", value: LEGAL_EMAIL };

const photo = (url: string, alt: string, x = 0.5, y = 0.5): MediaAssetV3 => ({
  url,
  alt,
  focalPoint: { x, y },
});

const nav = [
  { id: "nav-practice", label: "Practice Areas", target: anchor("hm-practice") },
  { id: "nav-approach", label: "Our Approach", target: anchor("hm-approach") },
  { id: "nav-team", label: "Attorneys", target: anchor("hm-team") },
  { id: "nav-contact", label: "Contact", target: anchor("hm-contact") },
];

export const HALE_MERCER_BLUEPRINT: TemplateBlueprintV3 = {
  id: "legal",
  version: 1,
  name: "Hale & Mercer",
  description:
    "A boutique law firm site in navy, ivory and bronze, with practice areas, attorney profiles, a consultation call to action and office details.",
  industryCategory: "Legal",
  defaultBrand: {
    name: "Hale & Mercer",
    phone: LEGAL_PHONE,
    email: LEGAL_EMAIL,
    address: "400 Example Street, Suite 12, Riverside",
    hours: "Mon–Fri 08:30–17:30, evenings by appointment",
  },
  design: {
    theme: "light",
    paletteId: "navy-bronze",
    fontPairingId: "monograph-serif",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "hm-header",
      type: "core.header",
      variant: "navigation",
      options: { sticky: true, showPhone: false },
      data: {
        ctaLabel: "Book a consultation",
      },
      buttons: {
        cta: {
          style: "solid",
          shape: "square",
          size: "medium",
          link: anchor("hm-consultation"),
        },
      },
    },
    footer: {
      id: "hm-footer",
      type: "core.footer",
      variant: "multi-column",
      options: { showSocials: false, columns: 3 },
      data: {
        summary:
          "Hale & Mercer, Attorneys at Law. Considered counsel for individuals, families and owner-run businesses.",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: [
          { id: "footer-practice", label: "Practice Areas", target: anchor("hm-practice") },
          { id: "footer-approach", label: "Our Approach", target: anchor("hm-approach") },
          { id: "footer-team", label: "Attorneys", target: anchor("hm-team") },
          { id: "footer-contact", label: "Contact", target: anchor("hm-contact") },
          { id: "footer-privacy", label: "Privacy Policy", target: pageRef("page-privacy") },
          { id: "footer-terms", label: "Terms of Use", target: pageRef("page-terms") },
        ],
      },
    },
    navigation: nav,
    mobileActionBar: {
      enabled: true,
      phoneAction: true,
      primaryLabel: "Book a consultation",
      primaryTarget: anchor("hm-consultation"),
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
          id: "hm-hero",
          type: "core.hero",
          variant: "split-photo",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "Attorneys at Law",
            heading: "Considered counsel, plainly spoken",
            body:
              "A boutique firm advising individuals, families and owner-run businesses. We take on fewer matters, so every client has a partner's attention and a straight answer.",
            primaryCtaLabel: "Book a consultation",
            secondaryCtaLabel: "Our practice areas",
            media: photo(
              "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80",
              "Glass office towers rising against a pale sky, seen from street level",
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
              link: anchor("hm-consultation"),
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: anchor("hm-practice"),
            },
          },
          buttonGroups: {
            actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
          },
        },
        {
          id: "hm-firm",
          type: "core.about",
          variant: "split-details",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "The firm",
            heading: "A small firm, by design",
            items: [
              {
                id: "firm-senior",
                title: "Senior attention",
                description:
                  "Every matter is led by a partner, from the first call to the final signature.",
              },
              {
                id: "firm-plain",
                title: "Plain language",
                description:
                  "We explain the options, the costs and the risks in words you could repeat to someone else.",
              },
              {
                id: "firm-lasting",
                title: "Lasting relationships",
                description:
                  "We aim to be the firm you call again, for each new chapter of a business or a family.",
              },
            ],
            media: photo(
              "https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=1400&q=80",
              "Dark wooden library shelves lined with books and marble busts",
              0.5,
              0.5,
            ),
          },
        },
        {
          id: "hm-practice",
          type: "core.services",
          variant: "cards",
          options: { columns: 3 },
          data: {
            eyebrow: "Practice areas",
            heading: "Where we can help",
            items: [
              {
                id: "prac-business",
                title: "Business & Commercial",
                description:
                  "Formation, contracts and the everyday questions of running an owner-managed company.",
              },
              {
                id: "prac-employment",
                title: "Employment",
                description:
                  "Agreements, policies and disputes, for employers and for individual employees.",
              },
              {
                id: "prac-realestate",
                title: "Real Estate",
                description:
                  "Purchases, sales and leases, and the paperwork that sits between a handshake and a closing.",
              },
              {
                id: "prac-family",
                title: "Family Law",
                description:
                  "Calm, practical guidance through separation, parenting arrangements and financial settlements.",
              },
              {
                id: "prac-wills",
                title: "Wills & Estates",
                description:
                  "Wills, trusts and estate administration, written so the people you leave behind can follow them.",
              },
              {
                id: "prac-disputes",
                title: "Dispute Resolution",
                description:
                  "Negotiation and mediation first, and formal proceedings when they are the right next step.",
              },
            ],
          },
        },
        {
          id: "hm-approach",
          type: "core.about",
          variant: "split-details",
          options: { mediaPosition: "right", showEyebrow: true },
          style: { tone: "contrast" },
          data: {
            eyebrow: "Our approach",
            heading: "How we work with you",
            items: [
              {
                id: "app-listen",
                title: "Listen first",
                description:
                  "The first meeting is a conversation, not an intake form. We ask what you want to be true a year from now.",
              },
              {
                id: "app-map",
                title: "Map the options",
                description:
                  "You receive a short written summary of the choices, what each is likely to cost, and what we would do in your position.",
              },
              {
                id: "app-informed",
                title: "Keep you informed",
                description:
                  "We tell you what is happening, including when nothing is, so you are never left guessing.",
              },
            ],
            media: photo(
              "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1400&q=80",
              "A hand signing a document on a desk in soft light",
              0.5,
              0.5,
            ),
          },
        },
        {
          id: "hm-team",
          type: "core.team",
          variant: "cards",
          options: { showEyebrow: true, showBio: true, columns: 3, aspectRatio: "landscape" },
          data: {
            eyebrow: "Attorneys",
            heading: "The people you will work with",
            items: [
              {
                id: "att-hale",
                image: photo(
                  "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces&w=900&h=680&q=80",
                  "Julian Hale, Founding Partner",
                  0.5,
                  0.2,
                ),
                name: "Julian Hale",
                role: "Founding Partner",
                bio: "Leads the firm's business and real estate work. Prefers a short agreement to a long one, and says so.",
              },
              {
                id: "att-mercer",
                image: photo(
                  "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&crop=faces&w=900&h=680&q=80",
                  "Catherine Mercer, Founding Partner",
                  0.5,
                  0.2,
                ),
                name: "Catherine Mercer",
                role: "Founding Partner",
                bio: "Leads the family and estates practice, with a focus on clear, calm advice at difficult moments.",
              },
              {
                id: "att-ellery",
                image: photo(
                  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&crop=faces&w=900&h=680&q=80",
                  "Marcus Ellery, Associate",
                  0.5,
                  0.2,
                ),
                name: "Marcus Ellery",
                role: "Associate",
                bio: "Works across employment and dispute resolution, and writes the plain-language guides clients ask for.",
              },
            ],
          },
        },
        {
          id: "hm-consultation",
          type: "core.cta",
          variant: "grand-statement",
          options: { showEyebrow: false, align: "center" },
          data: {
            heading: "Start with a conversation",
            body:
              "Book an initial consultation to talk through your situation. We will tell you honestly whether we are the right firm to help, and what working together is likely to involve.",
            primaryCtaLabel: "Book a consultation",
            secondaryCtaLabel: "Call the office",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              link: emailTarget,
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
          id: "hm-contact",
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
            eyebrow: "Contact",
            heading: "Visit the office",
            body: "Call the office to arrange an initial conversation or drop by our Riverside offices.",
            ctaLabel: "Call the office",
            directionsLabel: "Get directions",
            directionsLink: { type: "url", value: "https://maps.example/?q=400+Example+Street+Riverside" },
            media: photo(
              "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
              "A quiet office corridor with a navy feature wall and warm ceiling lights",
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
    {
      id: "page-privacy",
      slug: "/privacy",
      title: "Privacy Policy",
      kind: "legal",
      notice:
        "Demonstration content. Not reviewed by a lawyer. Replace with the firm's own privacy policy before launch.",
      chrome: {
        header: "minimal",
        footer: "minimal",
      },
      sections: [
        {
          id: "hm-privacy-legal",
          type: "core.legal",
          variant: "standard",
          options: { showEyebrow: true },
          data: {
            eyebrow: "Legal",
            heading: "Privacy Policy",
            lastUpdated: "Demonstration draft",
            reviewNote:
              "Demonstration content. Not reviewed by a lawyer. Replace with the firm's own privacy policy before launch.",
            intro:
              "{{name}} respects your privacy. This policy explains what personal information we collect when you visit this website or contact us, how we use it, and the choices you have.",
            clauses: [
              {
                id: "priv-1",
                heading: "1. Information we collect",
                body:
                  "When you contact us we collect your name, your contact details and anything you choose to tell us about your enquiry. Our website may also collect basic technical information such as pages viewed and device type.",
              },
              {
                id: "priv-2",
                heading: "2. Please keep first messages brief",
                body:
                  "Sending an enquiry does not make us your lawyers. Please do not send confidential or time-sensitive details until we have confirmed that we can act for you.",
              },
              {
                id: "priv-3",
                heading: "3. How we use it",
                body:
                  "We use your information to respond to your enquiry, to arrange consultations and, once we act for you, to provide our services and meet our professional obligations. We do not sell personal information.",
              },
              {
                id: "priv-4",
                heading: "4. Who we share it with",
                body:
                  "We share information only with people who help us run the firm, such as our technology and accounting providers, and only as needed. Each is expected to keep it confidential.",
              },
              {
                id: "priv-5",
                heading: "5. Keeping and deleting information",
                body:
                  "We keep enquiry details for as long as needed to respond to you and to meet our legal and professional record-keeping duties, and then delete them securely.",
              },
              {
                id: "priv-6",
                heading: "6. Your choices",
                body:
                  "You may ask us for a copy of the information we hold about you, ask us to correct it, or ask us to stop contacting you. Write to {{email}} and we will respond promptly.",
              },
            ],
          },
        },
      ],
    },
    {
      id: "page-terms",
      slug: "/terms",
      title: "Terms of Use",
      kind: "legal",
      notice:
        "Demonstration content. Not reviewed by a lawyer. Replace with the firm's own terms of use before launch.",
      chrome: {
        header: "minimal",
        footer: "minimal",
      },
      sections: [
        {
          id: "hm-terms-legal",
          type: "core.legal",
          variant: "standard",
          options: { showEyebrow: true },
          data: {
            eyebrow: "Legal",
            heading: "Terms of Use",
            lastUpdated: "Demonstration draft",
            reviewNote:
              "Demonstration content. Not reviewed by a lawyer. Replace with the firm's own terms of use before launch.",
            intro:
              "These terms apply to your use of the {{name}} website. By using the site you agree to them. If you do not agree, please do not use it.",
            clauses: [
              {
                id: "terms-1",
                heading: "1. General information only",
                body:
                  "The content of this website is general information. It is not legal advice and should not be relied on as such. Please speak to a lawyer about your own circumstances.",
              },
              {
                id: "terms-2",
                heading: "2. No attorney-client relationship",
                body:
                  "Visiting this website, or sending us a message, does not create an attorney-client relationship. A relationship begins only when we have agreed in writing to act for you.",
              },
              {
                id: "terms-3",
                heading: "3. Accuracy",
                body:
                  "We aim to keep the website accurate and up to date, but we do not promise that it is complete or current. Laws and procedures change.",
              },
              {
                id: "terms-4",
                heading: "4. Links to other websites",
                body:
                  "This website may link to other websites. We do not control them and are not responsible for their content.",
              },
              {
                id: "terms-5",
                heading: "5. Limits on our responsibility",
                body:
                  "To the extent the law allows, {{name}} is not responsible for loss arising from your use of, or reliance on, this website.",
              },
              {
                id: "terms-6",
                heading: "6. Changes and governing law",
                body:
                  "We may update these terms from time to time. They are governed by the laws of the jurisdiction in which the firm practises, which the firm must state here before launch.",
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
      sectionId: "hm-hero",
      fieldPath: "eyebrow",
      label: "Hero eyebrow",
    },
    headline: {
      pageId: "page-home",
      sectionId: "hm-hero",
      fieldPath: "heading",
      label: "Hero headline",
    },
    heroDescription: {
      pageId: "page-home",
      sectionId: "hm-hero",
      fieldPath: "body",
      label: "Hero description",
    },
    service1: {
      pageId: "page-home",
      sectionId: "hm-practice",
      fieldPath: "items[0].title",
      label: "Practice Area 1",
    },
    service2: {
      pageId: "page-home",
      sectionId: "hm-practice",
      fieldPath: "items[1].title",
      label: "Practice Area 2",
    },
    service3: {
      pageId: "page-home",
      sectionId: "hm-practice",
      fieldPath: "items[2].title",
      label: "Practice Area 3",
    },
    firmHeading: {
      pageId: "page-home",
      sectionId: "hm-firm",
      fieldPath: "heading",
      label: "Firm overview heading",
    },
    consultationHeading: {
      pageId: "page-home",
      sectionId: "hm-consultation",
      fieldPath: "heading",
      label: "Consultation CTA heading",
    },
    contactHeading: {
      pageId: "page-home",
      sectionId: "hm-contact",
      fieldPath: "heading",
      label: "Office directory heading",
    },
  },
};

export function createLegalWebsiteDocument(
  options: MaterializeOptionsV3 = {},
): WebsiteDocumentV3 {
  return materializeBlueprint(HALE_MERCER_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_hale_mercer",
    createdAt: options.createdAt ?? "2026-03-01T12:00:00.000Z",
    ...options,
  });
}
