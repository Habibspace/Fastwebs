import React from "react";
import { useNavigate } from "react-router-dom";
import { FeatherGlobe, FeatherLayers, FeatherSliders } from "@subframe/core";
import { Cta_CenteredCard } from "@/ui/components/Cta_CenteredCard";
import { Features_3CardGrid } from "@/ui/components/Features_3CardGrid";
import { Hero_Centered } from "@/ui/components/Hero_Centered";
import { Primitives_Button } from "@/ui/components/Primitives_Button";
import { SiteLayout } from "./SiteLayout";

export default function FeaturesPage() {
  const navigate = useNavigate();
  return (
    <SiteLayout>
      <Hero_Centered
        eyebrow="Features"
        heading="Everything a freelancer needs to launch a client site"
        description="Pick a template, personalize it in minutes, and send your proposal. Once the project is confirmed, take full control of the site."
        actions={
          <Primitives_Button variant="primary" size="large" onClick={() => navigate("/dashboard")}>
            Start Building - Free
          </Primitives_Button>
        }
      />
      <Features_3CardGrid
        eyebrow=""
        heading="Built for freelancers"
        description=""
        card1Icon={<FeatherLayers />}
        card1Title="Industry templates"
        card1Body="Start from CarePulse, Apex or BuildCraft. Each template keeps its own design and palette."
        card2Icon={<FeatherSliders />}
        card2Title="Pitch Mode"
        card2Body="Personalize the business name, headlines, services and contact details, then prepare the client proposal."
        card3Icon={<FeatherGlobe />}
        card3Title="Build Mode"
        card3Body="Once the client is confirmed, select sections, swap variants, reorder or add sections, and edit every detail."
      />
      <Cta_CenteredCard
        heading="Start your first client site today"
        description=""
        actions={
          <Primitives_Button variant="inverse" size="large" onClick={() => navigate("/dashboard")}>
            Start Building — It&#39;s Free
          </Primitives_Button>
        }
      />
    </SiteLayout>
  );
}
