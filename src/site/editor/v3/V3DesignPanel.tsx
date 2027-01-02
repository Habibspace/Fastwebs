import { INDUSTRY_PALETTES } from "../../v3/industryPalettes";
// Website-wide Theme & Design controls (color scheme, palettes, global presets, and typography pairings)
// for WebsiteDocumentV3. Styled to match the standard Theme drawer motive while editing doc.design across every
// page of the website using validated v3 operations and shared undo/redo history.

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { SiteHeadingFont, SiteTheme } from "../../sharedTypes";
import { onColour, resolveTokens } from "../../brandtheme";
import { findThemePreset, GLOBAL_THEME_PRESETS, THEME_CATEGORIES } from "../../themeCatalogue";
import {
  V3_FONT_PAIRINGS,
  V3_FONT_CATALOGUE,
  canUseV3Font,
  reconcileV3Typography,
  v3FontWeights,
  resolveV3FontIdsHref,
  type TypographyOverridesV3,
  type V3TypographyRole,
  V3_PALETTES,
  findV3FontFamily,
  findV3Palette,
  resolveV3ActiveFonts,
  resolveV3PrimaryButtonRole,
  setWebsiteMotion,
  updateDesign,
  type PrimaryButtonRoleV3,
  type V3FontPairing,
  type WebsiteDocumentV3,
} from "../../v3";
import type { V3Commit } from "./useV3Document";

export type V3DesignTab = "theme" | "typography";

export interface V3DesignPanelProps {
  doc: WebsiteDocumentV3;
  initialDesign?: WebsiteDocumentV3["design"];
  commit: V3Commit;
  tab?: V3DesignTab;
  activePageId?: string;
  showWebsiteMotion?: boolean;
  showAdvancedTypography?: boolean;
}

interface CardTokens {
  bg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  primary: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
}

const sectionTitle = "text-caption font-caption font-medium uppercase tracking-wide text-text-muted";
// Each visible specimen requests only its own font families. Never load the complete catalogue.
function loadSpecimenFont(id: string) {
  const href = findV3FontFamily(id)?.localStylesheet ?? resolveV3FontIdsHref([id]);
  if (!href || document.head.querySelector('link[data-v3-font-preview="' + id + '"]')) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.v3FontPreview = id;
  document.head.appendChild(link);
}


interface SpecimenSurfaceColors {
  bg: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
}

function FontPairingCard({
  pairing,
  displayFamily,
  bodyFamily,
  colors,
  selected,
  onPick,
}: {
  pairing: V3FontPairing;
  displayFamily: string;
  bodyFamily: string;
  colors: SpecimenSurfaceColors;
  selected: boolean;
  onPick: () => void;
}) {
  const specimenRef = useRef<HTMLButtonElement>(null);
  const loadSpecimen = useCallback(() => {
    loadSpecimenFont(pairing.displayFontId);
    loadSpecimenFont(pairing.bodyFontId);
  }, [pairing.displayFontId, pairing.bodyFontId]);
  useEffect(() => {
    const node = specimenRef.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { loadSpecimen(); observer.disconnect(); }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadSpecimen]);
  return (
    <button
      ref={specimenRef}
      onFocus={loadSpecimen}
      onPointerEnter={loadSpecimen}
      type="button"
      aria-label={`${pairing.label} — ${displayFamily} and ${bodyFamily}`}
      aria-pressed={selected}
      title={`${pairing.label} (${displayFamily} + ${bodyFamily})`}
      onClick={onPick}
      className={`flex w-full flex-none cursor-pointer flex-col gap-1.5 rounded-xl p-2 text-left transition-shadow ${
        selected ? "outline outline-2 outline-offset-2 outline-focus-ring" : "hover:shadow-sm"
      }`}
      style={{ backgroundColor: colors.surface }}
    >
      <span
        className="flex w-full items-center gap-3.5 rounded-lg border border-solid px-3.5 py-2.5"
        style={{ backgroundColor: colors.bg, borderColor: colors.border }}
      >
        <span
          className="w-10 flex-none text-center text-[28px] leading-none"
          style={{ color: colors.text, fontFamily: pairing.display }}
          aria-hidden="true"
        >
          Aa
        </span>
        <span
          className="h-8 w-px flex-none"
          style={{ backgroundColor: colors.border }}
          aria-hidden="true"
        />
        <span className="min-w-0 grow" aria-hidden="true">
          <span
            className="block truncate text-[16px] leading-snug tracking-[-0.01em]"
            style={{ color: colors.text, fontFamily: pairing.display }}
          >
            {pairing.label}
          </span>
          <span
            className="mt-0.5 block truncate text-[12px] leading-4"
            style={{ color: colors.textMuted, fontFamily: pairing.body }}
          >
            Editorial proportion &amp; quiet clarity.
          </span>
        </span>
      </span>
      <span className="flex w-full items-center justify-between gap-2 px-1">
        <span
          className="truncate text-web-caption font-web-caption font-medium"
          style={{ color: colors.text }}
        >
          {displayFamily} · {bodyFamily}
        </span>
        {selected ? (
          <span
            className="flex-none text-[10px] font-semibold uppercase tracking-[0.08em]"
            style={{ color: colors.textMuted }}
          >
            Active
          </span>
        ) : null}
      </span>
    </button>
  );
}

