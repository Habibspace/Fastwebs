"use client";
/*
 * Documentation:
 * CTA _ Centered Card — https://app.subframe.com/99ed207f78ce/library?component=CTA+_+Centered+Card_3a1756f0-fc24-4e83-b392-e9756748372b
 * Features _ 3-Card Grid — https://app.subframe.com/99ed207f78ce/library?component=Features+_+3-Card+Grid_c816d592-57f3-4d2a-bc0b-b1d7d2312dd6
 * Footer _ Multi-Column — https://app.subframe.com/99ed207f78ce/library?component=Footer+_+Multi-Column_978a834c-19dc-4275-8d59-d07af254c76c
 * Header _ Dropdown — https://app.subframe.com/99ed207f78ce/library?component=Header+_+Dropdown_c4ffd209-66d6-448c-a691-558d8a00943c
 * Hero _ Split Form Right — https://app.subframe.com/99ed207f78ce/library?component=Hero+_+Split+Form+Right_c53b1d0d-0591-4daa-a14c-d8f2dd50eda7
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 * Template _ CarePulse — https://app.subframe.com/99ed207f78ce/library?component=Template+_+CarePulse_36fe3edb-603e-4fb9-a319-e74569d003e4
 * Testimonials _ 3-Column Grid — https://app.subframe.com/99ed207f78ce/library?component=Testimonials+_+3-Column+Grid_012964c9-8b71-48d5-b83a-cb6d15ce0860
 */

import React from "react";
import { FeatherBaby } from "@subframe/core";
import { FeatherMicroscope } from "@subframe/core";
import { FeatherStethoscope } from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Cta_CenteredCard } from "../Cta_CenteredCard";
import { Features_3CardGrid } from "../Features_3CardGrid";
import { Footer_MultiColumn } from "../Footer_MultiColumn";
import { Header_Dropdown } from "../Header_Dropdown";
import { Hero_SplitFormRight } from "../Hero_SplitFormRight";
import { Primitives_Button } from "../Primitives_Button";
import { Testimonials_3ColumnGrid } from "../Testimonials_3ColumnGrid";

export interface Template_CarePulseRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const Template_CarePulseRoot = React.forwardRef<
  HTMLDivElement,
  Template_CarePulseRootProps
>(function Template_CarePulseRoot(
  { className, ...otherProps }: Template_CarePulseRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex w-full flex-col items-start gap-2 bg-surface-page",
        className
      )}
      ref={ref}
      {...otherProps}
    >
      <Header_Dropdown
        logo={
          <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
            CarePulse Health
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
        eyebrow="Accepting new patients"
        heading="Exceptional Medical Care for You & Your Family"
        description="Comprehensive healthcare services delivered by compassionate, board-certified specialists."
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
        card1Title="Primary Care"
        card1Body="Preventive exams, chronic condition management and same-day sick visits with a doctor who knows your history."
        card2Icon={<FeatherMicroscope />}
        card2Title="Specialized Diagnostics"
        card2Body="On-site lab work, imaging and cardiac screening, with results shared in your patient portal within 24 hours."
        card3Icon={<FeatherBaby />}
        card3Title="Pediatric & Family Care"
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
              Call (555) 019-2831
            </Primitives_Button>
          </>
        }
      />
      <Footer_MultiColumn
        logo={
          <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
            CarePulse Health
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
        contactPhone="(555) 019-2831"
        newsletterLabel="Sign up for health tips"
        newsletterPlaceholder="you@example.com"
        newsletterButton="Subscribe"
        copyright="© 2026 CarePulse Health. All rights reserved."
        legalLink1="Privacy Policy"
        legalLink2="Terms of Service"
        newsletterValue=""
      />
    </div>
  );
});

export const Template_CarePulse = Template_CarePulseRoot;
