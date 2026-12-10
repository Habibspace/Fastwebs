// Pure V3 button variation presets, target resolution, snapshot guards, and atomic edit helpers.
// Zero React or DOM dependencies so engine/node tests can import and verify directly.

import { DEFAULT_SHAPE, orderedSlots, parseButtonGroups } from "../../buttons";
import { resolveV3LinkTarget } from "../blueprint";
import { buildStarterDataForVariant } from "../build";
import { normalizeButtonConfigV3 } from "../normalize";
import {
  setButtonConfig,
  setButtonGroupConfig,
  setChromeButtonConfig,
  setChromeButtonGroupConfig,
  updateChromeFooterData,
  updateChromeHeaderData,
  updateSectionData,
} from "../operations";
import type { V3ComponentRegistry } from "../registry";
import { defaultV3Registry } from "../starterSchemas";
import {
  LINK_TYPES_V3,
  MAX_TEXT_LENGTH_V3,
  type ButtonConfigV3,
  type ButtonGroupConfig,
  type ButtonGroupSpec,
  type ButtonSlotSpec,
  type ComponentRoleV3,
  type LinkTargetV3,
  type SectionInstanceV3,
  type TextFieldDefV3,
  type VariantDefinitionV3,
  type WebsiteDocumentV3,
} from "../types";
import {
  parseButtonConfigV3,
  parseLinkTargetV3,
  parseScalarFieldValueV3,
  parseWebsiteDocumentV3,
} from "../validate";

export const BUTTON_OPEN_TABS = ["content", "link", "design"] as const;
export type ButtonOpenTab = (typeof BUTTON_OPEN_TABS)[number];

export type ButtonVariationId =
  | "classic"
  | "modern"
  | "pill"
  | "outline"
  | "outline-pill"
  | "soft"
  | "ghost"
  | "text";

export interface ButtonVariation {
  id: ButtonVariationId;
  label: string;
  config: Pick<ButtonConfigV3, "style" | "shape" | "color">;
}

export const BUTTON_VARIATIONS: readonly ButtonVariation[] = [
  { id: "classic", label: "Classic", config: { style: "solid", shape: "square", color: "brand" } },
  { id: "modern", label: "Modern", config: { style: "solid", shape: "rounded", color: "brand" } },
  { id: "pill", label: "Pill", config: { style: "solid", shape: "pill", color: "brand" } },
  { id: "outline", label: "Outline", config: { style: "outline", shape: "square", color: "brand" } },
  {
    id: "outline-pill",
    label: "Outline Pill",
    config: { style: "outline", shape: "pill", color: "brand" },
  },
  { id: "soft", label: "Soft", config: { style: "soft", shape: "rounded", color: "neutral" } },
  { id: "ghost", label: "Ghost", config: { style: "ghost", shape: "square", color: "brand" } },
  { id: "text", label: "Text link", config: { style: "link", color: "brand" } },
];

export interface ButtonAddress {
  pageId: string;
  sectionId: string;
  slotId: string;
}

export interface ResolvedButtonTarget {
  address: ButtonAddress;
  role: ComponentRoleV3;
  section: SectionInstanceV3;
  variant: VariantDefinitionV3;
  slot: ButtonSlotSpec;
  labelField: TextFieldDefV3;
  label: string;
  config: ButtonConfigV3;
  fallbackLink?: LinkTargetV3;
  groupSpecs: ButtonGroupSpec[];
}

function findSectionWithRole(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
): { role: ComponentRoleV3; section: SectionInstanceV3 } | null {
  if (!doc.pages.some((p) => p.id === pageId)) return null;
  if (doc.chrome.header.id === sectionId) {
    return { role: "header", section: doc.chrome.header };
  }
  if (doc.chrome.footer.id === sectionId) {
    return { role: "footer", section: doc.chrome.footer };
  }
  const page = doc.pages.find((p) => p.id === pageId);
  const section = page?.sections.find((s) => s.id === sectionId);
  return section ? { role: "body", section } : null;
}

function cloneButtonConfig(config: ButtonConfigV3 | undefined): ButtonConfigV3 {
  if (!config) return {};
  return {
    ...(config.style !== undefined ? { style: config.style } : {}),
    ...(config.shape !== undefined ? { shape: config.shape } : {}),
    ...(config.size !== undefined ? { size: config.size } : {}),
    ...(config.width !== undefined ? { width: config.width } : {}),
    ...(config.color !== undefined ? { color: config.color } : {}),
    ...(config.customColor !== undefined ? { customColor: config.customColor } : {}),
    ...(config.icon ? { icon: { name: config.icon.name, position: config.icon.position } } : {}),
    ...(config.link
      ? {
          link: {
            type: config.link.type,
            value: config.link.value,
            ...(config.link.pageId !== undefined ? { pageId: config.link.pageId } : {}),
          },
        }
      : {}),
  };
}

