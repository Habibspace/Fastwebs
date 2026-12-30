// Engine-native accessible button and button-group components for v3 websites.
// Zero Subframe dependencies: renders semantic <a> or <button> controls styled exclusively
// from v3 CSS custom properties and schema-declared ButtonSlotSpec / ButtonConfigV3.

import { finishActionConfig } from "../themeFinishes";
import type React from "react";
import { contrastText, DEFAULT_SHAPE, orderedSlots } from "../../buttons";
import { resolveV3LinkTarget, type ResolvedV3Destination } from "../blueprint";
import { buildV3DestinationHref } from "../linkHelpers";
import { interpolateBrandTokens } from "../theme";
import type {
  ButtonAlign,
  ButtonConfigV3,
  ButtonGap,
  ButtonGroupConfig,
  ButtonGroupSpec,
  ButtonIconId,
  ButtonShape,
  ButtonSize,
  ButtonSlotSpec,
  ButtonStyle,
  LinkTargetV3,
  SectionInstanceV3,
  VariantDefinitionV3,
  WebsiteDocumentV3,
} from "../types";

export interface V3ButtonEnv {
  section: SectionInstanceV3;
  variant: VariantDefinitionV3;
  doc: WebsiteDocumentV3;
  currentPageId: string;
  interactive: boolean;
  onNavigate?: (destination: ResolvedV3Destination) => void;
}

function renderButtonIcon(name: ButtonIconId) {
  switch (name) {
    case "arrow-right":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="shrink-0">
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      );
    case "calendar":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="shrink-0">
          <rect x="3" y="5" width="18" height="16" rx="1" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case "phone":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="shrink-0">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      );
    case "mail":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="shrink-0">
          <rect x="3" y="5" width="18" height="14" rx="1" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      );
    case "check":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="shrink-0">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
    case "external":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="shrink-0">
          <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        </svg>
      );
    case "map-pin":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="shrink-0">
          <path d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
  }
}

const SHAPE_CLASSES: Record<ButtonShape, string> = {
  square: "rounded-none",
  rounded: "rounded-[4px]",
  pill: "rounded-full",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  small: "min-h-[40px] px-4 py-2 text-[13px] tracking-[0.04em]",
  medium: "min-h-[44px] px-5 py-2.5 text-sm tracking-[0.03em]",
  large: "min-h-[48px] px-7 py-3 text-sm tracking-[0.04em]",
};

function resolveVisualStyles(
  styleKind: ButtonStyle,
  color: ButtonConfigV3["color"],
  customColor: string | undefined,
  onInverse: boolean,
): { className: string; inlineStyle?: React.CSSProperties } {
  if (color === "custom" && customColor) {
    if (styleKind === "solid") {
      return {
        className: "border border-transparent hover:brightness-95",
        inlineStyle: { backgroundColor: customColor, color: contrastText(customColor) },
      };
    }
    if (styleKind === "outline") {
      return {
        className: "border bg-transparent hover:opacity-80",
        inlineStyle: { borderColor: customColor, color: customColor },
      };
    }
    if (styleKind === "soft") {
      return {
        className: "border border-transparent hover:brightness-95",
        inlineStyle: { backgroundColor: `${customColor}24`, color: customColor },
      };
    }
    return {
      className: "border border-transparent bg-transparent hover:underline underline-offset-4",
      inlineStyle: { color: customColor },
    };
  }

  if (onInverse) {
    if (styleKind === "solid") {
      if (color === "accent") {
        return {
          className:
            "border border-transparent bg-[var(--v3-accent)] text-[var(--v3-on-accent)] hover:brightness-110",
        };
      }
      return {
        className:
          "border border-white/10 bg-white text-[#141311] hover:bg-white/90",
      };
    }
    if (styleKind === "outline") {
      return {
        className:
          "border border-white/55 bg-transparent text-white hover:border-white hover:bg-white/10",
      };
    }
    if (styleKind === "soft") {
      return {
        className:
          "border border-white/15 bg-white/15 text-white hover:bg-white/25",
      };
    }
    return {
      className:
        "border border-transparent bg-transparent text-white hover:underline underline-offset-4",
    };
  }

  if (styleKind === "solid") {
    if (color === "accent") {
      return {
        className:
          "border border-transparent bg-[var(--v3-accent)] text-[var(--v3-on-accent)] hover:brightness-95",
      };
    }
    if (color === "neutral") {
      return {
        className:
          "border border-[var(--v3-border)] bg-[var(--v3-surface-muted)] text-[var(--v3-text)] hover:border-[var(--v3-border-strong)]",
      };
    }
    return {
      className:
        "border border-transparent bg-[var(--v3-primary)] text-[var(--v3-on-primary)] hover:opacity-90",
    };
  }

  if (styleKind === "outline") {
    if (color === "accent") {
      return {
        className:
          "border border-[var(--v3-accent)] bg-transparent text-[var(--v3-accent)] hover:bg-[var(--v3-accent)] hover:text-[var(--v3-on-accent)]",
      };
    }
    return {
      className:
        "border border-[var(--v3-border-strong)] bg-transparent text-[var(--v3-text)] hover:border-[var(--v3-text)] hover:bg-[var(--v3-surface)]",
    };
  }

  if (styleKind === "soft") {
    return {
      className:
        "border border-transparent bg-[var(--v3-surface)] text-[var(--v3-text)] hover:bg-[var(--v3-surface-muted)]",
    };
  }

  return {
    className:
      "border border-transparent bg-transparent text-[var(--v3-text)] hover:underline underline-offset-4",
  };
}

