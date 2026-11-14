// Generic renderer: SiteDocument -> React. Every string comes from the document.
// Each registry variant maps to the existing Subframe component it was built from.

import React from "react";
import {
  Contact_InfoSplit,
  Cta_Band,
  Features_ServiceGrid,
  Features_SplitDetails,
  Footer_Minimal,
  Stats_Strip,
  Team_3CardGrid,
  Testimonials_QuoteCards,
  Cta_CenteredCard,
  Cta_Split,
  Features_3CardGrid,
  Features_SplitList,
  Footer_MultiColumn,
  Footer_Simple,
  Header_Dropdown,
  Header_Simple,
  Hero_Centered,
  Hero_SplitFormRight,
  Hero_SplitImageRight,
  Primitives_Button,
  Primitives_MediaFrame,
  Testimonials_3ColumnGrid,
  Testimonials_SingleHighlight,
} from "@/ui";
import {
  FeatherBaby,
  FeatherBuilding,
  FeatherHardHat,
  FeatherHome,
  FeatherImage,
  FeatherMicroscope,
  FeatherStethoscope,
  FeatherUser,
} from "@subframe/core";
import type { Brand, SectionInstance, SectionType, SiteDocument } from "./types";
import { resolveTokens } from "./document";
import { getTemplate } from "@/templates/registry";

const ICONS: Record<string, React.ReactNode> = {
  stethoscope: <FeatherStethoscope />,
  microscope: <FeatherMicroscope />,
  baby: <FeatherBaby />,
  building: <FeatherBuilding />,
  home: <FeatherHome />,
  hardhat: <FeatherHardHat />,
};

interface RenderCtx {
  brand: Brand;
  get: (key: string) => string;
  icon: (key: string) => React.ReactNode;
}

type VariantRender = (ctx: RenderCtx) => React.ReactNode;

const Logo = ({ name }: { name: string }) => (
  <span className="text-web-heading-4 font-web-heading-4 text-text-primary">{name}</span>
);

const MediaPlaceholder = ({ label, aspectRatio }: { label: string; aspectRatio: "16-9" | "4-3" }) => (
  <Primitives_MediaFrame aspectRatio={aspectRatio} corner="xl">
    <div className="flex flex-col items-center gap-2">
      <FeatherImage className="text-web-heading-3 font-web-heading-3 text-text-muted" />
      <span className="text-web-small font-web-small text-text-muted">{label}</span>
    </div>
  </Primitives_MediaFrame>
);

/** A real photo when a URL is set, otherwise the neutral placeholder. */
/** Builds numbered component props, e.g. pick(get, [1,2], "stat", ["Value"]) -> { stat1Value, stat2Value }. */
function pick(get: (key: string) => string, numbers: number[], prefix: string, suffixes: string[]) {
  const result: Record<string, string> = {};
  for (const n of numbers) for (const s of suffixes) result[`${prefix}${n}${s}`] = get(`${prefix}${n}${s}`);
  return result;
}

const TeamPhoto = ({ url }: { url: string }) =>
  url ? <img className="h-full w-full object-cover" src={url} alt="" /> : <div className="h-full w-full bg-surface-muted" />;

const Photo =({ url, label, height }: { url: string; label: string; height: string }) =>
  url ? (
    <img className={`w-full flex-none rounded-md object-cover ${height}`} src={url} />
  ) : (
    <MediaPlaceholder label={label} aspectRatio="4-3" />
  );

