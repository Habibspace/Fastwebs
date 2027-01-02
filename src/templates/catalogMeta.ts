// Lightweight catalogue metadata for public marketing & template grid views.
// Kept strictly decoupled from full V3 blueprints, schemas, and renderer modules so landing
// and catalogue pages stay lightweight even as the library scales to hundreds of templates.

import type { CatalogEntryMeta } from "../site/catalogue";
import { TEMPLATE_THUMBNAIL_DIMENSIONS } from "./thumbnailDimensions";

export interface PublicCatalogTemplateMeta extends CatalogEntryMeta {
  engineVersion: 3;
  available: boolean;
  defaultBrandName: string;
  fullViewportPreview?: boolean;
  /** Only major video-led or distinctively animated experiences use a direct preview. */
  previewExperience?: "cinematic" | "motion";
  /** Renders a lightweight typographic placeholder card until final thumbnail capture is approved. */
  placeholderCard?: boolean;
  thumbnailUrl: string;
  thumbnailWidth: number;
  thumbnailHeight: number;
}

function dimsFor(id: string) {
  return TEMPLATE_THUMBNAIL_DIMENSIONS[id] ?? { width: 760, height: 3200 };
}

export function templateThumbnailPath(id: string): string {
  return `/template-thumbnails/${id}.webp`;
}

/** Canonical mapping from template IDs to public niche IDs in the niche registry. */
export const TEMPLATE_PUBLIC_NICHE_IDS: Readonly<Record<string, string>> = {
  smithdental: "dental",
  restaurant: "restaurant",
  legal: "legal",
  forma: "interiors",
  "maison-architecture": "architecture",
  "crown-blade": "barbershop",
  "serenity-glow": "beauty",
  prostranstvo: "real-estate",
  finind: "furniture",
  stillframe: "photography",
  axioma: "architecture",
  noctis: "architecture",
  dayridge: "solar",
  aurel: "real-estate",
  northline: "real-estate",
  clearwater: "plumbing",
  solenne: "hotels",
  "noire-hotel": "hotels",
  vyra: "fitness",
  lume: "lighting",
  intereo: "interiors",
};

