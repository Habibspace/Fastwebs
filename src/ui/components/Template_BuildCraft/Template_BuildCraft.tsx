"use client";
/*
 * Documentation:
 * CTA _ Centered Card — https://app.subframe.com/99ed207f78ce/library?component=CTA+_+Centered+Card_3a1756f0-fc24-4e83-b392-e9756748372b
 * Features _ 3-Card Grid — https://app.subframe.com/99ed207f78ce/library?component=Features+_+3-Card+Grid_c816d592-57f3-4d2a-bc0b-b1d7d2312dd6
 * Footer _ Multi-Column — https://app.subframe.com/99ed207f78ce/library?component=Footer+_+Multi-Column_978a834c-19dc-4275-8d59-d07af254c76c
 * Header _ Simple — https://app.subframe.com/99ed207f78ce/library?component=Header+_+Simple_85ffe860-3c77-44b5-b652-a9b7984c176f
 * Hero _ Centered — https://app.subframe.com/99ed207f78ce/library?component=Hero+_+Centered_bc7ab39e-f261-4130-9739-8e6cca6e7e47
 * Primitives _ Button — https://app.subframe.com/99ed207f78ce/library?component=Primitives+_+Button_3000ca78-5198-42d0-9c43-e34833607b7b
 * Template _ BuildCraft — https://app.subframe.com/99ed207f78ce/library?component=Template+_+BuildCraft_f297b6f0-69ae-44da-9a13-3cabd60ac577
 * Testimonials _ 3-Column Grid — https://app.subframe.com/99ed207f78ce/library?component=Testimonials+_+3-Column+Grid_012964c9-8b71-48d5-b83a-cb6d15ce0860
 */

import React from "react";
import { FeatherBuilding } from "@subframe/core";
import { FeatherHardHat } from "@subframe/core";
import { FeatherHome } from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Cta_CenteredCard } from "../Cta_CenteredCard";
import { Features_3CardGrid } from "../Features_3CardGrid";
import { Footer_MultiColumn } from "../Footer_MultiColumn";
import { Header_Simple } from "../Header_Simple";
import { Hero_Centered } from "../Hero_Centered";
import { Primitives_Button } from "../Primitives_Button";
import { Testimonials_3ColumnGrid } from "../Testimonials_3ColumnGrid";

export interface Template_BuildCraftRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const Template_BuildCraftRoot = React.forwardRef<
  HTMLDivElement,
  Template_BuildCraftRootProps
>(function Template_BuildCraftRoot(
  { className, ...otherProps }: Template_BuildCraftRootProps,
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
            BuildCraft Contractors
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
        eyebrow="Licensed & Insured General Contractors"
        heading="Building Quality Commercial & Residential Spaces That Last"
        description="From complete commercial build-outs to custom residential renovations, we deliver on time and within budget."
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
        card1Title="Commercial Construction"
        card1Body="Retail, office and industrial build-outs delivered on schedule, with phased work that keeps your business running."
        card2Icon={<FeatherHome />}
        card2Title="Custom Residential Renovations"
        card2Body="Kitchens, additions and whole-home remodels, built to your plans by a crew that treats your home with care."
        card3Icon={<FeatherHardHat />}
        card3Title="Project Management & Design-Build"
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
            BuildCraft Contractors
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
        group2Link3="Phone: 555-018-4422"
        group2Link4=""
        contactTitle="Project Updates"
        contactEmail="projects@buildcraft.example"
        contactPhone="555-018-4422"
        newsletterLabel="Project updates newsletter"
        newsletterPlaceholder="you@example.com"
        newsletterButton="Subscribe"
        copyright="© 2026 BuildCraft Contractors. All rights reserved."
        legalLink1="Privacy Policy"
        legalLink2="Safety Compliance"
        newsletterValue=""
      />
    </div>
  );
});

export const Template_BuildCraft = Template_BuildCraftRoot;
