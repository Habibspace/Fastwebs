// Pure helpers for structured `contactRows` in `core.contact` (directory and enquiry variants).
// Zero React, zero DOM, zero circular imports against validate/blueprint.

import type { SocialKey } from "../sharedTypes";
import { safeImageUrl } from "../urls";
import { interpolateBrandTokens } from "./theme";
import {
  LINK_TYPES_V3,
  type BrandV3,
  type LinkTargetV3,
  type LinkTypeV3,
  type ListItemV3,
  type SectionDataV3,
  type SectionInstanceV3,
  type WebsiteDocumentV3,
} from "./types";

export const CONTACT_ROW_SOURCES = [
  "address",
  "phone",
  "email",
  "hours",
  "linkedin",
  "instagram",
  "facebook",
  "custom",
] as const;

export type ContactRowSource = (typeof CONTACT_ROW_SOURCES)[number];

export interface ContactRowPreset {
  id: string;
  label: string;
  source: ContactRowSource;
  defaultLabel?: string;
  description: string;
}

export const CONTACT_ROW_PRESETS: readonly ContactRowPreset[] = [
  {
    id: "address",
    label: "Address",
    source: "address",
    description: "Uses your shared business address",
  },
  {
    id: "phone",
    label: "Telephone",
    source: "phone",
    description: "Uses your shared phone number",
  },
  {
    id: "email",
    label: "Email",
    source: "email",
    description: "Uses your shared email address",
  },
  {
    id: "hours",
    label: "Hours",
    source: "hours",
    description: "Uses your shared opening hours",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    source: "linkedin",
    description: "Uses your shared LinkedIn profile",
  },
  {
    id: "instagram",
    label: "Instagram",
    source: "instagram",
    description: "Uses your shared Instagram profile",
  },
  {
    id: "facebook",
    label: "Facebook",
    source: "facebook",
    description: "Uses your shared Facebook page",
  },
  {
    id: "website",
    label: "Website link",
    source: "custom",
    defaultLabel: "Website",
    description: "Custom text and optional destination link",
  },
  {
    id: "custom",
    label: "Custom detail",
    source: "custom",
    defaultLabel: "Details",
    description: "Custom label, value, and optional link",
  },
];

export interface ResolvedContactRow {
  id: string;
  source: ContactRowSource;
  label: string;
  value: string;
  rawValue: string;
  link?: LinkTargetV3;
  isBound: boolean;
}

