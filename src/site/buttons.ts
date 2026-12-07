// The one button definition. Pure data and rules, no React: the closed sets of choices, how stored
// settings are validated and normalized, what a button's effective look is, and which destinations
// are safe. Layouts declare their button slots in the registry; render/buttons.tsx draws every
// button in the product from this, so no section has its own button styling.

import { safeImageUrl } from "./urls";
import type {
  ButtonAlign,
  ButtonColor,
  ButtonConfig,
  ButtonDirection,
  ButtonGap,
  ButtonGroupConfig,
  ButtonGroupSpec,
  ButtonIconId,
  ButtonLinkType,
  ButtonShape,
  ButtonSize,
  ButtonSlotSpec,
  ButtonStyle,
  ButtonWidth,
} from "./sharedTypes";

export interface VariantButtonsSpec {
  id?: string;
  label?: string;
  props?: readonly unknown[];
  buttons?: readonly ButtonSlotSpec[];
  buttonGroups?: readonly ButtonGroupSpec[];
}

export interface Choice<T extends string> {
  id: T;
  label: string;
}

export const BUTTON_STYLES: Choice<ButtonStyle>[] = [
  { id: "solid", label: "Solid" },
  { id: "outline", label: "Outline" },
  { id: "soft", label: "Soft" },
  { id: "ghost", label: "Ghost" },
  { id: "link", label: "Link" },
];
export const BUTTON_SHAPES: Choice<ButtonShape>[] = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "pill", label: "Pill" },
];
export const BUTTON_SIZES: Choice<ButtonSize>[] = [
  { id: "small", label: "Small" },
  { id: "medium", label: "Medium" },
  { id: "large", label: "Large" },
];
export const BUTTON_WIDTHS: Choice<ButtonWidth>[] = [
  { id: "auto", label: "Fit text" },
  { id: "full", label: "Full width" },
];
export const BUTTON_ALIGNS: Choice<ButtonAlign>[] = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
];
export const BUTTON_COLORS: Choice<ButtonColor>[] = [
  { id: "brand", label: "Brand" },
  { id: "accent", label: "Accent" },
  { id: "neutral", label: "Neutral" },
  { id: "custom", label: "Custom" },
];
export const BUTTON_ICONS: Choice<ButtonIconId>[] = [
  { id: "arrow-right", label: "Arrow" },
  { id: "calendar", label: "Calendar" },
  { id: "phone", label: "Phone" },
  { id: "mail", label: "Mail" },
  { id: "check", label: "Check" },
  { id: "external", label: "External link" },
  { id: "map-pin", label: "Map pin" },
];
export const BUTTON_LINK_TYPES: Choice<ButtonLinkType>[] = [
  { id: "section", label: "A section of this page" },
  { id: "url", label: "A web address" },
  { id: "phone", label: "A phone number" },
  { id: "email", label: "An email address" },
];
export const BUTTON_GAPS: Choice<ButtonGap>[] = [
  { id: "tight", label: "Tight" },
  { id: "default", label: "Normal" },
  { id: "roomy", label: "Roomy" },
];
export const BUTTON_DIRECTIONS: Choice<ButtonDirection>[] = [
  { id: "row", label: "Side by side" },
  { id: "column", label: "Stacked" },
];

/** The shape every template button has today (rounded-lg). */
export const DEFAULT_SHAPE: ButtonShape = "rounded";
export const DEFAULT_WIDTH: ButtonWidth = "auto";
export const DEFAULT_GAP: ButtonGap = "default";
export const DEFAULT_DIRECTION: ButtonDirection = "row";

const has = <T extends string>(list: Choice<T>[], v: unknown): v is T => list.some((c) => c.id === v);
export const isButtonStyle = (v: unknown): v is ButtonStyle => has(BUTTON_STYLES, v);

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const MAX_LINK_VALUE = 500;

// ---- Effective look -----------------------------------------------------------

export interface ResolvedButton {
  style: ButtonStyle;
  shape: ButtonShape;
  size: ButtonSize;
  width: ButtonWidth;
  color?: ButtonColor;
  customColor?: string;
  icon?: ButtonConfig["icon"];
  link?: ButtonConfig["link"];
}