function asLinkTarget(raw: unknown): LinkTargetV3 | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.type !== "string" || typeof obj.value !== "string") return undefined;
  if (!obj.value.trim()) return undefined;
  const parsed = parseLinkTargetV3(obj, LINK_TYPES_V3, "fallback link");
  return parsed.ok ? parsed.value : undefined;
}

export function resolveButtonTarget(
  doc: WebsiteDocumentV3,
  address: ButtonAddress,
  registry: V3ComponentRegistry = defaultV3Registry,
): ResolvedButtonTarget | null {
  const found = findSectionWithRole(doc, address.pageId, address.sectionId);
  if (!found) return null;
  const { role, section } = found;
  const variant = registry.getVariant(section.type, section.variant);
  if (!variant) return null;

  const slot = variant.buttons?.find((b) => b.id === address.slotId);
  if (!slot) return null;

  const field = variant.fields.find((f) => f.key === slot.labelKey);
  if (!field || (field.kind !== "text" && field.kind !== "multiline")) return null;

  const rawLabel = section.data[slot.labelKey];
  const label = typeof rawLabel === "string" ? rawLabel : "";

  const fallbackLink =
    section.type === "core.header" && slot.id === "cta"
      ? asLinkTarget(section.data.ctaLink)
      : undefined;

  const groupSpecs = (variant.buttonGroups ?? []).filter((g) => g.slots.includes(slot.id));

  return {
    address: { pageId: address.pageId, sectionId: address.sectionId, slotId: address.slotId },
    role,
    section,
    variant,
    slot,
    labelField: field,
    label,
    config: cloneButtonConfig(section.buttons?.[slot.id]),
    ...(fallbackLink ? { fallbackLink } : {}),
    groupSpecs,
  };
}

export function variationSupported(slot: ButtonSlotSpec, preset: ButtonVariation): boolean {
  const keys = Object.keys(preset.config) as Array<keyof typeof preset.config>;
  for (const key of keys) {
    if (preset.config[key] === undefined) continue;
    if (!slot.supports.includes(key)) return false;
  }
  return true;
}

export function findMatchingVariation(
  config: ButtonConfigV3 | undefined,
  slot: ButtonSlotSpec,
): ButtonVariationId | null {
  const effectiveStyle = config?.style ?? slot.defaults.style;
  const effectiveShape = config?.shape ?? DEFAULT_SHAPE;
  const effectiveColor = config?.color ?? "brand";

  for (const preset of BUTTON_VARIATIONS) {
    if (!variationSupported(slot, preset)) continue;
    const pStyle = preset.config.style;
    const pColor = preset.config.color;
    const pShape = preset.config.shape;
    if (pStyle && pStyle !== effectiveStyle) continue;
    if (pColor && pColor !== effectiveColor) continue;
    if (pStyle !== "link" && pShape && pShape !== effectiveShape) continue;
    return preset.id;
  }
  return null;
}

export function applyVariation(
  current: ButtonConfigV3 | undefined,
  slot: ButtonSlotSpec,
  preset: ButtonVariation,
): ButtonConfigV3 | null {
  if (!variationSupported(slot, preset)) {
    return normalizeButtonConfigV3(slot, cloneButtonConfig(current)) ?? null;
  }

  const next: ButtonConfigV3 = {};
  if (current?.size && slot.supports.includes("size")) next.size = current.size;
  if (current?.width && slot.supports.includes("width")) next.width = current.width;
  if (current?.icon && slot.supports.includes("icon")) {
    next.icon = { name: current.icon.name, position: current.icon.position };
  }
  if (current?.link && slot.supports.includes("link")) {
    next.link = {
      type: current.link.type,
      value: current.link.value,
      ...(current.link.pageId !== undefined ? { pageId: current.link.pageId } : {}),
    };
  }

  if (preset.config.style && slot.supports.includes("style")) {
    next.style = preset.config.style;
  }
  if (preset.config.style !== "link" && preset.config.shape && slot.supports.includes("shape")) {
    next.shape = preset.config.shape;
  }
  if (preset.config.color && slot.supports.includes("color")) {
    next.color = preset.config.color;
  }

  return normalizeButtonConfigV3(slot, next) ?? null;
}

export function resetButtonAppearance(current: ButtonConfigV3 | undefined): ButtonConfigV3 | null {
  if (!current?.link) return null;
  return {
    link: {
      type: current.link.type,
      value: current.link.value,
      ...(current.link.pageId !== undefined ? { pageId: current.link.pageId } : {}),
    },
  };
}

