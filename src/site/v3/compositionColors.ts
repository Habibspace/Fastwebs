import { contrastRatio, isHexColour } from "../brandtheme";
import { mix, nudge } from "../themeCatalogue/derive";
import { resolveCuratedComposition } from "./composition";
import { resolveV3DesignVars, resolveV3SectionVars } from "./theme";
import type { ButtonSlotSpec, DesignConfigV3, SectionInstanceV3, VariantDefinitionV3 } from "./types";

/** Readable non-solid custom actions against the actual curated panel/surface.
 * This is a render-only adjustment. The stored color, slot and destination are never changed;
 * leaving the curated composition or changing the theme recomputes the visual treatment.
 */
export function compositionActionSection(
  section: SectionInstanceV3, variant: VariantDefinitionV3,
  design: DesignConfigV3, slot: ButtonSlotSpec,
): SectionInstanceV3 {
  const composition = resolveCuratedComposition(section.options, variant);
  const cfg = section.buttons?.[slot.id];
  const style = cfg?.style ?? slot.defaults.style;
  if (!composition.active || style === "solid" || !cfg) return section;
  const vars = { ...resolveV3DesignVars(design).vars, ...resolveV3SectionVars(design, section.style) };
  const background = vars[composition.layering !== "none" ? "--v3-surface" :
    composition.surface !== "original" ? "--v3-surface-muted" : "--v3-bg"];
  const desired = cfg.color === "custom" ? cfg.customColor :
    cfg.color === "accent" && style === "outline" ? vars["--v3-accent"] : undefined;
  if (!isHexColour(background) || !isHexColour(desired)) return section;
  const normalPass = (color: string) =>
    contrastRatio(color, style === "soft" ? mix(background, color, 36 / 255) : background) >= 4.5;
  // A valid theme accent keeps its existing filled-hover state. Custom outline
  // actions use opacity-80 on hover; account for compositing against this surface
  // with a small rounding margin, rather than removing their interaction feedback.
  if (cfg.color === "accent" && normalPass(desired)) return section;
  const passes = (color: string) => normalPass(color) &&
    (style !== "outline" || contrastRatio(mix(background, color, .8), background) >= 4.6);
  if (passes(desired)) return section;
  const adjusted = nudge(desired, passes);
  const next = passes(adjusted)
    ? { ...cfg, color: "custom" as const, customColor: adjusted }
    : { ...cfg, color: "neutral" as const, customColor: undefined };
  return { ...section, buttons: { ...section.buttons, [slot.id]: next } };
}
