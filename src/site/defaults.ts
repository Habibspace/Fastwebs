// Starting documents for each template. Copy here matches the Subframe
// "Templates" canvas. Brand text uses {{name}}, {{phone}}, {{email}} tokens.

import { SCHEMA_VERSION } from "./types";
import type { SiteDocument, TemplateId } from "./types";

export const TEMPLATE_IDS: TemplateId[] = ["carepulse", "apex", "buildcraft", "smithdental"];

export function isTemplateId(value: string): value is TemplateId {
  return (TEMPLATE_IDS as string[]).includes(value);
}

export function buildDocument(templateId: TemplateId): SiteDocument {
  switch (templateId) {
    case "carepulse":
      return {
        schemaVersion: SCHEMA_VERSION,
        templateId,
        brand: { name: "CarePulse Health", phone: "(555) 019-2831", email: "care@carepulse.example" },
        sections: [
          {
            id: "header", type: "header", variant: "dropdown",
            props: { link1: "Services", link2: "Doctors", link3: "About Us", link4: "Patient Info", ctaLabel: "Book Appointment" },
          },
          {
            id: "hero", type: "hero", variant: "split-form",
            props: {
              eyebrow: "Accepting new patients",
              heading: "Exceptional Medical Care for You & Your Family",
              description: "Comprehensive healthcare services delivered by compassionate, board-certified specialists.",
              highlight1: "Same-Day Appointments",
              highlight2: "24/7 Patient Portal",
              highlight3: "Most Insurance Accepted",
              formTitle: "Request a Consultation",
              field1Label: "Full Name", field1Placeholder: "Jane Smith",
              field2Label: "Email", field2Placeholder: "jane@example.com",
              field3Label: "Phone / Service Needed", field3Placeholder: "(555) 000-0000 or e.g. Primary care",
              submitLabel: "Schedule Appointment",
            },
          },
          {
            id: "services", type: "services", variant: "three-cards",
            props: {
              heading: "Our Medical Specialties",
              card1Icon: "stethoscope", card1Title: "Primary Care",
              card1Body: "Preventive exams, chronic condition management and same-day sick visits with a doctor who knows your history.",
              card2Icon: "microscope", card2Title: "Specialized Diagnostics",
              card2Body: "On-site lab work, imaging and cardiac screening, with results shared in your patient portal within 24 hours.",
              card3Icon: "baby", card3Title: "Pediatric & Family Care",
              card3Body: "Well-child visits, vaccinations and family medicine, all under one roof so every generation is covered.",
            },
          },
          {
            id: "testimonials", type: "testimonials", variant: "three-column",
            props: {
              heading: "What Our Patients Say",
              review1Quote: "Dr. Patel took the time to explain every step of my treatment. I have never felt so listened to at a doctor's office.",
              review1Author: "Maria G.", review1Role: "Verified patient · Primary care",
              review2Quote: "We booked a same-day visit for our son and were in and out within the hour. The whole team was kind and efficient.",
              review2Author: "David and Anna K.", review2Role: "Verified patient · Pediatric care",
              review3Quote: "My test results were in the patient portal the next morning, with a follow-up call to talk me through them. Excellent care.",
              review3Author: "Robert T.", review3Role: "Verified patient · Diagnostics",
            },
          },
          {
            id: "cta", type: "cta", variant: "centered",
            props: {
              heading: "Ready to Experience Better Healthcare?",
              description: "Call us today or schedule your appointment online in under two minutes.",
              primaryLabel: "Book Online",
              secondaryLabel: "Call {{phone}}",
            },
          },
          {
            id: "footer", type: "footer", variant: "multi-column",
            props: {
              description: "Our mission is to make excellent, compassionate healthcare easy to reach for every family in our community.",
              group1Title: "Quick Links", group1Link1: "Services", group1Link2: "Doctors", group1Link3: "Patient Forms", group1Link4: "FAQ",
              group2Title: "Hours & Location", group2Link1: "Mon-Fri 8am-6pm", group2Link2: "Sat 9am-1pm", group2Link3: "123 Health Ave", group2Link4: "Suite 200",
              contactTitle: "Health Updates",
              newsletterLabel: "Sign up for health tips", newsletterPlaceholder: "you@example.com", newsletterButton: "Subscribe",
              copyright: "© 2026 {{name}}. All rights reserved.",
              legalLink1: "Privacy Policy", legalLink2: "Terms of Service",
            },
          },
        ],
      };

    case "apex":
      return {
        schemaVersion: SCHEMA_VERSION,
        templateId,
        brand: { name: "Apex Legal Partners", phone: "555-014-9900", email: "briefing@apexlegal.example" },
        sections: [
          {
            id: "header", type: "header", variant: "simple",
            props: { link1: "Practice Areas", link2: "Attorneys", link3: "Case Results", link4: "About", ctaLabel: "Free Consultation" },
          },
          {
            id: "hero", type: "hero", variant: "split-image",
            props: {
              eyebrow: "Corporate and litigation counsel",
              heading: "Dedicated Legal Defense & High-Stakes Corporate Counsel",
              description: "Over 25 years of proven legal representation protecting your business, assets, and reputation.",
              primaryLabel: "Schedule Consultation",
              secondaryLabel: "View Our Case Results",
              mediaLabel: "Lead attorney or office photo",
            },
          },
          {
            id: "services", type: "services", variant: "split-list",
            props: {
              heading: "Our Core Practice Areas",
              item1: "Corporate & Business Law",
              item2: "Commercial Litigation & Dispute Resolution",
              item3: "Intellectual Property Protection",
              item4: "Employment & Labor Compliance",
              mediaLabel: "Practice area image",
            },
          },
          {
            id: "testimonials", type: "testimonials", variant: "single",
            props: {
              quote: "Apex Legal Partners handled our complex corporate merger with exceptional legal skill and discretion. We wouldn't trust any other firm with our business.",
              authorName: "Marcus Vance",
              authorRole: "CEO, Vance Global Logistics",
            },
          },
          {
            id: "cta", type: "cta", variant: "split",
            props: {
              heading: "Protect Your Rights & Financial Future Today",
              description: "Speak directly with a senior partner. Confidential initial consultations available.",
              fieldLabel: "Email or phone",
              placeholder: "you@example.com or 555-000-0000",
              buttonLabel: "Request Call",
            },
          },
          {
            id: "footer", type: "footer", variant: "multi-column",
            props: {
              description: "Relentless Representation.",
              group1Title: "Practice Areas", group1Link1: "Corporate", group1Link2: "Litigation", group1Link3: "IP", group1Link4: "Employment",
              group2Title: "Main Office", group2Link1: "500 Financial Plaza", group2Link2: "Suite 1200", group2Link3: "Phone: {{phone}}", group2Link4: "",
              contactTitle: "Legal Briefing",
              newsletterLabel: "Legal Briefing newsletter", newsletterPlaceholder: "you@example.com", newsletterButton: "Subscribe",
              copyright: "© 2026 {{name}}. All rights reserved.",
              legalLink1: "Attorney Advertising Disclaimer", legalLink2: "Privacy Policy",
            },
          },
        ],
      };

    case "buildcraft":
      return {
        schemaVersion: SCHEMA_VERSION,
        templateId,
        brand: { name: "BuildCraft Contractors", phone: "555-018-4422", email: "projects@buildcraft.example" },
        sections: [
          {
            id: "header", type: "header", variant: "simple",
            props: { link1: "Services", link2: "Projects", link3: "Safety", link4: "About Us", ctaLabel: "Request a Quote" },
          },
          {
            id: "hero", type: "hero", variant: "centered",
            props: {
              eyebrow: "Licensed & Insured General Contractors",
              heading: "Building Quality Commercial & Residential Spaces That Last",
              description: "From complete commercial build-outs to custom residential renovations, we deliver on time and within budget.",
              primaryLabel: "Get Free Estimate",
              secondaryLabel: "View Recent Projects",
            },
          },
          {
            id: "services", type: "services", variant: "three-cards",
            props: {
              heading: "Our Construction Services",
              card1Icon: "building", card1Title: "Commercial Construction",
              card1Body: "Retail, office and industrial build-outs delivered on schedule, with phased work that keeps your business running.",
              card2Icon: "home", card2Title: "Custom Residential Renovations",
              card2Body: "Kitchens, additions and whole-home remodels, built to your plans by a crew that treats your home with care.",
              card3Icon: "hardhat", card3Title: "Project Management & Design-Build",
              card3Body: "One accountable team from design to handover, with clear budgets, firm timelines and regular site updates.",
            },
          },
          {
            id: "testimonials", type: "testimonials", variant: "three-column",
            props: {
              heading: "Trusted by Property Owners & Businesses",
              review1Quote: "BuildCraft finished our retail fit-out a week early and under budget. Their site crew was organized and safe from day one.",
              review1Author: "Daniel R.", review1Role: "Retail Facility Owner",
              review2Quote: "They turned our dated kitchen into the heart of the house. Clear communication, tidy work, and no surprises on the invoice.",
              review2Author: "Priya and Tom S.", review2Role: "Custom Homeowner",
              review3Quote: "Managing the design and the build with one team saved us months. I would hire them again for our next warehouse expansion.",
              review3Author: "Linda M.", review3Role: "Warehouse Property Manager",
            },
          },
          {
            id: "cta", type: "cta", variant: "centered",
            props: {
              heading: "Ready to Start Your Construction Project?",
              description: "Contact our team today to schedule an on-site consultation and detailed project estimate.",
              primaryLabel: "Schedule On-Site Visit",
              secondaryLabel: "Call {{phone}}",
            },
          },
          {
            id: "footer", type: "footer", variant: "multi-column",
            props: {
              description: "Precision Engineering. Uncompromised Quality.",
              group1Title: "Services", group1Link1: "Commercial", group1Link2: "Renovations", group1Link3: "Project Management", group1Link4: "Safety Standards",
              group2Title: "Contact & Licensing", group2Link1: "License #GC-99482", group2Link2: "Mon-Fri 7am-5pm", group2Link3: "Phone: {{phone}}", group2Link4: "",
              contactTitle: "Project Updates",
              newsletterLabel: "Project updates newsletter", newsletterPlaceholder: "you@example.com", newsletterButton: "Subscribe",
              copyright: "© 2026 {{name}}. All rights reserved.",
              legalLink1: "Privacy Policy", legalLink2: "Safety Compliance",
            },
          },
        ],
      };

    case "smithdental":
      return {
        schemaVersion: SCHEMA_VERSION,
        templateId,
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
}
