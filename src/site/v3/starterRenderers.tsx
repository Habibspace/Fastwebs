import { V3EditorialOverlap } from "./components/V3EditorialOverlap";
import { V3ProductSpotlight, V3GlassFeature } from "./components/V3ProductSpotlight";
import { V3EditorialProducts } from "./components/V3EditorialProducts";
import { V3CampaignPoster } from "./components/V3CampaignPoster";
import { V3Timetable } from "./components/V3Timetable";
import { V3ImageComparison } from "./components/V3ImageComparison";
import { V3PracticeHours, V3AtelierFolio, V3CredentialDirectory, V3ServiceAreas, V3AmenityDirectory } from "./components/V3CommercialSections";
import { V3WaveHero, V3PhotoTiles } from "./components/V3Wave";
import { V3LinkTiles } from "./components/V3LinkTiles";
import { V3ExpandingGallery } from "./components/V3ExpandingGallery";
import { V3PropertyHero } from "./components/V3PropertyHero";
import { V3EditorialRail } from "./components/V3EditorialRail";
// Default v3 React renderer registry wiring core component variants to UI implementations.

import { V3About } from "./components/V3About";
import { V3Articles } from "./components/V3Articles";
import { V3Contact } from "./components/V3Contact";
import { V3Cta } from "./components/V3Cta";
import { V3Faq } from "./components/V3Faq";
import { V3Features } from "./components/V3Features";
import { V3Footer } from "./components/V3Footer";
import { V3Gallery } from "./components/V3Gallery";
import { V3Header } from "./components/V3Header";
import { V3Hero } from "./components/V3Hero";
import { V3Legal } from "./components/V3Legal";
import { V3Logos } from "./components/V3Logos";
import { V3Menu } from "./components/V3Menu";
import { V3Pricing } from "./components/V3Pricing";
import { V3Process } from "./components/V3Process";
import { V3OfferCollection } from "./components/V3OfferCollection";
import { V3Project } from "./components/V3Project";
import { V3Services } from "./components/V3Services";
import { V3Stats } from "./components/V3Stats";
import { V3Team } from "./components/V3Team";
import { V3Testimonials } from "./components/V3Testimonials";
import { createV3RendererRegistry, type V3RendererRegistry } from "./renderRegistry";

export const CORE_V3_RENDERED_TYPES = [
  "core.header",
  "core.hero",
  "core.about",
  "core.logos",
  "core.stats",
  "core.features",
  "core.process",
  "core.pricing",
  "core.project",
  "core.services",
  "core.team",
  "core.gallery",
  "core.articles",
  "core.testimonials",
  "core.cta",
  "core.contact",
  "core.faq",
  "core.legal",
  "core.footer",
] as const;

export const defaultV3RendererRegistry: V3RendererRegistry = createV3RendererRegistry({
  "core.project/filter-rail": V3EditorialRail,
  "core.services/link-tiles": (props) => props.section.options?.layout === "photo" ? <V3PhotoTiles {...props} /> : <V3LinkTiles {...props} />,
  "core.services/image-rail": V3EditorialRail,
  "core.about/statement-rail": V3EditorialRail,
  "core.header/navigation": V3Header,
  "core.header/floating-glass": V3Header,
  "core.header/minimal": V3Header,
  "core.header/editorial-centered": V3Header,
  "core.header/inset-frame": V3Header,
  "core.header/editorial-strip": V3Header,
  "core.hero/split-feature": (props) => props.section.options?.composition === "wave" ? <V3WaveHero {...props} /> : <V3PropertyHero {...props} />,
  "core.hero/split-photo": V3Hero,
  "core.hero/immersive": V3Hero,
  "core.hero/depth-layer": V3Hero,
  "core.hero/cinematic-video": V3Hero,
  "core.hero/curved-atelier": V3Hero,
  "core.hero/centered": V3Hero,
  "core.hero/typographic-monument": V3Hero,
  "core.hero/campaign-poster": V3CampaignPoster,
  "core.hero/product-spotlight": V3ProductSpotlight,
  "core.hero/editorial-overlap": V3EditorialOverlap,
  "core.hero/editorial-mosaic": V3Hero,
  "core.hero/human-portrait": V3Hero,
  "core.hero/framed-cinematic": V3Hero,
  "core.hero/asymmetric-statement": V3Hero,
  "core.hero/editorial-directory": V3Hero,
  "core.hero/contained-banner": V3Hero,
  "core.hero/poster-editorial": V3Hero,
  "core.hero/poster-page-header": V3Hero,
  "core.about/manifesto": V3About,
  "core.about/editorial-narrative": V3About,
  "core.about/split-details": V3About,
  "core.about/narrative-stats": V3About,
  "core.logos/monochrome-row": V3Logos,
  "core.logos/credential-directory": V3CredentialDirectory,
  "core.stats/metric-band": V3Stats,
  "core.features/split-benefits": V3Features,
  "core.features/amenity-directory": V3AmenityDirectory,
  "core.features/swatch-dossier": V3Features,
  "core.process/numbered-journey": V3Process,
  "core.process/timetable": V3Timetable,
  "core.process/media-steps": V3Process,
  "core.pricing/curated-packages": V3Pricing,
  "core.project/editorial-case-study": V3Project,
  "core.project/offer-collection": V3OfferCollection,
  "core.project/glass-feature": V3GlassFeature,
  "core.services/cards": V3Services,
  "core.services/list": V3Services,
  "core.services/editorial-index": V3Services,
  "core.services/visual-portfolio": V3Services,
  "core.services/showcase-carousel": V3Services,
  "core.services/category-showcase": V3Services,
  "core.team/cards": V3Team,
  "core.team/editorial-portraits": V3Team,
  "core.gallery/expanding-panels": V3ExpandingGallery,
  "core.gallery/curated-mosaic": V3Gallery,
  "core.gallery/image-comparison": V3ImageComparison,
  "core.gallery/project-journal": V3Gallery,
  "core.gallery/product-catalogue": V3Gallery,
  "core.gallery/editorial-products": V3EditorialProducts,
  "core.gallery/room-hotspots": V3Gallery,
  "core.articles/editorial-grid": V3Articles,
  "core.testimonials/signature-quote": V3Testimonials,
  "core.testimonials/editorial-voices": V3Testimonials,
  "core.testimonials/review-grid": V3Testimonials,
  "core.testimonials/featured-card": V3Testimonials,
  "core.cta/grand-statement": V3Cta,
  "core.cta/cinematic-invitation": V3Cta,
  "core.cta/manifesto-marquee": V3Cta,
  "core.contact/studio-directory": V3Contact,
  "core.contact/editorial-enquiry": V3Contact,
  "core.contact/multi-office": V3Contact,
  "core.contact/editorial-contact": V3Contact,
  "core.contact/service-areas": V3ServiceAreas,
  "core.contact/enquiry-card": V3Contact,
  "core.faq/accordion": V3Faq,
  "core.faq/editorial-accordion": V3Faq,
  "core.legal/standard": V3Legal,
  "industry.menu/categories": V3Menu,
  "industry.practice-hours/split": V3PracticeHours,
  "signature.atelier-showcase/editorial": V3AtelierFolio,
  "core.footer/multi-column": V3Footer,
  "core.footer/simple": V3Footer,
  "core.footer/monument-wordmark": V3Footer,
  "core.footer/editorial-signature": V3Footer,
  "core.footer/compact-directory": V3Footer,
  "core.footer/poster-wordmark": V3Footer,
});
