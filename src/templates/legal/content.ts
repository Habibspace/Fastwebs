// Hale & Mercer content: the starting document for a new law firm website. Everything here is demonstration copy.
// The firm, its attorneys, address, phone number and links are fictional: addresses use reserved example domains
// and the phone number is in the 555-01xx range set aside for fiction. There are deliberately no testimonials, case
// results, statistics, awards or qualifications: none can be shown without evidence. Brand text uses {{name}},
// {{phone}} and {{email}} tokens, resolved from each website's brand.
//
// Photographs are demonstration images loaded from the Unsplash CDN, the same convention as the other templates.
// They have not been cleared for production use; replace them with the firm's own or licensed photography.

import { SCHEMA_VERSION, type SiteDocument, type SiteTheme } from "../../site/types";
import type { PageContent } from "../../site/template";

export const LEGAL_DEFAULT_THEME: SiteTheme = "light";

const PHONE = "+1 (555) 014-8830";
const EMAIL = "hello@halemercer.example";

const UNSPLASH = "https://images.unsplash.com/photo-";
const photo = (id: string, width: number) => `${UNSPLASH}${id}?auto=format&fit=crop&w=${width}&q=80`;
// Attorney portraits are shown in a landscape card, so the CDN crops them around the face. Without this the
// shared card's centre crop cuts the top of the head off tall portraits.
const portrait = (id: string) => `${UNSPLASH}${id}?auto=format&fit=crop&crop=faces&w=900&h=680&q=80`;

