// Curated opt-in treatments. All inputs are schema-owned options; no arbitrary CSS.
import { contrastRatio, isHexColour } from "../brandtheme";
import { mix, nudge } from "../themeCatalogue/derive";
import { resolveCuratedComposition } from "./composition";
import { resolveV3DesignVars, resolveV3SectionVars } from "./theme";
import type { ButtonSlotSpec, DesignConfigV3, LayoutOptionDefV3, SectionInstanceV3, VariantDefinitionV3 } from "./types";

export const SURFACE_FINISH_OPTIONS = [
  { key: "surfaceFinish", label: "Surface finish", kind: "select", defaultValue: "original", choices: [
    { value: "original", label: "Template default" },
    { value: "mineral-wash", label: "Mineral wash" },
    { value: "editorial-gradient", label: "Editorial gradient" },
    { value: "accent-paper", label: "Soft accent paper" },
  ] },
  { key: "sectionDensity", label: "Section density", kind: "select", defaultValue: "original", choices: [
    { value: "original", label: "Template spacing" },
    { value: "compact", label: "Compact (default spacing)" },
  ] },
] as const satisfies readonly LayoutOptionDefV3[];

export const PHOTO_SCRIM_OPTION = {
  key: "photoScrim", label: "Photo overlay", kind: "select", defaultValue: "original",
  choices: [
    { value: "original", label: "Template default" },
    { value: "palette", label: "Palette tint" },
    { value: "even", label: "Even contrast" },
  ],
} as const satisfies LayoutOptionDefV3;

function choice(section: SectionInstanceV3, variant: VariantDefinitionV3 | undefined, key: string): string {
  const def = variant?.options?.find(opt => opt.key === key);
  const value = section.options?.[key];
  return def?.kind === "select" && typeof value === "string" && def.choices.some(c => c.value === value) ? value : "original";
}

const bestInk = (backgrounds: string[]) => ["#000000", "#FFFFFF"].sort((a,b) =>
  Math.min(...backgrounds.map(bg => contrastRatio(b,bg))) - Math.min(...backgrounds.map(bg => contrastRatio(a,bg))))[0];

function readable(color: string, backgrounds: string[], minimum = 4.55) {
  const passes = (c: string) => backgrounds.every(bg => contrastRatio(c,bg) >= minimum);
  const adjusted = nudge(color, passes);
  return passes(adjusted) ? adjusted : bestInk(backgrounds);
}

export function resolveThemeFinish(design: DesignConfigV3, section: SectionInstanceV3, variant: VariantDefinitionV3 | undefined) {
  const finish = choice(section, variant, "surfaceFinish");
  const compact = choice(section, variant, "sectionDensity") === "compact";
  const vars: Record<string,string> = {};
  if (compact && (!section.style?.spacing || section.style.spacing === "default")) vars["--v3-section-py"] = "clamp(2.5rem, 4.5vw, 4rem)";
  if (finish === "original") return { finish: undefined, compact: Boolean(vars["--v3-section-py"]), vars, backgrounds: [] as string[] };
  const colors = { ...resolveV3DesignVars(design).vars, ...resolveV3SectionVars(design,section.style) };
  const composition = resolveCuratedComposition(section.options,variant);
  const ground = colors[composition.surface === "original" ? "--v3-bg" : "--v3-surface-muted"];
  const surface = colors["--v3-surface"];
  const ink = colors["--v3-text"];
  const accent = colors["--v3-accent"];
  // Keep the gradient endpoints on the same tonal side of the palette; no new saturated fills.
  const end = finish === "mineral-wash" ? mix(ground, surface, .85)
    : finish === "editorial-gradient" ? mix(ground, ink, .075) : mix(ground, accent, .12);
  const mid = mix(ground,end,.5);
  const backgrounds = [ground,mid,end,surface,colors["--v3-surface-muted"]];
  const gradient = finish === "mineral-wash"
    ? `radial-gradient(ellipse at 78% 12%, ${end}, ${ground} 72%)`
    : finish === "editorial-gradient"
    ? `linear-gradient(145deg, ${ground} 6%, ${end} 96%)`
    : `radial-gradient(ellipse at 16% 90%, ${end}, ${ground} 75%)`;
  vars["--v3-finish-gradient"] = gradient;
  vars["--v3-text"] = readable(ink,backgrounds);
  vars["--v3-text-muted"] = readable(colors["--v3-text-muted"],backgrounds);
  vars["--v3-accent"] = readable(accent,backgrounds);
  vars["--v3-on-accent"] = bestInk([vars["--v3-accent"]]);
  vars["--v3-on-primary"] = bestInk([colors["--v3-primary"]]);
  vars["--color-text-primary"] = vars["--v3-text"];
  vars["--color-text-muted"] = vars["--v3-text-muted"];
  return { finish, compact: Boolean(vars["--v3-section-py"]), vars, backgrounds };
}

// Only explicitly opted-in photographic compositions get a new scrim. The strongest
// possible underlying white photo still leaves sufficient contrast for the white copy.
export function resolvePhotoScrim(design: DesignConfigV3, section: SectionInstanceV3, variant: VariantDefinitionV3) {
  const mode = choice(section,variant,"photoScrim");
  if (mode === "original") return undefined;
  const colors = { ...resolveV3DesignVars(design).vars, ...resolveV3SectionVars(design, section.style) };
  const tint = mix("#000000",colors["--v3-primary"],.10);
  return mode === "even" ? "rgba(0,0,0,.72)" : `linear-gradient(145deg, ${tint}ed, ${tint}b8)`;
}

/** Adjust custom non-solid actions only for opt-in treated surfaces. Stored config stays intact. */
export function finishActionConfig(section: SectionInstanceV3, variant: VariantDefinitionV3, design: DesignConfigV3, slot: ButtonSlotSpec) {
  const config = section.buttons?.[slot.id];
  if (!config || config.color !== "custom" || !isHexColour(config.customColor) || (config.style ?? slot.defaults.style) === "solid") return config;
  const { backgrounds: ground } = resolveThemeFinish(design,section,variant);
  const backgrounds = slot.onInverse ? (resolvePhotoScrim(design,section,variant) ? ["#000000","#5A5A5A"] : []) : ground;
  if (!backgrounds.length) return config;
  const style = config.style ?? slot.defaults.style;
  const passes = (c: string) => backgrounds.every(bg => contrastRatio(style === "outline" ? mix(bg,c,.8) : c,style === "soft" ? mix(bg,c,36/255) : bg) >= 4.55);
  const adjusted = nudge(config.customColor,passes);
  return passes(adjusted) ? { ...config, customColor: adjusted } : { ...config, color: "neutral" as const, customColor: undefined };
}

export const THEME_FINISH_CSS = `
[data-v3-theme-finish][data-v3-theme-finish] > [data-v3-section-id] { background-image: var(--v3-finish-gradient); }
[data-v3-compact] > [data-v3-section-id] { padding-block:var(--v3-section-py); }
[data-v3-section-id]:has([data-v3-photo-scrim]) [data-button-slot]:focus-visible { outline-color: white; }
[data-v3-theme-finish] > [data-v3-section-id] :is(h2,h3,p,figcaption) { overflow-wrap:anywhere; }
[data-v3-theme-finish] > [data-v3-section-id] [data-button-slot] { min-height:44px; max-width:100%; white-space:normal; overflow-wrap:anywhere; }
`;
