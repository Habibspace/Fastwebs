// Visual button variation preset picker shared between the contextual button modal
// and the left Build inspector. Renders a responsive grid of brand-aware style presets.

import type { CSSProperties } from "react";
import { DEFAULT_SHAPE } from "../../buttons";
import {
  applyVariation,
  BUTTON_VARIATIONS,
  findMatchingVariation,
  variationSupported,
  type ButtonVariation,
} from "../preview/buttonVariations";
import { resolveV3DesignVars } from "../theme";
import type { ButtonConfigV3, ButtonSlotSpec, WebsiteDocumentV3 } from "../types";

export interface V3ButtonVariationsProps {
  slot: ButtonSlotSpec;
  config: ButtonConfigV3 | undefined;
  design?: WebsiteDocumentV3["design"];
  onInverse?: boolean;
  sampleLabel?: string;
  columns?: 2 | 4;
  appearance?: "studio" | "editor";
  onApply: (next: ButtonConfigV3 | null) => void;
}

function VariationSpecimen({
  preset,
  slot,
  appearance,
  hasBrandVars,
  onInverse,
  label,
}: {
  preset: ButtonVariation;
  slot: ButtonSlotSpec;
  appearance: "studio" | "editor";
  hasBrandVars: boolean;
  onInverse: boolean;
  label: string;
}) {
  const styleKind = preset.config.style ?? slot.defaults.style;
  const shape = preset.config.shape ?? DEFAULT_SHAPE;
  const neutral = preset.config.color === "neutral";
  const darkHost = appearance === "studio";

  const radiusClass =
    styleKind === "link"
      ? ""
      : shape === "pill"
        ? "rounded-full"
        : shape === "rounded"
          ? "rounded-[4px]"
          : "rounded-none";

  let lookClass = "";
  if (darkHost) {
    if (styleKind === "solid") {
      lookClass = "bg-[#eceae4] text-[#141413] border border-transparent";
    } else if (styleKind === "outline") {
      lookClass = "border border-white/55 text-[#eceae4] bg-transparent";
    } else if (styleKind === "soft") {
      lookClass = neutral
        ? "bg-white/15 text-[#eceae4] border border-transparent"
        : "bg-[#d9865b]/25 text-[#f4c6ae] border border-transparent";
    } else if (styleKind === "ghost") {
      lookClass = "border border-dashed border-white/25 bg-transparent text-[#eceae4]";
    } else {
      lookClass = "px-1 text-[#eceae4] underline underline-offset-4 bg-transparent border border-transparent";
    }
  } else if (hasBrandVars && onInverse) {
    if (styleKind === "solid") {
      lookClass = "bg-white text-[#141311] border border-white/15";
    } else if (styleKind === "outline") {
      lookClass = "border border-white/60 text-white bg-transparent";
    } else if (styleKind === "soft") {
      lookClass = "bg-white/15 text-white border border-white/10";
    } else if (styleKind === "ghost") {
      lookClass = "border border-dashed border-white/35 bg-white/5 text-white";
    } else {
      lookClass = "px-1 text-white underline underline-offset-4 bg-transparent border border-transparent";
    }
  } else if (hasBrandVars) {
    if (styleKind === "solid") {
      lookClass = "bg-[var(--v3-primary)] text-[var(--v3-on-primary)] border border-transparent";
    } else if (styleKind === "outline") {
      lookClass = "border border-[var(--v3-border-strong)] text-[var(--v3-text)] bg-transparent";
    } else if (styleKind === "soft") {
      lookClass = "bg-[var(--v3-surface-muted)] text-[var(--v3-text)] border border-transparent";
    } else if (styleKind === "ghost") {
      lookClass = "border border-dashed border-[var(--v3-border-strong)]/65 bg-transparent text-[var(--v3-text)]";
    } else {
      lookClass = "px-1 text-[var(--v3-text)] underline decoration-[1.5px] underline-offset-4 bg-transparent border border-transparent";
    }
  } else {
    if (styleKind === "solid") {
      lookClass = "bg-neutral-900 text-white border border-transparent";
    } else if (styleKind === "outline") {
      lookClass = "border border-neutral-800 text-neutral-900 bg-transparent";
    } else if (styleKind === "soft") {
      lookClass = neutral
        ? "bg-neutral-200 text-neutral-900 border border-transparent"
        : "bg-neutral-100 text-neutral-900 border border-transparent";
    } else if (styleKind === "ghost") {
      lookClass = "border border-dashed border-neutral-300 bg-transparent text-neutral-800";
    } else {
      lookClass = "px-1 text-neutral-900 underline underline-offset-4 bg-transparent border border-transparent";
    }
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-7 max-w-full items-center justify-center truncate ${
        styleKind === "link" ? "" : "px-3"
      } text-[11px] font-medium leading-none tracking-[0.01em] ${radiusClass} ${lookClass}`}
    >
      <span className="truncate">{label}</span>
    </span>
  );
}

export function V3ButtonVariations({
  slot,
  config,
  design,
  onInverse = false,
  sampleLabel,
  columns = 2,
  appearance = "editor",
  onApply,
}: V3ButtonVariationsProps) {
  const supported = BUTTON_VARIATIONS.filter((preset) => variationSupported(slot, preset));
  if (supported.length === 0) return null;

  const activeId = findMatchingVariation(config, slot);
  const darkHost = appearance === "studio";
  const resolvedDesign = !darkHost && design ? resolveV3DesignVars(design) : null;
  const specimenLabel =
    sampleLabel && sampleLabel.trim().length > 0 && sampleLabel.trim().length <= 14
      ? sampleLabel.trim()
      : "Button";

  const gridClass =
    columns === 4 ? "grid grid-cols-2 gap-2 sm:grid-cols-4" : "grid grid-cols-2 gap-2";

  return (
    <div>
      <span
        className={
          darkHost
            ? "mb-1.5 block text-[10px] text-white/50"
            : "mb-2 block text-[12px] leading-4 font-medium text-text-secondary"
        }
      >
        Variations
      </span>
      <div
        role="group"
        aria-label={`${slot.label} variations`}
        className={gridClass}
      >
        {supported.map((preset) => {
          const active = activeId === preset.id;
          if (darkHost) {
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => onApply(applyVariation(config, slot, preset))}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border border-solid px-2 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  active
                    ? "border-[#d9865b] bg-[#1e1e1c] text-[#eceae4]"
                    : "border-white/12 bg-[#111110] text-white/75 hover:border-white/25 hover:text-white"
                }`}
              >
                <VariationSpecimen
                  preset={preset}
                  slot={slot}
                  appearance={appearance}
                  hasBrandVars={false}
                  onInverse={false}
                  label={specimenLabel}
                />
                <span className="text-[11px] font-medium leading-none">{preset.label}</span>
              </button>
            );
          }

          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => onApply(applyVariation(config, slot, preset))}
              className={`group flex flex-col overflow-hidden rounded-xl border border-solid text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                active
                  ? "border-neutral-900 bg-surface-page shadow-[0_0_0_1px_rgb(23_23_23)]"
                  : "border-border-subtle bg-surface-page hover:border-neutral-300"
              }`}
            >
              <span
                style={
                  resolvedDesign
                    ? ({
                        ...(resolvedDesign.vars as CSSProperties),
                        fontFamily: resolvedDesign.bodyFont,
                      } as CSSProperties)
                    : undefined
                }
                className={`flex h-12 w-full items-center justify-center px-2.5 ${
                  resolvedDesign
                    ? onInverse
                      ? "bg-[#141311] text-white"
                      : "bg-[var(--v3-bg)] text-[var(--v3-text)]"
                    : "bg-surface-subtle/70"
                }`}
              >
                <VariationSpecimen
                  preset={preset}
                  slot={slot}
                  appearance={appearance}
                  hasBrandVars={Boolean(resolvedDesign)}
                  onInverse={onInverse}
                  label={specimenLabel}
                />
              </span>
              <span
                className={`flex w-full items-center justify-between gap-1.5 border-t border-solid px-2.5 py-1.5 text-[11px] leading-4 ${
                  active
                    ? "border-neutral-200 bg-surface-subtle font-medium text-text-primary"
                    : "border-border-subtle/70 bg-surface-page text-text-muted group-hover:text-text-primary"
                }`}
              >
                <span className="truncate">{preset.label}</span>
                {active ? (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="shrink-0 text-neutral-900"
                  >
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                  </svg>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
