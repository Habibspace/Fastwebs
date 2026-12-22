import { getListItemFieldDisplayDefault, getScalarFieldDisplayDefault } from "../contentDefaults";
import { menuCategoryTitle } from "../menuCategories";
import { defaultV3Registry } from "../starterSchemas";
import {
  isProseTextField,
  MAX_TEXT_LENGTH_V3,
  MAX_MULTILINE_LENGTH_V3,
  type WebsiteDocumentV3,
  type ListItemV3,
} from "../types";
import {
  findNavItem,
  renameMenuCategory,
  updateSectionData,
  updateListItem,
  updateChromeHeaderData,
  updateChromeFooterData,
  updateChromeListItem,
  updateNavItem,
} from "../operations";
import {
  applyGlobalText,
  globalTextField,
  GLOBAL_TEXT_LIMITS,
  GLOBAL_TEXT_MULTILINE,
  readGlobalText,
  type GlobalTextField,
} from "./globalText";

const MAX_NAV_LABEL_LENGTH_V3 = 120;
const NAV_LABEL_FIELD_PATTERN = /^nav\.([A-Za-z0-9][A-Za-z0-9_-]{0,79})\.label$/;

function resolveNavLabelId(field: string): string | null {
  const match = NAV_LABEL_FIELD_PATTERN.exec(field);
  return match ? match[1] : null;
}

export interface InlineTextAddress {
  pageId: string;
  sectionId: string;
  field: string;
  itemId?: string;
  itemField?: string;
}

export interface InlineTextTarget extends InlineTextAddress {
  value: string;
  multiline: boolean;
  maxLength: number;
  variant: string;
  globalField?: GlobalTextField;
  navItemId?: string;
  menuCategoryAnchorId?: string;
}

export function resolveInlineText(
  doc: WebsiteDocumentV3,
  address: InlineTextAddress,
): InlineTextTarget | null {
  const page = doc.pages.find((p) => p.id === address.pageId);
  if (!page) return null;

  const section =
    page.sections.find((s) => s.id === address.sectionId) ??
    (doc.chrome.header.id === address.sectionId
      ? doc.chrome.header
      : doc.chrome.footer.id === address.sectionId
        ? doc.chrome.footer
        : undefined);
  if (!section) return null;

  const globalField = globalTextField(address.field);
  if (globalField) {
    if (address.itemId !== undefined || address.itemField !== undefined) {
      return null;
    }
    return {
      ...address,
      globalField,
      value: readGlobalText(doc, globalField),
      multiline: GLOBAL_TEXT_MULTILINE[globalField],
      maxLength: GLOBAL_TEXT_LIMITS[globalField],
      variant: section.variant,
    };
  }

  const navId = resolveNavLabelId(address.field);
  if (navId) {
    if (
      address.itemId !== undefined ||
      address.itemField !== undefined ||
      (section.id !== doc.chrome.header.id && section.id !== doc.chrome.footer.id)
    ) {
      return null;
    }
    const navItem = findNavItem(doc.chrome.navigation, navId);
    if (!navItem) return null;
    return {
      ...address,
      navItemId: navItem.id,
      value: navItem.label,
      multiline: false,
      maxLength: MAX_NAV_LABEL_LENGTH_V3,
      variant: section.variant,
    };
  }

  const menuCategory = /^menuCategory\.([A-Za-z0-9][A-Za-z0-9_-]{0,79})$/.exec(address.field);
  if (menuCategory) {
    if (
      address.itemId !== undefined ||
      address.itemField !== undefined ||
      section.type !== "industry.menu" ||
      section.variant !== "categories" ||
      !Array.isArray(section.data.items)
    ) return null;
    const anchor = section.data.items.find((item) => item.id === menuCategory[1]);
    if (!anchor) return null;
    return {
      ...address,
      menuCategoryAnchorId: anchor.id,
      value: menuCategoryTitle(anchor.category),
      multiline: false,
      maxLength: MAX_TEXT_LENGTH_V3,
      variant: section.variant,
    };
  }

  const variant = defaultV3Registry.getVariant(section.type, section.variant);
  const field = variant?.fields.find((f) => f.key === address.field);
  if (!field) return null;

  const scalar =
    field.kind === "list"
      ? field.itemFields.find((f) => f.key === address.itemField)
      : field;
  if (!scalar || (scalar.kind !== "text" && scalar.kind !== "multiline")) {
    return null;
  }

  let value: unknown = section.data[address.field];
  if (field.kind === "list") {
    if (!address.itemId || !address.itemField || !Array.isArray(value)) return null;
    const list = value as ListItemV3[];
    const itemIndex = list.findIndex((i) => i.id === address.itemId);
    if (itemIndex === -1) return null;
    value = list[itemIndex][address.itemField];
    if (typeof value !== "string") {
      const spec = getListItemFieldDisplayDefault(section, address.field, address.itemField);
      if (!spec) return null;
      value = spec.resolveFallback(section, itemIndex);
    }
  } else {
    if (address.itemId !== undefined || address.itemField !== undefined) {
      return null;
    }
    if (typeof value !== "string") {
      const spec = getScalarFieldDisplayDefault(section, address.field);
      if (!spec) return null;
      value = spec.resolveFallback(section);
    }
  }

  if (typeof value !== "string") {
    return null;
  }
  const multiline = isProseTextField(scalar);
  return {
    ...address,
    value,
    multiline,
    maxLength: Math.min(
      scalar.maxLength ?? Infinity,
      scalar.kind === "multiline" ? MAX_MULTILINE_LENGTH_V3 : MAX_TEXT_LENGTH_V3,
    ),
    variant: section.variant,
  };
}

