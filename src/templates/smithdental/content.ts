// Smith Dental content: the starting document and static pages. Everything here is copy for this
// template only. The engine never imports this file directly; it reaches it through template.ts.
// Brand text uses {{name}}, {{phone}}, {{email}} tokens, resolved from each website's brand.

import { SCHEMA_VERSION, type SiteDocument, type SiteTheme } from "../../site/types";
import type { PageContent } from "../../site/template";

export const SMITH_DENTAL_DEFAULT_THEME: SiteTheme = "light";

export function createSmithDentalDocument(websiteId: string): SiteDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    websiteId,
    templateId: "smithdental",
    theme: SMITH_DENTAL_DEFAULT_THEME,
    brand: { name: "Smith Dental", phone: "(555) 018-2040", email: "hello@smithdental.example" },
    sections: [
      {
        id: "header", type: "header", variant: "simple",
        props: { link1: "Services", link2: "Team", link3: "Patients", link4: "Contact", ctaLabel: "Book appointment" },
      },
      {
        id: "hero", type: "hero", variant: "split-photo",
        props: {
          eyebrow: "Family & cosmetic dentistry",
          heading: "Gentle care for your family",
          description: "Comfortable, modern dental care for every age. Same-week appointments, transparent pricing, and a team that takes time to explain every step.",
          primaryLabel: "Book appointment",
          secondaryLabel: "Our services",
          imageUrl: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1200&q=80",
        },
      },
      {
        id: "stats", type: "stats", variant: "four-up",
        props: {
          stat1Value: "15+ years", stat1Label: "Serving local families",
          stat2Value: "4,000+", stat2Label: "Patients treated",
          stat3Value: "4.9 rating", stat3Label: "From verified reviews",
          stat4Value: "Same-day", stat4Label: "Emergency visits",
        },
      },
      {
        id: "services", type: "services", variant: "six-cards",
        props: {
          eyebrow: "Services",
          heading: "Services for the whole family",
          card1Title: "Cleaning", card1Body: "Professional cleanings and checkups every six months.",
          card2Title: "Whitening", card2Body: "In-office and take-home options for a brighter smile.",
          card3Title: "Implants", card3Body: "Natural-looking implants placed and restored in one practice.",
          card4Title: "Orthodontics", card4Body: "Clear aligners and braces for teens and adults.",
          card5Title: "Pediatric care", card5Body: "Gentle first visits and preventive care for children.",
          card6Title: "Emergency visits", card6Body: "Same-day slots for pain, chips, and broken teeth.",
          linkLabel: "Learn more →",
        },
      },
      {
        id: "about", type: "about", variant: "split-details",
        props: {
          eyebrow: "Our practice",
          heading: "A calm, modern clinic",
          item1Title: "Digital X-rays, low radiation", item1Body: "Clearer images in seconds, with less exposure.",
          item2Title: "Sedation options available", item2Body: "Relaxed care for anxious patients, from the first visit.",
          item3Title: "Transparent pricing", item3Body: "Written estimates before any treatment begins.",
          imageUrl: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1200&q=80",
        },
      },
      {
        id: "team", type: "team", variant: "three-cards",
        props: {
          eyebrow: "Our team",
          heading: "Meet your dentists",
          member1Image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=80",
          member1Name: "Dr. Sarah Chen", member1Role: "Lead dentist", member1Bio: "Twelve years of family dentistry and cosmetic work.",
          member2Image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=800&q=80",
          member2Name: "Dr. Marcus Reed", member2Role: "Implant specialist", member2Bio: "Restorative and implant care with a focus on comfort.",
          member3Image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=800&q=80",
          member3Name: "Dr. Elena Ruiz", member3Role: "Pediatric dentist", member3Bio: "Patient, playful visits that build lifelong habits.",
        },
      },
      {
        id: "testimonials", type: "testimonials", variant: "quote-cards",
        props: {
          eyebrow: "Patient stories",
          heading: "Trusted by families across the city",
          review1Quote: "Dr. Chen made my daughter feel completely at ease. We have never left without a smile.",
          review1Author: "Amanda R.", review1Role: "Verified patient",
          review2Quote: "Booked an emergency slot on a Saturday morning. The pain was gone by lunch. Remarkable care.",
          review2Author: "James T.", review2Role: "Verified patient",
          review3Quote: "The written estimate matched the final bill exactly. Clear, honest, and genuinely caring.",
          review3Author: "Priya K.", review3Role: "Verified patient",
        },
      },
      {
        id: "cta", type: "cta", variant: "band",
        props: {
          heading: "Ready for a healthier smile?",
          description: "Same-week appointments available. New patients are always welcome.",
          primaryLabel: "Book your visit",
        },
      },
      {
        id: "location", type: "location", variant: "info-split",
        props: {
          eyebrow: "Visit us",
          heading: "Find your way in",
          row1Label: "Address", row1Value: "214 Maple Avenue, Suite 3",
          row2Label: "Phone", row2Value: "{{phone}}",
          row3Label: "Mon – Fri", row3Value: "8:00 – 18:00",
          row4Label: "Saturday", row4Value: "9:00 – 13:00",
          imageUrl: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80",
        },
      },
      {
        id: "footer", type: "footer", variant: "minimal",
        props: { link1: "Privacy", link2: "Terms", link3: "Accessibility", copyright: "© 2026 {{name}}. All rights reserved." },
      },
    ],
  };
}

/**
 * Privacy page copy for this template. This is placeholder template wording, not verified legal text.
 * It makes claims about storage, retention and sharing that the app does not implement; it must be
 * reviewed and replaced by the practice before the site is published.
 */
export const SMITH_DENTAL_PRIVACY: PageContent = {
  eyebrow: "Legal",
  title: "Privacy Policy",
  lastUpdated: "January 12, 2026",
  reviewNote:
    "Template content. Not reviewed for accuracy. Replace with the practice's own privacy policy before launch.",
  intro:
    "{{name}} respects your privacy. This policy explains what personal and health information we collect, how we use it, and the choices you have.",
  sections: [
    {
      heading: "1. Information we collect",
      body:
        "We collect your name, contact details, date of birth, insurance details, dental and medical history, X-rays and treatment notes when you book or visit us. Our website also collects basic analytics such as pages viewed and device type.",
    },
    {
      heading: "2. How we use it",
      body:
        "We use your information to provide and plan treatment, schedule appointments, send reminders, process payments and insurance claims, and meet our legal obligations. We never sell your data.",
    },
    {
      heading: "3. Who we share it with",
      body:
        "We share records only with your insurer, referred specialists, dental laboratories and payment processors, and only as needed for your care. Each is bound by confidentiality obligations.",
    },
    {
      heading: "4. Storage and security",
      body:
        "Records are stored in encrypted systems with restricted access. We keep clinical records for the period required by law and then securely delete them.",
    },
    {
      heading: "5. Your rights",
      body:
        "You may request a copy of your records, ask us to correct them, or opt out of reminder messages at any time. Contact us at privacy@smithdental.com and we will respond within 30 days.",
    },
  ],
};
