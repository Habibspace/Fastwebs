// The theme panel's content, in two parts:
// - ThemeList: every theme, grouped by category, in a scrollable list of cards.
// - ThemeColours: the Primary and Accent fields of the chosen theme, pinned below the list.
// Both edit the document through the shared commit, so undo, autosave and validation behave the same
// as everywhere else in the editor.
//
// Rules shown to the user (see brandtheme.ts):
// - Accepted and "accepted with limits" colours save at once. The warning names the pair that needs attention.
// - A colour that fails a required pair is not saved. The field says so, and the last accepted colour stays.

import React, { useState } from "react";
import { FeatherX } from "@subframe/core";
import { evaluateBrandColours, isHexColour, type BrandEvaluation, type BrandStatus } from "../brandtheme";
import { clearBrandTheme, selectBrandPreset, setBrandColour } from "../document";
import { GLOBAL_THEME_PRESETS, THEME_CATEGORIES } from "../themeCatalogue";
import { getActivePreset, resolveTheme } from "../themes";
import type { SiteDocument } from "../types";
import type { Commit } from "./types";
import { ThemeCard } from "./ThemeCard";


const STATUS_TEXT: Record<BrandStatus, string> = {
  ok: "text-text-muted",
  warning: "text-warning-700",
  error: "text-error-700",
};

const sectionTitle = "text-caption font-caption font-medium uppercase tracking-wide text-text-muted";

/** The scrollable list: Base first (light, dark, original), then every theme by category. */
export function ThemeList({ doc, commit }: { doc: SiteDocument; commit: Commit }) {
  const scheme = resolveTheme(doc);
  const active = getActivePreset(doc);

  return (
    <div className="flex w-full flex-col gap-5" data-layer-name="Theme List">
      <section className="flex w-full flex-col gap-2">
        {GLOBAL_THEME_PRESETS.filter((p) => p.category === "Base").map((preset) => (
          <ThemeCard
            key={preset.id}
            label={preset.name}
            tokens={preset.tokens[scheme]}
            specimen={preset.specimen}
            selected={active?.id === preset.id}
            onPick={() => commit((d) => selectBrandPreset(d, preset.id), "theme:brand")}
          />
        ))}
      </section>

      {THEME_CATEGORIES.filter((c) => c !== "Base").map((category) => {
        const themes = GLOBAL_THEME_PRESETS.filter((p) => p.category === category);
        return (
          <section key={category} className="flex w-full flex-col gap-2">
            <span className={sectionTitle}>{category}</span>
            {themes.map((preset) => (
              <ThemeCard
                key={preset.id}
                label={preset.name}
                tokens={preset.tokens[scheme]}
                specimen={preset.specimen}
                selected={active?.id === preset.id}
                onPick={() => commit((d) => selectBrandPreset(d, preset.id), "theme:brand")}
              />
            ))}
          </section>
        );
      })}

      {active ? (
        <button
          type="button"
          onClick={() => commit(clearBrandTheme, "theme:brand")}
          className="self-start text-web-small font-web-small text-text-muted underline hover:text-text-primary"
        >
          Use original palette
        </button>
      ) : null}
    </div>
  );
}

interface ColourFieldProps {
  label: string;
  /** The colour the website uses now: its override, or the theme's value for the current tone. */
  current: string;
  /** True when the website has its own value for this role. */
  overridden: boolean;
  /** Returns the evaluation a candidate colour would get. */
  evaluate: (hex: string) => BrandEvaluation;
  onAccept: (hex: string) => void;
  onRestore: () => void;
}

/**
 * A hex field with live validation. A valid, accepted colour is saved as the user types. A colour that
 * fails a required pair shows why and is not saved; the last accepted colour stays in the document.
 */
