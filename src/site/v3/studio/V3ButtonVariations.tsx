// Visual button variation preset picker shared between the contextual button modal
// and the left Build inspector. Renders a 2-column thumbnail grid of curated looks.

import { DEFAULT_SHAPE } from "../../buttons";
import {
  applyVariation,
  BUTTON_VARIATIONS,
  findMatchingVariation,
  variationSupported,
  type ButtonVariation,
} from "../preview/buttonVariations";
import type { ButtonConfigV3, ButtonSlotSpec } from "../types";

export interface V3ButtonVariationsProps {
  slot: ButtonSlotSpec;
  config: ButtonConfigV3 | undefined;
  appearance?: "studio" | "editor";
  onApply: (next: ButtonConfigV3 | null) => void;
}

function VariationSpecimen({
  preset,
  slot,
  appearance,
}: {
  preset: ButtonVariation;
  slot: ButtonSlotSpec;
  appearance: "studio" | "editor";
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
  if (styleKind === "solid") {
    lookClass = darkHost
      ? "bg-[#eceae4] text-[#141413] border border-transparent"
      : "bg-neutral-900 text-white border border-transparent";
  } else if (styleKind === "outline") {
    lookClass = darkHost
      ? "border border-white/55 text-[#eceae4] bg-transparent"
      : "border border-neutral-800 text-neutral-900 bg-transparent";
  } else if (styleKind === "soft") {
    lookClass = neutral
      ? darkHost
        ? "bg-white/15 text-[#eceae4] border border-transparent"
        : "bg-neutral-200 text-neutral-900 border border-transparent"
      : darkHost
        ? "bg-[#d9865b]/25 text-[#f4c6ae] border border-transparent"
        : "bg-neutral-100 text-neutral-900 border border-transparent";
  } else if (styleKind === "ghost") {
    lookClass = darkHost
      ? "border border-dashed border-white/25 bg-transparent text-[#eceae4]"
      : "border border-dashed border-neutral-300 bg-transparent text-neutral-800";
  } else {
    lookClass = darkHost
      ? "px-1 text-[#eceae4] underline underline-offset-4 bg-transparent border border-transparent"
      : "px-1 text-neutral-900 underline underline-offset-4 bg-transparent border border-transparent";
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-6 items-center justify-center ${
        styleKind === "link" ? "" : "px-2.5"
      } text-[11px] font-medium leading-none tracking-[0.01em] ${radiusClass} ${lookClass}`}
    >
      Button
    </span>
  );
}

export function V3ButtonVariations({
  slot,
  config,
  appearance = "editor",
  onApply,
}: V3ButtonVariationsProps) {
  const supported = BUTTON_VARIATIONS.filter((preset) => variationSupported(slot, preset));
  if (supported.length === 0) return null;

  const activeId = findMatchingVariation(config, slot);
  const darkHost = appearance === "studio";

  return (
    <div>
      <span
        className={
          darkHost
            ? "mb-1.5 block text-[10px] text-white/50"
            : "mb-1.5 block text-[11px] leading-4 font-medium text-text-muted"
        }
      >
        Variations
      </span>
      <div
        role="group"
        aria-label={`${slot.label} variations`}
        className="grid grid-cols-2 gap-1.5"
      >
        {supported.map((preset) => {
          const active = activeId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => onApply(applyVariation(config, slot, preset))}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border border-solid px-2 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
                darkHost
                  ? active
                    ? "border-[#d9865b] bg-[#1e1e1c] text-[#eceae4]"
                    : "border-white/12 bg-[#111110] text-white/75 hover:border-white/25 hover:text-white"
                  : active
                    ? "border-neutral-900 bg-neutral-50 text-neutral-950 ring-1 ring-neutral-900"
                    : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50"
              }`}
            >
              <VariationSpecimen preset={preset} slot={slot} appearance={appearance} />
              <span className="text-[11px] font-medium leading-none">{preset.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