export function V3Button({
  slot,
  env,
  fallbackLink,
  className = "",
  motion,
}: {
  slot: ButtonSlotSpec;
  env: V3ButtonEnv;
  fallbackLink?: LinkTargetV3;
  className?: string;
  motion?: "subtle-press";
}) {
  const rawLabel = env.section.data[slot.labelKey];
  if (typeof rawLabel !== "string" || !rawLabel.trim()) return null;
  const label = interpolateBrandTokens(rawLabel.trim(), env.doc.brand);

  const cfg = finishActionConfig(env.section, env.variant, env.doc.design, slot);
  const styleKind = cfg?.style ?? slot.defaults.style;
  const shape = cfg?.shape ?? DEFAULT_SHAPE;
  const size = cfg?.size ?? slot.defaults.size;
  const width = cfg?.width ?? "auto";
  const icon = cfg?.icon;
  const dest = resolveV3LinkTarget(cfg?.link ?? fallbackLink, env.doc, env.currentPageId);

  const visual = resolveVisualStyles(
    styleKind,
    cfg?.color,
    cfg?.customColor,
    Boolean(slot.onInverse),
  );

  const isLinkStyle = styleKind === "link";
  const sharedClass = [
    "inline-flex items-center justify-center gap-2.5 font-medium whitespace-nowrap shrink-0 transition-colors duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v3-accent)]",
    isLinkStyle ? "px-0 min-h-[36px] underline underline-offset-4" : SIZE_CLASSES[size],
    isLinkStyle ? "" : SHAPE_CLASSES[shape],
    width === "full" ? "w-full" : "",
    visual.className,
    motion === "subtle-press" && dest && env.interactive && env.doc.motion !== "off"
      ? "motion-safe:transition-[color,background-color,border-color,text-decoration-color,fill,stroke,scale] motion-safe:active:scale-[0.98]"
      : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      {icon?.position === "left" ? renderButtonIcon(icon.name) : null}
      <span>{label}</span>
      {icon?.position === "right" ? renderButtonIcon(icon.name) : null}
    </>
  );

  if (dest && env.interactive) {
    const href = buildV3DestinationHref(dest);
    const isExternalHref = dest.kind === "href" && dest.external;
    return (
      <a
        href={href}
        target={isExternalHref ? "_blank" : undefined}
        rel={isExternalHref ? "noopener noreferrer" : undefined}
        onClick={(e) => {
          if (env.onNavigate && (dest.kind === "page" || dest.kind === "section")) {
            e.preventDefault();
            env.onNavigate(dest);
          }
        }}
        className={sharedClass}
        style={visual.inlineStyle}
        data-v3-field={slot.labelKey}
        data-button-slot={slot.id}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={sharedClass}
      style={visual.inlineStyle}
      data-v3-field={slot.labelKey}
      data-button-slot={slot.id}
    >
      {content}
    </button>
  );
}

const GAP_CLASSES: Record<ButtonGap, string> = {
  tight: "gap-2.5",
  default: "gap-3.5",
  roomy: "gap-5",
};

const ALIGN_CLASSES: Record<ButtonAlign, { row: string; col: string }> = {
  left: { row: "justify-start", col: "items-start" },
  center: { row: "justify-center", col: "items-center" },
  right: { row: "justify-end", col: "items-end" },
};

export function V3ButtonGroup({
  groupId,
  env,
  className = "",
}: {
  groupId: string;
  env: V3ButtonEnv;
  className?: string;
}) {
  const group: ButtonGroupSpec | undefined = env.variant.buttonGroups?.find((g) => g.id === groupId);
  if (!group) return null;

  const config: ButtonGroupConfig | undefined = env.section.buttonGroups?.[groupId];
  const slotIds = orderedSlots(group, config);
  const gap = GAP_CLASSES[config?.gap ?? "default"];
  const align = config?.align ?? group.defaultAlign;
  const isColumn = config?.direction === "column";
  const alignClass = isColumn ? ALIGN_CLASSES[align].col : ALIGN_CLASSES[align].row;

  const rendered = slotIds
    .filter((slotId) => {
      const slot = env.variant.buttons?.find((b) => b.id === slotId);
      if (!slot) return false;
      const rawLabel = env.section.data[slot.labelKey];
      return typeof rawLabel === "string" && rawLabel.trim().length > 0;
    })
    .map((slotId) => {
      const slot = env.variant.buttons?.find((b) => b.id === slotId);
      if (!slot) return null;
      return <V3Button key={slotId} slot={slot} env={env} />;
    })
    .filter(Boolean);

  if (rendered.length === 0) return null;

  return (
    <div
      className={`flex flex-wrap ${isColumn ? "flex-col" : "flex-row items-center"} ${alignClass} ${gap} ${className}`}
    >
      {rendered}
    </div>
  );
}