const RENDERERS: Record<SectionType, Record<string, VariantRender>> = {
  header: {
    dropdown: ({ brand, get }) => (
      <Header_Dropdown
        logo={<Logo name={brand.name} />}
        link1={get("link1")}
        link2={get("link2")}
        link3={get("link3")}
        link4={get("link4")}
        action={<Primitives_Button variant="primary" size="medium">{get("ctaLabel")}</Primitives_Button>}
      />
    ),
    simple: ({ brand, get }) => (
      <Header_Simple
        logo={<Logo name={brand.name} />}
        link1={get("link1")}
        link2={get("link2")}
        link3={get("link3")}
        link4={get("link4")}
        action={<Primitives_Button variant="primary" size="medium">{get("ctaLabel")}</Primitives_Button>}
      />
    ),
  },

  hero: {
    "split-form": ({ get }) => (
      <Hero_SplitFormRight
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        description={get("description")}
        highlight1={get("highlight1")}
        highlight2={get("highlight2")}
        highlight3={get("highlight3")}
        formTitle={get("formTitle")}
        field1Label={get("field1Label")}
        field1Placeholder={get("field1Placeholder")}
        field2Label={get("field2Label")}
        field2Placeholder={get("field2Placeholder")}
        field3Label={get("field3Label")}
        field3Placeholder={get("field3Placeholder")}
        submitLabel={get("submitLabel")}
        field1Value=""
        field2Value=""
        field3Value=""
      />
    ),
    "split-image": ({ get }) => (
      <Hero_SplitImageRight
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        description={get("description")}
        actions={
          <>
            <Primitives_Button variant="primary" size="large">{get("primaryLabel")}</Primitives_Button>
            <Primitives_Button variant="outline" size="large">{get("secondaryLabel")}</Primitives_Button>
          </>
        }
        media={<MediaPlaceholder label={get("mediaLabel")} aspectRatio="16-9" />}
      />
    ),
    "split-photo": ({ get }) => (
      <Hero_SplitImageRight
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        description={get("description")}
        actions={
          <>
            <Primitives_Button variant="primary" size="large">{get("primaryLabel")}</Primitives_Button>
            <Primitives_Button variant="outline" size="large">{get("secondaryLabel")}</Primitives_Button>
          </>
        }
        media={<Photo url={get("imageUrl")} label="Add a photo URL" height="h-[480px] mobile:h-80" />}
      />
    ),
    centered: ({ get }) => (
      <Hero_Centered
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        description={get("description")}
        actions={
          <>
            <Primitives_Button variant="primary" size="large">{get("primaryLabel")}</Primitives_Button>
            <Primitives_Button variant="outline" size="large">{get("secondaryLabel")}</Primitives_Button>
          </>
        }
      />
    ),
  },

  stats: {
    "four-up": ({ get }) => (
      <Stats_Strip {...pick(get, [1, 2, 3, 4], "stat", ["Value", "Label"])} />
    ),
  },

  services: {
    "six-cards": ({ get }) => (
      <Features_ServiceGrid
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        linkLabel={get("linkLabel")}
        {...pick(get, [1, 2, 3, 4, 5, 6], "card", ["Title", "Body"])}
      />
    ),
    "three-cards": ({ get, icon }) => (
      <Features_3CardGrid
        eyebrow=""
        heading={get("heading")}
        description=""
        card1Icon={icon("card1Icon")}
        card1Title={get("card1Title")}
        card1Body={get("card1Body")}
        card2Icon={icon("card2Icon")}
        card2Title={get("card2Title")}
        card2Body={get("card2Body")}
        card3Icon={icon("card3Icon")}
        card3Title={get("card3Title")}
        card3Body={get("card3Body")}
      />
    ),
    "split-list": ({ get }) => (
      <Features_SplitList
        eyebrow=""
        heading={get("heading")}
        description=""
        item1={get("item1")}
        item2={get("item2")}
        item3={get("item3")}
        item4={get("item4")}
        media={<MediaPlaceholder label={get("mediaLabel")} aspectRatio="4-3" />}
      />
    ),
  },

  about: {
    "split-details": ({ get }) => (
      <Features_SplitDetails
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        {...pick(get, [1, 2, 3], "item", ["Title", "Body"])}
        media={<Photo url={get("imageUrl")} label="Add a photo URL" height="h-[440px] mobile:h-[280px]" />}
      />
    ),
  },

  team: {
    "three-cards": ({ get }) => (
      <Team_3CardGrid
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        {...pick(get, [1, 2, 3], "member", ["Name", "Role", "Bio"])}
        member1Image={<TeamPhoto url={get("member1Image")} />}
        member2Image={<TeamPhoto url={get("member2Image")} />}
        member3Image={<TeamPhoto url={get("member3Image")} />}
      />
    ),
  },

  testimonials: {
    "quote-cards": ({ get }) => (
      <Testimonials_QuoteCards
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        {...pick(get, [1, 2, 3], "review", ["Quote", "Author", "Role"])}
      />
    ),
    "three-column": ({ get }) => (
      <Testimonials_3ColumnGrid
        eyebrow=""
        heading={get("heading")}
        description=""
        review1Quote={get("review1Quote")}
        review1Author={get("review1Author")}
        review1Role={get("review1Role")}
        review2Quote={get("review2Quote")}
        review2Author={get("review2Author")}
        review2Role={get("review2Role")}
        review3Quote={get("review3Quote")}
        review3Author={get("review3Author")}
        review3Role={get("review3Role")}
      />
    ),
    single: ({ get }) => (
      <Testimonials_SingleHighlight
        quote={get("quote")}
        authorName={get("authorName")}
        authorRole={get("authorRole")}
        avatar={
          <div className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-surface-muted">
            <FeatherUser className="text-web-heading-4 font-web-heading-4 text-text-muted" />
          </div>
        }
      />
    ),
  },

  cta: {
    centered: ({ get }) => (
      <Cta_CenteredCard
        heading={get("heading")}
        description={get("description")}
        actions={
          <div className="theme-light contents">
            <Primitives_Button variant="inverse" size="large">{get("primaryLabel")}</Primitives_Button>
            {get("secondaryLabel") ? (
              <Primitives_Button variant="inverse-outline" size="large">{get("secondaryLabel")}</Primitives_Button>
            ) : null}
          </div>
        }
      />
    ),
    band: ({ get }) => (
      <Cta_Band
        heading={get("heading")}
        description={get("description")}
        actions={<Primitives_Button variant="secondary" size="large">{get("primaryLabel")}</Primitives_Button>}
      />
    ),
    split: ({ get }) => (
      <Cta_Split
        heading={get("heading")}
        description={get("description")}
        fieldLabel={get("fieldLabel")}
        placeholder={get("placeholder")}
        buttonLabel={get("buttonLabel")}
        fieldValue=""
      />
    ),
  },

  location: {
    "info-split": ({ get }) => (
      <Contact_InfoSplit
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        {...pick(get, [1, 2, 3, 4], "row", ["Label", "Value"])}
        media={<Photo url={get("imageUrl")} label="Add a photo URL" height="h-[380px] mobile:h-60" />}
      />
    ),
  },

  footer: {
    minimal: ({ brand, get }) => (
      <Footer_Minimal
        logo={<Logo name={brand.name} />}
        link1={get("link1")}
        link2={get("link2")}
        link3={get("link3")}
        copyright={get("copyright")}
      />
    ),
    simple: ({ brand, get }) => (
      <Footer_Simple
        logo={<Logo name={brand.name} />}
        link1={get("link1")}
        link2={get("link2")}
        link3={get("link3")}
        copyright={get("copyright")}
      />
    ),
    "multi-column": ({ brand, get }) => (
      <Footer_MultiColumn
        logo={<Logo name={brand.name} />}
        description={get("description")}
        group1Title={get("group1Title")}
        group1Link1={get("group1Link1")}
        group1Link2={get("group1Link2")}
        group1Link3={get("group1Link3")}
        group1Link4={get("group1Link4")}
        group2Title={get("group2Title")}
        group2Link1={get("group2Link1")}
        group2Link2={get("group2Link2")}
        group2Link3={get("group2Link3")}
        group2Link4={get("group2Link4")}
        contactTitle={get("contactTitle")}
        contactEmail={brand.email}
        contactPhone={brand.phone}
        newsletterLabel={get("newsletterLabel")}
        newsletterPlaceholder={get("newsletterPlaceholder")}
        newsletterButton={get("newsletterButton")}
        copyright={get("copyright")}
        legalLink1={get("legalLink1")}
        legalLink2={get("legalLink2")}
        newsletterValue=""
      />
    ),
  },
};

