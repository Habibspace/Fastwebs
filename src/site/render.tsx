// Generic renderer: SiteDocument -> React. Every string comes from the document.
// Each registry variant maps to the existing Subframe component it was built from.

import React, { useLayoutEffect, useRef } from "react";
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
  Primitives_MediaFrame,
  Testimonials_3ColumnGrid,
  Testimonials_SingleHighlight,
} from "@/ui";
import {
  FeatherBaby,
  FeatherBuilding,
  FeatherChefHat,
  FeatherCoffee,
  FeatherFlame,
  FeatherLeaf,
  FeatherUtensils,
  FeatherWine,
  FeatherHardHat,
  FeatherHome,
  FeatherImage,
  FeatherMicroscope,
  FeatherStethoscope,
  FeatherUser,
} from "@subframe/core";
import type { Brand, SectionInstance, SectionType, SiteDocument, SiteTheme, SiteViewport } from "./types";
import { VisitorThemeToggle, type ToggleShape } from "./VisitorThemeToggle";
import { resolveTokens } from "./document";
import { getBrandStyle, getThemeClass, resolveTheme } from "./themes";
import { fieldElement, fieldKeyAt } from "./fieldMatch";
import { pick } from "./renderUtils";
import { MOBILE_RENDERERS, MobileActionBar } from "./render.mobile";
import { TOP_SECTION_TYPE, getVariant, type IconChoiceId, type VariantIdOf } from "./registry";
import { getSiteTemplate } from "./template";
import { headerLinksFor, type HeaderLink } from "./headerLinks";
import { safeImageUrl } from "./urls";
import { SocialLinks } from "./socialLinks";
import { sectionStyleClasses } from "./styleClasses";
import { FullBleedHero, GalleryMosaic, MenuCategories } from "./sectionParts";
import {
  ArticleGrid,
  EnquiryForm,
  FactsTable,
  FaqAccordion,
  FeatureColumns,
  OfficeColumns,
  PageTitle,
  PropertyCards,
  PropertyIndex,
  Statement,
} from "./layoutSections";
import { renderGroup, renderSlot, type ButtonEnv } from "./SiteButton";

const ICONS: Record<IconChoiceId, React.ReactNode> = {
  stethoscope: <FeatherStethoscope />,
  microscope: <FeatherMicroscope />,
  baby: <FeatherBaby />,
  building: <FeatherBuilding />,
  home: <FeatherHome />,
  hardhat: <FeatherHardHat />,
  flame: <FeatherFlame />,
  leaf: <FeatherLeaf />,
  wine: <FeatherWine />,
  utensils: <FeatherUtensils />,
  "chef-hat": <FeatherChefHat />,
  coffee: <FeatherCoffee />,
};

export interface RenderCtx {
  brand: Brand;
  get: (key: string) => string;
  icon: (key: string) => React.ReactNode;
  /** One of this layout's declared buttons, drawn by the shared button system. */
  button: (slotId: string, className?: string) => React.ReactNode;
  /** A declared group of buttons in its configured order and arrangement. */
  buttons: (groupId: string) => React.ReactNode;
  /** Where in-site links go: a section on this page, or another page of the site. */
  onLink?: (target: SiteLinkTarget) => void;
  /** Header links 1-4: the section each jumps to, or the template page it opens. */
  headerLinks: HeaderLink[];
  /** The template's own pages in the order it declares them (e.g. privacy, then terms), for footer legal links. */
  pageNames: string[];
  /** The visitor's light/dark switch, drawn in the header's shape. Undefined when the site has no switch. */
  themeToggle?: ThemeToggleSlot;
}

/** The visitor's light/dark control for a site. `shape` matches the header it sits in. */
export type ThemeToggleSlot = (shape: ToggleShape) => React.ReactNode;

/** What SiteRenderer needs from the page that owns the visitor's choice. The page applies the choice to the document. */
export interface VisitorThemeControl {
  /** The mode the visitor sees now. */
  theme: SiteTheme;
  onToggle: () => void;
}

export interface SiteLinkTarget {
  section?: string;
  page?: string;
}

