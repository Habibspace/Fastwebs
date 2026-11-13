import React from "react";
import {
  Header_Dropdown,
  Header_Simple,
  Hero_SplitFormRight,
  Hero_SplitImageRight,
  Hero_Centered,
  Features_3CardGrid,
  Features_SplitList,
  Testimonials_3ColumnGrid,
  Testimonials_SingleHighlight,
  Cta_CenteredCard,
  Cta_Split,
  Footer_MultiColumn,
  Primitives_Button,
  Primitives_MediaFrame,
} from "@/ui";
import {
  FeatherBaby,
  FeatherBuilding,
  FeatherHardHat,
  FeatherHeart,
  FeatherHome,
  FeatherImage,
  FeatherMicroscope,
  FeatherShieldCheck,
  FeatherStethoscope,
  FeatherUser,
} from "@subframe/core";
import type { TemplateData } from "./types";
import { getTemplate } from "./registry";

interface TemplateRendererProps {
  templateId: string;
  data: TemplateData;
  className?: string;
}

// Copy below matches the Subframe "Templates" canvas pages.
// Editable fields (siteName, heroHeading, heroEyebrow, heroDescription,
// service1-3, contactPhone) fall back to the canvas copy when empty.

export function TemplateRenderer({
  templateId,
  data,
  className = "",
}: TemplateRendererProps) {
  const normId = templateId.toLowerCase();

  // 1. CarePulse (Healthcare)
  if (normId === "carepulse") {
    const phone = data.contactPhone || "(555) 019-2831";
    return (
      <div className={`flex w-full flex-col items-start gap-2 bg-surface-page ${className}`}>
        <Header_Dropdown
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "CarePulse Health"}
            </span>
          }
          link1="Services"
          link2="Doctors"
          link3="About Us"
          link4="Patient Info"
          action={
            <Primitives_Button variant="primary" size="medium">
              Book Appointment
            </Primitives_Button>
          }
        />
        <Hero_SplitFormRight
          eyebrow={data.heroEyebrow || "Accepting new patients"}
          heading={data.heroHeading || "Exceptional Medical Care for You & Your Family"}
          description={
            data.heroDescription ||
            "Comprehensive healthcare services delivered by compassionate, board-certified specialists."
          }
          highlight1="Same-Day Appointments"
          highlight2="24/7 Patient Portal"
          highlight3="Most Insurance Accepted"
          formTitle="Request a Consultation"
          field1Label="Full Name"
          field1Placeholder="Jane Smith"
          field2Label="Email"
          field2Placeholder="jane@example.com"
          field3Label="Phone / Service Needed"
          field3Placeholder="(555) 000-0000 or e.g. Primary care"
          submitLabel="Schedule Appointment"
          field1Value=""
          field2Value=""
          field3Value=""
        />
        <Features_3CardGrid
          eyebrow=""
          heading="Our Medical Specialties"
          description=""
          card1Icon={<FeatherStethoscope />}
          card1Title={data.service1 || "Primary Care"}
          card1Body="Preventive exams, chronic condition management and same-day sick visits with a doctor who knows your history."
          card2Icon={<FeatherMicroscope />}
          card2Title={data.service2 || "Specialized Diagnostics"}
          card2Body="On-site lab work, imaging and cardiac screening, with results shared in your patient portal within 24 hours."
          card3Icon={<FeatherBaby />}
          card3Title={data.service3 || "Pediatric & Family Care"}
          card3Body="Well-child visits, vaccinations and family medicine, all under one roof so every generation is covered."
        />
        <Testimonials_3ColumnGrid
          eyebrow=""
          heading="What Our Patients Say"
          description=""
          review1Quote="Dr. Patel took the time to explain every step of my treatment. I have never felt so listened to at a doctor's office."
          review1Author="Maria G."
          review1Role="Verified patient · Primary care"
          review2Quote="We booked a same-day visit for our son and were in and out within the hour. The whole team was kind and efficient."
          review2Author="David and Anna K."
          review2Role="Verified patient · Pediatric care"
          review3Quote="My test results were in the patient portal the next morning, with a follow-up call to talk me through them. Excellent care."
          review3Author="Robert T."
          review3Role="Verified patient · Diagnostics"
        />
        <Cta_CenteredCard
          heading="Ready to Experience Better Healthcare?"
          description="Call us today or schedule your appointment online in under two minutes."
          actions={
            <>
              <Primitives_Button variant="inverse" size="large">
                Book Online
              </Primitives_Button>
              <Primitives_Button variant="inverse-outline" size="large">
                Call {phone}
              </Primitives_Button>
            </>
          }
        />
        <Footer_MultiColumn
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "CarePulse Health"}
            </span>
          }
          description="Our mission is to make excellent, compassionate healthcare easy to reach for every family in our community."
          group1Title="Quick Links"
          group1Link1="Services"
          group1Link2="Doctors"
          group1Link3="Patient Forms"
          group1Link4="FAQ"
          group2Title="Hours & Location"
          group2Link1="Mon-Fri 8am-6pm"
          group2Link2="Sat 9am-1pm"
          group2Link3="123 Health Ave"
          group2Link4="Suite 200"
          contactTitle="Health Updates"
          contactEmail="care@carepulse.example"
          contactPhone={phone}
          newsletterLabel="Sign up for health tips"
          newsletterPlaceholder="you@example.com"
          newsletterButton="Subscribe"
          copyright={`© 2026 ${data.siteName || "CarePulse Health"}. All rights reserved.`}
          legalLink1="Privacy Policy"
          legalLink2="Terms of Service"
          newsletterValue=""
        />
      </div>
    );
  }

  // 2. Apex (Legal)
  if (normId === "apex") {
    const phone = data.contactPhone || "555-014-9900";
    return (
      <div className={`flex w-full flex-col items-start gap-2 bg-surface-page ${className}`}>
        <Header_Simple
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "Apex Legal Partners"}
            </span>
          }
          link1="Practice Areas"
          link2="Attorneys"
          link3="Case Results"
          link4="About"
          action={
            <Primitives_Button variant="primary" size="medium">
              Free Consultation
            </Primitives_Button>
          }
        />
        <Hero_SplitImageRight
          eyebrow={data.heroEyebrow || "Corporate and litigation counsel"}
          heading={data.heroHeading || "Dedicated Legal Defense & High-Stakes Corporate Counsel"}
          description={
            data.heroDescription ||
            "Over 25 years of proven legal representation protecting your business, assets, and reputation."
          }
          actions={
            <>
              <Primitives_Button variant="primary" size="large">
                Schedule Consultation
              </Primitives_Button>
              <Primitives_Button variant="outline" size="large">
                View Our Case Results
              </Primitives_Button>
            </>
          }
          media={
            <Primitives_MediaFrame aspectRatio="16-9" corner="xl">
              <div className="flex flex-col items-center gap-2">
                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                <span className="text-web-small font-web-small text-text-muted">
                  Lead attorney or office photo
                </span>
              </div>
            </Primitives_MediaFrame>
          }
        />
        <Features_SplitList
          eyebrow=""
          heading="Our Core Practice Areas"
          description=""
          item1={data.service1 || "Corporate & Business Law"}
          item2={data.service2 || "Commercial Litigation & Dispute Resolution"}
          item3={data.service3 || "Intellectual Property Protection"}
          item4="Employment & Labor Compliance"
          media={
            <Primitives_MediaFrame aspectRatio="4-3" corner="xl">
              <div className="flex flex-col items-center gap-2">
                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                <span className="text-web-small font-web-small text-text-muted">
                  Practice area image
                </span>
              </div>
            </Primitives_MediaFrame>
          }
        />
        <Testimonials_SingleHighlight
          quote="Apex Legal Partners handled our complex corporate merger with exceptional legal skill and discretion. We wouldn't trust any other firm with our business."
          authorName="Marcus Vance"
          authorRole="CEO, Vance Global Logistics"
          avatar={
            <div className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-surface-muted">
              <FeatherUser className="text-web-heading-4 font-web-heading-4 text-text-muted" />
            </div>
          }
        />
        <Cta_Split
          heading="Protect Your Rights & Financial Future Today"
          description="Speak directly with a senior partner. Confidential initial consultations available."
          fieldLabel="Email or phone"
          placeholder="you@example.com or 555-000-0000"
          buttonLabel="Request Call"
          fieldValue=""
        />
        <Footer_MultiColumn
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "Apex Legal Partners"}
            </span>
          }
          description="Relentless Representation."
          group1Title="Practice Areas"
          group1Link1="Corporate"
          group1Link2="Litigation"
          group1Link3="IP"
          group1Link4="Employment"
          group2Title="Main Office"
          group2Link1="500 Financial Plaza"
          group2Link2="Suite 1200"
          group2Link3={`Phone: ${phone}`}
          group2Link4=""
          contactTitle="Legal Briefing"
          contactEmail="briefing@apexlegal.example"
          contactPhone={phone}
          newsletterLabel="Legal Briefing newsletter"
          newsletterPlaceholder="you@example.com"
          newsletterButton="Subscribe"
          copyright={`© 2026 ${data.siteName || "Apex Legal Partners"}. All rights reserved.`}
          legalLink1="Attorney Advertising Disclaimer"
          legalLink2="Privacy Policy"
          newsletterValue=""
        />
      </div>
    );
  }

  // 3. BuildCraft (Trades & Home Services)
  if (normId === "buildcraft") {
    const phone = data.contactPhone || "555-018-4422";
    return (
      <div className={`flex w-full flex-col items-start gap-2 bg-surface-page ${className}`}>
        <Header_Simple
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "BuildCraft Contractors"}
            </span>
          }
          link1="Services"
          link2="Projects"
          link3="Safety"
          link4="About Us"
          action={
            <Primitives_Button variant="primary" size="medium">
              Request a Quote
            </Primitives_Button>
          }
        />
        <Hero_Centered
          eyebrow={data.heroEyebrow || "Licensed & Insured General Contractors"}
          heading={data.heroHeading || "Building Quality Commercial & Residential Spaces That Last"}
          description={
            data.heroDescription ||
            "From complete commercial build-outs to custom residential renovations, we deliver on time and within budget."
          }
          actions={
            <>
              <Primitives_Button variant="primary" size="large">
                Get Free Estimate
              </Primitives_Button>
              <Primitives_Button variant="outline" size="large">
                View Recent Projects
              </Primitives_Button>
            </>
          }
        />
        <Features_3CardGrid
          eyebrow=""
          heading="Our Construction Services"
          description=""
          card1Icon={<FeatherBuilding />}
          card1Title={data.service1 || "Commercial Construction"}
          card1Body="Retail, office and industrial build-outs delivered on schedule, with phased work that keeps your business running."
          card2Icon={<FeatherHome />}
          card2Title={data.service2 || "Custom Residential Renovations"}
          card2Body="Kitchens, additions and whole-home remodels, built to your plans by a crew that treats your home with care."
          card3Icon={<FeatherHardHat />}
          card3Title={data.service3 || "Project Management & Design-Build"}
          card3Body="One accountable team from design to handover, with clear budgets, firm timelines and regular site updates."
        />
        <Testimonials_3ColumnGrid
          eyebrow=""
          heading="Trusted by Property Owners & Businesses"
          description=""
          review1Quote="BuildCraft finished our retail fit-out a week early and under budget. Their site crew was organized and safe from day one."
          review1Author="Daniel R."
          review1Role="Retail Facility Owner"
          review2Quote="They turned our dated kitchen into the heart of the house. Clear communication, tidy work, and no surprises on the invoice."
          review2Author="Priya and Tom S."
          review2Role="Custom Homeowner"
          review3Quote="Managing the design and the build with one team saved us months. I would hire them again for our next warehouse expansion."
          review3Author="Linda M."
          review3Role="Warehouse Property Manager"
        />
        <Cta_CenteredCard
          heading="Ready to Start Your Construction Project?"
          description="Contact our team today to schedule an on-site consultation and detailed project estimate."
          actions={
            <>
              <Primitives_Button variant="inverse" size="large">
                Schedule On-Site Visit
              </Primitives_Button>
              <Primitives_Button variant="inverse-outline" size="large">
                Call (555) 018-4422
              </Primitives_Button>
            </>
          }
        />
        <Footer_MultiColumn
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "BuildCraft Contractors"}
            </span>
          }
          description="Precision Engineering. Uncompromised Quality."
          group1Title="Services"
          group1Link1="Commercial"
          group1Link2="Renovations"
          group1Link3="Project Management"
          group1Link4="Safety Standards"
          group2Title="Contact & Licensing"
          group2Link1="License #GC-99482"
          group2Link2="Mon-Fri 7am-5pm"
          group2Link3={`Phone: ${phone}`}
          group2Link4=""
          contactTitle="Project Updates"
          contactEmail="projects@buildcraft.example"
          contactPhone={phone}
          newsletterLabel="Project updates newsletter"
          newsletterPlaceholder="you@example.com"
          newsletterButton="Subscribe"
          copyright={`© 2026 ${data.siteName || "BuildCraft Contractors"}. All rights reserved.`}
          legalLink1="Privacy Policy"
          legalLink2="Safety Compliance"
          newsletterValue=""
        />
      </div>
    );
  }

  // Fallback to static component from registry
  const def = getTemplate(normId);
  if (def) {
    const Component = def.component;
    return <Component className={className} />;
  }

  return <div>Template not found: {templateId}</div>;
}