function renderSection(section: SectionInstance, brand: Brand): React.ReactNode {
  const render = RENDERERS[section.type]?.[section.variant];
  if (!render) return null;
  const ctx: RenderCtx = {
    brand,
    get: (key) => resolveTokens(section.props[key] ?? "", brand),
    icon: (key) => ICONS[section.props[key] ?? ""] ?? null,
  };
  return render(ctx);
}

interface SiteRendererProps {
  doc: SiteDocument;
  className?: string;
  /** Build Mode: section ids become clickable. */
  onSelectSection?: (sectionId: string) => void;
  selectedSectionId?: string | null;
}

export function SiteRenderer({ doc, className = "", onSelectSection, selectedSectionId }: SiteRendererProps) {
  return (
    <div className={`flex w-full flex-col items-start gap-2 bg-surface-page ${getTemplate(doc.templateId)?.themeClass ?? ""} ${className}`}>
      {doc.sections.map((section) => {
        const selectable = Boolean(onSelectSection);
        const selected = selectedSectionId === section.id;
        return (
          <div
            key={section.id}
            data-section-id={section.id}
            data-section-type={section.type}
            onClick={selectable ? () => onSelectSection?.(section.id) : undefined}
            className={`flex w-full flex-col ${selectable ? "cursor-pointer" : ""} ${
              selected ? "outline outline-2 -outline-offset-2 outline-focus-ring" : ""
            }`}
          >
            {renderSection(section, doc.brand)}
          </div>
        );
      })}
    </div>
  );
}