/** A link that jumps to a section on the home page (or another page). Without onLink it does nothing. */
function SiteAnchor({ target, onLink, children }: { target: SiteLinkTarget; onLink?: (t: SiteLinkTarget) => void; children: React.ReactNode }) {
  const href = target.page ? `#${target.page}` : `#${target.section}`;
  return (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onLink?.(target);
      }}
      className="cursor-pointer whitespace-nowrap transition-colors hover:text-text-primary"
    >
      {children}
    </a>
  );
}

/**
 * A footer legal link. It opens the template page declared in the same position, when the template has one; with no
 * such page, or no label, it stays plain text (or nothing). Matched by position, so the renderer names no template.
 */
function pageLink(label: string, page: string | undefined, onLink?: (t: SiteLinkTarget) => void): React.ReactNode {
  if (!label) return undefined;
  return page ? <SiteAnchor target={{ page }} onLink={onLink}>{label}</SiteAnchor> : label;
}

export type VariantRender = (ctx: RenderCtx) => React.ReactNode;

/** The header's action area: the call to action alone, or the visitor's switch beside it. Unchanged without a switch. */
function headerAction(cta: React.ReactNode, toggle: React.ReactNode | undefined): React.ReactNode {
  return toggle ? (
    <div className="flex items-center gap-3">
      {toggle}
      {cta}
    </div>
  ) : (
    cta
  );
}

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

const TeamPhoto = ({ url, alt }: { url: string; alt: string }) => {
  const src = safeImageUrl(url);
  return src ? <img className="h-full w-full object-cover" src={src} alt={alt} /> : <div className="h-full w-full bg-surface-muted" />;
};

const Photo = ({ url, label, height, alt }: { url: string; label: string; height: string; alt: string }) => {
  const src = safeImageUrl(url);
  return src ? (
    <img className={`w-full flex-none rounded-md object-cover ${height}`} src={src} alt={alt} />
  ) : (
    <MediaPlaceholder label={label} aspectRatio="4-3" />
  );
};

/**
 * Every registry variant has exactly one desktop renderer. The type comes from SECTION_VARIANT_IDS,
 * so adding a variant to the registry without a renderer (or renaming one) fails type checking.
 */