export function resolveInlineFieldPath(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  path: string,
): InlineTextTarget | null {
  const match = /^([^.[\]]+)\[(\d+)\]\.([^.[\]]+)$/.exec(path);
  if (!match) return resolveInlineText(doc, { pageId, sectionId, field: path });
  const page = doc.pages.find((p) => p.id === pageId);
  const section =
    page?.sections.find((s) => s.id === sectionId) ??
    [doc.chrome.header, doc.chrome.footer].find((s) => s.id === sectionId);
  const list = section?.data[match[1]];
  const item = Array.isArray(list) ? list[Number(match[2])] : undefined;
  if (!item || typeof item !== "object" || typeof (item as { id?: unknown }).id !== "string") {
    return null;
  }
  return resolveInlineText(doc, {
    pageId,
    sectionId,
    field: match[1],
    itemId: (item as ListItemV3).id,
    itemField: match[3],
  });
}

export interface InlineTextChange extends InlineTextAddress {
  previous: string;
  variant: string;
  value: string;
}

export function applyInlineText(
  doc: WebsiteDocumentV3,
  change: InlineTextChange,
): WebsiteDocumentV3 {
  const target = resolveInlineText(doc, change);
  if (
    !target ||
    target.variant !== change.variant ||
    target.value !== change.previous ||
    typeof change.value !== "string"
  ) {
    return doc;
  }
  const value = change.value.replace(/\r\n?/g, "\n");
  if (value.length > target.maxLength || (!target.multiline && /\n/.test(value)) || value === target.value) {
    return doc;
  }
  if (target.globalField) {
    return applyGlobalText(doc, {
      field: target.globalField,
      previous: target.value,
      value,
    });
  }
  if (target.navItemId) {
    if (!value.trim()) return doc;
    return updateNavItem(doc, target.navItemId, { label: value });
  }
  if (target.menuCategoryAnchorId) {
    return renameMenuCategory(doc, target.pageId, target.sectionId, target.menuCategoryAnchorId, target.value, value);
  }
  const role =
    doc.chrome.header.id === target.sectionId
      ? "header"
      : doc.chrome.footer.id === target.sectionId
        ? "footer"
        : null;
  if (target.itemId && target.itemField) {
    const patch = { [target.itemField]: value };
    return role
      ? updateChromeListItem(doc, role, target.field, target.itemId, patch)
      : updateListItem(doc, target.pageId, target.sectionId, target.field, target.itemId, patch);
  }
  return role === "header"
    ? updateChromeHeaderData(doc, target.field, value)
    : role === "footer"
      ? updateChromeFooterData(doc, target.field, value)
      : updateSectionData(doc, target.pageId, target.sectionId, target.field, value);
}

export function parseInlineTextMessage(
  raw: unknown,
  state: { doc: WebsiteDocumentV3; pageId: string; selectable: boolean },
): InlineTextChange | null {
  if (!state.selectable || !raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.type !== "v3-preview:inline-text" || r.pageId !== state.pageId) return null;
  if (
    typeof r.pageId !== "string" ||
    typeof r.sectionId !== "string" ||
    typeof r.field !== "string" ||
    typeof r.previous !== "string" ||
    typeof r.variant !== "string" ||
    typeof r.value !== "string"
  ) {
    return null;
  }
  if (r.itemId !== undefined && typeof r.itemId !== "string") return null;
  if (r.itemField !== undefined && typeof r.itemField !== "string") return null;

  const normalizedValue = r.value.replace(/\r\n?/g, "\n");
  const change: InlineTextChange = {
    pageId: r.pageId,
    sectionId: r.sectionId,
    field: r.field,
    itemId: r.itemId,
    itemField: r.itemField,
    previous: r.previous,
    variant: r.variant,
    value: normalizedValue,
  };
  const target = resolveInlineText(state.doc, change);
  return target &&
    target.variant === change.variant &&
    target.value === change.previous &&
    change.value.length <= target.maxLength &&
    (target.multiline || !/[\r\n]/.test(change.value)) &&
    (!(target.navItemId || target.menuCategoryAnchorId) || Boolean(change.value.trim()))
    ? change
    : null;
}