export const PUBLIC_TEMPLATE_CATALOG: readonly PublicCatalogTemplateMeta[] = [
  {
    id: "intereo", name: "Intereo", category: "Interior Design & Interior Architecture", nicheId: "interiors", nicheLabel: "Interiors",
    sectorLabel: "Interiors", description: "Dark architectural editorial with oversized boundary-crossing typography, original project photography and a complete interior design studio portfolio.",
    styleLabel: "Architectural Editorial", businessNoun: "interior design studio", defaultBrandName: "Intereo",
    thumbnailUrl: templateThumbnailPath("intereo"), thumbnailWidth: dimsFor("intereo").width,
    thumbnailHeight: dimsFor("intereo").height, engineVersion: 3, available: true,
  },
  {
    id: "lume", name: "Lumé", category: "Designer Lighting", nicheId: "lighting", nicheLabel: "Lighting",
    sectorLabel: "Lighting", description: "A cinematic product spotlight, asymmetric designer-light collection and individual product detail pages.",
    styleLabel: "Luxury Product Editorial", businessNoun: "lighting atelier", defaultBrandName: "Lumé",
    thumbnailUrl: templateThumbnailPath("lume"), thumbnailWidth: dimsFor("lume").width,
    thumbnailHeight: dimsFor("lume").height, engineVersion: 3, available: true,
  },
  {
    id: "vyra", name: "Vyra", category: "Fitness", nicheId: "fitness", nicheLabel: "Fitness",
    sectorLabel: "Fitness", description: "Bold athletic editorial design, class directory, weekly programme, coaches and membership.",
    styleLabel: "Athletic Editorial", businessNoun: "fitness studio", defaultBrandName: "VYRA",
    thumbnailUrl: templateThumbnailPath("vyra"), thumbnailWidth: dimsFor("vyra").width,
    thumbnailHeight: dimsFor("vyra").height, engineVersion: 3, available: true,
  },
  {
    id: "solenne", name: "Solenne", category: "Hospitality", nicheId: "hotels", nicheLabel: "Hotels",
    sectorLabel: "Hospitality", description: "A private coastal retreat with an editorial suite collection, curated experiences and photographic storytelling.",
    styleLabel: "Mediterranean Editorial", businessNoun: "retreat", defaultBrandName: "Solenne",
    thumbnailUrl: templateThumbnailPath("solenne"), thumbnailWidth: dimsFor("solenne").width,
    thumbnailHeight: dimsFor("solenne").height, engineVersion: 3, available: true,
  },
  {
    id: "noire-hotel", name: "Noiré", category: "Luxury Hotel", nicheId: "hotels", nicheLabel: "Hotels",
    sectorLabel: "HOSPITALITY", description: "A contemporary luxury hotel with an atmospheric curved-arch hero, editorial suites, dining, wellness and gallery storytelling.",
    styleLabel: "Cinematic Luxury", businessNoun: "hotel", defaultBrandName: "Noiré",
    thumbnailUrl: templateThumbnailPath("noire-hotel"), thumbnailWidth: dimsFor("noire-hotel").width,
    thumbnailHeight: dimsFor("noire-hotel").height, engineVersion: 3, available: true,
  },
  {
    id: "smithdental",
    name: "Smith Dental",
    category: "Healthcare",
    nicheId: "dental",
    nicheLabel: "Dental",
    sectorLabel: "DENTAL",
    description:
      "An editorial dental practice site with services, team, patient stories, visit details, and privacy policy.",
    styleLabel: "Editorial",
    businessNoun: "practice",
    defaultBrandName: "Smith Dental",
    thumbnailUrl: templateThumbnailPath("smithdental"),
    thumbnailWidth: dimsFor("smithdental").width,
    thumbnailHeight: dimsFor("smithdental").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "restaurant",
    name: "Marigold & Oak",
    category: "Restaurant",
    nicheId: "restaurant",
    nicheLabel: "Restaurant",
    sectorLabel: "RESTAURANT",
    description:
      "A warm, wood-fired restaurant site with a full menu, a photo gallery, reservations and visit details.",
    styleLabel: "Warm",
    businessNoun: "restaurant",
    defaultBrandName: "Marigold & Oak",
    thumbnailUrl: templateThumbnailPath("restaurant"),
    thumbnailWidth: dimsFor("restaurant").width,
    thumbnailHeight: dimsFor("restaurant").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "legal",
    name: "Hale & Mercer",
    category: "Legal",
    nicheId: "legal",
    nicheLabel: "Legal",
    sectorLabel: "LEGAL",
    description:
      "A boutique law firm site in navy, ivory and bronze, with practice areas, attorney profiles, a consultation call to action and office details.",
    styleLabel: "Editorial",
    businessNoun: "firm",
    defaultBrandName: "Hale & Mercer",
    thumbnailUrl: templateThumbnailPath("legal"),
    thumbnailWidth: dimsFor("legal").width,
    thumbnailHeight: dimsFor("legal").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "forma",
    name: "Forma",
    category: "Architecture & Interior Design",
    nicheId: "interiors",
    nicheLabel: "Interiors",
    sectorLabel: "ARCHITECTURE",
    description:
      "A quiet, gallery-style site for an architecture studio and its residences, with a journal and an enquiry page.",
    styleLabel: "Gallery",
    businessNoun: "studio",
    defaultBrandName: "Forma",
    thumbnailUrl: templateThumbnailPath("forma"),
    thumbnailWidth: dimsFor("forma").width,
    thumbnailHeight: dimsFor("forma").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "maison-architecture",
    name: "Maison",
    category: "Architecture & Interior Design",
    nicheId: "architecture",
    nicheLabel: "Architecture",
    sectorLabel: "Architecture & Interior Design",
    description:
      "Quiet-luxury architecture and interior design studio website with five curated pages and editorial photography.",
    styleLabel: "Editorial",
    businessNoun: "studio",
    defaultBrandName: "Maison",
    thumbnailUrl: templateThumbnailPath("maison-architecture"),
    thumbnailWidth: dimsFor("maison-architecture").width,
    thumbnailHeight: dimsFor("maison-architecture").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "crown-blade",
    name: "Crown & Blade",
    category: "Barbershop & Grooming",
    nicheId: "barbershop",
    nicheLabel: "Barbershop",
    sectorLabel: "Barbershop",
    description:
      "A bold, single-page barbershop website with editorial typography, cinematic photography and a clear service menu.",
    styleLabel: "Bold Editorial",
    businessNoun: "barbershop",
    defaultBrandName: "Crown & Blade",
    thumbnailUrl: templateThumbnailPath("crown-blade"),
    thumbnailWidth: dimsFor("crown-blade").width,
    thumbnailHeight: dimsFor("crown-blade").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "serenity-glow",
    name: "Serenity Glow Studio",
    category: "Beauty & Wellness",
    nicheId: "beauty",
    nicheLabel: "Beauty",
    sectorLabel: "Beauty & Wellness",
    description:
      "Fashion-editorial single-page beauty and wellness studio website with tactile portrait photography, interactive service directory, and treatment menu.",
    styleLabel: "Fashion Editorial",
    businessNoun: "beauty studio",
    defaultBrandName: "Serenity Glow Studio",
    thumbnailUrl: templateThumbnailPath("serenity-glow"),
    thumbnailWidth: dimsFor("serenity-glow").width,
    thumbnailHeight: dimsFor("serenity-glow").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "prostranstvo",
    name: "Prostranstvo",
    category: "Commercial Real Estate",
    nicheId: "real-estate",
    nicheLabel: "Real Estate",
    sectorLabel: "COMMERCIAL REAL ESTATE",
    description:
      "A minimalist commercial real estate advisory site with rounded architectural hero, key metrics, partner strip, property catalogue, five-step process, testimonial card, and enquiry form.",
    styleLabel: "Minimal",
    businessNoun: "agency",
    defaultBrandName: "Prostranstvo",
    thumbnailUrl: templateThumbnailPath("prostranstvo"),
    thumbnailWidth: dimsFor("prostranstvo").width,
    thumbnailHeight: dimsFor("prostranstvo").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "finind",
    name: "Finind",
    category: "Furniture / Home & Living",
    nicheId: "furniture",
    nicheLabel: "Furniture",
    sectorLabel: "FURNITURE & LIVING",
    description:
      "A contemporary furniture studio website in warm cream, charcoal, and crimson with editorial poster typography, interactive catalogue, room hotspots, and material swatch dossier.",
    styleLabel: "Editorial Poster",
    businessNoun: "furniture studio",
    defaultBrandName: "Finind",
    thumbnailUrl: templateThumbnailPath("finind"),
    thumbnailWidth: dimsFor("finind").width,
    thumbnailHeight: dimsFor("finind").height,
    engineVersion: 3,
    available: true,
  },
  {
    id: "stillframe", name: "STILLFRAME", category: "Photography",
    nicheId: "photography", nicheLabel: "Photography", sectorLabel: "PHOTOGRAPHY",
    description: "A cinematic photography portfolio with editorial galleries and native project stories.",
    styleLabel: "Cinematic Editorial", businessNoun: "studio", defaultBrandName: "STILLFRAME",
    thumbnailUrl: templateThumbnailPath("stillframe"), thumbnailWidth: dimsFor("stillframe").width,
    thumbnailHeight: dimsFor("stillframe").height, engineVersion: 3, available: true,
  },
  {
    id: "axioma", name: "AXIOMA", category: "Architecture & Interiors",
    nicheId: "architecture", nicheLabel: "Architecture", sectorLabel: "ARCHITECTURE",
    description: "An architectural studio site with a layered photographic hero, editorial services and filterable project case studies.",
    styleLabel: "Sculptural Editorial", businessNoun: "studio", defaultBrandName: "AXIOMA",
    thumbnailUrl: templateThumbnailPath("axioma"), thumbnailWidth: dimsFor("axioma").width,
    thumbnailHeight: dimsFor("axioma").height, engineVersion: 3, available: true,
  },
  {
    id: "noctis", name: "NOCTIS", category: "Architecture & Urban Design",
    nicheId: "architecture", nicheLabel: "Architecture", sectorLabel: "ARCHITECTURE",
    description: "A cinematic architecture practice with a scroll-scrub film and an editorial project index.",
    previewExperience: "cinematic",
    styleLabel: "Cinematic", businessNoun: "studio", defaultBrandName: "NOCTIS",
    thumbnailUrl: templateThumbnailPath("noctis"), thumbnailWidth: dimsFor("noctis").width,
    thumbnailHeight: dimsFor("noctis").height, engineVersion: 3, available: true, fullViewportPreview: true,
  },
  {
    id: "clearwater", name: "Clearwater Plumbing", category: "Plumbing",
    nicheId: "plumbing", nicheLabel: "Plumbing", sectorLabel: "PLUMBING",
    description: "A residential plumbing template with a blue portrait hero, curved section transitions, service cards and a contact form.",
    styleLabel: "Coastal Service", businessNoun: "plumbing company", defaultBrandName: "Clearwater",
    thumbnailUrl: templateThumbnailPath("clearwater"), thumbnailWidth: dimsFor("clearwater").width,
    thumbnailHeight: dimsFor("clearwater").height, engineVersion: 3, available: true,
  },
  {
    id: "aurel", name: "Aurel Habitat", category: "Real estate",
    nicheId: "real-estate", nicheLabel: "Real Estate", sectorLabel: "RESIDENTIAL REAL ESTATE",
    description: "A sculptural real estate site with a layered villa hero, curated collections and individual property pages.",
    styleLabel: "Sculptural Editorial", businessNoun: "real estate agency", defaultBrandName: "Aurel Habitat",
    thumbnailUrl: templateThumbnailPath("aurel"), thumbnailWidth: dimsFor("aurel").width,
    thumbnailHeight: dimsFor("aurel").height, engineVersion: 3, available: true,
  },
  {
    id: "northline", name: "Northline Homes", category: "Real estate",
    nicheId: "real-estate", nicheLabel: "Real Estate", sectorLabel: "RESIDENTIAL REAL ESTATE",
    description: "An editorial property site with an interactive photo gallery, filterable listings and room tours.",
    previewExperience: "motion",
    styleLabel: "Residential Editorial", businessNoun: "real estate agency", defaultBrandName: "Northline",
    thumbnailUrl: templateThumbnailPath("northline"), thumbnailWidth: dimsFor("northline").width,
    thumbnailHeight: dimsFor("northline").height, engineVersion: 3, available: true,
  },
  {
    id: "dayridge", name: "Dayridge Solar", category: "Solar & Renewable Energy",
    nicheId: "solar", nicheLabel: "Solar", sectorLabel: "SOLAR & STORAGE",
    description: "An editorial solar installer site with home solar, battery storage, business solar and a quote page.",
    styleLabel: "Bright Editorial", businessNoun: "solar company", defaultBrandName: "DAYRIDGE",
    thumbnailUrl: templateThumbnailPath("dayridge"), thumbnailWidth: dimsFor("dayridge").width,
    thumbnailHeight: dimsFor("dayridge").height, engineVersion: 3, available: true,
  },
];
