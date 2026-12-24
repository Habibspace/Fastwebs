import { normalizeWhatsApp } from "../forms/delivery";
// Pure TypeScript Pitch Mode contract for WebsiteDocumentV3.
// Dynamically inspects doc.pitchBindings against the active V3ComponentRegistry,
// validates all edits through immutable v3 operations, and never hardcodes template data.
// Zero React, DOM, or UI framework dependencies.

import { SOCIAL_KEYS } from "../sharedTypes";
import { updateBrand, updateListItem, updateSectionData } from "./operations";
import type { V3ComponentRegistry } from "./registry";
import { defaultV3Registry } from "./starterSchemas";
import {
  MAX_MULTILINE_LENGTH_V3,
  MAX_TEXT_LENGTH_V3,
  type BrandV3,
  type ListFieldDefV3,
  type ListItemV3,
  type PitchBindingV3,
  type ScalarFieldDefV3,
  type WebsiteDocumentV3,
} from "./types";
import { parseBrandV3, parseWebsiteDocumentV3 } from "./validate";

export type V3EditableBrandField =
  | "name"
  | "phone"
  | "whatsapp"
  | "email"
  | "address"
  | "hours"
  | (typeof SOCIAL_KEYS)[number];

const SCALAR_PATH_RE = /^([a-zA-Z][a-zA-Z0-9_]*)$/;
const LIST_ITEM_PATH_RE = /^([a-zA-Z][a-zA-Z0-9_]*)\[(\d+)\]\.([a-zA-Z][a-zA-Z0-9_]*)$/;

export type ParsedV3PitchPath =
  | { kind: "scalar"; fieldKey: string }
  | { kind: "list-item"; listKey: string; index: number; itemFieldKey: string };

export function parseV3PitchFieldPath(fieldPath: string): ParsedV3PitchPath | null {
  const trimmed = fieldPath.trim();
  const scalarMatch = SCALAR_PATH_RE.exec(trimmed);
  if (scalarMatch) {
    return { kind: "scalar", fieldKey: scalarMatch[1] };
  }
  const listMatch = LIST_ITEM_PATH_RE.exec(trimmed);
  if (listMatch) {
    const index = Number.parseInt(listMatch[2], 10);
    if (!Number.isSafeInteger(index) || index < 0) return null;
    return {
      kind: "list-item",
      listKey: listMatch[1],
      index,
      itemFieldKey: listMatch[3],
    };
  }
  return null;
}

export interface V3ResolvedBoundPitchField {
  status: "bound";
  key: string;
  label: string;
  binding: PitchBindingV3;
  pageId: string;
  pageTitle: string;
  sectionId: string;
  kind: "text" | "multiline";
  value: string;
  maxLength: number;
  required: boolean;
  itemId?: string;
}

export interface V3InvalidPitchField {
  status: "invalid";
  key: string;
  label: string;
  binding: PitchBindingV3;
  pageId: string;
  pageTitle: string;
  sectionId: string;
  kind: "text" | "multiline";
  value: "";
  reason: string;
}

export type V3PitchFieldState = V3ResolvedBoundPitchField | V3InvalidPitchField;

function maxLenForScalar(field: ScalarFieldDefV3): number {
  if (field.kind === "multiline") return field.maxLength ?? MAX_MULTILINE_LENGTH_V3;
  if (field.kind === "text") return field.maxLength ?? MAX_TEXT_LENGTH_V3;
  return MAX_TEXT_LENGTH_V3;
}