const CONTACT_ROW_SOURCE_SET = new Set<string>(CONTACT_ROW_SOURCES);
const LINK_TYPE_SET = new Set<string>(LINK_TYPES_V3);
const SOCIAL_SOURCE_SET = new Set<string>(["linkedin", "instagram", "facebook"]);
const DISALLOWED_URL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const PHONE_PATTERN = /^\+?[\d(][\d\s().-]{2,28}$/;
const EMAIL_PATTERN = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

const SOCIAL_BASE: Record<SocialKey, string> = {
  linkedin: "https://www.linkedin.com/in/",
  instagram: "https://www.instagram.com/",
  facebook: "https://www.facebook.com/",
};

function hasControlCharsLocal(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function isContactRowSource(value: unknown): value is ContactRowSource {
  return typeof value === "string" && CONTACT_ROW_SOURCE_SET.has(value);
}

export function isSocialContactRowSource(source: ContactRowSource): source is SocialKey {
  return SOCIAL_SOURCE_SET.has(source);
}

export function isContactRowsVariant(type: string, variantId: string): boolean {
  return type === "core.contact" && (
    variantId === "studio-directory" || variantId === "editorial-enquiry" || variantId === "editorial-contact"
  );
}

export function defaultContactRowLabel(source: ContactRowSource): string {
  switch (source) {
    case "address":
      return "Address";
    case "phone":
      return "Telephone";
    case "email":
      return "Email";
    case "hours":
      return "Hours";
    case "linkedin":
      return "LinkedIn";
    case "instagram":
      return "Instagram";
    case "facebook":
      return "Facebook";
    case "custom":
      return "Details";
  }
}

function readLegacyLabelValue(data: SectionDataV3 | undefined, key: string): string | undefined {
  if (!data) return undefined;
  const raw = data[key];
  return typeof raw === "string" ? raw : undefined;
}

/**
 * Derive legacy ordered contact rows from `section.options` and `section.data` scalar labels.
 * - `studio-directory`: address, phone, email, hours
 * - `editorial-enquiry`: email, phone, address
 * - Omitted scalar label omits `label` so default display label applies; explicit `""` stays `""`.
 */
export function legacyContactRows(
  section: Pick<SectionInstanceV3, "type" | "variant" | "options" | "data">,
): ListItemV3[] {
  if (!isContactRowsVariant(section.type, section.variant)) return [];

  const options = section.options ?? {};
  const data = section.data ?? {};

  const specs: readonly {
    source: ContactRowSource;
    optionKey: string;
    labelKey: string;
  }[] =
    section.variant === "editorial-enquiry"
      ? [
          { source: "email", optionKey: "showEmail", labelKey: "contactEmailLabel" },
          { source: "phone", optionKey: "showPhone", labelKey: "telephoneLabel" },
          { source: "address", optionKey: "showAddress", labelKey: "addressLabel" },
        ]
      : [
          { source: "address", optionKey: "showAddress", labelKey: "addressLabel" },
          { source: "phone", optionKey: "showPhone", labelKey: "telephoneLabel" },
          { source: "email", optionKey: "showEmail", labelKey: "contactEmailLabel" },
          { source: "hours", optionKey: "showHours", labelKey: "hoursLabel" },
        ];

  const rows: ListItemV3[] = [];
  for (const spec of specs) {
    if (options[spec.optionKey] === false) continue;
    const legacyLabel = readLegacyLabelValue(data, spec.labelKey);
    const row: ListItemV3 = {
      id: `row-${spec.source}`,
      source: spec.source,
      ...(legacyLabel !== undefined ? { label: legacyLabel } : {}),
    };
    rows.push(row);
  }
  return rows;
}

/**
 * Read `contactRows` from a section, falling back to `legacyContactRows` ONLY when
 * `section.data.contactRows` is `undefined` (preserving explicit `[]`).
 */
export function readContactRows(
  section: Pick<SectionInstanceV3, "type" | "variant" | "options" | "data">,
): ListItemV3[] {
  if (!isContactRowsVariant(section.type, section.variant)) return [];
  const raw = section.data?.contactRows;
  if (raw === undefined) {
    return legacyContactRows(section);
  }
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (entry): entry is ListItemV3 =>
      Boolean(entry) &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof (entry as { id?: unknown }).id === "string",
  );
}

function normalizeOptionalLinkTarget(value: unknown): LinkTargetV3 | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const obj = value as Record<string, unknown>;
  if (typeof obj.type !== "string" || !LINK_TYPE_SET.has(obj.type)) return undefined;
  if (typeof obj.value !== "string" || !obj.value.trim()) return undefined;
  if (obj.pageId !== undefined && typeof obj.pageId !== "string") return undefined;
  return {
    type: obj.type as LinkTypeV3,
    value: obj.value,
    ...(typeof obj.pageId === "string" && obj.pageId ? { pageId: obj.pageId } : {}),
  };
}

