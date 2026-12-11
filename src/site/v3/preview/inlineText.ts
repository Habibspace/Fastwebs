import { defaultV3Registry } from "../starterSchemas";
import {
  isProseTextField,
  MAX_TEXT_LENGTH_V3,
  MAX_MULTILINE_LENGTH_V3,
  type WebsiteDocumentV3,
  type ListItemV3,
} from "../types";
import {
  updateSectionData,
  updateListItem,
  updateChromeHeaderData,
  updateChromeFooterData,
  updateChromeListItem,
} from "../operations";
import {
  applyGlobalText,
  globalTextField,
  GLOBAL_TEXT_LIMITS,
  GLOBAL_TEXT_MULTILINE,
  readGlobalText,
  type GlobalTextField,
} from "./globalText";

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

  const variant = defaultV3Registry.getVariant(section.type, section.variant);
  const field = variant?.fields.find((f) => f.key === address.field);
  if (!field) return null;

  const scalar =
    field.kind === "list"
      ? field.itemFields.find((f) => f.key === address.itemField)
      : field;
  let value: unknown = section.data[address.field];
  if (field.kind === "list") {
    if (!address.itemId || !address.itemField || !Array.isArray(value)) return null;
    value = (value as ListItemV3[]).find((i) => i.id === address.itemId)?.[address.itemField];
  } else if (address.itemId !== undefined || address.itemField !== undefined) {
    return null;
  }

  if (!scalar || (scalar.kind !== "text" && scalar.kind !== "multiline") || typeof value !== "string") {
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
    (target.multiline || !/[\r\n]/.test(change.value))
    ? change
    : null;
}