export function inspectV3PitchBinding(
  doc: WebsiteDocumentV3,
  key: string,
  binding: PitchBindingV3,
  registry: V3ComponentRegistry = defaultV3Registry,
): V3PitchFieldState {
  const fallbackLabel = binding.label?.trim() || key;
  const page = doc.pages.find((p) => p.id === binding.pageId);
  if (!page) {
    return {
      status: "invalid",
      key,
      label: fallbackLabel,
      binding,
      pageId: binding.pageId,
      pageTitle: "Unavailable page",
      sectionId: binding.sectionId,
      kind: "text",
      value: "",
      reason: "The target page for this field is no longer on this website.",
    };
  }

  const section = page.sections.find((s) => s.id === binding.sectionId);
  if (!section) {
    return {
      status: "invalid",
      key,
      label: fallbackLabel,
      binding,
      pageId: page.id,
      pageTitle: page.title,
      sectionId: binding.sectionId,
      kind: "text",
      value: "",
      reason: `The target section is no longer on the ${page.title} page.`,
    };
  }

  const variant = registry.getVariant(section.type, section.variant);
  if (!variant) {
    return {
      status: "invalid",
      key,
      label: fallbackLabel,
      binding,
      pageId: page.id,
      pageTitle: page.title,
      sectionId: section.id,
      kind: "text",
      value: "",
      reason: "This section layout is not available in the current editor.",
    };
  }

  const parsedPath = parseV3PitchFieldPath(binding.fieldPath);
  if (!parsedPath) {
    return {
      status: "invalid",
      key,
      label: fallbackLabel,
      binding,
      pageId: page.id,
      pageTitle: page.title,
      sectionId: section.id,
      kind: "text",
      value: "",
      reason: "This field binding cannot be mapped to editable content.",
    };
  }

  if (parsedPath.kind === "scalar") {
    const field = variant.fields.find((f) => f.key === parsedPath.fieldKey);
    if (!field || (field.kind !== "text" && field.kind !== "multiline")) {
      return {
        status: "invalid",
        key,
        label: fallbackLabel,
        binding,
        pageId: page.id,
        pageTitle: page.title,
        sectionId: section.id,
        kind: "text",
        value: "",
        reason: "This layout does not support editing this text field here.",
      };
    }

    const rawValue = section.data[field.key];
    return {
      status: "bound",
      key,
      label: binding.label?.trim() || field.label,
      binding,
      pageId: page.id,
      pageTitle: page.title,
      sectionId: section.id,
      kind: field.kind,
      value: typeof rawValue === "string" ? rawValue : "",
      maxLength: maxLenForScalar(field),
      required: field.required !== false,
    };
  }

  const listField = variant.fields.find(
    (f): f is ListFieldDefV3 => f.key === parsedPath.listKey && f.kind === "list",
  );
  const subField = listField?.itemFields.find((f) => f.key === parsedPath.itemFieldKey);
  if (!listField || !subField || (subField.kind !== "text" && subField.kind !== "multiline")) {
    return {
      status: "invalid",
      key,
      label: fallbackLabel,
      binding,
      pageId: page.id,
      pageTitle: page.title,
      sectionId: section.id,
      kind: "text",
      value: "",
      reason: "This layout does not support editing this item here.",
    };
  }

  const rawList = section.data[listField.key];
  const items = Array.isArray(rawList) ? (rawList as ListItemV3[]) : [];
  const item = items[parsedPath.index];
  if (!item) {
    return {
      status: "invalid",
      key,
      label: fallbackLabel,
      binding,
      pageId: page.id,
      pageTitle: page.title,
      sectionId: section.id,
      kind: subField.kind,
      value: "",
      reason: `Item ${parsedPath.index + 1} is no longer present in this section.`,
    };
  }

  const rawValue = item[subField.key];
  return {
    status: "bound",
    key,
    label: binding.label?.trim() || `${subField.label} ${parsedPath.index + 1}`,
    binding,
    pageId: page.id,
    pageTitle: page.title,
    sectionId: section.id,
    kind: subField.kind,
    value: typeof rawValue === "string" ? rawValue : "",
    maxLength: maxLenForScalar(subField),
    required: subField.required !== false,
    itemId: item.id,
  };
}

export function inspectV3PitchBindings(
  doc: WebsiteDocumentV3,
  registry: V3ComponentRegistry = defaultV3Registry,
): V3PitchFieldState[] {
  const entries = Object.entries(doc.pitchBindings ?? {});
  return entries.map(([key, binding]) => inspectV3PitchBinding(doc, key, binding, registry));
}

export interface V3PitchMutationSuccess {
  ok: true;
  doc: WebsiteDocumentV3;
}

export interface V3PitchMutationFailure {
  ok: false;
  doc: WebsiteDocumentV3;
  reason: string;
}

export type V3PitchMutationResult = V3PitchMutationSuccess | V3PitchMutationFailure;

