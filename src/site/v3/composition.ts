// C1.1: curated, allowlisted composition choices for compatible body variants.
// Reuse SectionInstanceV3.options and the normal schema/operations/history/snapshot path.
import type { LayoutOptionDefV3, SectionOptionsV3, VariantDefinitionV3 } from "./types";

export const CURATED_SURFACES = ["original", "architectural-curve", "editorial-inset"] as const;
export const CURATED_MASKS = ["original", "arch", "sculpted-corner", "editorial-frame"] as const;
export const CURATED_LAYERS = ["none", "subtle", "expressive"] as const;
export type CuratedSurface = typeof CURATED_SURFACES[number];
export type CuratedImageMask = Exclude<typeof CURATED_MASKS[number], "original">;
export type CuratedLayer = typeof CURATED_LAYERS[number];

export const CURATED_COMPOSITION_OPTIONS = [
  { key: "surfaceTreatment", label: "Surface treatment", kind: "select", defaultValue: "original",
    choices: [
      { value: "original", label: "Template default" },
      { value: "architectural-curve", label: "Architectural curve" },
      { value: "editorial-inset", label: "Editorial inset" },
    ] },
  { key: "imageMask", label: "Image mask", kind: "select", defaultValue: "original",
    choices: [
      { value: "original", label: "Template default" },
      { value: "arch", label: "Architectural arch" },
      { value: "sculpted-corner", label: "Sculpted corner" },
      { value: "editorial-frame", label: "Editorial frame" },
    ] },
  { key: "layeringIntensity", label: "Editorial layering", kind: "select", defaultValue: "none",
    choices: [
      { value: "none", label: "None (template default)" },
      { value: "subtle", label: "Subtle" },
      { value: "expressive", label: "Expressive" },
    ] },
] as const satisfies readonly LayoutOptionDefV3[];

/** Composition arrangements are schema-owned; only supported values activate the renderer. */
export const NARRATIVE_ARRANGEMENT_OPTION = {
  key: "editorialLayout", label: "Editorial arrangement", kind: "select", defaultValue: "original",
  choices: [
    { value: "original", label: "Template default" },
    { value: "image-led", label: "Oversized photograph" },
    { value: "copy-led", label: "Editorial text focus" },
    { value: "photo-spread", label: "Wide photographic spread" },
  ],
} as const satisfies LayoutOptionDefV3;

export const MOSAIC_ARRANGEMENT_OPTION = {
  key: "editorialLayout", label: "Gallery arrangement", kind: "select", defaultValue: "original",
  choices: [
    { value: "original", label: "Template default" },
    { value: "staggered-grid", label: "Staggered editorial grid" },
    { value: "feature-grid", label: "Lead photograph and supporting plates" },
  ],
} as const satisfies LayoutOptionDefV3;

export const JOURNAL_ARRANGEMENT_OPTION = {
  key: "editorialLayout", label: "Editorial arrangement", kind: "select", defaultValue: "original",
  choices: NARRATIVE_ARRANGEMENT_OPTION.choices.filter(choice => choice.value !== "photo-spread"),
} as const satisfies LayoutOptionDefV3;

export function supportsCuratedComposition(variant: VariantDefinitionV3 | undefined): boolean {
  return Boolean(variant && CURATED_COMPOSITION_OPTIONS.every(def =>
    variant.options?.some(option => option.key === def.key && option.kind === "select"),
  ));
}

function allowed<T extends string>(values: readonly T[], raw: unknown, fallback: T): T {
  return typeof raw === "string" && values.includes(raw as T) ? raw as T : fallback;
}

export function resolveCuratedComposition(options: SectionOptionsV3 | undefined, variant: VariantDefinitionV3 | undefined) {
  const supported = supportsCuratedComposition(variant);
  const surface = allowed(CURATED_SURFACES, supported ? options?.surfaceTreatment : undefined, "original");
  const mask = allowed(CURATED_MASKS, supported ? options?.imageMask : undefined, "original");
  const layering = allowed(CURATED_LAYERS, supported ? options?.layeringIntensity : undefined, "none");
  const arrangement = variant?.options?.find(option => option.key === "editorialLayout" && option.kind === "select");
  const layout = supported && arrangement?.kind === "select" && typeof options?.editorialLayout === "string" && arrangement.choices.some(choice => choice.value === options.editorialLayout) ? options.editorialLayout : "original";
  const active = surface !== "original" || mask !== "original" || layering !== "none" || layout !== "original";
  // Original options are deliberately retained: resetting these three selectors restores
  // the authored classic composition, including legacy sculptedSurface / waveEdges.
  return {
    active, surface, mask: mask === "original" ? undefined : mask, layering, layout,
    attrs: active ? {
      "data-v3-composition": "",
      "data-v3-composition-surface": surface,
      "data-v3-composition-layering": layering,
      "data-v3-composition-mask": mask === "original" ? undefined : mask,
      "data-v3-composition-layout": layout === "original" ? undefined : layout,
    } : {},
  };
}