export function createLegalDocument(websiteId: string): SiteDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    websiteId,
    templateId: "legal",
    theme: LEGAL_DEFAULT_THEME,
    brand: { name: "Hale & Mercer", phone: PHONE, email: EMAIL },
    sections: [
      {
        id: "header",
        type: "header",
        variant: "simple",
        props: {
          link1: "Practice Areas",
          link2: "Our Approach",
          link3: "Attorneys",
          link4: "Contact",
          ctaLabel: "Book a consultation",
        },
        buttons: { cta: { link: { type: "section", value: "consultation" } } },
      },
      {
        id: "hero",
        type: "hero",
        variant: "split-photo",
        props: {
          eyebrow: "Attorneys at Law",
          heading: "Considered counsel, plainly spoken",
          description:
            "A boutique firm advising individuals, families and owner-run businesses. We take on fewer matters, so every client has a partner's attention and a straight answer.",
          primaryLabel: "Book a consultation",
          secondaryLabel: "Our practice areas",
          imageUrl: photo("1486406146926-c627a92ad1ab", 1600),
          photoAlt: "Glass office towers rising against a pale sky, seen from street level",
        },
        buttons: {
          primary: { link: { type: "section", value: "consultation" } },
          secondary: { link: { type: "section", value: "practice" } },
        },
      },
      {
        id: "firm",
        type: "about",
        variant: "split-details",
        props: {
          eyebrow: "The firm",
          heading: "A small firm, by design",
          item1Title: "Senior attention",
          item1Body: "Every matter is led by a partner, from the first call to the final signature.",
          item2Title: "Plain language",
          item2Body: "We explain the options, the costs and the risks in words you could repeat to someone else.",
          item3Title: "Lasting relationships",
          item3Body: "We aim to be the firm you call again, for each new chapter of a business or a family.",
          imageUrl: photo("1505664194779-8beaceb93744", 1400),
          photoAlt: "Dark wooden library shelves lined with books and marble busts",
        },
      },
      {
        id: "practice",
        type: "services",
        variant: "six-cards",
        props: {
          eyebrow: "Practice areas",
          heading: "Where we can help",
          card1Title: "Business & Commercial",
          card1Body: "Formation, contracts and the everyday questions of running an owner-managed company.",
          card2Title: "Employment",
          card2Body: "Agreements, policies and disputes, for employers and for individual employees.",
          card3Title: "Real Estate",
          card3Body: "Purchases, sales and leases, and the paperwork that sits between a handshake and a closing.",
          card4Title: "Family Law",
          card4Body: "Calm, practical guidance through separation, parenting arrangements and financial settlements.",
          card5Title: "Wills & Estates",
          card5Body: "Wills, trusts and estate administration, written so the people you leave behind can follow them.",
          card6Title: "Dispute Resolution",
          card6Body: "Negotiation and mediation first, and formal proceedings when they are the right next step.",
          linkLabel: "",
        },
      },
      {
        id: "approach",
        type: "about",
        variant: "split-details",
        // A navy band (the "contrast" tone) so the section reads as a change of pace between the lists around it.
        style: { tone: "contrast" },
        props: {
          eyebrow: "Our approach",
          heading: "How we work with you",
          item1Title: "Listen first",
          item1Body: "The first meeting is a conversation, not an intake form. We ask what you want to be true a year from now.",
          item2Title: "Map the options",
          item2Body: "You receive a short written summary of the choices, what each is likely to cost, and what we would do in your position.",
          item3Title: "Keep you informed",
          item3Body: "We tell you what is happening, including when nothing is, so you are never left guessing.",
          imageUrl: photo("1450101499163-c8848c66ca85", 1400),
          photoAlt: "A hand signing a document on a desk in soft light",
        },
      },
      {
        id: "team",
        type: "team",
        variant: "three-cards",
        props: {
          eyebrow: "Attorneys",
          heading: "The people you will work with",
          member1Image: portrait("1560250097-0b93528c311a"),
          member1Name: "Julian Hale",
          member1Role: "Founding Partner",
          member1Bio: "Leads the firm's business and real estate work. Prefers a short agreement to a long one, and says so.",
          member2Image: portrait("1573497019940-1c28c88b4f3e"),
          member2Name: "Catherine Mercer",
          member2Role: "Founding Partner",
          member2Bio: "Leads the family and estates practice, with a focus on clear, calm advice at difficult moments.",
          member3Image: portrait("1519085360753-af0119f7cbe7"),
          member3Name: "Marcus Ellery",
          member3Role: "Associate",
          member3Bio: "Works across employment and dispute resolution, and writes the plain-language guides clients ask for.",
        },
      },
      {
        id: "consultation",
        type: "cta",
        variant: "centered",
        props: {
          heading: "Start with a conversation",
          description:
            "Book an initial consultation to talk through your situation. We will tell you honestly whether we are the right firm to help, and what working together is likely to involve.",
          primaryLabel: "Book a consultation",
          secondaryLabel: "Call the office",
        },
        buttons: {
          primary: { link: { type: "email", value: EMAIL } },
          secondary: { link: { type: "phone", value: PHONE } },
        },
      },
      {
        id: "contact",
        type: "location",
        variant: "visit-actions",
        props: {
          eyebrow: "Contact",
          heading: "Visit the office",
          row1Label: "Address",
          row1Value: "400 Example Street, Suite 12, Riverside",
          row2Label: "Phone",
          row2Value: "{{phone}}",
          row3Label: "Email",
          row3Value: "{{email}}",
          row4Label: "Hours",
          row4Value: "Mon–Fri 08:30–17:30, evenings by appointment",
          directionsLabel: "Get directions",
          callLabel: "Call the office",
          imageUrl: photo("1497366216548-37526070297c", 1200),
          photoAlt: "A quiet office corridor with a navy feature wall and warm ceiling lights",
        },
        buttons: {
          directions: { link: { type: "url", value: "https://maps.example/?q=400+Example+Street+Riverside" } },
          call: { link: { type: "phone", value: PHONE } },
        },
      },
      {
        id: "footer",
        type: "footer",
        variant: "multi-column",
        props: {
          description: "Hale & Mercer, Attorneys at Law. Considered counsel for individuals, families and owner-run businesses.",
          group1Title: "The firm",
          group1Link1: "Practice Areas",
          group1Link2: "Our Approach",
          group1Link3: "Attorneys",
          group1Link4: "Contact",
          group2Title: "Consultations",
          group2Link1: "Book a consultation",
          group2Link2: "Call the office",
          group2Link3: "Directions",
          group2Link4: "Office hours",
          contactTitle: "Contact",
          newsletterLabel: "Request a callback",
          newsletterPlaceholder: "Your email address",
          newsletterButton: "Request a call",
          copyright: "© 2026 {{name}}. All rights reserved.",
          legalLink1: "Privacy Policy",
          legalLink2: "Terms of Use",
        },
      },
    ],
  };
}