export function deriveSocialLinkTarget(
  source: SocialKey,
  rawValue: string,
): LinkTargetV3 | undefined {
  if (typeof rawValue !== "string" || hasControlCharsLocal(rawValue)) return undefined;
  const trimmed = rawValue.trim();
  if (!trimmed || trimmed.startsWith("//")) return undefined;

  if (DISALLOWED_URL_SCHEME.test(trimmed)) {
    if (!/^https?:\/\//i.test(trimmed) || /^data:/i.test(trimmed)) return undefined;
    const safe = safeImageUrl(trimmed);
    return safe ? { type: "url", value: safe } : undefined;
  }

  const handle = trimmed.replace(/^@+/, "").replace(/^\/+/, "");
  if (!handle || /[\s"'<>]/.test(handle)) return undefined;

  if (/^(?:www\.)?(?:linkedin\.com|instagram\.com|facebook\.com|fb\.com)\//i.test(handle)) {
    const safe = safeImageUrl(`https://${handle}`);
    return safe ? { type: "url", value: safe } : undefined;
  }

  const url =
    source === "linkedin" && (handle.startsWith("in/") || handle.startsWith("company/"))
      ? `https://www.linkedin.com/${handle}`
      : `${SOCIAL_BASE[source]}${handle}`;

  const safe = safeImageUrl(url);
  return safe ? { type: "url", value: safe } : undefined;
}

function isValidLinkTargetForDoc(
  link: LinkTargetV3 | undefined,
  doc?: WebsiteDocumentV3,
  currentPageId?: string,
): link is LinkTargetV3 {
  if (!link || typeof link.value !== "string" || hasControlCharsLocal(link.value)) return false;
  if (link.pageId !== undefined && (typeof link.pageId !== "string" || hasControlCharsLocal(link.pageId))) {
    return false;
  }
  const value = link.value.trim();
  if (!value) return false;

  switch (link.type) {
    case "page":
      return doc ? doc.pages.some((p) => p.id === value) : true;
    case "section": {
      if (!doc) return true;
      const targetPage = doc.pages.find((p) => p.id === (link.pageId ?? currentPageId ?? doc.homePageId));
      return Boolean(targetPage?.sections.some((s) => s.id === value));
    }
    case "url":
      return !/^data:/i.test(value) && Boolean(safeImageUrl(value));
    case "phone": {
      if (!PHONE_PATTERN.test(value)) return false;
      const digitCount = value.replace(/[^\d]/g, "").length;
      return digitCount >= 3;
    }
    case "email":
      return EMAIL_PATTERN.test(value);
    default:
      return false;
  }
}

export function readBoundBrandValue(brand: BrandV3, source: Exclude<ContactRowSource, "custom">): string {
  const val = brand[source];
  return typeof val === "string" ? val : "";
}

export function resolveContactRow(
  row: ListItemV3,
  doc: WebsiteDocumentV3,
  currentPageId: string = doc.homePageId,
): ResolvedContactRow {
  const source: ContactRowSource = isContactRowSource(row.source) ? row.source : "custom";
  const isBound = source !== "custom";
  const label =
    typeof row.label === "string"
      ? interpolateBrandTokens(row.label, doc.brand)
      : defaultContactRowLabel(source);

  const rawValue = isBound
    ? readBoundBrandValue(doc.brand, source)
    : typeof row.value === "string"
      ? interpolateBrandTokens(row.value, doc.brand)
      : "";
  const value = rawValue.trim();

  let link: LinkTargetV3 | undefined;
  const explicitLink = normalizeOptionalLinkTarget(row.link);
  if (explicitLink) {
    if (isValidLinkTargetForDoc(explicitLink, doc, currentPageId)) {
      link = explicitLink;
    }
  } else if (value) {
    if (source === "phone") {
      const candidate: LinkTargetV3 = { type: "phone", value };
      if (isValidLinkTargetForDoc(candidate, doc, currentPageId)) link = candidate;
    } else if (source === "email") {
      const candidate: LinkTargetV3 = { type: "email", value };
      if (isValidLinkTargetForDoc(candidate, doc, currentPageId)) link = candidate;
    } else if (isSocialContactRowSource(source)) {
      const candidate = deriveSocialLinkTarget(source, value);
      if (candidate && isValidLinkTargetForDoc(candidate, doc, currentPageId)) link = candidate;
    }
  }

  return {
    id: row.id,
    source,
    label,
    value,
    rawValue,
    ...(link ? { link } : {}),
    isBound,
  };
}

export function buildContactRowPreset(presetIdOrSource: string): Omit<ListItemV3, "id"> {
  const byId = CONTACT_ROW_PRESETS.find((p) => p.id === presetIdOrSource);
  const preset =
    byId ??
    (isContactRowSource(presetIdOrSource)
      ? CONTACT_ROW_PRESETS.find((p) => p.source === presetIdOrSource)
      : undefined) ??
    CONTACT_ROW_PRESETS[CONTACT_ROW_PRESETS.length - 1];

  return {
    source: preset.source,
    ...(preset.defaultLabel !== undefined ? { label: preset.defaultLabel } : {}),
    ...(preset.source === "custom" ? { value: "" } : {}),
  };
}
