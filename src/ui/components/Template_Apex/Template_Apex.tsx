"use client";
/*
 * Documentation:
 * CTA _ Split — https://app.subframe.com/99ed207f78ce/library?component=CTA+_+Split_ba33969d-5f62-4cad-a831-ed9883140808
 * Features _ Split List — https://app.subframe.com/99ed207f78ce/library?component=Features+_+Split+List_53ba208e-78ed-480d-89e2-155682a37c46
 * Footer _ Multi-Column — https://app.subframe.com/99ed207f78ce/library?component=Footer+_+Multi-Column_978a834c-19dc-4275-8d59-d07af254c76c
 * Header _ Simple — https://app.subframe.com/99ed207f78ce/library?component=Header+_+Simple_85ffe860-3c77-44b5-b652-a9b7984c176f
 * Hero _ Split Image Right — https://app.subframe.com/99ed207f78ce/library?component=Hero+_+Split+Image+Right_3ede8d2c-5c29-4c53-81c2-bbe02f330c7c
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 * Primitives _ Media Frame — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Media+Frame_baabbb77-2ce7-4f30-af9e-6358bebc2edc
 * Template _ Apex — https://app.subframe.com/99ed207f78ce/library?component=Template+_+Apex_438157b6-0488-43cc-99a6-7aa11ed5673d
 * Testimonials _ Single Highlight — https://app.subframe.com/99ed207f78ce/library?component=Testimonials+_+Single+Highlight_6bd016cb-ff94-4704-9e6d-a3b5ffa22bdc
 */

import React from "react";
import { FeatherImage } from "@subframe/core";
import { FeatherUser } from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Cta_Split } from "../Cta_Split";
import { Features_SplitList } from "../Features_SplitList";
import { Footer_MultiColumn } from "../Footer_MultiColumn";
import { Header_Simple } from "../Header_Simple";
import { Hero_SplitImageRight } from "../Hero_SplitImageRight";
import { Primitives_Button } from "../Primitives_Button";
import { Primitives_MediaFrame } from "../Primitives_MediaFrame";
import { Testimonials_SingleHighlight } from "../Testimonials_SingleHighlight";

export interface Template_ApexRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const Template_ApexRoot = React.forwardRef<
  HTMLDivElement,
  Template_ApexRootProps
>(function Template_ApexRoot(
  { className, ...otherProps }: Template_ApexRootProps,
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
      <Header_Simple
        logo={
          <span className="text-web-heading-4 font-web-heading-4 text-text-primary">
            Apex Legal Partners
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
        eyebrow="Corporate and litigation counsel"
        heading="Dedicated Legal Defense & High-Stakes Corporate Counsel"
        description="Over 25 years of proven legal representation protecting your business, assets, and reputation."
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
        item1="Corporate & Business Law"
        item2="Commercial Litigation & Dispute Resolution"
        item3="Intellectual Property Protection"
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
            Apex Legal Partners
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
        group2Link3="Phone: 555-014-9900"
        group2Link4=""
        contactTitle="Legal Briefing"
        contactEmail="briefing@apexlegal.example"
        contactPhone="555-014-9900"
        newsletterLabel="Legal Briefing newsletter"
        newsletterPlaceholder="you@example.com"
        newsletterButton="Subscribe"
        copyright="© 2026 Apex Legal Partners. All rights reserved."
        legalLink1="Attorney Advertising Disclaimer"
        legalLink2="Privacy Policy"
        newsletterValue=""
      />
    </div>
  );
});

export const Template_Apex = Template_ApexRoot;
