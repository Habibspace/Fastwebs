"use client";
/*
 * Documentation:
 * CTA _ Centered Card — https://app.subframe.com/99ed207f78ce/library?component=CTA+_+Centered+Card_3a1756f0-fc24-4e83-b392-e9756748372b
 * Features _ 3-Card Grid — https://app.subframe.com/99ed207f78ce/library?component=Features+_+3-Card+Grid_c816d592-57f3-4d2a-bc0b-b1d7d2312dd6
 * Footer _ Multi-Column — https://app.subframe.com/99ed207f78ce/library?component=Footer+_+Multi-Column_978a834c-19dc-4275-8d59-d07af254c76c
 * Header _ Dropdown — https://app.subframe.com/99ed207f78ce/library?component=Header+_+Dropdown_c4ffd209-66d6-448c-a691-558d8a00943c
 * Hero _ Split Form Right — https://app.subframe.com/99ed207f78ce/library?component=Hero+_+Split+Form+Right_c53b1d0d-0591-4daa-a14c-d8f2dd50eda7
 * Platform _ Editor — https://app.subframe.com/99ed207f78ce/library?component=Platform+_+Editor_30e76edb-722b-4b5b-9763-7d97abca137d
 * Primitives _ Badge — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Badge_38ed777d-266a-4dec-a69d-451f82ec1b65
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 * Primitives _ Form Field — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Form+Field_7b26c4f5-cec3-4066-9f2b-a0eee4d21baf
 * Testimonials _ 3-Column Grid — https://app.subframe.com/99ed207f78ce/library?component=Testimonials+_+3-Column+Grid_012964c9-8b71-48d5-b83a-cb6d15ce0860
 */

import React from "react";
import { FeatherHeart } from "@subframe/core";
import { FeatherShieldCheck } from "@subframe/core";
import { FeatherStethoscope } from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Cta_CenteredCard } from "../Cta_CenteredCard";
import { Features_3CardGrid } from "../Features_3CardGrid";
import { Footer_MultiColumn } from "../Footer_MultiColumn";
import { Header_Dropdown } from "../Header_Dropdown";
import { Hero_SplitFormRight } from "../Hero_SplitFormRight";
import { Primitives_Badge } from "../Primitives_Badge";
import { Primitives_Button } from "../Primitives_Button";
import { Primitives_FormField } from "../Primitives_FormField";
import { Testimonials_3ColumnGrid } from "../Testimonials_3ColumnGrid";

export interface Platform_EditorRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const Platform_EditorRoot = React.forwardRef<
  HTMLDivElement,
  Platform_EditorRootProps