function PaletteCard({
  name,
  tokens,
  displayFont,
  buttonRole,
  selected,
  onPick,
}: {
  name: string;
  tokens: CardTokens;
  displayFont: string;
  buttonRole: PrimaryButtonRoleV3;
  selected: boolean;
  onPick: () => void;
}) {
  const swatches = [tokens.bg, tokens.surface, tokens.border, tokens.primary, tokens.accent, tokens.text];
  const btnBg =
    buttonRole === "accent"
      ? tokens.accent
      : buttonRole === "neutral"
        ? tokens.surfaceMuted
        : tokens.primary;
  const btnFg =
    buttonRole === "accent"
      ? tokens.onAccent
      : buttonRole === "neutral"
        ? tokens.text
        : tokens.onPrimary;
  const btnBorder = buttonRole === "neutral" ? `1px solid ${tokens.border}` : "1px solid transparent";

  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={selected}
      title={name}
      onClick={onPick}
      className={`flex w-full flex-none flex-col gap-1.5 rounded-xl p-2 text-left transition-shadow ${
        selected ? "outline outline-2 outline-offset-2 outline-focus-ring" : "hover:shadow-sm"
      }`}
      style={{ backgroundColor: tokens.surface }}
    >
      <span
        className="flex w-full items-center gap-3 rounded-lg border border-solid px-3 py-2"
        style={{ backgroundColor: tokens.bg, borderColor: tokens.border }}
      >
        <span
          className="flex-none text-[28px] leading-none"
          style={{ color: tokens.text, fontFamily: displayFont }}
          aria-hidden="true"
        >
          Aa
        </span>
        <span className="flex h-8 grow overflow-hidden rounded-md" aria-hidden="true">
          {swatches.map((hex, i) => (
            <span key={i} className="grow" style={{ backgroundColor: hex }} />
          ))}
        </span>
        <span
          className="flex-none rounded-md px-2.5 py-1 text-web-small font-web-small"
          style={{ backgroundColor: btnBg, color: btnFg, border: btnBorder }}
          aria-hidden="true"
        >
          Button
        </span>
      </span>
      <span className="px-1 text-web-caption font-web-caption font-medium" style={{ color: tokens.text }}>
        {name}
      </span>
    </button>
  );
}

const selectClass = "min-h-9 w-full min-w-0 rounded-lg border border-border-subtle bg-surface-page px-2 text-[12px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";