/**
 * Static pages. This is demonstration wording, not legal text and not reviewed by a lawyer. It describes
 * practices the website does not implement, so each page carries a reviewNote and must be replaced by the firm
 * before the site is published.
 */
export const LEGAL_PRIVACY: PageContent = {
  eyebrow: "Legal",
  title: "Privacy Policy",
  lastUpdated: "Demonstration draft",
  reviewNote:
    "Demonstration content. Not reviewed by a lawyer. Replace with the firm's own privacy policy before launch.",
  intro:
    "{{name}} respects your privacy. This policy explains what personal information we collect when you visit this website or contact us, how we use it, and the choices you have.",
  sections: [
    {
      heading: "1. Information we collect",
      body: "When you contact us we collect your name, your contact details and anything you choose to tell us about your enquiry. Our website may also collect basic technical information such as pages viewed and device type.",
    },
    {
      heading: "2. Please keep first messages brief",
      body: "Sending an enquiry does not make us your lawyers. Please do not send confidential or time-sensitive details until we have confirmed that we can act for you.",
    },
    {
      heading: "3. How we use it",
      body: "We use your information to respond to your enquiry, to arrange consultations and, once we act for you, to provide our services and meet our professional obligations. We do not sell personal information.",
    },
    {
      heading: "4. Who we share it with",
      body: "We share information only with people who help us run the firm, such as our technology and accounting providers, and only as needed. Each is expected to keep it confidential.",
    },
    {
      heading: "5. Keeping and deleting information",
      body: "We keep enquiry details for as long as needed to respond to you and to meet our legal and professional record-keeping duties, and then delete them securely.",
    },
    {
      heading: "6. Your choices",
      body: "You may ask us for a copy of the information we hold about you, ask us to correct it, or ask us to stop contacting you. Write to {{email}} and we will respond promptly.",
    },
  ],
};

export const LEGAL_TERMS: PageContent = {
  eyebrow: "Legal",
  title: "Terms of Use",
  lastUpdated: "Demonstration draft",
  reviewNote:
    "Demonstration content. Not reviewed by a lawyer. Replace with the firm's own terms of use before launch.",
  intro:
    "These terms apply to your use of the {{name}} website. By using the site you agree to them. If you do not agree, please do not use it.",
  sections: [
    {
      heading: "1. General information only",
      body: "The content of this website is general information. It is not legal advice and should not be relied on as such. Please speak to a lawyer about your own circumstances.",
    },
    {
      heading: "2. No attorney-client relationship",
      body: "Visiting this website, or sending us a message, does not create an attorney-client relationship. A relationship begins only when we have agreed in writing to act for you.",
    },
    {
      heading: "3. Accuracy",
      body: "We aim to keep the website accurate and up to date, but we do not promise that it is complete or current. Laws and procedures change.",
    },
    {
      heading: "4. Links to other websites",
      body: "This website may link to other websites. We do not control them and are not responsible for their content.",
    },
    {
      heading: "5. Limits on our responsibility",
      body: "To the extent the law allows, {{name}} is not responsible for loss arising from your use of, or reliance on, this website.",
    },
    {
      heading: "6. Changes and governing law",
      body: "We may update these terms from time to time. They are governed by the laws of the jurisdiction in which the firm practises, which the firm must state here before launch.",
    },
  ],
};

export const LEGAL_PAGES: Partial<Record<string, PageContent>> = {
  privacy: LEGAL_PRIVACY,
  terms: LEGAL_TERMS,
};