>(function Platform_EditorRoot(
  { className, ...otherProps }: Platform_EditorRootProps,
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
      <div className="flex w-full items-center justify-between border-b border-solid border-border-subtle bg-surface-page px-6 py-3 gap-4 mobile:px-4">
        <div className="flex items-center gap-4 mobile:gap-3">
          <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
            Fastwebs
          </span>
          <span className="text-web-small font-web-small text-text-muted mobile:hidden">
            Medical &gt; Template A
          </span>
        </div>
        <Primitives_Button variant="ghost" size="small">
          ← Back to Templates
        </Primitives_Button>
      </div>
      <div className="flex w-full items-stretch mobile:flex-col">
        <div className="flex w-[350px] flex-none flex-col items-start gap-5 border-r border-solid border-border-subtle bg-surface-subtle px-6 py-8 mobile:w-full mobile:flex-none mobile:px-4 mobile:py-6 mobile:border-b mobile:border-r-0">
          <Primitives_Badge variant="accent" size="medium">
            MEDICAL
          </Primitives_Badge>
          <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
            Sector-specific form
          </span>
          <Primitives_FormField label="Clinic Name" helpText="">
            <Primitives_FormField.Input
              placeholder="e.g. Smith Dental"
              value=""
            />
          </Primitives_FormField>
          <Primitives_FormField label="Headline" helpText="">
            <Primitives_FormField.Input
              placeholder="e.g. Gentle Care for Your Family"
              value=""
            />
          </Primitives_FormField>
          <div className="flex w-full flex-col items-start gap-2">
            <span className="text-web-small font-web-small text-text-primary">
              Doctor Bio
            </span>
            <div className="flex h-28 w-full flex-none items-start rounded-lg border border-solid border-border-strong bg-surface-page px-3 py-3 focus-within:border-2 focus-within:border-solid focus-within:border-focus-ring">
              <textarea
                className="grow shrink-0 basis-0 self-stretch text-web-body font-web-body text-text-primary outline-none placeholder:text-text-muted resize-none"
                placeholder="Brief bio of the lead doctor..."
                value=""
              />
            </div>
          </div>
          <Primitives_FormField label="Service 1" helpText="">
            <Primitives_FormField.Input
              placeholder="Service 1 (e.g. Cleaning)"
              value=""
            />
          </Primitives_FormField>
          <Primitives_FormField label="Service 2" helpText="">
            <Primitives_FormField.Input
              placeholder="Service 2 (e.g. Whitening)"
              value=""
            />
          </Primitives_FormField>
          <Primitives_FormField label="Service 3" helpText="">
            <Primitives_FormField.Input
              placeholder="Service 3 (e.g. Implants)"
              value=""
            />
          </Primitives_FormField>
          <Primitives_FormField label="Contact Phone" helpText="">
            <Primitives_FormField.Input
              type="tel"
              placeholder="555-0123"
              value=""
            />
          </Primitives_FormField>
          <Primitives_Button
            className="h-12 w-full flex-none self-stretch"
            variant="primary"
            size="large"
          >
            Publish Site
          </Primitives_Button>
        </div>
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 bg-surface-muted px-6 py-8 mobile:px-4 mobile:py-6 mobile:shrink mobile:grow-0 mobile:basis-auto">
          <Primitives_Badge variant="success" size="small" dot={true}>
            LIVE PREVIEW
          </Primitives_Badge>
          <div className="flex w-full flex-col items-start overflow-hidden rounded-lg border border-solid border-border-subtle bg-surface-page">
            <Header_Dropdown
              logo={
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                  Smith Dental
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
              heading="Gentle Care for Your Family"
              description="Comprehensive dental services delivered by compassionate, board-certified specialists."
              highlight1="Same-Day Appointments"
              highlight2="24/7 Patient Portal"
              highlight3="Most Insurance Accepted"
              formTitle="Request a Consultation"
              field1Label="Full Name"
              field1Placeholder="Jane Smith"
              field2Label="Email"
              field2Placeholder="jane@example.com"
              field3Label="Phone / Service Needed"
              field3Placeholder="555-0123"
              submitLabel="Schedule Appointment"
              field1Value=""
              field2Value=""
              field3Value=""
            />
            <Features_3CardGrid
              eyebrow=""
              heading="Our Services"
              description=""
              card1Icon={<FeatherStethoscope />}
              card1Title="Cleaning"
              card1Body="Routine exams and professional cleanings to keep your smile healthy."
              card2Icon={<FeatherHeart />}
              card2Title="Whitening"
              card2Body="Safe, effective whitening for a brighter, more confident smile."
              card3Icon={<FeatherShieldCheck />}
              card3Title="Implants"
              card3Body="Durable, natural-looking implants placed by experienced specialists."
            />
            <Testimonials_3ColumnGrid
              eyebrow=""
              heading="What Our Patients Say"
              description=""
              review1Quote="The whole team made me feel at ease. My cleaning was gentle and thorough."
              review1Author="Maria G."
              review1Role="Verified patient · Cleaning"
              review2Quote="We booked a same-day visit for our son and were in and out within the hour."
              review2Author="David and Anna K."
              review2Role="Verified patient · Family care"
              review3Quote="My whitening results were better than I expected, and the price was fair."
              review3Author="Robert T."
              review3Role="Verified patient · Whitening"
            />
            <Cta_CenteredCard
              heading="Ready to Experience Better Dental Care?"
              description="Call us today at 555-0123 or schedule your appointment online."
              actions={
                <>
                  <Primitives_Button variant="inverse" size="large">
                    Book Online
                  </Primitives_Button>
                  <Primitives_Button variant="inverse-outline" size="large">
                    Call 555-0123
                  </Primitives_Button>
                </>
              }
            />
            <Footer_MultiColumn
              logo={
                <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
                  Smith Dental
                </span>
              }
              description="Gentle, compassionate dental care for every member of your family."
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
              contactEmail="hello@smithdental.example"
              contactPhone="555-0123"
              newsletterLabel="Sign up for dental tips"
              newsletterPlaceholder="you@example.com"
              newsletterButton="Subscribe"
              copyright="© 2026 Smith Dental. All rights reserved."
              legalLink1="Privacy Policy"
              legalLink2="Terms of Service"
              newsletterValue=""
            />
          </div>
        </div>
      </div>
    </div>
  );
});

export const Platform_Editor = Platform_EditorRoot;
