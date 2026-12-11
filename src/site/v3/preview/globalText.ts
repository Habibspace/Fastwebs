import { MAX_TEXT_LENGTH_V3, type WebsiteDocumentV3 } from "../types";
import { updateBrand } from "../operations";

export const GLOBAL_TEXT_FIELDS = ["name", "phone", "email", "address", "hours"] as const;
export type GlobalTextField = (typeof GLOBAL_TEXT_FIELDS)[number];

export const GLOBAL_TEXT_LIMITS: Record<GlobalTextField, number> = {
  name: MAX_TEXT_LENGTH_V3,
  phone: 200,
  email: 320,
  address: MAX_TEXT_LENGTH_V3,
  hours: MAX_TEXT_LENGTH_V3,
};

export const GLOBAL_TEXT_MULTILINE: Record<GlobalTextField, boolean> = {
  name: false,
  phone: false,
  email: false,
  address: true,
  hours: true,
};

export interface GlobalTextChange {
  field: GlobalTextField;
  previous: string;
  value: string;
}

export function globalTextField(path: string): GlobalTextField | null {
  if (typeof path !== "string" || !path.startsWith("brand.")) return null;
  const candidate = path.slice("brand.".length);
  return (GLOBAL_TEXT_FIELDS as readonly string[]).includes(candidate)
    ? (candidate as GlobalTextField)
    : null;
}

export function readGlobalText(doc: WebsiteDocumentV3, field: GlobalTextField): string {
  if (!(GLOBAL_TEXT_FIELDS as readonly string[]).includes(field)) return "";
  const val = doc.brand[field];
  return typeof val === "string" ? val : "";
}

export function applyGlobalText(
  doc: WebsiteDocumentV3,
  change: GlobalTextChange,
): WebsiteDocumentV3 {
  if (
    !(GLOBAL_TEXT_FIELDS as readonly string[]).includes(change.field) ||
    typeof change.previous !== "string" ||
    typeof change.value !== "string"
  ) {
    return doc;
  }

  const current = readGlobalText(doc, change.field);
  if (current !== change.previous) return doc;

  const value = change.value.replace(/\r\n?/g, "\n");
  const maxLength = GLOBAL_TEXT_LIMITS[change.field];
  const multiline = GLOBAL_TEXT_MULTILINE[change.field];
  if (value.length > maxLength || (!multiline && /\n/.test(value)) || value === current) {
    return doc;
  }

  return updateBrand(doc, { [change.field]: value });
}