const RENDERERS: { [T in SectionType]: { [V in VariantIdOf<T>]: VariantRender } } = {
  header: {
    dropdown: ({ brand, get, button, themeToggle }) => (
      <Header_Dropdown
        logo={<Logo name={brand.name} />}
        link1={get("link1")}
        link2={get("link2")}
        link3={get("link3")}
        link4={get("link4")}
        action={headerAction(button("cta"), themeToggle?.("rounded-lg"))}
      />
    ),
    simple: ({ brand, get, onLink, headerLinks, button, themeToggle }) => (
      <Header_Simple
        logo={<Logo name={brand.name} />}
        link1={<SiteAnchor target={headerLinks[0]} onLink={onLink}>{get("link1")}</SiteAnchor>}
        link2={<SiteAnchor target={headerLinks[1]} onLink={onLink}>{get("link2")}</SiteAnchor>}
        link3={<SiteAnchor target={headerLinks[2]} onLink={onLink}>{get("link3")}</SiteAnchor>}
        link4={<SiteAnchor target={headerLinks[3]} onLink={onLink}>{get("link4")}</SiteAnchor>}
        action={headerAction(button("cta"), themeToggle?.("rounded-lg"))}
      />
    ),
  },

  hero: {
    "full-bleed": ({ get, buttons }) => (
      <FullBleedHero
        imageUrl={get("imageUrl")}
        alt={get("photoAlt")}
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        description={get("description")}
        actions={buttons("actions")}
      />
    ),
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
    "split-image": ({ get, buttons }) => (
      <Hero_SplitImageRight
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        description={get("description")}
        actions={buttons("actions")}
        media={<MediaPlaceholder label={get("mediaLabel")} aspectRatio="16-9" />}
      />
    ),
    "split-photo": ({ get, buttons }) => (
      <Hero_SplitImageRight
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        description={get("description")}
        actions={buttons("actions")}
        media={<Photo alt={get("photoAlt")} url={get("imageUrl")} label="Add a photo URL" height="h-[480px] mobile:h-80" />}
      />
    ),
    centered: ({ get, buttons }) => (
      <Hero_Centered
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        description={get("description")}
        actions={buttons("actions")}
      />
    ),
  },

  menu: {
    categories: ({ get }) => (
      <MenuCategories
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        intro={get("intro")}
        categories={[1, 2, 3].map((c) => ({
          title: get(`cat${c}Title`),
          items: [1, 2, 3, 4].map((i) => ({
            name: get(`cat${c}Item${i}Name`),
            description: get(`cat${c}Item${i}Desc`),
            price: get(`cat${c}Item${i}Price`),
          })),
        }))}
      />
    ),
  },

  gallery: {
    mosaic: ({ get }) => (
      <GalleryMosaic
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        photos={[1, 2, 3, 4].map((n) => ({ src: get(`image${n}Src`), alt: get(`image${n}Alt`) }))}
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
        media={<Photo alt={get("photoAlt")} url={get("imageUrl")} label="Add a photo URL" height="h-[440px] mobile:h-[280px]" />}
      />
    ),
  },

  team: {
    "three-cards": ({ get }) => (
      <Team_3CardGrid
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        {...pick(get, [1, 2, 3], "member", ["Name", "Role", "Bio"])}
        member1Image={<TeamPhoto url={get("member1Image")} alt={get("member1Name")} />}
        member2Image={<TeamPhoto url={get("member2Image")} alt={get("member2Name")} />}
        member3Image={<TeamPhoto url={get("member3Image")} alt={get("member3Name")} />}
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
    centered: ({ get, buttons }) => (
      <Cta_CenteredCard
        heading={get("heading")}
        description={get("description")}
        actions={
          <div className="theme-light contents">{buttons("actions")}</div>
        }
      />
    ),
    band: ({ get, button }) => (
      <Cta_Band
        heading={get("heading")}
        description={get("description")}
        actions={button("primary")}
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
    "visit-actions": (ctx) => (
      <div className="flex w-full flex-col">
        {RENDERERS.location["info-split"](ctx)}
        <div className="flex flex-wrap items-center gap-3 px-16 pb-16 mobile:px-5">
          {ctx.button("directions")}
          {ctx.button("call")}
        </div>
      </div>
    ),
    "info-split": ({ get }) => (
      <Contact_InfoSplit
        eyebrow={get("eyebrow")}
        heading={get("heading")}
        {...pick(get, [1, 2, 3, 4], "row", ["Label", "Value"])}
        media={<Photo alt={get("photoAlt")} url={get("imageUrl")} label="Add a photo URL" height="h-[380px] mobile:h-60" />}
      />
    ),
  },

  footer: {
    minimal: ({ brand, get, onLink }) => (
      <Footer_Minimal
        logo={<Logo name={brand.name} />}
        link1={<SiteAnchor target={{ page: "privacy" }} onLink={onLink}>{get("link1")}</SiteAnchor>}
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
    "multi-column": ({ brand, get, onLink, pageNames }) => (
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
        legalLink1={pageLink(get("legalLink1"), pageNames[0], onLink)}
        legalLink2={pageLink(get("legalLink2"), pageNames[1], onLink)}
        newsletterValue=""
      />
    ),
  },
  page: {
    title: ({ get }) => <PageTitle eyebrow={get("eyebrow")} title={get("title")} note={get("note")} />,
  },
  intro: {
    statement: ({ get }) => <Statement statement={get("statement")} body={[get("body1"), get("body2")]} />,
  },
  features: {
    columns: ({ get }) => (
      <FeatureColumns
        heading={get("heading")}
        items={[1, 2, 3, 4].map((n) => ({ title: get(`item${n}Title`), body: get(`item${n}Body`) }))}
      />
    ),
  },
  properties: {
    cards: ({ get, onLink }) => (
      <PropertyCards
        items={[1, 2, 3].map((n) => ({
          image: get(`card${n}Image`),
          alt: get(`card${n}Alt`),
          name: get(`card${n}Name`),
          place: get(`card${n}Place`),
          price: get(`card${n}Price`),
          link: pageLink(get(`card${n}Name`), get(`card${n}Page`), onLink),
        }))}
      />
    ),
    index: ({ get, onLink }) => (
      <PropertyIndex
        items={[1, 2, 3, 4].map((n) => ({
          number: String(n).padStart(2, "0"),
          name: get(`row${n}Name`),
          place: get(`row${n}Place`),
          link: pageLink(get(`row${n}Name`), get(`row${n}Page`), onLink),
        }))}
      />
    ),
  },
  facts: {
    table: ({ get }) => (
      <FactsTable heading={get("heading")} rows={[1, 2, 3, 4, 5, 6].map((n) => ({ label: get(`row${n}Label`), value: get(`row${n}Value`) }))} />
    ),
  },
  articles: {
    grid: ({ get }) => (
      <ArticleGrid
        items={[1, 2, 3, 4, 5, 6].map((n) => ({
          image: get(`article${n}Image`),
          alt: get(`article${n}Alt`),
          category: get(`article${n}Category`),
          title: get(`article${n}Title`),
          date: get(`article${n}Date`),
          link: get(`article${n}Title`),
        }))}
      />
    ),
  },
  faq: {
    accordion: ({ get }) => (
      <FaqAccordion
        heading={get("heading")}
        items={[1, 2, 3, 4].map((n) => ({ question: get(`question${n}`), answer: get(`answer${n}`) }))}
      />
    ),
  },
  offices: {
    columns: ({ get }) => (
      <OfficeColumns
        items={[1, 2, 3, 4].map((n) => ({
          title: get(`office${n}Title`),
          lines: [get(`office${n}Line1`), get(`office${n}Line2`), get(`office${n}Line3`)],
        }))}
      />
    ),
  },
  form: {
    enquiry: ({ get }) => (
      <EnquiryForm
        heading={get("heading")}
        intro={get("intro")}
        fields={[1, 2, 3, 4, 5].map((n) => get(`field${n}`))}
        messageLabel={get("messageLabel")}
        submitLabel={get("submitLabel")}
        note={get("note")}
      />
    ),
  },
};

/**
 * Look up the renderer for a section's variant. Documents are validated on load, so the variant is
 * known; an unknown one renders nothing rather than throwing.
 */
function renderSection(
  section: SectionInstance,
  brand: Brand,
  viewport: SiteViewport,
  extra: {
    onLink?: (t: SiteLinkTarget) => void;
    headerLinks: HeaderLink[];
    pageNames: string[];
    sectionIds: string[];
    themeToggle?: ThemeToggleSlot;
  },
): React.ReactNode {
  const desktopTable = RENDERERS[section.type] as Record<string, VariantRender> | undefined;
  const mobileTable = MOBILE_RENDERERS[section.type] as Record<string, VariantRender> | undefined;
  // Mobile uses its own layout when one exists, otherwise the (responsive) desktop one.
  const render =
    (viewport === "mobile" ? mobileTable?.[section.variant] : undefined) ?? desktopTable?.[section.variant];
  if (!render) return null;
  const get = (key: string) => resolveTokens(section.props[key] ?? "", brand);
  const variant = getVariant(section.type, section.variant);
  const usesMobileLayout = viewport === "mobile" && Boolean(mobileTable?.[section.variant]);
  const buttonEnv: ButtonEnv | null = variant
    ? { section, variant, get, onLink: extra.onLink, sectionIds: extra.sectionIds, mobile: usesMobileLayout }
    : null;
  const ctx: RenderCtx = {
    brand,
    get,
    button: (slotId, className) => (buttonEnv ? renderSlot(slotId, buttonEnv, className) : null),
    buttons: (groupId) => (buttonEnv ? renderGroup(groupId, buttonEnv) : null),
    icon: (key) => {
      const name = section.props[key] ?? "";
      return Object.hasOwn(ICONS, name) ? ICONS[name as IconChoiceId] : null;
    },
    onLink: extra.onLink,
    headerLinks: extra.headerLinks,
    pageNames: extra.pageNames,
    themeToggle: extra.themeToggle,
  };
  return render(ctx);
}

interface SiteRendererProps {
  doc: SiteDocument;
  className?: string;
  /** Which layout to render. Mobile swaps in the phone-specific sections and action bar. */
  viewport?: SiteViewport;
  /** Build Mode: sections and their text/image fields become clickable. */
  onSelect?: (sectionId: string, fieldKey: string | null) => void;
  selectedSectionId?: string | null;
  selectedFieldKey?: string | null;
  /** Viewer only: handles header and footer links (sections and pages). */
  onLink?: (target: SiteLinkTarget) => void;
  /**
   * The visitor's light/dark switch. Only the published-site views pass it; the editor preview never does.
   * The page that passes it has already applied the visitor's choice to `doc`.
   */
  visitorTheme?: VisitorThemeControl;
}

const SECTION_HIGHLIGHT = "outline outline-2 -outline-offset-2 outline-focus-ring";
const FIELD_HIGHLIGHT = ["outline", "outline-2", "outline-offset-2", "outline-focus-ring"];

export function SiteRenderer({
  doc,
  className = "",
  viewport = "desktop",
  onSelect,
  selectedSectionId = null,
  selectedFieldKey = null,
  onLink,
  visitorTheme,
}: SiteRendererProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const themeToggle: ThemeToggleSlot | undefined = visitorTheme
    ? (shape) => <VisitorThemeToggle theme={visitorTheme.theme} onToggle={visitorTheme.onToggle} shape={shape} />
    : undefined;
  const highlighted = useRef<HTMLElement | null>(null);
  const selectable = Boolean(onSelect);
  const mobile = viewport === "mobile";
  // The phone action bar repeats the page chrome's first button, so it follows whatever the registry declares.
  const chrome = doc.sections.find((s) => s.type === TOP_SECTION_TYPE);
  const chromeSlot = chrome ? getVariant(chrome.type, chrome.variant)?.buttons?.[0] : undefined;
  const headerCta = chrome && chromeSlot ? chrome.props[chromeSlot.labelKey] ?? "" : "";
  const headerLinks = headerLinksFor(doc);
  const pageNames = Object.keys(getSiteTemplate(doc.templateId).pages);
  const sectionIds = doc.sections.map((s) => s.id);

  // Outline the selected field's element. Runs after every render because React
  // can reset className on elements it re-renders.
  useLayoutEffect(() => {
    highlighted.current?.classList.remove(...FIELD_HIGHLIGHT);
    highlighted.current = null;
    const root = rootRef.current;
    if (!root || !selectable || !selectedSectionId || !selectedFieldKey) return;
    const sectionEl = Array.from(root.children).find(
      (el) => el.getAttribute("data-section-id") === selectedSectionId,
    ) as HTMLElement | undefined;
    const section = doc.sections.find((s) => s.id === selectedSectionId);
    if (!sectionEl || !section) return;
    const el = fieldElement(sectionEl, section, doc.brand, selectedFieldKey);
    if (el) {
      el.classList.add(...FIELD_HIGHLIGHT);
      highlighted.current = el;
    }
  });

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSelect) return;
    const target = e.target as HTMLElement;
    const sectionEl = target.closest<HTMLElement>("[data-section-id]");
    const sectionId = sectionEl?.getAttribute("data-section-id");
    const section = sectionId ? doc.sections.find((s) => s.id === sectionId) : undefined;
    if (!sectionEl || !section) return;
    onSelect(section.id, fieldKeyAt(sectionEl, target, section, doc.brand));
  };

  return (
    <div
      ref={rootRef}
      onClick={selectable ? handleClick : undefined}
      className={`flex w-full flex-col items-start bg-surface-page ${mobile ? "min-h-screen gap-0" : "gap-2"} ${getThemeClass(doc)} ${className}`}
      style={getBrandStyle(doc) as React.CSSProperties | undefined}
    >
      {doc.sections.map((section) => {
        const selected = selectedSectionId === section.id && !selectedFieldKey;
        return (
          <div
            key={section.id}
            data-section-id={section.id}
            data-section-type={section.type}
            className={`flex w-full flex-col ${mobile && section.type === TOP_SECTION_TYPE ? "sticky top-0 z-40" : ""} ${selectable ? "cursor-pointer" : ""} ${selected ? SECTION_HIGHLIGHT : ""} ${sectionStyleClasses(section.style, resolveTheme(doc))}`}
          >
            {renderSection(section, doc.brand, viewport, { onLink, headerLinks, pageNames, sectionIds, themeToggle })}
            {section.type === "footer" ? <SocialLinks brand={doc.brand} /> : null}
          </div>
        );
      })}
      {mobile ? <MobileActionBar phone={doc.brand.phone} label={resolveTokens(headerCta, doc.brand)} /> : null}
    </div>
  );
}