/** Stored settings laid over the slot's designed look. */
export function resolveButton(slot: ButtonSlotSpec, config: ButtonConfig | undefined): ResolvedButton {
  return {
    style: config?.style ?? slot.defaults.style,
    shape: config?.shape ?? DEFAULT_SHAPE,
    size: config?.size ?? slot.defaults.size,
    width: config?.width ?? DEFAULT_WIDTH,
    color: config?.color,
    customColor: config?.color === "custom" ? config.customColor : undefined,
    icon: config?.icon,
    link: config?.link,
  };
}

/** Black or white, whichever reads better on the given #rrggbb background. */
export function contrastText(hex: string): "#ffffff" | "#111111" {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  // Pick whichever of the two has the higher WCAG contrast ratio against the background.
  const darkLum = 0.0056; // #111111
  return (lum + 0.05) / (darkLum + 0.05) >= 1.05 / (lum + 0.05) ? "#111111" : "#ffffff";
}

// ---- Destinations -------------------------------------------------------------

export type ButtonDestination =
  | { kind: "section"; sectionId: string }
  | { kind: "href"; href: string; external: boolean };

const PHONE = /^\+?[0-9][0-9\s().-]{2,28}$/;
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

/**
 * Where a button may go, or null when the stored value is not safe or not usable. Only http(s),
 * root-relative paths, tel: and mailto: built from validated text, and sections that exist on the page.
 */
export function resolveDestination(link: ButtonConfig["link"], sectionIds: string[]): ButtonDestination | null {
  if (!link) return null;
  const value = link.value.trim();
  if (!value) return null;
  switch (link.type) {
    case "section":
      return sectionIds.includes(value) ? { kind: "section", sectionId: value } : null;
    case "url": {
      // safeImageUrl allows data: images; a link must be a real address.
      if (/^data:/i.test(value) || !safeImageUrl(value)) return null;
      return { kind: "href", href: value, external: /^https?:/i.test(value) };
    }
    case "phone":
      return PHONE.test(value) ? { kind: "href", href: `tel:${value.replace(/[^\d+]/g, "")}`, external: false } : null;
    case "email":
      return EMAIL.test(value) ? { kind: "href", href: `mailto:${value}`, external: false } : null;
    default:
      return null;
  }
}

// ---- Normalizing and validating stored settings --------------------------------

