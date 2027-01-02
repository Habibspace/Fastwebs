import { INTEREO_BLUEPRINT } from "../site/v3/intereoBlueprint";
import { LUME_BLUEPRINT } from "../site/v3/lumeBlueprint";
import { VYRA_BLUEPRINT } from "../site/v3/vyraBlueprint";
import { SOLENNE_BLUEPRINT } from "../site/v3/solenneBlueprint";
import { NOIRE_HOTEL_BLUEPRINT } from "../site/v3/noireHotelBlueprint";
import { AUREL_BLUEPRINT } from "../site/v3/aurelBlueprint";
import { CLEARWATER_BLUEPRINT } from "../site/v3/clearwaterBlueprint";
import { NORTHLINE_BLUEPRINT } from "../site/v3/northlineBlueprint";
import { DAYRIDGE_BLUEPRINT } from "../site/v3/dayridgeBlueprint";
import { NOCTIS_BLUEPRINT } from "../site/v3/noctisBlueprint";
import { AXIOMA_BLUEPRINT } from "../site/v3/axiomaBlueprint";
import { STILLFRAME_BLUEPRINT } from "../site/v3/stillframeBlueprint";
// Registers every public V3 template blueprint with the unified platform registry.
// Retained explicitly as an eager-registration entry for tests and dev tooling.

import { registerV3Blueprint } from "../site/v3";
import { CROWN_BLADE_BLUEPRINT } from "../site/v3/crownBladeBlueprint";
import { MAISON_BLUEPRINT } from "../site/v3/maisonBlueprint";
import { SERENITY_GLOW_BLUEPRINT } from "../site/v3/serenityGlowBlueprint";
import { PROSTRANSTVO_BLUEPRINT } from "../site/v3/prostranstvoBlueprint";
import { FININD_BLUEPRINT } from "../site/v3/finindBlueprint";
import { SMITH_DENTAL_BLUEPRINT } from "./smithdental/v3Blueprint";
import { MARIGOLD_OAK_BLUEPRINT } from "./restaurant/v3Blueprint";
import { HALE_MERCER_BLUEPRINT } from "./legal/v3Blueprint";
import { FORMA_BLUEPRINT } from "./forma/v3Blueprint";
import { templateThumbnailPath } from "./catalogMeta";

registerV3Blueprint(INTEREO_BLUEPRINT, { available: true, thumbnailUrl: templateThumbnailPath("intereo"), sectorLabel: "Interiors", styleLabel: "Architectural Editorial", businessNoun: "interior design studio" });

registerV3Blueprint(LUME_BLUEPRINT, { available: true, thumbnailUrl: templateThumbnailPath("lume"), sectorLabel: "Lighting", styleLabel: "Luxury Product Editorial", businessNoun: "lighting atelier" });

registerV3Blueprint(VYRA_BLUEPRINT, { available: true, thumbnailUrl: templateThumbnailPath("vyra"), sectorLabel: "Fitness", styleLabel: "Athletic Editorial", businessNoun: "fitness studio" });

registerV3Blueprint(SOLENNE_BLUEPRINT, { available: true, thumbnailUrl: templateThumbnailPath("solenne"), sectorLabel: "Hospitality", styleLabel: "Mediterranean Editorial", businessNoun: "retreat" });

registerV3Blueprint(NOIRE_HOTEL_BLUEPRINT, { available: true, thumbnailUrl: templateThumbnailPath("noire-hotel"), sectorLabel: "HOSPITALITY", styleLabel: "Cinematic Luxury", businessNoun: "hotel" });

registerV3Blueprint(SMITH_DENTAL_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("smithdental"),
  sectorLabel: "DENTAL",
  styleLabel: "Editorial",
  businessNoun: "practice",
});

registerV3Blueprint(MARIGOLD_OAK_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("restaurant"),
  sectorLabel: "RESTAURANT",
  styleLabel: "Warm",
  businessNoun: "restaurant",
});

registerV3Blueprint(HALE_MERCER_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("legal"),
  sectorLabel: "LEGAL",
  styleLabel: "Editorial",
  businessNoun: "firm",
});

registerV3Blueprint(FORMA_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("forma"),
  sectorLabel: "ARCHITECTURE",
  styleLabel: "Gallery",
  businessNoun: "studio",
});

registerV3Blueprint(MAISON_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("maison-architecture"),
  styleLabel: "Editorial",
  businessNoun: "studio",
});

registerV3Blueprint(CROWN_BLADE_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("crown-blade"),
  styleLabel: "Bold Editorial",
  sectorLabel: "Barbershop",
  businessNoun: "barbershop",
});

registerV3Blueprint(SERENITY_GLOW_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("serenity-glow"),
  styleLabel: "Fashion Editorial",
  sectorLabel: "Beauty & Wellness",
  businessNoun: "beauty studio",
});

registerV3Blueprint(PROSTRANSTVO_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("prostranstvo"),
  styleLabel: "Minimal",
  sectorLabel: "COMMERCIAL REAL ESTATE",
  businessNoun: "agency",
});

registerV3Blueprint(FININD_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("finind"),
  styleLabel: "Editorial Poster",
  sectorLabel: "FURNITURE & LIVING",
  businessNoun: "furniture studio",
});

registerV3Blueprint(STILLFRAME_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("stillframe"),
  styleLabel: "Cinematic Editorial",
  sectorLabel: "PHOTOGRAPHY",
  businessNoun: "studio",
});

registerV3Blueprint(AXIOMA_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("axioma"),
  styleLabel: "Sculptural Editorial",
  sectorLabel: "ARCHITECTURE",
  businessNoun: "studio",
});

registerV3Blueprint(NOCTIS_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("noctis"),
  styleLabel: "Cinematic",
  sectorLabel: "ARCHITECTURE",
  businessNoun: "studio",
});

registerV3Blueprint(DAYRIDGE_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("dayridge"),
  sectorLabel: "SOLAR & STORAGE",
  styleLabel: "Bright Editorial",
  businessNoun: "solar company",
});

registerV3Blueprint(NORTHLINE_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("northline"),
  sectorLabel: "RESIDENTIAL REAL ESTATE",
  styleLabel: "Residential Editorial",
  businessNoun: "real estate agency",
});

registerV3Blueprint(CLEARWATER_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("clearwater"),
  sectorLabel: "PLUMBING",
  styleLabel: "Coastal Service",
  businessNoun: "plumbing company",
});

registerV3Blueprint(AUREL_BLUEPRINT, {
  available: true,
  thumbnailUrl: templateThumbnailPath("aurel"),
  sectorLabel: "RESIDENTIAL REAL ESTATE",
  styleLabel: "Sculptural Editorial",
  businessNoun: "real estate agency",
});

export {
  AUREL_BLUEPRINT,
  CLEARWATER_BLUEPRINT,
  NORTHLINE_BLUEPRINT,
  DAYRIDGE_BLUEPRINT,
  NOCTIS_BLUEPRINT,
  AXIOMA_BLUEPRINT,
  STILLFRAME_BLUEPRINT,
  SMITH_DENTAL_BLUEPRINT,
  MARIGOLD_OAK_BLUEPRINT,
  HALE_MERCER_BLUEPRINT,
  FORMA_BLUEPRINT,
  MAISON_BLUEPRINT,
  CROWN_BLADE_BLUEPRINT,
  SERENITY_GLOW_BLUEPRINT,
  PROSTRANSTVO_BLUEPRINT,
  FININD_BLUEPRINT,
  SOLENNE_BLUEPRINT,
  NOIRE_HOTEL_BLUEPRINT,
  VYRA_BLUEPRINT,
  LUME_BLUEPRINT,
};