export function isButtonRemovable(
  doc: WebsiteDocumentV3,
  address: ButtonAddress,
  registry: V3ComponentRegistry = defaultV3Registry,
): boolean {
  const target = resolveButtonTarget(doc, address, registry);
  if (!target) return false;
  if (target.labelField.required !== false) return false;
  return parseScalarFieldValueV3("", target.labelField, target.slot.label).ok;
}

export function starterButtonLabel(
  doc: WebsiteDocumentV3,
  address: ButtonAddress,
  registry: V3ComponentRegistry = defaultV3Registry,
): string {
  const target = resolveButtonTarget(doc, address, registry);
  if (!target) return "Button";
  const starter = buildStarterDataForVariant(
    target.section.type,
    target.section.variant,
    registry,
    doc,
  );
  const raw = starter[target.slot.labelKey];
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return target.slot.label || "Button";
}

export function buttonSnapshot(
  doc: WebsiteDocumentV3,
  address: ButtonAddress,
  registry: V3ComponentRegistry = defaultV3Registry,
): string | null {
  const target = resolveButtonTarget(doc, address, registry);
  if (!target) return null;
  const groups: Record<string, ButtonGroupConfig | undefined> = {};
  for (const g of target.groupSpecs) {
    groups[g.id] = target.section.buttonGroups?.[g.id];
  }
  return JSON.stringify({
    sectionId: target.section.id,
    type: target.section.type,
    variant: target.section.variant,
    role: target.role,
    slotId: target.slot.id,
    label: target.label,
    config: normalizeButtonConfigV3(target.slot, target.config) ?? null,
    groups,
  });
}

export interface ApplyButtonAppearanceInput {
  address: ButtonAddress;
  previousSnapshot?: string;
  label: string;
  config: ButtonConfigV3 | null | undefined;
  groups?: Record<string, ButtonGroupConfig | null | undefined>;
  allowRemove?: boolean;
}

export type ApplyButtonAppearanceResult =
  | { ok: true; doc: WebsiteDocumentV3; changed: boolean }
  | { ok: false; error: string; doc: WebsiteDocumentV3 };

function validateButtonLinkDestination(
  link: LinkTargetV3,
  doc: WebsiteDocumentV3,
  pageId: string,
): string | null {
  if (!link.value.trim()) {
    return "Enter a link destination or reset the custom link.";
  }
  if (!resolveV3LinkTarget(link, doc, pageId)) {
    if (link.type === "page") return "Select an existing page for this link.";
    if (link.type === "section") return "Select an existing section for this link.";
    if (link.type === "phone") return "Enter a valid phone number.";
    if (link.type === "email") return "Enter a valid email address.";
    return "Enter a valid URL starting with https://, http://, or /.";
  }
  return null;
}

