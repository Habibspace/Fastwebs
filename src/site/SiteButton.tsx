// The one button renderer for every website section, desktop and mobile. A layout declares its
// button slots in the registry; this turns a slot plus the section's stored settings into a button.
// With no stored settings the output is the same Primitives_Button the template always used.

import React from "react";
import { Primitives_Button } from "@/ui";
import { FeatherArrowRight, FeatherCalendar, FeatherCheck, FeatherExternalLink, FeatherMail, FeatherMapPin, FeatherPhone } from "@subframe/core";
import { contrastText, orderedSlots, resolveButton, resolveDestination, type ResolvedButton } from "./buttons";
import type { ButtonGroupSpec, ButtonIconId, ButtonSlotSpec, SectionInstance, VariantSpec } from "./types";

export interface ButtonEnv {
  section: SectionInstance;
  variant: VariantSpec;
  /** Resolved text of a section prop. */
  get: (key: string) => string;
  /** Present on the published site and template previews; absent in the editor, where buttons stay inert. */
  onLink?: (target: { section: string }) => void;
  /** Every section id on the page, so a link to a deleted section is inert rather than broken. */
  sectionIds: string[];
  mobile: boolean;
}

const ICONS: Record<ButtonIconId, React.ReactNode> = {
  "arrow-right": <FeatherArrowRight />,
  phone: <FeatherPhone />,
  calendar: <FeatherCalendar />,
  mail: <FeatherMail />,
  check: <FeatherCheck />,
  external: <FeatherExternalLink />,
  "map-pin": <FeatherMapPin />,
};

type Variant = React.ComponentProps<typeof Primitives_Button>["variant"];

const SHAPE_CLASS = { square: "rounded-none", rounded: "", pill: "rounded-full" } as const;
const GAP_CLASS = { tight: "gap-2", default: "gap-3", roomy: "gap-6" } as const;
const JUSTIFY = { left: "justify-start", center: "justify-center", right: "justify-end" } as const;
const ITEMS = { left: "items-start", center: "items-center", right: "items-end" } as const;

/** Maps a resolved look to the shared Primitives_Button variant plus the few extra classes it needs. */
function visual(r: ResolvedButton, inverse: boolean): { variant: Variant; className: string; style?: React.CSSProperties } {
  const cls: string[] = [];
  let variant: Variant;

  if (inverse) {
    variant = r.style === "solid" ? "inverse" : r.style === "outline" ? "inverse-outline" : "ghost";
    if (r.style === "soft") cls.push("bg-action-inverse/20 hover:bg-action-inverse/30 [&_span]:text-text-inverse");
    if (r.style === "ghost") cls.push("hover:bg-action-inverse/10 [&_span]:text-text-inverse");
    if (r.style === "link") cls.push("[&_span]:text-text-inverse");
    if (r.style === "solid" && r.color === "accent") variant = "accent";
  } else {
    switch (r.style) {
      case "solid":
        variant = r.color === "accent" ? "accent" : r.color === "neutral" ? "secondary" : "primary";
        break;
      case "outline":
        variant = "outline";
        if (r.color === "accent") cls.push("border-action-accent [&_span]:text-action-accent");
        break;
      case "soft":
        variant = "secondary";
        if (r.color === "accent") cls.push("bg-action-accent/15 hover:bg-action-accent/25 [&_span]:text-action-accent");
        break;
      default:
        variant = "ghost";
        if (r.color === "accent") cls.push("[&_span]:text-action-accent");
        if (r.color === "neutral") cls.push("[&_span]:text-text-primary");
    }
  }
  if (r.style === "link") cls.push("h-auto min-h-0 px-0 hover:bg-transparent active:bg-transparent [&_span]:underline [&_span]:underline-offset-4");

  let style: React.CSSProperties | undefined;
  if (r.color === "custom" && r.customColor) {
    const hex = r.customColor;
    const vars = { "--btn-fg": hex } as unknown as React.CSSProperties;
    cls.push("[&_span]:text-[color:var(--btn-fg)] hover:brightness-95");
    if (r.style === "solid") style = { ...vars, ...({ "--btn-fg": contrastText(hex) } as unknown as React.CSSProperties), backgroundColor: hex };
    else if (r.style === "outline") style = { ...vars, borderColor: hex, backgroundColor: "transparent" };
    else if (r.style === "soft") style = { ...vars, backgroundColor: `${hex}26` };
    else style = { ...vars, backgroundColor: "transparent" };
  }
  if (SHAPE_CLASS[r.shape]) cls.push(SHAPE_CLASS[r.shape]);
  return { variant, className: cls.join(" "), style };
}

export function SiteButton({ slot, env, className = "" }: { slot: ButtonSlotSpec; env: ButtonEnv; className?: string }) {
  const label = env.get(slot.labelKey);
  if (!label) return null;
  const r = resolveButton(slot, env.section.buttons?.[slot.id]);
  const v = visual(r, Boolean(slot.onInverse));
  const dest = resolveDestination(r.link, env.sectionIds);
  const iconNode = r.icon ? ICONS[r.icon.name] : null;

  const go = () => {
    if (!dest || !env.onLink) return;
    if (dest.kind === "section") env.onLink({ section: dest.sectionId });
    else if (dest.external || dest.href.startsWith("/")) window.open(dest.href, "_blank", "noopener,noreferrer");
    else window.location.href = dest.href;
  };

  const widthClass = env.mobile || r.width === "full" ? "w-full" : "";
  return (
    <Primitives_Button
      variant={v.variant}
      size={r.size}
      icon={r.icon?.position === "left" ? iconNode : undefined}
      iconRight={r.icon?.position === "right" ? iconNode : undefined}
      className={[widthClass, v.className, className].filter(Boolean).join(" ")}
      style={v.style}
      data-button-slot={slot.id}
      onClick={dest ? go : undefined}
    >
      {label}
    </Primitives_Button>
  );
}

/** One declared button, or nothing when the layout has no such slot. */
export function renderSlot(slotId: string, env: ButtonEnv, className?: string): React.ReactNode {
  const slot = env.variant.buttons?.find((b) => b.id === slotId);
  return slot ? <SiteButton slot={slot} env={env} className={className} /> : null;
}

/** A group of buttons in their configured order and arrangement. Untouched groups render exactly as designed. */
export function renderGroup(groupId: string, env: ButtonEnv): React.ReactNode {
  const group: ButtonGroupSpec | undefined = env.variant.buttonGroups?.find((g) => g.id === groupId);
  if (!group) return null;
  const config = env.section.buttonGroups?.[groupId];
  const items = orderedSlots(group, config).map((id) => <React.Fragment key={id}>{renderSlot(id, env)}</React.Fragment>);
  // On a phone the layout already stacks the buttons full width; only their order applies.
  if (!config || env.mobile) return <>{items}</>;
  const align = config.align ?? group.defaultAlign;
  const column = config.direction === "column";
  return (
    <div
      className={`flex w-full flex-wrap ${column ? `flex-col ${ITEMS[align]}` : `flex-row items-center ${JUSTIFY[align]}`} ${GAP_CLASS[config.gap ?? "default"]}`}
    >
      {items}
    </div>
  );
}
