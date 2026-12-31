// Unified role-aware operations for Internal Section Studio.
// Delegates every edit through validated v3 document operations so header, footer,
// and body sections uphold the WebsiteDocumentV3 parse invariant.
// Pure TypeScript (zero React, zero DOM, zero Subframe dependencies).

import {
  addChromeListItem,
  addListItem,
  changeChromeFooterVariant,
  changeChromeHeaderVariant,
  changeVariant,
  duplicateSection,
  moveChromeListItem,
  moveListItem,
  removeChromeListItem,
  removeListItem,
  reorderChromeListItems,
  reorderListItems,
  setButtonConfig,
  setButtonGroupConfig,
  setChromeButtonConfig,
  setChromeButtonGroupConfig,
  setChromeSectionOption,
  setChromeSectionStyle,
  setSectionOption,
  setSectionStyle,
  updateChromeFooterData,
  updateChromeHeaderData,
  updateChromeListItem,
  updateListItem,
  updateSectionData,
} from "../operations";
import { buildStarterDataForVariant } from "../build";
import { inspectV3PitchBindings } from "../pitch";
import { MAX_SECTIONS_PER_PAGE_V3 } from "../types";
import type { V3ComponentRegistry } from "../registry";
import { defaultV3Registry } from "../starterSchemas";
import type {
  ButtonConfigV3,
  ButtonGroupConfig,
  ComponentRoleV3,
  ListFieldDefV3,
  ListItemV3,
  ScalarFieldDefV3,
  ScalarFieldValueV3,
  SectionDataV3,
  SectionDataValueV3,
  SectionInstanceV3,
  WebsiteDocumentV3,
} from "../types";
import type { SectionStyle } from "../../sharedTypes";
import { STUDIO_PAGE_ID } from "./sampleData";

export function getInspectedSection(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
): SectionInstanceV3 | undefined {
  if (role === "header") return doc.chrome.header;
  if (role === "footer") return doc.chrome.footer;
  const page = doc.pages.find((p) => p.id === pageId);
  return page?.sections.find((s) => s.id === sectionId);
}

export function updateInspectedData(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  key: string,
  value: SectionDataValueV3 | undefined,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header") return updateChromeHeaderData(doc, key, value, registry);
  if (role === "footer") return updateChromeFooterData(doc, key, value, registry);
  return updateSectionData(doc, pageId, sectionId, key, value, registry);
}

export function setInspectedOption(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  key: string,
  value: string | number | boolean,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return setChromeSectionOption(doc, role, key, value, registry);
  }
  return setSectionOption(doc, pageId, sectionId, key, value, registry);
}

export function setInspectedStyle(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  stylePatch: SectionStyle,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return setChromeSectionStyle(doc, role, stylePatch);
  }
  return setSectionStyle(doc, pageId, sectionId, stylePatch);
}

export function setInspectedButton(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  slotId: string,
  config: ButtonConfigV3 | null,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return setChromeButtonConfig(doc, role, slotId, config, registry);
  }
  return setButtonConfig(doc, pageId, sectionId, slotId, config, registry);
}

export function setInspectedButtonGroup(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  groupId: string,
  config: ButtonGroupConfig | null,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return setChromeButtonGroupConfig(doc, role, groupId, config, registry);
  }
  return setButtonGroupConfig(doc, pageId, sectionId, groupId, config, registry);
}

export function changeInspectedVariant(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  nextVariantId: string,
  starterData?: SectionDataV3,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header") return changeChromeHeaderVariant(doc, nextVariantId, { starterData, registry });
  if (role === "footer") return changeChromeFooterVariant(doc, nextVariantId, { starterData, registry });
  return changeVariant(doc, pageId, sectionId, nextVariantId, { starterData, registry });
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) &&
      a.length === b.length && a.every((value, index) => sameValue(value, b[index]));
  }
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  return Object.keys(left).length === Object.keys(right).length &&
    Object.keys(left).every(key => Object.hasOwn(right, key) && sameValue(left[key], right[key]));
}

export interface InspectedVariantImpact {
  nextDoc: WebsiteDocumentV3;
  changed: string[];
  introduced: string[];
  keeps: number;
  canKeepCopy: boolean;
}

/** Compare the actual validated projection, not merely the schema names. No mutation. */
export function inspectVariantSwitch(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  nextVariantId: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): InspectedVariantImpact | null {
  const original = getInspectedSection(doc, role, pageId, sectionId);
  if (!original || original.id !== sectionId || original.variant === nextVariantId) return null;
  const starter = buildStarterDataForVariant(original.type, nextVariantId, registry, doc);
  const nextDoc = changeInspectedVariant(doc, role, pageId, sectionId, nextVariantId, starter, registry);
  const next = getInspectedSection(nextDoc, role, pageId, sectionId);
  if (!next || next.variant !== nextVariantId) return null;
  const before = registry.getVariant(original.type, original.variant);
  const after = registry.getVariant(original.type, nextVariantId);
  if (!before || !after) return null;

  const changed: string[] = [];
  const introduced: string[] = [];
  let keeps = 0;
  for (const field of before.fields) {
    const previous = original.data[field.key];
    if (previous === undefined || previous === "" || (Array.isArray(previous) && previous.length === 0)) continue;
    if (sameValue(previous, next.data[field.key])) keeps++;
    else changed.push(field.label);
  }
  for (const field of after.fields) {
    const incoming = next.data[field.key];
    if (original.data[field.key] === undefined && incoming !== undefined && incoming !== "" &&
        (!Array.isArray(incoming) || incoming.length > 0)) introduced.push(field.label);
  }
  for (const option of before.options ?? []) {
    const value = original.options?.[option.key];
    if (value === undefined) continue;
    const target = after.options?.find(opt => opt.key === option.key);
    if (!target || value !== (next.options?.[option.key] ?? target.defaultValue)) changed.push(option.label);
  }
  for (const slot of before.buttons ?? []) {
    const buttons = original.buttons?.[slot.id];
    if (buttons && !sameValue(buttons, next.buttons?.[slot.id])) changed.push(slot.label + " settings");
  }
  if (!sameValue(original.buttonGroups, next.buttonGroups)) changed.push("Button group settings");
  if (!sameValue(original.motion, next.motion) || !sameValue(original.elementMotion, next.elementMotion)) changed.push("Entrance motion");
  if (!sameValue(original.enquiryDelivery, next.enquiryDelivery)) changed.push("Enquiry delivery");
  const previouslyBound = new Set(inspectV3PitchBindings(doc, registry)
    .filter(binding => binding.status === "bound").map(binding => binding.key));
  const brokenBindings = inspectV3PitchBindings(nextDoc, registry)
    .filter(binding => binding.status === "invalid" && previouslyBound.has(binding.key));
  if (brokenBindings.length) changed.push("Pitch fields: " + brokenBindings.map(binding => binding.label).join(", "));
  return {
    nextDoc,
    changed: [...new Set(changed)],
    introduced: [...new Set(introduced)],
    keeps,
    canKeepCopy: role === "body" &&
      (doc.pages.find(page => page.id === pageId)?.sections.length ?? MAX_SECTIONS_PER_PAGE_V3) < MAX_SECTIONS_PER_PAGE_V3,
  };
}