/** Keep only choices that differ from the designed look, so an unchanged button stores nothing. */
export function normalizeButtonConfig(slot: ButtonSlotSpec, config: ButtonConfig): ButtonConfig | undefined {
  const out: ButtonConfig = {};
  if (config.style && config.style !== slot.defaults.style) out.style = config.style;
  if (config.shape && config.shape !== DEFAULT_SHAPE) out.shape = config.shape;
  if (config.size && config.size !== slot.defaults.size) out.size = config.size;
  if (config.width && config.width !== DEFAULT_WIDTH) out.width = config.width;
  if (config.color) {
    out.color = config.color;
    if (config.color === "custom" && config.customColor) out.customColor = config.customColor;
  }
  if (config.icon) out.icon = { name: config.icon.name, position: config.icon.position };
  if (config.link) out.link = { type: config.link.type, value: config.link.value };
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Drop options the slot does not offer. */
export function limitToSupported(slot: ButtonSlotSpec, config: ButtonConfig): ButtonConfig {
  const out: ButtonConfig = {};
  const ok = (o: ButtonSlotSpec["supports"][number]) => slot.supports.includes(o);
  if (ok("style") && config.style) out.style = config.style;
  if (ok("shape") && config.shape) out.shape = config.shape;
  if (ok("size") && config.size) out.size = config.size;
  if (ok("width") && config.width) out.width = config.width;
  if (ok("color") && config.color) {
    out.color = config.color;
    if (config.customColor) out.customColor = config.customColor;
  }
  if (ok("icon") && config.icon) out.icon = config.icon;
  if (ok("link") && config.link) out.link = config.link;
  return out;
}

const BUTTON_KEYS = ["style", "shape", "size", "width", "color", "customColor", "icon", "link"];
const GROUP_KEYS = ["order", "gap", "direction", "align"];
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

type Parsed<T> = { ok: true; value: T } | { ok: false; reason: string };

function parseButtonConfig(raw: unknown, slot: ButtonSlotSpec): Parsed<ButtonConfig> {
  if (!isRecord(raw)) return { ok: false, reason: `Malformed button "${slot.id}"` };
  const extra = Object.keys(raw).find((k) => !BUTTON_KEYS.includes(k));
  if (extra) return { ok: false, reason: `Unknown button setting "${extra}"` };
  const c: ButtonConfig = {};
  if (raw.style !== undefined) {
    if (!has(BUTTON_STYLES, raw.style)) return { ok: false, reason: "Unknown button style" };
    c.style = raw.style;
  }
  if (raw.shape !== undefined) {
    if (!has(BUTTON_SHAPES, raw.shape)) return { ok: false, reason: "Unknown button shape" };
    c.shape = raw.shape;
  }
  if (raw.size !== undefined) {
    if (!has(BUTTON_SIZES, raw.size)) return { ok: false, reason: "Unknown button size" };
    c.size = raw.size;
  }
  if (raw.width !== undefined) {
    if (!has(BUTTON_WIDTHS, raw.width)) return { ok: false, reason: "Unknown button width" };
    c.width = raw.width;
  }
  if (raw.color !== undefined) {
    if (!has(BUTTON_COLORS, raw.color)) return { ok: false, reason: "Unknown button color" };
    c.color = raw.color;
  }
  if (raw.customColor !== undefined) {
    if (typeof raw.customColor !== "string" || !HEX_COLOR.test(raw.customColor)) return { ok: false, reason: "Invalid custom button color" };
    c.customColor = raw.customColor;
  }
  if ((c.color === "custom") !== (c.customColor !== undefined)) return { ok: false, reason: "Custom color and its value must go together" };
  if (raw.icon !== undefined) {
    const i = raw.icon;
    if (!isRecord(i) || Object.keys(i).some((k) => k !== "name" && k !== "position") || !has(BUTTON_ICONS, i.name) || (i.position !== "left" && i.position !== "right")) {
      return { ok: false, reason: "Invalid button icon" };
    }
    c.icon = { name: i.name, position: i.position };
  }
  if (raw.link !== undefined) {
    const l = raw.link;
    if (!isRecord(l) || Object.keys(l).some((k) => k !== "type" && k !== "value") || !has(BUTTON_LINK_TYPES, l.type) || typeof l.value !== "string" || l.value.length > MAX_LINK_VALUE) {
      return { ok: false, reason: "Invalid button link" };
    }
    c.link = { type: l.type, value: l.value };
  }
  const unsupported = Object.keys(c).find((k) => {
    const option = k === "customColor" ? "color" : k;
    return !slot.supports.includes(option as ButtonSlotSpec["supports"][number]);
  });
  if (unsupported) return { ok: false, reason: `Button "${slot.id}" does not offer "${unsupported}"` };
  return { ok: true, value: c };
}

/** Validate stored button settings against the layout's declared slots. Anything unknown is refused. */
export function parseButtons(
  raw: unknown,
  variant: VariantButtonsSpec,
): Parsed<Record<string, ButtonConfig> | undefined> {
  if (raw === undefined) return { ok: true, value: undefined };
  if (!isRecord(raw)) return { ok: false, reason: "Malformed buttons" };
  const out: Record<string, ButtonConfig> = {};
  for (const [id, value] of Object.entries(raw)) {
    const slot = variant.buttons?.find((b) => b.id === id);
    if (!slot) return { ok: false, reason: `Unknown button "${id}"` };
    const parsed = parseButtonConfig(value, slot);
    if (!parsed.ok) return parsed;
    const normalized = normalizeButtonConfig(slot, parsed.value);
    if (normalized) out[id] = normalized;
  }
  return { ok: true, value: Object.keys(out).length > 0 ? out : undefined };
}

export function normalizeGroupConfig(group: ButtonGroupSpec, config: ButtonGroupConfig): ButtonGroupConfig | undefined {
  const out: ButtonGroupConfig = {};
  if (config.order && config.order.join("|") !== group.slots.join("|")) out.order = [...config.order];
  if (config.gap && config.gap !== DEFAULT_GAP) out.gap = config.gap;
  if (config.direction && config.direction !== DEFAULT_DIRECTION) out.direction = config.direction;
  if (config.align && config.align !== group.defaultAlign) out.align = config.align;
  return Object.keys(out).length > 0 ? out : undefined;
}

export function isSlotPermutation(group: ButtonGroupSpec, order: unknown): order is string[] {
  return (
    Array.isArray(order) &&
    order.length === group.slots.length &&
    new Set(order).size === order.length &&
    order.every((id) => typeof id === "string" && group.slots.includes(id))
  );
}

export function parseButtonGroups(
  raw: unknown,
  variant: VariantButtonsSpec,
): Parsed<Record<string, ButtonGroupConfig> | undefined> {
  if (raw === undefined) return { ok: true, value: undefined };
  if (!isRecord(raw)) return { ok: false, reason: "Malformed button groups" };
  const out: Record<string, ButtonGroupConfig> = {};
  for (const [id, value] of Object.entries(raw)) {
    const group = variant.buttonGroups?.find((g) => g.id === id);
    if (!group) return { ok: false, reason: `Unknown button group "${id}"` };
    if (!isRecord(value)) return { ok: false, reason: `Malformed button group "${id}"` };
    const extra = Object.keys(value).find((k) => !GROUP_KEYS.includes(k));
    if (extra) return { ok: false, reason: `Unknown button group setting "${extra}"` };
    const c: ButtonGroupConfig = {};
    if (value.order !== undefined) {
      if (!isSlotPermutation(group, value.order)) return { ok: false, reason: "Invalid button order" };
      c.order = value.order;
    }
    if (value.gap !== undefined) {
      if (!has(BUTTON_GAPS, value.gap)) return { ok: false, reason: "Unknown button spacing" };
      c.gap = value.gap;
    }
    if (value.direction !== undefined) {
      if (!has(BUTTON_DIRECTIONS, value.direction)) return { ok: false, reason: "Unknown button direction" };
      c.direction = value.direction;
    }
    if (value.align !== undefined) {
      if (!has(BUTTON_ALIGNS, value.align)) return { ok: false, reason: "Unknown button alignment" };
      c.align = value.align;
    }
    const unsupported = Object.keys(c).find((k) => !group.supports.includes(k as ButtonGroupSpec["supports"][number]));
    if (unsupported) return { ok: false, reason: `Group "${id}" does not offer "${unsupported}"` };
    const normalized = normalizeGroupConfig(group, c);
    if (normalized) out[id] = normalized;
  }
  return { ok: true, value: Object.keys(out).length > 0 ? out : undefined };
}

/** Stored settings that still apply to a layout; the rest belong to buttons it does not have. */
export function carryButtonSettings(
  buttons: Record<string, ButtonConfig> | undefined,
  groups: Record<string, ButtonGroupConfig> | undefined,
  target: VariantButtonsSpec,
): { buttons?: Record<string, ButtonConfig>; buttonGroups?: Record<string, ButtonGroupConfig> } {
  const b: Record<string, ButtonConfig> = {};
  for (const [id, cfg] of Object.entries(buttons ?? {})) {
    const slot = target.buttons?.find((s) => s.id === id);
    const kept = slot ? normalizeButtonConfig(slot, limitToSupported(slot, cfg)) : undefined;
    if (kept) b[id] = kept;
  }
  const g: Record<string, ButtonGroupConfig> = {};
  for (const [id, cfg] of Object.entries(groups ?? {})) {
    const group = target.buttonGroups?.find((s) => s.id === id);
    if (!group) continue;
    const limited: ButtonGroupConfig = {};
    if (group.supports.includes("order") && cfg.order && isSlotPermutation(group, cfg.order)) limited.order = cfg.order;
    if (group.supports.includes("gap")) limited.gap = cfg.gap;
    if (group.supports.includes("direction")) limited.direction = cfg.direction;
    if (group.supports.includes("align")) limited.align = cfg.align;
    const kept = normalizeGroupConfig(group, JSON.parse(JSON.stringify(limited)) as ButtonGroupConfig);
    if (kept) g[id] = kept;
  }
  return {
    ...(Object.keys(b).length > 0 ? { buttons: b } : {}),
    ...(Object.keys(g).length > 0 ? { buttonGroups: g } : {}),
  };
}

/** Slot ids of a group in the order they are shown. */
export function orderedSlots(group: ButtonGroupSpec, config: ButtonGroupConfig | undefined): string[] {
  return config?.order && isSlotPermutation(group, config.order) ? config.order : group.slots;
}
