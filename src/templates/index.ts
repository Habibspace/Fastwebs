// Registers every public V3 template blueprint with the unified platform registry.
// Import this module before rendering or loading any website (the app does this in main.tsx; tests import it too).

import {
  CROWN_BLADE_BLUEPRINT,
  MAISON_BLUEPRINT,
  SERENITY_GLOW_BLUEPRINT,
  registerV3Blueprint,
} from "../site/v3";
import { SMITH_DENTAL_BLUEPRINT } from "./smithdental/v3Blueprint";
import { MARIGOLD_OAK_BLUEPRINT } from "./restaurant/v3Blueprint";
import { HALE_MERCER_BLUEPRINT } from "./legal/v3Blueprint";
import { FORMA_IMAGES } from "./forma/assets";
import { FORMA_BLUEPRINT } from "./forma/v3Blueprint";

registerV3Blueprint(SMITH_DENTAL_BLUEPRINT, {
  available: true,
  thumbnailUrl:
    "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1200&q=80",
  sectorLabel: "DENTAL",
  styleLabel: "Editorial",
  businessNoun: "practice",
});

registerV3Blueprint(MARIGOLD_OAK_BLUEPRINT, {
  available: true,
  thumbnailUrl:
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1800&q=80",
  sectorLabel: "RESTAURANT",
  styleLabel: "Warm",
  businessNoun: "restaurant",
});

registerV3Blueprint(HALE_MERCER_BLUEPRINT, {
  available: true,
  thumbnailUrl:
    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80",
  sectorLabel: "LEGAL",
  styleLabel: "Editorial",
  businessNoun: "firm",
});

registerV3Blueprint(FORMA_BLUEPRINT, {
  available: true,
  thumbnailUrl: FORMA_IMAGES.house,
  sectorLabel: "ARCHITECTURE",
  styleLabel: "Gallery",
  businessNoun: "studio",
});

registerV3Blueprint(MAISON_BLUEPRINT, {
  available: true,
  thumbnailUrl: "/v3-assets/maison/maison-hero-salon.jpg",
  styleLabel: "Editorial",
  businessNoun: "studio",
});

registerV3Blueprint(CROWN_BLADE_BLUEPRINT, {
  available: true,
  thumbnailUrl: "/v3-assets/crown-blade/hero.jpg",
  styleLabel: "Bold Editorial",
  sectorLabel: "Barbershop",
  businessNoun: "barbershop",
});

registerV3Blueprint(SERENITY_GLOW_BLUEPRINT, {
  available: true,
  thumbnailUrl: "/v3-assets/serenity-glow/hero-beauty.jpg",
  styleLabel: "Fashion Editorial",
  sectorLabel: "Beauty & Wellness",
  businessNoun: "beauty studio",
});

export {
  SMITH_DENTAL_BLUEPRINT,
  MARIGOLD_OAK_BLUEPRINT,
  HALE_MERCER_BLUEPRINT,
  FORMA_BLUEPRINT,
  MAISON_BLUEPRINT,
  CROWN_BLADE_BLUEPRINT,
  SERENITY_GLOW_BLUEPRINT,
};