export function applyButtonAppearance(
  doc: WebsiteDocumentV3,
  input: ApplyButtonAppearanceInput,
  registry: V3ComponentRegistry = defaultV3Registry,
): ApplyButtonAppearanceResult {
  const target = resolveButtonTarget(doc, input.address, registry);
  if (!target) {
    return { ok: false, error: "This button is no longer available.", doc };
  }

  const beforeSnap = buttonSnapshot(doc, input.address, registry);
  if (input.previousSnapshot !== undefined && beforeSnap !== input.previousSnapshot) {
    return { ok: false, error: "This button changed outside the dialog.", doc };
  }

  if (typeof input.label !== "string") {
    return { ok: false, error: "Button text must be a plain string.", doc };
  }
  if (/[\r\n]/.test(input.label)) {
    return { ok: false, error: "Button text cannot contain line breaks.", doc };
  }

  const maxLen = Math.min(target.labelField.maxLength ?? MAX_TEXT_LENGTH_V3, MAX_TEXT_LENGTH_V3);
  if (input.label.length > maxLen) {
    return { ok: false, error: `Button text must be ${maxLen} characters or fewer.`, doc };
  }

  const trimmedLabel = input.label.trim();
  if (!trimmedLabel) {
    if (!input.allowRemove || !isButtonRemovable(doc, input.address, registry)) {
      return { ok: false, error: `${target.labelField.label} cannot be empty.`, doc };
    }
  }

  const parsedLabel = parseScalarFieldValueV3(
    trimmedLabel ? input.label : "",
    target.labelField,
    target.slot.label,
  );
  if (!parsedLabel.ok) {
    return { ok: false, error: parsedLabel.reason, doc };
  }

  let normalizedConfig: ButtonConfigV3 | null = null;
  if (input.config !== null && input.config !== undefined) {
    const parsedConfig = parseButtonConfigV3(input.config, target.slot);
    if (!parsedConfig.ok) {
      return { ok: false, error: parsedConfig.reason, doc };
    }
    if (parsedConfig.value.link) {
      const destErr = validateButtonLinkDestination(
        parsedConfig.value.link,
        doc,
        input.address.pageId,
      );
      if (destErr) {
        return { ok: false, error: destErr, doc };
      }
    }
    normalizedConfig = normalizeButtonConfigV3(target.slot, parsedConfig.value) ?? null;
  }

  const validatedGroups: Record<string, ButtonGroupConfig | null> = {};
  if (input.groups) {
    const variantSpec = {
      id: target.variant.id,
      label: target.variant.label,
      props: [],
      buttons: target.variant.buttons ? [...target.variant.buttons] : undefined,
      buttonGroups: target.variant.buttonGroups ? [...target.variant.buttonGroups] : undefined,
    };
    for (const [groupId, groupCfg] of Object.entries(input.groups)) {
      const groupSpec = target.groupSpecs.find((g) => g.id === groupId);
      if (!groupSpec) {
        return { ok: false, error: `Unknown button group "${groupId}".`, doc };
      }
      if (groupCfg === null || groupCfg === undefined) {
        validatedGroups[groupId] = null;
        continue;
      }
      const parsedGroup = parseButtonGroups({ [groupId]: groupCfg }, variantSpec);
      if (!parsedGroup.ok) {
        return { ok: false, error: parsedGroup.reason, doc };
      }
      validatedGroups[groupId] = parsedGroup.value?.[groupId] ?? null;
    }
  }

  let next = doc;
  const labelVal = parsedLabel.value as string;
  if (target.role === "header") {
    next = updateChromeHeaderData(next, target.slot.labelKey, labelVal, registry);
    next = setChromeButtonConfig(next, "header", target.slot.id, normalizedConfig, registry);
  } else if (target.role === "footer") {
    next = updateChromeFooterData(next, target.slot.labelKey, labelVal, registry);
    next = setChromeButtonConfig(next, "footer", target.slot.id, normalizedConfig, registry);
  } else {
    next = updateSectionData(
      next,
      input.address.pageId,
      input.address.sectionId,
      target.slot.labelKey,
      labelVal,
      registry,
    );
    next = setButtonConfig(
      next,
      input.address.pageId,
      input.address.sectionId,
      target.slot.id,
      normalizedConfig,
      registry,
    );
  }

  for (const [groupId, groupCfg] of Object.entries(validatedGroups)) {
    if (target.role === "header" || target.role === "footer") {
      next = setChromeButtonGroupConfig(next, target.role, groupId, groupCfg, registry);
    } else {
      next = setButtonGroupConfig(
        next,
        input.address.pageId,
        input.address.sectionId,
        groupId,
        groupCfg,
        registry,
      );
    }
  }

  const parsedDoc = parseWebsiteDocumentV3(next, registry);
  if (!parsedDoc.ok) {
    return { ok: false, error: parsedDoc.reason, doc };
  }

  const afterSnap = buttonSnapshot(parsedDoc.doc, input.address, registry);
  if (afterSnap === beforeSnap) {
    return { ok: true, doc, changed: false };
  }
  return { ok: true, doc: parsedDoc.doc, changed: true };
}

export function resolveButtonGroupOrder(
  group: ButtonGroupSpec,
  config: ButtonGroupConfig | undefined,
): string[] {
  return orderedSlots(group, config);
}

export function parseButtonOpen(
  raw: unknown,
  state: { doc: WebsiteDocumentV3; pageId: string; selectable: boolean },
  registry: V3ComponentRegistry = defaultV3Registry,
): { address: ButtonAddress; tab: ButtonOpenTab } | null {
  if (!state.selectable || !raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const r = raw as Record<string, unknown>;
  if (r.type !== "v3-preview:button-open" || r.pageId !== state.pageId) return null;
  if (
    typeof r.pageId !== "string" ||
    typeof r.sectionId !== "string" ||
    typeof r.slotId !== "string" ||
    typeof r.tab !== "string" ||
    !BUTTON_OPEN_TABS.includes(r.tab as ButtonOpenTab)
  ) {
    return null;
  }

  const address: ButtonAddress = {
    pageId: r.pageId,
    sectionId: r.sectionId,
    slotId: r.slotId,
  };
  if (!resolveButtonTarget(state.doc, address, registry)) return null;

  return { address, tab: r.tab as ButtonOpenTab };
}
