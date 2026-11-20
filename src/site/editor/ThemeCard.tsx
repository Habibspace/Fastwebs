// One theme in the theme list: a display sample, a colour strip and a button sample, on the theme's own
// surface. The colours are data, so they are set inline. The card is one button, so it works with the keyboard.

import React from "react";
import { onColour, type BrandTokens, type ThemeSpecimen } from "../brandtheme";

export interface ThemeCardProps {
  label: string;
  tokens: BrandTokens;
  specimen: ThemeSpecimen;
  selected: boolean;
  onPick: () => void;
}

export function ThemeCard({ label, tokens, specimen, selected, onPick }: ThemeCardProps) {
  const strip = [tokens.page, tokens.surface, tokens.border, tokens.primary, tokens.accent, tokens.text];
  const specimenFace = specimen === "serif" ? "font-display-serif" : "font-display-sans";
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={onPick}
      className={`flex w-full flex-none items-center rounded-xl p-2 text-left transition-shadow ${
        selected ? "outline outline-2 outline-offset-2 outline-focus-ring" : "hover:shadow-sm"
      }`}
      style={{ backgroundColor: tokens.surface }}
    >
      <span className="flex w-full items-center gap-3 rounded-lg border border-solid px-3 py-2" style={{ backgroundColor: tokens.page, borderColor: tokens.border }}>
        <span className={`${specimenFace} flex-none text-[30px] leading-none`} style={{ color: tokens.text }} aria-hidden="true">
          Aa
        </span>
        <span className="flex h-9 grow overflow-hidden rounded-md" aria-hidden="true">
          {strip.map((c, i) => (
            <span key={i} className="grow" style={{ backgroundColor: c }} />
          ))}
        </span>
        <span className="flex-none rounded-md px-3 py-1.5 text-web-small font-web-small" style={{ backgroundColor: tokens.primary, color: onColour(tokens.primary) }} aria-hidden="true">
          Button
        </span>
      </span>
    </button>
  );
}
