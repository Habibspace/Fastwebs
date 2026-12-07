// Central discovery and validation registry for v3 Template Blueprints.
// Templates register once with metadata (availability, thumbnailUrl, styleLabel, etc.).
// Internal demos (such as alder-atelier) and Studio fixtures stay unregistered unless explicitly added,
// and invalid or unavailable blueprints are automatically excluded from public platform discovery.

import { materializeBlueprint } from "./blueprint";
import type { V3ComponentRegistry } from "./registry";
import { defaultV3Registry } from "./starterSchemas";
import { V3_ID_PATTERN, type TemplateBlueprintV3 } from "./types";

export interface V3BlueprintRegistrationOptions {
  /** Set to false to keep a blueprint registered internally without listing it in public templates. Defaults to true. */
  available?: boolean;
  /** Optional static preview image shown on template cards to keep catalogue views lightweight. */
  thumbnailUrl?: string;
  /** Optional style distinction shown when an industry has multiple templates (e.g., "Editorial"). */
  styleLabel?: string;
  /** Optional short sector label; defaults to blueprint.industryCategory. */
  sectorLabel?: string;
  /** Optional business noun used in client messaging (e.g., "studio"). */
  businessNoun?: string;
  /** Optional schema registry override used for structural validation. */
  registry?: V3ComponentRegistry;
}

export interface V3BlueprintRegistration {
  id: string;
  blueprint: TemplateBlueprintV3;
  available: boolean;
  valid: boolean;
  validationError?: string;
  thumbnailUrl?: string;
  styleLabel?: string;
  sectorLabel: string;
  businessNoun?: string;
}

const blueprintRegistry = new Map<string, V3BlueprintRegistration>();

function validateBlueprintRegistration(
  blueprint: TemplateBlueprintV3,
  registry: V3ComponentRegistry,
): { valid: true } | { valid: false; reason: string } {
  if (!blueprint || typeof blueprint !== "object") {
    return { valid: false, reason: "Blueprint must be an object." };
  }
  if (typeof blueprint.id !== "string" || !V3_ID_PATTERN.test(blueprint.id)) {
    return { valid: false, reason: "Blueprint id is missing or invalid." };
  }
  if (typeof blueprint.name !== "string" || !blueprint.name.trim()) {
    return { valid: false, reason: `Blueprint "${blueprint.id}" is missing a name.` };
  }
  if (typeof blueprint.description !== "string" || !blueprint.description.trim()) {
    return { valid: false, reason: `Blueprint "${blueprint.id}" is missing a description.` };
  }
  if (typeof blueprint.industryCategory !== "string" || !blueprint.industryCategory.trim()) {
    return { valid: false, reason: `Blueprint "${blueprint.id}" is missing an industryCategory.` };
  }
  try {
    materializeBlueprint(blueprint, {
      websiteId: "site_v3_registry_probe",
      createdAt: "2026-01-01T00:00:00.000Z",
      registry,
    });
    return { valid: true };
  } catch (err) {
    return {
      valid: false,
      reason: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Register a v3 template blueprint with validation.
 * Invalid blueprints are marked `valid: false, available: false` and excluded from public discovery
 * without crashing application startup.
 */
export function registerV3Blueprint(
  blueprint: TemplateBlueprintV3,
  options: V3BlueprintRegistrationOptions = {},
): V3BlueprintRegistration {
  const registry = options.registry ?? defaultV3Registry;
  const check = validateBlueprintRegistration(blueprint, registry);
  const valid = check.valid;
  const available = valid && options.available !== false;
  const entry: V3BlueprintRegistration = {
    id: typeof blueprint?.id === "string" ? blueprint.id : "",
    blueprint,
    available,
    valid,
    ...(check.valid ? {} : { validationError: check.reason }),
    ...(options.thumbnailUrl ? { thumbnailUrl: options.thumbnailUrl } : {}),
    ...(options.styleLabel ? { styleLabel: options.styleLabel } : {}),
    sectorLabel:
      options.sectorLabel?.trim() ||
      (typeof blueprint?.industryCategory === "string" && blueprint.industryCategory.trim()
        ? blueprint.industryCategory.trim()
        : "Website"),
    ...(options.businessNoun ? { businessNoun: options.businessNoun } : {}),
  };
  if (entry.id) {
    blueprintRegistry.set(entry.id, entry);
  }
  return entry;
}

export function unregisterV3Blueprint(id: string): boolean {
  if (!id) return false;
  if (blueprintRegistry.delete(id)) return true;
  const lower = id.toLowerCase();
  for (const key of blueprintRegistry.keys()) {
    if (key.toLowerCase() === lower) {
      return blueprintRegistry.delete(key);
    }
  }
  return false;
}

export function getV3BlueprintEntry(id: string): V3BlueprintRegistration | undefined {
  if (!id) return undefined;
  const exact = blueprintRegistry.get(id);
  if (exact) return exact;
  const lower = id.toLowerCase();
  for (const [key, entry] of blueprintRegistry.entries()) {
    if (key.toLowerCase() === lower) return entry;
  }
  return undefined;
}

export function getV3Blueprint(id: string): TemplateBlueprintV3 | undefined {
  const entry = getV3BlueprintEntry(id);
  return entry?.valid ? entry.blueprint : undefined;
}

export function isAvailableV3Blueprint(id: string): boolean {
  const entry = getV3BlueprintEntry(id);
  return Boolean(entry?.valid && entry.available);
}

export function listV3Blueprints(
  options: { onlyAvailable?: boolean } = {},
): V3BlueprintRegistration[] {
  const entries = [...blueprintRegistry.values()];
  if (options.onlyAvailable) {
    return entries.filter((entry) => entry.valid && entry.available);
  }
  return entries;
}

export function listAvailableV3Blueprints(): V3BlueprintRegistration[] {
  return listV3Blueprints({ onlyAvailable: true });
}