function AdvancedTypography({ doc, commit }: { doc: WebsiteDocumentV3; commit: V3Commit }) {
  const fonts = resolveV3ActiveFonts(doc.design);
  const value = doc.design.typography ?? {};
  const defaults = resolveV3ActiveFonts({ ...doc.design, typography: undefined });
  const apply = (patch: Partial<TypographyOverridesV3>) => commit(
    d => updateDesign(d, { typography: reconcileV3Typography(d.design, patch) }), null,
  );
  const supportsAccent = Boolean(value.accentFontId) || doc.pages.some(page => page.sections.some(section =>
    typeof section.data.eyebrow === "string" && section.data.eyebrow.trim() && section.options?.showEyebrow !== false));
  const roles = [
    ["display", "Display font", "displayFontId", defaults.displayFontId],
    ["heading", "Section heading font", "headingFontId", defaults.headingFontId],
    ["body", "Body font", "bodyFontId", defaults.bodyFontId],
    ["accent", "Accent label font", "accentFontId", defaults.accentFontId],
  ] as const;
  return <details className="rounded-lg border border-border-subtle p-3">
    <summary className="cursor-pointer text-[13px] font-medium text-text-primary">Advanced typography {doc.design.typography ? "· Custom" : ""}</summary>
    <div className="mt-3 flex flex-col gap-3">
      {roles.filter(([role])=>role !== "accent" || supportsAccent).map(([role, label, key, resolved]) => <label key={key} className="flex flex-col gap-1">
        <span className="text-[12px] text-text-muted">{label}</span>
        <select aria-label={label} className={selectClass} value={value[key] ?? ""}
          onChange={event => apply({ [key]: event.target.value || undefined })}>
          <option value="">Pairing default{resolved ? " (" + (findV3FontFamily(resolved)?.family ?? resolved) + ")" : ""}</option>
          {V3_FONT_CATALOGUE.filter(font => canUseV3Font(role as V3TypographyRole, font.id)).map(font =>
            <option key={font.id} value={font.id}>{font.family}</option>)}
        </select>
      </label>)}
      <label className="flex flex-col gap-1"><span className="text-[12px] text-text-muted">Heading scale</span>
        <select aria-label="Heading scale" className={selectClass} value={value.scale ?? ""}
          onChange={event => apply({ scale: (event.target.value || undefined) as TypographyOverridesV3["scale"] })}>
          <option value="">Template sizing</option><option value="compact">Compact</option><option value="balanced">Balanced</option><option value="expressive">Expressive</option>
        </select>
      </label>
      {([["Display weight", "displayWeight", fonts.displayFontId], ["Heading weight", "headingWeight", fonts.headingFontId]] as const).map(([label,key,id]) =>
        <label className="flex flex-col gap-1" key={key}><span className="text-[12px] text-text-muted">{label}</span>
          <select aria-label={label} className={selectClass} value={value[key] ?? ""}
            onChange={event => apply({ [key]: event.target.value ? Number(event.target.value) : undefined })}>
            <option value="">Template weight</option>
            {v3FontWeights(id).map(weight => <option key={weight} value={weight}>{weight}</option>)}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1"><span className="text-[12px] text-text-muted">Heading letter spacing</span>
        <select aria-label="Heading letter spacing" className={selectClass} value={value.tracking ?? ""}
          onChange={event => apply({ tracking: (event.target.value || undefined) as TypographyOverridesV3["tracking"] })}>
          <option value="">Template spacing</option><option value="tight">Tight</option><option value="natural">Natural</option><option value="open">Open</option>
        </select>
      </label>
      <label className="flex flex-col gap-1"><span className="text-[12px] text-text-muted">Heading line height</span>
        <select aria-label="Heading line height" className={selectClass} value={value.leading ?? ""}
          onChange={event => apply({ leading: (event.target.value || undefined) as TypographyOverridesV3["leading"] })}>
          <option value="">Template line height</option><option value="compact">Compact</option><option value="balanced">Balanced</option><option value="relaxed">Relaxed</option>
        </select>
      </label>
      <p className="text-[11px] leading-4 text-text-muted">Depth and poster heroes keep their authored sizing; cinematic headings use bounded scales. Accent applies to supported editorial labels. Body choices are limited to readable families.</p>
      {doc.design.typography && <button type="button" className="self-start rounded-md border border-border-subtle px-2 py-1 text-[12px] focus-visible:ring-2 focus-visible:ring-focus-ring"
        onClick={() => commit(d => updateDesign(d, { typography: undefined }), null)}>Reset advanced typography</button>}
    </div>
  </details>;
}

export function V3DesignPanel({ doc, commit, tab = "theme", activePageId, showWebsiteMotion = false, showAdvancedTypography = false }: V3DesignPanelProps) {
  const [industry, setIndustry] = useState("all");
  const industryChoices = INDUSTRY_PALETTES.find(group => group.id === industry)?.palettes as readonly string[] | undefined;
  const includePalette = (id: string) => !industryChoices || industryChoices.includes(id);
  const currentTheme: SiteTheme = doc.design.theme === "dark" ? "dark" : "light";
  const activeBrandPreset = doc.design.brandTheme ? findThemePreset(doc.design.brandTheme.preset) : undefined;
  const activePaletteId = doc.design.paletteId ?? V3_PALETTES[0].id;
  const resolvedFonts = resolveV3ActiveFonts(doc.design);
  const activePairing = resolvedFonts.pairing;
  const displayFont = findV3FontFamily(resolvedFonts.displayFontId);
  const bodyFont = findV3FontFamily(resolvedFonts.bodyFontId);
  const buttonRole = resolveV3PrimaryButtonRole(doc, activePageId);
  const activePairingId = doc.design.fontPairingId ?? activePairing.id;
  const activeHeadingMode: SiteHeadingFont | "default" = doc.design.headingFont ?? "default";


  const activeSurfaceColors: SpecimenSurfaceColors = (() => {
    if (activeBrandPreset) {
      const resolved = resolveTokens(activeBrandPreset.tokens[currentTheme], {
        primary: doc.design.brandTheme?.primary,
        accent: doc.design.brandTheme?.accent,
      });
      return {
        bg: resolved.page,
        surface: resolved.surface,
        border: resolved.border,
        text: resolved.text,
        textMuted: resolved.muted,
      };
    }
    const scheme = findV3Palette(activePaletteId).schemes[currentTheme];
    return {
      bg: scheme.bg,
      surface: scheme.surface,
      border: scheme.border,
      text: scheme.text,
      textMuted: scheme.textMuted,
    };
  })();

  if (tab === "typography") {
    const curatedPairings = V3_FONT_PAIRINGS.filter((p) => p.curated);
    const starterPairings = V3_FONT_PAIRINGS.filter((p) => !p.curated);
    const headingModes: ReadonlyArray<{ id: SiteHeadingFont | "default"; label: string; title: string }> = [
      { id: "default", label: "Default", title: "Pairing default" },
      { id: "serif", label: "Classic serif", title: "Classic serif display (Playfair Display)" },
      { id: "sans", label: "Modern sans", title: "Modern sans display (Clash Display)" },
    ];

    return (
      <div className="flex w-full flex-col gap-5" data-layer-name="Typography Settings">
        {/* Heading font style override */}
        <section aria-label="Heading font style" className="flex w-full flex-col gap-2">
          <span className={sectionTitle}>Heading font style</span>
          <div
            role="group"
            aria-label="Heading font style"
            className="grid grid-cols-3 gap-1 rounded-lg border border-solid border-border-subtle bg-surface-page p-1"
          >
            {headingModes.map((mode) => {
              const active = activeHeadingMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  title={mode.title}
                  aria-pressed={active}
                  onClick={() =>
                    commit(
                      (d) =>
                        updateDesign(d, {
                          headingFont: mode.id === "default" ? undefined : mode.id,
                          typography: reconcileV3Typography(
                            { ...d.design, headingFont: mode.id === "default" ? undefined : mode.id },
                            { displayFontId: undefined, headingFontId: undefined, displayWeight: undefined, headingWeight: undefined },
                          ),
                        }),
                      null,
                    )
                  }
                  className={`rounded-md px-1.5 py-1.5 text-[12px] leading-4 whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-surface-muted font-medium text-text-primary shadow-sm"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] leading-4 text-text-muted">
            {activeHeadingMode === "default"
              ? `Using ${displayFont?.family ?? resolvedFonts.displayFontId} & ${bodyFont?.family ?? resolvedFonts.bodyFontId}`
              : `Display override active: ${displayFont?.family ?? resolvedFonts.displayFontId}`}
          </span>
        </section>

        {showAdvancedTypography && <AdvancedTypography doc={doc} commit={commit} />}

        {/* Curated typography pairings */}
        <section aria-label="Curated typography pairings" className="flex w-full flex-col gap-2">
          <span className={sectionTitle}>Curated Pairings</span>
          <div className="flex w-full flex-col gap-2">
            {curatedPairings.map((pairing) => {
              const disp = findV3FontFamily(pairing.displayFontId)?.family ?? pairing.displayFontId;
              const body = findV3FontFamily(pairing.bodyFontId)?.family ?? pairing.bodyFontId;
              return (
                <FontPairingCard
                  key={pairing.id}
                  pairing={pairing}
                  displayFamily={disp}
                  bodyFamily={body}
                  colors={activeSurfaceColors}
                  selected={activePairingId === pairing.id}
                  onPick={() =>
                    commit(
                      (d) =>
                        updateDesign(d, {
                          fontPairingId: pairing.id,
                          headingFont: undefined,
                          typography: undefined,
                        }),
                      null,
                    )
                  }
                />
              );
            })}
          </div>
        </section>

        {/* Starter / classic pairings */}
        <section aria-label="Starter typography pairings" className="flex w-full flex-col gap-2">
          <span className={sectionTitle}>Classic Pairings</span>
          <div className="flex w-full flex-col gap-2">
            {starterPairings.map((pairing) => {
              const disp = findV3FontFamily(pairing.displayFontId)?.family ?? pairing.displayFontId;
              const body = findV3FontFamily(pairing.bodyFontId)?.family ?? pairing.bodyFontId;
              return (
                <FontPairingCard
                  key={pairing.id}
                  pairing={pairing}
                  displayFamily={disp}
                  bodyFamily={body}
                  colors={activeSurfaceColors}
                  selected={activePairingId === pairing.id}
                  onPick={() =>
                    commit(
                      (d) =>
                        updateDesign(d, {
                          fontPairingId: pairing.id,
                          headingFont: undefined,
                          typography: undefined,
                        }),
                      null,
                    )
                  }
                />
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  const v3PaletteIds = new Set(V3_PALETTES.map((p) => p.id));
  const extraProfessional = GLOBAL_THEME_PRESETS.filter(
    (p) => p.category === "Professional" && !v3PaletteIds.has(p.id) && includePalette(p.id),
  );
  const additionalCategories = THEME_CATEGORIES.filter((c) => c !== "Base" && c !== "Professional");

  return (
    <div className="flex w-full flex-col gap-5" data-layer-name="Theme List">
      {showWebsiteMotion ? (
        <label className="flex w-full items-center gap-3 text-web-small font-web-small text-text-primary">
          <input
            type="checkbox"
            role="switch"
            className="size-4 accent-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            checked={doc.motion !== "off"}
            onChange={(event) => {
              const enabled = event.currentTarget.checked;
              commit((currentDoc) => setWebsiteMotion(currentDoc, enabled), null);
            }}
          />
          <span>Website motion</span>
        </label>
      ) : null}

      {/* Light / Dark Mode */}
      <section aria-label="Color mode" className="flex w-full flex-col gap-2">
        <span className={sectionTitle}>Base</span>
        <div
          role="group"
          aria-label="Website color scheme"
          className="grid grid-cols-2 gap-1 rounded-lg border border-solid border-border-subtle bg-surface-page p-1"
        >
          {(["light", "dark"] as const).map((scheme) => {
            const active = currentTheme === scheme;
            return (
              <button
                key={scheme}
                type="button"
                aria-pressed={active}
                onClick={() => commit((d) => updateDesign(d, { theme: scheme }), null)}
                className={`rounded-md py-1.5 text-web-small font-web-small capitalize transition-colors ${
                  active
                    ? "bg-surface-muted font-medium text-text-primary shadow-sm"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                {scheme}
              </button>
            );
          })}
        </div>
      </section>

      {showWebsiteMotion && (
        <label className="flex flex-col gap-1.5 text-web-small text-text-primary">
          Palette inspiration
          <select aria-label="Palette inspiration" className="w-full rounded-md border border-border-subtle bg-surface-page px-2 py-2 text-web-small"
            value={industry} onChange={event => setIndustry(event.currentTarget.value)}>
            <option value="all">All palettes</option>
            {INDUSTRY_PALETTES.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
          </select>
        </label>
      )}
      {/* Professional: V3 editorial palettes first, followed by classic Professional themes */}
      <section aria-label="Professional themes" className="flex w-full flex-col gap-2">
        <span className={sectionTitle}>Professional</span>
        <div className="flex w-full flex-col gap-2">
          {V3_PALETTES.filter(pal => includePalette(pal.id)).map((pal) => {
            const tokens = pal.schemes[currentTheme];
            return (
              <PaletteCard
                key={pal.id}
                name={pal.name}
                tokens={tokens}
                displayFont={resolvedFonts.displayFont}
                buttonRole={buttonRole}
                selected={!activeBrandPreset && activePaletteId === pal.id}
                onPick={() => commit((d) => updateDesign(d, { paletteId: pal.id, brandTheme: undefined }), null)}
              />
            );
          })}
          {extraProfessional.map((preset) => {
            const t = preset.tokens[currentTheme];
            return (
              <PaletteCard
                key={preset.id}
                name={preset.name}
                tokens={{
                  bg: t.page,
                  surface: t.surface,
                  surfaceMuted: t.surface,
                  border: t.border,
                  text: t.text,
                  primary: t.primary,
                  onPrimary: onColour(t.primary),
                  accent: t.accent,
                  onAccent: onColour(t.accent),
                }}
                displayFont={resolvedFonts.displayFont}
                buttonRole={buttonRole}
                selected={activeBrandPreset?.id === preset.id}
                onPick={() => commit((d) => updateDesign(d, { brandTheme: { preset: preset.id } }), null)}
              />
            );
          })}
        </div>
      </section>

      {/* Remaining global theme categories (Warm, Fresh, Bold, Quiet) */}
      {additionalCategories.map((category) => {
        const presets = GLOBAL_THEME_PRESETS.filter(
          (p) => p.category === category && !v3PaletteIds.has(p.id) && includePalette(p.id),
        );
        if (!presets.length) return null;
        return (
          <section key={category} aria-label={`${category} themes`} className="flex w-full flex-col gap-2">
            <span className={sectionTitle}>{category}</span>
            <div className="flex w-full flex-col gap-2">
              {presets.map((preset) => {
                const t = preset.tokens[currentTheme];
                return (
                  <PaletteCard
                    key={preset.id}
                    name={preset.name}
                    tokens={{
                      bg: t.page,
                      surface: t.surface,
                      surfaceMuted: t.surface,
                      border: t.border,
                      text: t.text,
                      primary: t.primary,
                      onPrimary: onColour(t.primary),
                      accent: t.accent,
                      onAccent: onColour(t.accent),
                    }}
                    displayFont={resolvedFonts.displayFont}
                    buttonRole={buttonRole}
                    selected={activeBrandPreset?.id === preset.id}
                    onPick={() => commit((d) => updateDesign(d, { brandTheme: { preset: preset.id } }), null)}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
