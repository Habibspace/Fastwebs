// On-demand template blueprint loader.
// Keeps heavyweight V3 template blueprints (copy, section fixtures, pitch bindings, asset refs)
// out of the initial/landing bundle and loads each template's chunk only when requested.

import {
  getV3BlueprintEntry,
  registerV3Blueprint,
  type V3BlueprintRegistration,
} from "../site/v3/blueprintRegistry";
import type { TemplateBlueprintV3 } from "../site/v3/types";
import { PUBLIC_TEMPLATE_CATALOG } from "./catalogMeta";

type BlueprintLoader = () => Promise<TemplateBlueprintV3>;

const loaders: Readonly<Record<string, BlueprintLoader>> = {
  intereo: () => import("../site/v3/intereoBlueprint").then(m => m.INTEREO_BLUEPRINT),
  lume: () => import("../site/v3/lumeBlueprint").then(m => m.LUME_BLUEPRINT),
  vyra: () => import("../site/v3/vyraBlueprint").then(m => m.VYRA_BLUEPRINT),
  solenne: () => import("../site/v3/solenneBlueprint").then(m => m.SOLENNE_BLUEPRINT),
  "noire-hotel": () => import("../site/v3/noireHotelBlueprint").then(m => m.NOIRE_HOTEL_BLUEPRINT),
  smithdental: () =>
    import("./smithdental/v3Blueprint").then((m) => m.SMITH_DENTAL_BLUEPRINT),

  restaurant: () =>
    import("./restaurant/v3Blueprint").then((m) => m.MARIGOLD_OAK_BLUEPRINT),

  legal: () =>
    import("./legal/v3Blueprint").then((m) => m.HALE_MERCER_BLUEPRINT),

  forma: () =>
    import("./forma/v3Blueprint").then((m) => m.FORMA_BLUEPRINT),

  "maison-architecture": () =>
    import("../site/v3/maisonBlueprint").then((m) => m.MAISON_BLUEPRINT),

  "crown-blade": () =>
    import("../site/v3/crownBladeBlueprint").then((m) => m.CROWN_BLADE_BLUEPRINT),

  "serenity-glow": () =>
    import("../site/v3/serenityGlowBlueprint").then((m) => m.SERENITY_GLOW_BLUEPRINT),

  prostranstvo: () =>
    import("../site/v3/prostranstvoBlueprint").then((m) => m.PROSTRANSTVO_BLUEPRINT),

  axioma: () =>
    import("../site/v3/axiomaBlueprint").then((m) => m.AXIOMA_BLUEPRINT),

  stillframe: () =>
    import("../site/v3/stillframeBlueprint").then((m) => m.STILLFRAME_BLUEPRINT),

  clearwater: () => import("../site/v3/clearwaterBlueprint").then((m) => m.CLEARWATER_BLUEPRINT),

  aurel: () => import("../site/v3/aurelBlueprint").then((m) => m.AUREL_BLUEPRINT),

  northline: () => import("../site/v3/northlineBlueprint").then((m) => m.NORTHLINE_BLUEPRINT),

  dayridge: () => import("../site/v3/dayridgeBlueprint").then((m) => m.DAYRIDGE_BLUEPRINT),

  noctis: () => import("../site/v3/noctisBlueprint").then((m) => m.NOCTIS_BLUEPRINT),

  finind: () =>
    import("../site/v3/finindBlueprint").then((m) => m.FININD_BLUEPRINT),
};

const pending = new Map<string, Promise<V3BlueprintRegistration | null>>();

function resolveCatalogMeta(id: string) {
  const target = id.trim().toLowerCase();
  if (!target) return undefined;
  return PUBLIC_TEMPLATE_CATALOG.find((entry) => entry.id.toLowerCase() === target);
}

/**
 * Load, validate, and register a public V3 template blueprint on demand.
 * - Resolves `null` for unknown or unavailable template IDs without throwing.
 * - Deduplicates concurrent loads for the same canonical template ID.
 * - Clears in-flight deduplication on failure so subsequent retries can succeed.
 */
export function loadTemplateBlueprint(id: string): Promise<V3BlueprintRegistration | null> {
  const trimmed = id.trim();
  if (!trimmed) return Promise.resolve(null);

  const existing = getV3BlueprintEntry(trimmed);
  if (existing) {
    return Promise.resolve(existing.valid && existing.available ? existing : null);
  }

  const meta = resolveCatalogMeta(trimmed);
  if (!meta || !meta.available) {
    return Promise.resolve(null);
  }

  const canonicalId = meta.id;
  const loader = loaders[canonicalId];
  if (!loader) {
    return Promise.resolve(null);
  }

  const inFlight = pending.get(canonicalId);
  if (inFlight) {
    return inFlight;
  }

  const task = loader()
    .then((blueprint) => {
      if (!blueprint || blueprint.id !== canonicalId) {
        throw new Error(
          `Loaded blueprint id "${String(blueprint?.id ?? "")}" does not match expected template "${canonicalId}".`,
        );
      }
      const entry = registerV3Blueprint(blueprint, {
        available: meta.available,
        thumbnailUrl: meta.thumbnailUrl,
        sectorLabel: meta.sectorLabel,
        styleLabel: meta.styleLabel,
        businessNoun: meta.businessNoun,
      });
      return entry.valid && entry.available ? entry : null;
    })
    .finally(() => {
      pending.delete(canonicalId);
    });

  pending.set(canonicalId, task);
  return task;
}
