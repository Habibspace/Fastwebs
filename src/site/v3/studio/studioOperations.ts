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