function ColourField({ label, current, overridden, evaluate, onAccept, onRestore }: ColourFieldProps) {
  const [draft, setDraft] = useState(current);
  const [note, setNote] = useState<{ status: BrandStatus; text: string } | null>(null);
  // Follow the stored colour when it changes from outside (undo, theme change, restore). Typing that is
  // accepted also changes it, and the draft already holds that value, so focus and typing are not disturbed.
  const [seen, setSeen] = useState(current);
  if (current !== seen) {
    setSeen(current);
    setDraft(current);
    setNote(null);
  }

  const change = (text: string) => {
    setDraft(text);
    if (!isHexColour(text)) {
      setNote({ status: "error", text: "Use a colour in the form #A94F2C." });
      return;
    }
    const result = evaluate(text);
    if (result.status === "error") {
      setNote({ status: "error", text: `Not saved. ${result.message} Kept at ${current}.` });
      return;
    }
    setNote(result.status === "warning" ? { status: "warning", text: `Saved with a limit. ${result.message}` } : null);
    onAccept(text);
  };

  const swatch = isHexColour(draft) ? draft : current;

  return (
    <div className="flex w-full flex-col items-start gap-2">
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-web-small font-web-small text-text-primary">{label}</span>
        {overridden ? (
          <button type="button" onClick={onRestore} className="text-caption font-caption text-text-muted underline hover:text-text-primary">
            Use theme colour
          </button>
        ) : null}
      </div>
      <div className="flex w-full items-center gap-2">
        <span className="h-10 w-10 flex-none rounded-md border border-solid border-border-strong" style={{ backgroundColor: swatch }} aria-hidden="true" />
        <input
          aria-label={label}
          value={draft}
          onChange={(e) => change(e.target.value)}
          spellCheck={false}
          className={`h-10 min-w-0 grow rounded-md bg-surface-page px-3 text-web-body text-text-primary outline-none focus:border-2 focus:border-focus-ring ${
            note?.status === "error" ? "border-2 border-solid border-error-600" : "border border-solid border-border-strong"
          }`}
        />
      </div>
      {note ? (
        <span role={note.status === "error" ? "alert" : undefined} className={`text-web-small font-web-small ${STATUS_TEXT[note.status]}`}>
          {note.text}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Primary and Accent of the chosen theme. Closed by default so the theme list has the room; opened on
 * demand and closed again with the cross. Nothing is shown when the website keeps its original palette.
 */
export function ThemeColours({ doc, commit }: { doc: SiteDocument; commit: Commit }) {
  const [open, setOpen] = useState(false);
  const scheme = resolveTheme(doc);
  const active = getActivePreset(doc);
  const overrides = { primary: doc.brandTheme?.primary, accent: doc.brandTheme?.accent };
  const hasOverrides = overrides.primary !== undefined || overrides.accent !== undefined;

  if (!active) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        className="flex h-10 w-full items-center justify-between rounded-md border border-solid border-border-strong bg-surface-page px-3 text-web-small font-web-small text-text-primary hover:bg-surface-muted"
      >
        <span>Customise colours</span>
        <span className="text-text-muted" aria-hidden="true">+</span>
      </button>
    );
  }

  return (
    <div className="flex w-full flex-col items-start gap-4" data-layer-name="Theme Colours">
      <div className="flex w-full items-center justify-between gap-2">
        <span className={sectionTitle}>Colours</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close colour settings"
          title="Close colour settings"
          className="flex h-8 w-8 items-center justify-center rounded-md text-text-muted hover:bg-surface-muted hover:text-text-primary"
        >
          <FeatherX />
        </button>
      </div>
      <ColourField
        label="Primary"
        current={overrides.primary ?? active.tokens[scheme].primary}
        overridden={overrides.primary !== undefined}
        evaluate={(hex) => evaluateBrandColours(active, { ...overrides, primary: hex })}
        onAccept={(hex) => commit((d) => setBrandColour(d, active.id, "primary", hex), "brand:primary")}
        onRestore={() => commit((d) => setBrandColour(d, active.id, "primary", undefined))}
      />
      <ColourField
        label="Accent"
        current={overrides.accent ?? active.tokens[scheme].accent}
        overridden={overrides.accent !== undefined}
        evaluate={(hex) => evaluateBrandColours(active, { ...overrides, accent: hex })}
        onAccept={(hex) => commit((d) => setBrandColour(d, active.id, "accent", hex), "brand:accent")}
        onRestore={() => commit((d) => setBrandColour(d, active.id, "accent", undefined))}
      />
      <button
        type="button"
        disabled={!hasOverrides}
        onClick={() => commit((d) => selectBrandPreset(d, active.id))}
        className="h-9 w-full rounded-md border border-solid border-border-strong bg-surface-page text-web-small font-web-small text-text-primary hover:bg-surface-muted disabled:text-text-disabled"
      >
        Restore theme colours
      </button>
    </div>
  );
}