/** Keep an adjacent copy of the previous layout in the same immutable history commit. */
export function applyInspectedVariantSwitch(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  originalVariant: string,
  nextVariantId: string,
  keepCopy: boolean,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (getInspectedSection(doc, role, pageId, sectionId)?.variant !== originalVariant) return doc;
  const impact = inspectVariantSwitch(doc, role, pageId, sectionId, nextVariantId, registry);
  if (!impact) return doc;
  if (!keepCopy) return impact.nextDoc;
  if (!impact.canKeepCopy) return doc;
  const copied = duplicateSection(doc, pageId, sectionId, registry);
  if (copied === doc) return doc;
  const updated = inspectVariantSwitch(copied, role, pageId, sectionId, nextVariantId, registry);
  return updated?.nextDoc ?? doc;
}

export function addInspectedListItem(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  itemInput: Omit<ListItemV3, "id"> & { id?: string },
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return addChromeListItem(doc, role, fieldKey, itemInput, registry);
  }
  return addListItem(doc, pageId, sectionId, fieldKey, itemInput, registry);
}

export function updateInspectedListItem(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  itemId: string,
  patch: Partial<Record<string, ScalarFieldValueV3 | undefined>>,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return updateChromeListItem(doc, role, fieldKey, itemId, patch, registry);
  }
  return updateListItem(doc, pageId, sectionId, fieldKey, itemId, patch, registry);
}

export function removeInspectedListItem(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  itemId: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return removeChromeListItem(doc, role, fieldKey, itemId, registry);
  }
  return removeListItem(doc, pageId, sectionId, fieldKey, itemId, registry);
}

export function moveInspectedListItem(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  itemId: string,
  direction: -1 | 1,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return moveChromeListItem(doc, role, fieldKey, itemId, direction, registry);
  }
  return moveListItem(doc, pageId, sectionId, fieldKey, itemId, direction, registry);
}

export function reorderInspectedListItems(
  doc: WebsiteDocumentV3,
  role: ComponentRoleV3,
  pageId: string,
  sectionId: string,
  fieldKey: string,
  orderedItemIds: readonly string[],
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  if (role === "header" || role === "footer") {
    return reorderChromeListItems(doc, role, fieldKey, orderedItemIds, registry);
  }
  return reorderListItems(doc, pageId, sectionId, fieldKey, orderedItemIds, registry);
}

function defaultScalarForNewItem(
  field: ScalarFieldDefV3,
  nextIndex: number,
  doc?: WebsiteDocumentV3,
): ScalarFieldValueV3 {
  switch (field.kind) {
    case "text":
      return `New ${field.label} ${nextIndex}`;
    case "multiline":
      return "Concise supporting description for this entry.";
    case "select":
      return field.defaultValue ?? field.choices[0]?.value ?? "";
    case "icon":
      return field.choices?.[0] ?? "check";
    case "media":
      return {
        url: "/v3-demo/atelier-split.jpg",
        alt: "Architectural studio study",
        focalPoint: { x: 0.5, y: 0.5 },
      };
    case "link": {
      const kind = field.allowedTypes?.[0] ?? "page";
      const fallbackPageId = doc?.homePageId ?? STUDIO_PAGE_ID;
      const fallbackSectionId = doc?.pages[0]?.sections[0]?.id ?? "sec-studio";
      if (kind === "page") return { type: "page", value: fallbackPageId };
      if (kind === "section") {
        return { type: "section", value: fallbackSectionId, pageId: fallbackPageId };
      }
      if (kind === "phone") return { type: "phone", value: doc?.brand.phone || "+1 (503) 555-0148" };
      if (kind === "email") {
        return { type: "email", value: doc?.brand.email || "hello@example.com" };
      }
      return { type: "url", value: "https://example.com" };
    }
  }
}

export function buildDefaultListItem(
  field: ListFieldDefV3,
  existing: readonly ListItemV3[],
  doc?: WebsiteDocumentV3,
): Omit<ListItemV3, "id"> {
  const nextIndex = existing.length + 1;
  const out: Record<string, ScalarFieldValueV3> = {};
  for (const sub of field.itemFields) {
    if (sub.required === false) continue;
    out[sub.key] = defaultScalarForNewItem(sub, nextIndex, doc);
  }
  return out;
}
