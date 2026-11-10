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

export function TemplateRenderer({
  templateId,
  data,
  className = "",
}: TemplateRendererProps) {
  const normId = templateId.toLowerCase();

  // 1. CarePulse (Healthcare)
  if (normId === "carepulse") {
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
          field3Placeholder={data.contactPhone || "(555) 000-0000"}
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
          card1Body="Preventive exams, chronic condition management and same-day sick visits."
          card2Icon={<FeatherMicroscope />}
          card2Title={data.service2 || "Specialized Diagnostics"}
          card2Body="On-site lab work, imaging and cardiac screening with rapid results."
          card3Icon={<FeatherBaby />}
          card3Title={data.service3 || "Pediatric & Family Care"}
          card3Body="Well-child visits, vaccinations and family medicine under one roof."
        />
        <Testimonials_3ColumnGrid
          eyebrow=""
          heading="What Our Patients Say"
          description=""
          review1Quote="Dr. Patel took the time to explain every step of my treatment. I have never felt so listened to."
          review1Author="Maria G."
          review1Role="Verified patient · Primary care"
          review2Quote="We booked a same-day visit for our son and were in and out within the hour."
          review2Author="David and Anna K."
          review2Role="Verified patient · Family care"
          review3Quote="My test results were in the patient portal the next morning. Excellent care."
          review3Author="Robert T."
          review3Role="Verified patient · Diagnostics"
        />
        <Cta_CenteredCard
          heading={`Ready to Experience Better Healthcare with ${data.siteName || "CarePulse"}?`}
          description={`Call us today at ${data.contactPhone || "555-0123"} or schedule your appointment online.`}
          actions={
            <>
              <Primitives_Button variant="inverse" size="large">
                Book Online
              </Primitives_Button>
              <Primitives_Button variant="inverse-outline" size="large">
                Call {data.contactPhone || "555-0123"}
              </Primitives_Button>
            </>
          }
        />
        <Footer_MultiColumn
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "CarePulse"}
            </span>
          }
          description="Gentle, compassionate healthcare for every member of your family."
          group1Title="Quick Links"
          group1Link1="Services"
          group1Link2="Doctors"
          group1Link3="Patient Forms"
          group1Link4="FAQ"
          group2Title="Hours & Location"
          group2Link1="Mon-Fri 8am-6pm"
          group2Link2="Sat 9am-1pm"
          group2Link3="123 Health Ave"
          group2Link4=""
          contactTitle="Contact"
          contactEmail="hello@example.com"
          contactPhone={data.contactPhone || "555-0123"}
          newsletterLabel="Sign up for healthcare tips"
          newsletterPlaceholder="you@example.com"
          newsletterButton="Subscribe"
          copyright={`© 2026 ${data.siteName || "CarePulse"}. All rights reserved.`}
          legalLink1="Privacy Policy"
          legalLink2="Terms of Service"
          newsletterValue=""
        />
      </div>
    );
  }

  // 2. Apex (Legal & Professional)
  if (normId === "apex") {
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
                Explore Practice Areas
              </Primitives_Button>
            </>
          }
          media={
            <Primitives_MediaFrame aspectRatio="16-9" corner="xl">
              <div className="flex flex-col items-center gap-2">
                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                <span className="text-web-small font-web-small text-text-muted">
                  Lead attorney photo
                </span>
              </div>
            </Primitives_MediaFrame>
          }
        />
        <Features_SplitList
          eyebrow="Practice Areas"
          heading="Strategic Counsel Tailored to Your Objectives"
          description="Decades of courtroom experience across diverse business sectors."
          item1={data.service1 || "Corporate & Business Law"}
          item2={data.service2 || "Commercial Litigation & Dispute Resolution"}
          item3={data.service3 || "Intellectual Property & Asset Protection"}
          item4="Employment & Regulatory Compliance"
          media={
            <Primitives_MediaFrame aspectRatio="4-3" corner="xl">
              <div className="flex flex-col items-center gap-2">
                <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
                <span className="text-web-small font-web-small text-text-muted">
                  Practice area overview
                </span>
              </div>
            </Primitives_MediaFrame>
          }
        />
        <Testimonials_SingleHighlight
          quote="Apex Legal guided our company through a multi-million-dollar transaction with absolute precision. Their counsel proved invaluable."
          authorName="Marcus Vance"
          authorRole="CEO, Vance Global Logistics"
          avatar={
            <div className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-surface-muted">
              <FeatherUser className="text-web-heading-4 font-web-heading-4 text-text-muted" />
            </div>
          }
        />
        <Cta_Split
          heading="Protect Your Business Before Disputes Arise"
          description="Speak directly with a senior partner to evaluate your exposure and structure proactive legal defenses."
          fieldLabel="Work Email"
          placeholder="counsel@yourcompany.com"
          buttonLabel="Request Case Review"
          fieldValue=""
        />
        <Footer_MultiColumn
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "Apex Legal"}
            </span>
          }
          description="High-stakes legal counsel and advisory for growing enterprises."
          group1Title="Practice Areas"
          group1Link1="Corporate Law"
          group1Link2="Litigation"
          group1Link3="M&A Advisory"
          group1Link4="Compliance"
          group2Title="Offices"
          group2Link1="New York · Financial District"
          group2Link2="San Francisco · Market St"
          group2Link3="London · City Center"
          group2Link4=""
          contactTitle="Direct Inquiries"
          contactEmail="contact@apexlegal.example"
          contactPhone={data.contactPhone || "555-0199"}
          newsletterLabel="Subscribe to Legal Briefs"
          newsletterPlaceholder="attorney@firm.com"
          newsletterButton="Subscribe"
          copyright={`© 2026 ${data.siteName || "Apex Legal"}. Attorney Advertising.`}
          legalLink1="Privacy Policy"
          legalLink2="Disclaimer"
          newsletterValue=""
        />
      </div>
    );
  }

  // 3. BuildCraft (Trades & Home Services)
  if (normId === "buildcraft") {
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
                Get a Free Estimate
              </Primitives_Button>
              <Primitives_Button variant="outline" size="large">
                View Past Projects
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
          card1Body="Retail spaces, corporate offices, and hospitality developments engineered to specifications."
          card2Icon={<FeatherHome />}
          card2Title={data.service2 || "Custom Residential Renovations"}
          card2Body="Full home additions, kitchen expansions, and master bath structural renovations."
          card3Icon={<FeatherHardHat />}
          card3Title={data.service3 || "Project Management & Design-Build"}
          card3Body="One accountable team from design to handover, with clear budgets and firm timelines."
        />
        <Testimonials_3ColumnGrid
          eyebrow=""
          heading="Trusted by Property Owners & Businesses"
          description=""
          review1Quote="BuildCraft finished our retail fit-out a week early and under budget. Their crew was organized and safe."
          review1Author="Daniel R."
          review1Role="Retail Facility Owner"
          review2Quote="They turned our dated kitchen into the heart of the house. Tidy work, and no surprises on the invoice."
          review2Author="Priya and Tom S."
          review2Role="Custom Homeowner"
          review3Quote="Superior craftmanship and zero unexpected change orders. We will hire them again."
          review3Author="Tom Bradley"
          review3Role="Developer · Multi-Unit Project"
        />
        <Cta_CenteredCard
          heading={`Ready to Start Your Construction Project with ${data.siteName || "BuildCraft"}?`}
          description={`Call ${data.contactPhone || "555-0144"} or request an on-site structural estimate today.`}
          actions={
            <>
              <Primitives_Button variant="inverse" size="large">
                Request Free Estimate
              </Primitives_Button>
              <Primitives_Button variant="inverse-outline" size="large">
                Call {data.contactPhone || "555-0144"}
              </Primitives_Button>
            </>
          }
        />
        <Footer_MultiColumn
          logo={
            <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
              {data.siteName || "BuildCraft"}
            </span>
          }
          description="Commercial & residential contracting built on safety, precision, and trust."
          group1Title="Services"
          group1Link1="Commercial Construction"
          group1Link2="Residential Remodeling"
          group1Link3="Civil Engineering"
          group1Link4="Safety Standards"
          group2Title="Coverage Area"
          group2Link1="Metro Region & Tri-County"
          group2Link2="Licensed General Contractor #98421"
          group2Link3="Bonded & Insured to $5M"
          group2Link4=""
          contactTitle="Contact Us"
          contactEmail="bids@buildcraft.example"
          contactPhone={data.contactPhone || "555-0144"}
          newsletterLabel="Get quarterly project highlights"
          newsletterPlaceholder="estimator@buildcraft.example"
          newsletterButton="Subscribe"
          copyright={`© 2026 ${data.siteName || "BuildCraft"}. All rights reserved.`}
          legalLink1="Privacy Policy"
          legalLink2="Terms of Service"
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
