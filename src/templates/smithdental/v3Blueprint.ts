// Migrated v3 template blueprint: Smith Dental (Healthcare / Editorial).
// Preserves Smith Dental's clinical healthcare identity, original copy, photography,
// services, practice metrics, calm clinic highlights, dentist team, patient stories,
// contact actions, and /privacy legal policy page using reusable v3 schema-driven components.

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

const CLINIC_PHONE = "+1 (415) 555-0124";
const phone: LinkTargetV3 = { type: "phone", value: CLINIC_PHONE };

const photo = (url: string, alt: string, x = 0.5, y = 0.5): MediaAssetV3 => ({
  url,
  alt,
  focalPoint: { x, y },
});

const nav = [
  { id: "nav-services", label: "Services", target: anchor("sd-services") },
  { id: "nav-team", label: "Team", target: anchor("sd-team") },
  { id: "nav-patients", label: "Patients", target: anchor("sd-testimonials") },
  { id: "nav-contact", label: "Contact", target: anchor("sd-contact") },
];

export const SMITH_DENTAL_BLUEPRINT: TemplateBlueprintV3 = {
  id: "smithdental",
  version: 1,
  name: "Smith Dental",
  description:
    "An editorial dental practice site with services, team, patient stories, visit details, and privacy policy.",
  industryCategory: "Healthcare",
  defaultBrand: {
    name: "Smith Dental",
    phone: CLINIC_PHONE,
    email: "hello@smithdental.example",
    address: "Your practice address · Suite 3",
    hours: "Mon – Fri · 8:00 – 18:00\nSaturday · 9:00 – 13:00",
  },
  design: {
    theme: "light",
    paletteId: "slate-stone",
    fontPairingId: "modern-editorial",
  },
  homePageId: "page-home",
  chrome: {
    header: {
      id: "sd-header",
      type: "core.header",
      variant: "navigation",
      options: { sticky: true, showPhone: false },
      data: {
        ctaLabel: "Book appointment",
      },
      buttons: {
        cta: {
          style: "solid",
          shape: "square",
          size: "medium",
          link: anchor("sd-contact"),
        },
      },
    },
    footer: {
      id: "sd-footer",
      type: "core.footer",
      variant: "multi-column",
      options: { showSocials: false, columns: 3 },
      data: {
        summary: "Comfortable, modern dental care for every age.",
        copyright: "© 2026 {{name}}. All rights reserved.",
        quickLinks: [
          ...nav.map((n) => ({ id: `footer-${n.id}`, label: n.label, target: n.target })),
          { id: "footer-privacy", label: "Privacy", target: pageRef("page-privacy") },
        ],
      },
    },
    navigation: nav,
    mobileActionBar: {
      enabled: true,
      phoneAction: true,
      primaryLabel: "Book appointment",
      primaryTarget: anchor("sd-contact"),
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
          id: "sd-hero",
          type: "core.hero",
          variant: "split-photo",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "Family & cosmetic dentistry",
            heading: "Gentle care for your family",
            body:
              "Comfortable, modern dental care for every age. Same-week appointments, transparent pricing, and a team that takes time to explain every step.",
            primaryCtaLabel: "Book appointment",
            secondaryCtaLabel: "Our services",
            media: photo(
              "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1200&q=80",
              "Inside the {{name}} clinic",
              0.5,
              0.45,
            ),
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              link: anchor("sd-contact"),
            },
            secondary: {
              style: "outline",
              shape: "square",
              size: "large",
              link: anchor("sd-services"),
            },
          },
          buttonGroups: {
            actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
          },
        },
        {
          id: "sd-stats",
          type: "core.stats",
          variant: "metric-band",
          options: { showEyebrow: false, columns: 4 },
          data: {
            items: [
              { id: "stat-years", value: "Family", label: "Dental care" },
              { id: "stat-patients", value: "Comfort", label: "A calm approach" },
              { id: "stat-rating", value: "Clarity", label: "Treatment guidance" },
              { id: "stat-emergency", value: "Support", label: "Discuss urgent care" },
            ],
          },
        },
        {
          id: "sd-services",
          type: "core.services",
          variant: "cards",
          options: { columns: 3 },
          data: {
            eyebrow: "Services",
            heading: "Services for the whole family",
            items: [
              {
                id: "svc-cleaning",
                title: "Cleaning",
                description: "Professional cleanings and checkups every six months.",
                link: anchor("sd-contact"),
              },
              {
                id: "svc-whitening",
                title: "Whitening",
                description: "In-office and take-home options for a brighter smile.",
                link: anchor("sd-contact"),
              },
              {
                id: "svc-implants",
                title: "Implants",
                description: "Natural-looking implants placed and restored in one practice.",
                link: anchor("sd-contact"),
              },
              {
                id: "svc-orthodontics",
                title: "Orthodontics",
                description: "Clear aligners and braces for teens and adults.",
                link: anchor("sd-contact"),
              },
              {
                id: "svc-pediatric",
                title: "Pediatric care",
                description: "Gentle first visits and preventive care for children.",
                link: anchor("sd-contact"),
              },
              {
                id: "svc-emergency",
                title: "Emergency visits",
                description: "Same-day slots for pain, chips, and broken teeth.",
                link: anchor("sd-contact"),
              },
            ],
          },
        },
        {
          id: "sd-about",
          type: "core.about",
          variant: "split-details",
          options: { mediaPosition: "right", showEyebrow: true },
          data: {
            eyebrow: "Our practice",
            heading: "A calm, modern clinic",
            items: [
              {
                id: "detail-xray",
                title: "Digital X-rays, low radiation",
                description: "Clearer images in seconds, with less exposure.",
              },
              {
                id: "detail-sedation",
                title: "Sedation options available",
                description: "Relaxed care for anxious patients, from the first visit.",
              },
              {
                id: "detail-pricing",
                title: "Transparent pricing",
                description: "Written estimates before any treatment begins.",
              },
            ],
            media: photo(
              "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1200&q=80",
              "A dentist reviewing X-rays in a calm treatment room",
              0.5,
              0.45,
            ),
          },
        },
        {
          id: "sd-team",
          type: "core.team",
          variant: "cards",
          options: { showEyebrow: true, showBio: true, columns: 3, aspectRatio: "landscape" },
          data: {
            eyebrow: "Illustrative team profiles",
            heading: "Meet your dentists",
            items: [
              {
                id: "doc-chen",
                image: photo(
                  "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=80",
                  "Illustrative stock portrait of a healthcare professional",
                  0.5,
                  0.2,
                ),
                name: "Sample clinician",
                role: "Lead dentist",
                bio: "Add your clinician’s verified training and experience.",
              },
              {
                id: "doc-reed",
                image: photo(
                  "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=800&q=80",
                  "Illustrative stock portrait of a healthcare professional",
                  0.5,
                  0.2,
                ),
                name: "Sample clinician",
                role: "Implant specialist",
                bio: "Add verified restorative and implant care credentials.",
              },
              {
                id: "doc-ruiz",
                image: photo(
                  "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=800&q=80",
                  "Illustrative stock portrait of a healthcare professional",
                  0.5,
                  0.2,
                ),
                name: "Sample clinician",
                role: "Pediatric dentist",
                bio: "Describe the clinician’s approach and verified specialties.",
              },
            ],
          },
        },
        {
          id: "sd-testimonials",
          type: "core.testimonials",
          variant: "editorial-voices",
          options: { showEyebrow: true, showPortrait: false, columns: 3 },
          data: {
            eyebrow: "Illustrative testimonials",
            heading: "Example patient perspectives",
            items: [
              {
                id: "rev-amanda",
                quote: "A calm visit can mean a lot to a child and their family.",
                author: "Sample patient",
                role: "Illustrative testimonial",
              },
              {
                id: "rev-james",
                quote: "Clear explanations are helpful when a visit feels urgent.",
                author: "Sample patient",
                role: "Illustrative testimonial",
              },
              {
                id: "rev-priya",
                quote: "It matters to understand the treatment plan and expected costs.",
                author: "Sample patient",
                role: "Illustrative testimonial",
              },
            ],
          },
        },
        {
          id: "sd-cta",
          type: "core.cta",
          variant: "grand-statement",
          options: { showEyebrow: false, align: "left" },
          data: {
            heading: "Ready for a healthier smile?",
            body: "Contact the practice to discuss appointments and availability.",
            primaryCtaLabel: "Book your visit",
          },
          buttons: {
            primary: {
              style: "solid",
              shape: "square",
              size: "large",
              link: anchor("sd-contact"),
            },
          },
          buttonGroups: {
            actions: { order: ["primary", "secondary"], gap: "default", direction: "row", align: "left" },
          },
        },
        {
          id: "sd-contact",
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
            eyebrow: "Visit us",
            heading: "Find your way in",
            body: "Discuss checkups, consultations and urgent care with the practice. Example contact details are not live.",
            ctaLabel: "Call {{phone}}",
            directionsLabel: "Privacy policy",
            directionsLink: pageRef("page-privacy"),
            media: photo(
              "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80",
              "The {{name}} entrance",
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
              link: phone,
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
        "Template content. Not reviewed for accuracy. Replace with the practice's own privacy policy before launch.",
      chrome: {
        header: "minimal",
        footer: "minimal",
      },
      sections: [
        {
          id: "sd-privacy-legal",
          type: "core.legal",
          variant: "standard",
          options: { showEyebrow: true },
          data: {
            eyebrow: "Legal",
            heading: "Privacy Policy",
            lastUpdated: "January 12, 2026",
            reviewNote:
              "Template content. Not reviewed for accuracy. Replace with the practice's own privacy policy before launch.",
            intro:
              "{{name}} respects your privacy. This policy explains what personal and health information we collect, how we use it, and the choices you have.",
            clauses: [
              {
                id: "clause-1",
                heading: "1. Information we collect",
                body:
                  "We collect your name, contact details, date of birth, insurance details, dental and medical history, X-rays and treatment notes when you book or visit us. Our website also collects basic analytics such as pages viewed and device type.",
              },
              {
                id: "clause-2",
                heading: "2. How we use it",
                body:
                  "We use your information to provide and plan treatment, schedule appointments, send reminders, process payments and insurance claims, and meet our legal obligations. We never sell your data.",
              },
              {
                id: "clause-3",
                heading: "3. Who we share it with",
                body:
                  "We share records only with your insurer, referred specialists, dental laboratories and payment processors, and only as needed for your care. Each is bound by confidentiality obligations.",
              },
              {
                id: "clause-4",
                heading: "4. Storage and security",
                body:
                  "Records are stored in encrypted systems with restricted access. We keep clinical records for the period required by law and then securely delete them.",
              },
              {
                id: "clause-5",
                heading: "5. Your rights",
                body:
                  "You may request a copy of your records, ask us to correct them, or opt out of reminder messages at any time. Contact us at privacy@smithdental.example and we will respond within 30 days.",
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
      sectionId: "sd-hero",
      fieldPath: "eyebrow",
      label: "Hero eyebrow",
    },
    headline: {
      pageId: "page-home",
      sectionId: "sd-hero",
      fieldPath: "heading",
      label: "Hero headline",
    },
    heroDescription: {
      pageId: "page-home",
      sectionId: "sd-hero",
      fieldPath: "body",
      label: "Hero description",
    },
    service1: {
      pageId: "page-home",
      sectionId: "sd-services",
      fieldPath: "items[0].title",
      label: "Service 1 title",
    },
    service2: {
      pageId: "page-home",
      sectionId: "sd-services",
      fieldPath: "items[1].title",
      label: "Service 2 title",
    },
    service3: {
      pageId: "page-home",
      sectionId: "sd-services",
      fieldPath: "items[2].title",
      label: "Service 3 title",
    },
    aboutHeading: {
      pageId: "page-home",
      sectionId: "sd-about",
      fieldPath: "heading",
      label: "Clinic story heading",
    },
    contactHeading: {
      pageId: "page-home",
      sectionId: "sd-contact",
      fieldPath: "heading",
      label: "Visit heading",
    },
    ctaLabel: {
      pageId: "page-home",
      sectionId: "sd-cta",
      fieldPath: "primaryCtaLabel",
      label: "Closing CTA label",
    },
  },
};

export function createSmithDentalWebsiteDocument(
  options: MaterializeOptionsV3 = {},
): WebsiteDocumentV3 {
  return materializeBlueprint(SMITH_DENTAL_BLUEPRINT, {
    websiteId: options.websiteId ?? "site_v3_smith_dental",
    createdAt: options.createdAt ?? "2026-03-01T12:00:00.000Z",
    ...options,
  });
}