export function updateV3PitchBinding(
  doc: WebsiteDocumentV3,
  bindingKey: string,
  nextValue: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): V3PitchMutationResult {
  const binding = doc.pitchBindings?.[bindingKey];
  if (!binding) {
    return { ok: false, doc, reason: "This field is not configured on this website." };
  }

  const state = inspectV3PitchBinding(doc, bindingKey, binding, registry);
  if (state.status !== "bound") {
    return { ok: false, doc, reason: state.reason };
  }

  if (typeof nextValue !== "string") {
    return { ok: false, doc, reason: "Text value is required." };
  }

  if (nextValue.length > state.maxLength) {
    return {
      ok: false,
      doc,
      reason: `Keep this field within ${state.maxLength.toLocaleString()} characters.`,
    };
  }

  if (nextValue === state.value) {
    return { ok: true, doc };
  }

  const parsedPath = parseV3PitchFieldPath(binding.fieldPath);
  if (!parsedPath) {
    return { ok: false, doc, reason: "Unable to resolve field path." };
  }

  const nextDoc =
    parsedPath.kind === "scalar"
      ? updateSectionData(doc, state.pageId, state.sectionId, parsedPath.fieldKey, nextValue, registry)
      : state.itemId
        ? updateListItem(
            doc,
            state.pageId,
            state.sectionId,
            parsedPath.listKey,
            state.itemId,
            { [parsedPath.itemFieldKey]: nextValue },
            registry,
          )
        : doc;

  if (nextDoc === doc) {
    return { ok: false, doc, reason: "Change could not be applied to this section." };
  }

  const validated = parseWebsiteDocumentV3(nextDoc, registry);
  if (!validated.ok) {
    return { ok: false, doc, reason: validated.reason };
  }

  return { ok: true, doc: validated.doc };
}

const BRAND_FIELD_MAX_LENGTH: Record<V3EditableBrandField, number> = {
  name: MAX_TEXT_LENGTH_V3,
  whatsapp: 48,
  phone: 200,
  email: 320,
  address: MAX_TEXT_LENGTH_V3,
  hours: MAX_TEXT_LENGTH_V3,
  linkedin: MAX_TEXT_LENGTH_V3,
  instagram: MAX_TEXT_LENGTH_V3,
  facebook: MAX_TEXT_LENGTH_V3,
};

export function updateV3BrandField(
  doc: WebsiteDocumentV3,
  field: V3EditableBrandField,
  value: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): V3PitchMutationResult {
  if (typeof value !== "string") {
    return { ok: false, doc, reason: "Value must be text." };
  }

  const max = BRAND_FIELD_MAX_LENGTH[field];
  if (value.length > max) {
    return {
      ok: false,
      doc,
      reason: `Keep this field within ${max.toLocaleString()} characters.`,
    };
  }

  if(field==="whatsapp" && value && !normalizeWhatsApp(value)) {
    return { ok:false,doc,reason:"Use the full WhatsApp number with country code, starting with +." };
  }
  const currentValue = doc.brand[field] ?? "";
  if (value === currentValue) {
    return { ok: true, doc };
  }

  const nextDoc = updateBrand(doc, { [field]: value });
  if (nextDoc === doc) {
    return { ok: false, doc, reason: "Unable to update business detail." };
  }

  const validated = parseWebsiteDocumentV3(nextDoc, registry);
  if (!validated.ok) {
    return { ok: false, doc, reason: validated.reason };
  }

  return { ok: true, doc: validated.doc };
}

export function updateV3BrandIdentity(
  doc: WebsiteDocumentV3,
  patch: Partial<Pick<BrandV3, "logo" | "logoMode">>,
  registry: V3ComponentRegistry = defaultV3Registry,
): V3PitchMutationResult {
  const candidate: Record<string, unknown> = { ...doc.brand, ...patch };
  for (const [k, v] of Object.entries(candidate)) {
    if (v === undefined) delete candidate[k];
  }
  const parsedBrand = parseBrandV3(candidate);
  if (!parsedBrand.ok) {
    return { ok: false, doc, reason: parsedBrand.reason };
  }

  const nextDoc = updateBrand(doc, patch);
  const validated = parseWebsiteDocumentV3(nextDoc, registry);
  if (!validated.ok) {
    return { ok: false, doc, reason: validated.reason };
  }
  return { ok: true, doc: validated.doc };
}
