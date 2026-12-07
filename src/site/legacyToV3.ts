// Deterministic, lossless-gated V2 -> V3 website document converter.
// Converts legacy SiteDocument (schemaVersion: 2) into validated WebsiteDocumentV3 (schemaVersion: 3)
// using registered V3 blueprints, V3 component schemas, and strict parseWebsiteDocumentV3 verification.
// Declines cleanly with explicit limitations[] whenever a V2 document contains unsupported variants or customizations.

import { isHexColour } from "./brandtheme";
import { findThemePreset } from "./themeCatalogue";
import {
  SOCIAL_KEYS,
  type Brand,
  type BrandTheme,
  type ButtonConfig,
  type ButtonGroupConfig,
  type SectionStyle,
  type SiteHeadingFont,
  type SiteTheme,
} from "./sharedTypes";
import {
  defaultV3Registry,
  getV3BlueprintEntry,
  inspectV3PitchBinding,
  materializeBlueprint,
  parseWebsiteDocumentV3,
  SCHEMA_VERSION_V3,
  V3_ID_PATTERN,
  type ButtonConfigV3,
  type LinkTargetV3,
  type ListItemV3,
  type PageDocumentV3,
  type PitchBindingV3,
  type SectionDataV3,
  type SectionInstanceV3,
  type TemplateBlueprintV3,
  type V3ComponentRegistry,
  type WebsiteDocumentV3,
} from "./v3";

export interface LegacySectionInstance {
  id: string;
  type: string;
  variant: string;
  props: Record<string, string>;
  style?: SectionStyle;
  buttons?: Record<string, ButtonConfig>;
  buttonGroups?: Record<string, ButtonGroupConfig>;
}

export interface LegacyPageCopy {
  eyebrow: string;
  title: string;
  lastUpdated: string;
  intro: string;
  sections: { heading: string; body: string }[];
}

export interface LegacySiteDocument {
  schemaVersion: 2;
  websiteId: string;
  templateId: string;
  theme?: SiteTheme;
  headingFont?: SiteHeadingFont;
  brandTheme?: BrandTheme;
  brand: Brand;
  sections: LegacySectionInstance[];
  pageCopy?: Record<string, LegacyPageCopy>;
}

interface LegacyTemplateHints {
  defaultTheme: SiteTheme;
  headerSectionIds: readonly string[];
  headerPages: readonly string[];
  pitchBindings: Record<string, string>;
  servicesSixCardsDefaultLinkLabel?: string;
  footerBaselineProps: Record<string, string>;
}

const LEGACY_TEMPLATE_HINTS: Record<string, LegacyTemplateHints> = {
  smithdental: {
    defaultTheme: "light",
    headerSectionIds: ["services", "team", "testimonials", "location"],
    headerPages: [],
    pitchBindings: {
      eyebrow: "hero",
      headline: "hero",
      heroDescription: "hero",
      service1: "services",
      service2: "services",
      service3: "services",
    },
    servicesSixCardsDefaultLinkLabel: "Learn more →",
    footerBaselineProps: {
      link1: "Privacy",
      link2: "Terms",
      link3: "Accessibility",
      copyright: "© 2026 {{name}}. All rights reserved.",
    },
  },
  restaurant: {
    defaultTheme: "light",
    headerSectionIds: ["menu", "story", "gallery", "visit"],
    headerPages: [],
    pitchBindings: {
      eyebrow: "hero",
      headline: "hero",
      heroDescription: "hero",
      service1: "services",
      service2: "services",
      service3: "services",
    },
    footerBaselineProps: {
      description: "Wood-fired cooking in a small room with long tables. Dinner most nights, brunch on Sundays.",
      group1Title: "Eat",
      group1Link1: "Menu",
      group1Link2: "Reservations",
      group1Link3: "Private dining",
      group1Link4: "Gift cards",
      group2Title: "Visit",
      group2Link1: "Hours",
      group2Link2: "Directions",
      group2Link3: "Parking",
      group2Link4: "Accessibility",
      contactTitle: "Contact",
      newsletterLabel: "Letters from the oven",
      newsletterPlaceholder: "you@example.com",
      newsletterButton: "Subscribe",
      copyright: "© 2026 {{name}}. All rights reserved.",
      legalLink1: "Privacy",
      legalLink2: "Terms",
    },
  },
  legal: {
    defaultTheme: "light",
    headerSectionIds: ["practice", "approach", "team", "contact"],
    headerPages: [],
    pitchBindings: {
      eyebrow: "hero",
      headline: "hero",
      heroDescription: "hero",
      service1: "practice",
      service2: "practice",
      service3: "practice",
    },
    servicesSixCardsDefaultLinkLabel: "",
    footerBaselineProps: {
      description: "Hale & Mercer, Attorneys at Law. Considered counsel for individuals, families and owner-run businesses.",
      group1Title: "The firm",
      group1Link1: "Practice Areas",
      group1Link2: "Our Approach",
      group1Link3: "Attorneys",
      group1Link4: "Contact",
      group2Title: "Consultations",
      group2Link1: "Book a consultation",
      group2Link2: "Call the office",
      group2Link3: "Directions",
      group2Link4: "Office hours",
      contactTitle: "Contact",
      newsletterLabel: "Request a callback",
      newsletterPlaceholder: "Your email address",
      newsletterButton: "Request a call",
      copyright: "© 2026 {{name}}. All rights reserved.",
      legalLink1: "Privacy Policy",
      legalLink2: "Terms of Use",
    },
  },
  forma: {
    defaultTheme: "light",
    headerSectionIds: ["hero", "residences", "hero", "cta"],
    headerPages: ["studio", "residences", "journal", "contact"],
    pitchBindings: {
      eyebrow: "hero",
      headline: "hero",
      heroDescription: "hero",
      service1: "residences",
      service2: "residences",
      service3: "residences",
    },
    footerBaselineProps: {
      link1: "SPACES THAT MAKE A BRIGHTER TOMORROW",
      link2: "ARCHITECTURE / NATURE / PEOPLE",
      copyright: "© 2026 Forma",
    },
  },
};

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function hasUnsafeKeys(value: unknown, seen = new WeakSet<object>()): boolean {
  if (!value || typeof value !== "object") return false;
  if (seen.has(value)) return true;
  seen.add(value);
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeKeys(item, seen));
  }
  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key)) return true;
    if (hasUnsafeKeys((value as Record<string, unknown>)[key], seen)) return true;
  }
  return false;
}

function validateLegacyV2Candidate(
  raw: unknown,
): { ok: true; doc: LegacySiteDocument } | { ok: false; limitations: string[]; reason: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      limitations: ["Document must be a schemaVersion 2 SiteDocument."],
      reason: "Document is not a V2 SiteDocument.",
    };
  }
  if (hasUnsafeKeys(raw)) {
    const msg = "Document contains unsafe property names.";
    return { ok: false, limitations: [msg], reason: msg };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 2) {
    return {
      ok: false,
      limitations: ["Document must be a schemaVersion 2 SiteDocument."],
      reason: "Document is not a V2 SiteDocument.",
    };
  }
  if (typeof obj.websiteId !== "string" || !V3_ID_PATTERN.test(obj.websiteId)) {
    const msg = "Legacy document is missing a valid websiteId.";
    return { ok: false, limitations: [msg], reason: msg };
  }
  if (typeof obj.templateId !== "string" || !obj.templateId.trim()) {
    const msg = "Legacy document is missing templateId.";
    return { ok: false, limitations: [msg], reason: msg };
  }
  const brand = obj.brand as Record<string, unknown> | undefined;
  if (
    !brand ||
    typeof brand !== "object" ||
    Array.isArray(brand) ||
    typeof brand.name !== "string" ||
    typeof brand.phone !== "string" ||
    typeof brand.email !== "string"
  ) {
    const msg = "Legacy document has invalid brand details.";
    return { ok: false, limitations: [msg], reason: msg };
  }
  if (!Array.isArray(obj.sections)) {
    const msg = "Legacy document is missing sections.";
    return { ok: false, limitations: [msg], reason: msg };
  }
  for (const s of obj.sections) {
    if (!s || typeof s !== "object" || Array.isArray(s)) {
      const msg = "Legacy document contains a malformed section.";
      return { ok: false, limitations: [msg], reason: msg };
    }
    const sec = s as Record<string, unknown>;
    if (
      typeof sec.id !== "string" ||
      typeof sec.type !== "string" ||
      typeof sec.variant !== "string" ||
      !sec.props ||
      typeof sec.props !== "object" ||
      Array.isArray(sec.props) ||
      Object.values(sec.props).some((v) => typeof v !== "string")
    ) {
      const msg = `Legacy section "${typeof sec.id === "string" ? sec.id : "?"}" has malformed fields.`;
      return { ok: false, limitations: [msg], reason: msg };
    }
  }
  if (obj.pageCopy !== undefined) {
    if (!obj.pageCopy || typeof obj.pageCopy !== "object" || Array.isArray(obj.pageCopy)) {
      const msg = "Legacy document has malformed pageCopy.";
      return { ok: false, limitations: [msg], reason: msg };
    }
    for (const [k, copy] of Object.entries(obj.pageCopy as Record<string, unknown>)) {
      if (!copy) continue;
      if (typeof copy !== "object" || Array.isArray(copy)) {
        const msg = `Legacy pageCopy "${k}" is malformed.`;
        return { ok: false, limitations: [msg], reason: msg };
      }
      const c = copy as Record<string, unknown>;
      if (
        typeof c.eyebrow !== "string" ||
        typeof c.title !== "string" ||
        typeof c.lastUpdated !== "string" ||
        typeof c.intro !== "string" ||
        !Array.isArray(c.sections) ||
        c.sections.some(
          (item) =>
            !item ||
            typeof item !== "object" ||
            typeof (item as Record<string, unknown>).heading !== "string" ||
            typeof (item as Record<string, unknown>).body !== "string",
        )
      ) {
        const msg = `Legacy pageCopy "${k}" has malformed fields.`;
        return { ok: false, limitations: [msg], reason: msg };
      }
    }
  }
  return { ok: true, doc: raw as LegacySiteDocument };
}

export type LegacyConversionResult =
  | { ok: true; doc: WebsiteDocumentV3; notes: string[] }
  | { ok: false; limitations: string[]; reason: string };

export interface LegacyConversionOptions {
  createdAt?: string;
  registry?: V3ComponentRegistry;
}

const KNOWN_ADDRESS_LABELS = new Set(["address", "location", "studio address", "office address"]);
const KNOWN_PHONE_LABELS = new Set(["phone", "telephone", "tel", "call"]);
const KNOWN_EMAIL_LABELS = new Set(["email", "e-mail", "mail"]);
const KNOWN_SINGLE_HOURS_LABELS = new Set(["hours", "opening hours", "office hours", "practice hours"]);
const KNOWN_GROUPED_HOURS_LABELS = new Set([
  "mon – fri",
  "mon - fri",
  "monday – friday",
  "monday - friday",
  "monday to friday",
  "saturday",
  "sunday",
  "dinner",
  "brunch",
  "lunch",
  "weekends",
]);

function normalizeLabel(value: string | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function makeUniqueSectionId(
  preferred: string,
  reserved: Set<string>,
): string {
  const clean = preferred.replace(/[^A-Za-z0-9_-]/g, "-") || "section";
  if (!reserved.has(clean)) {
    reserved.add(clean);
    return clean;
  }
  let n = 2;
  while (reserved.has(`${clean}-${n}`)) n++;
  const next = `${clean}-${n}`;
  reserved.add(next);
  return next;
}

function findBlueprintPageId(
  blueprint: TemplateBlueprintV3,
  legacyPageKey: string | undefined,
): string | undefined {
  if (!legacyPageKey) return undefined;
  const normalized = legacyPageKey.trim().toLowerCase();
  if (!normalized) return undefined;
  const byExactId = blueprint.pages.find((p) => p.id.toLowerCase() === normalized || p.id.toLowerCase() === `page-${normalized}`);
  if (byExactId) return byExactId.id;
  const targetSlug = normalized.startsWith("/") ? normalized : `/${normalized}`;
  return blueprint.pages.find((p) => p.slug.toLowerCase() === targetSlug)?.id;
}

function convertLinkTarget(
  link: ButtonConfig["link"] | undefined,
  idMap: Map<string, string>,
  homePageId: string,
  context: string,
  limitations: string[],
): LinkTargetV3 | undefined {
  if (!link) return undefined;
  if (link.type === "section") {
    const mapped = idMap.get(link.value);
    if (!mapped) {
      limitations.push(`${context} links to section "${link.value}", which is missing on the converted page.`);
      return undefined;
    }
    return { type: "section", value: mapped, pageId: homePageId };
  }
  return { type: link.type, value: link.value };
}

function convertButtonConfig(
  raw: ButtonConfig | undefined,
  targetSectionType: string,
  targetVariantId: string,
  slotId: string,
  registry: V3ComponentRegistry,
  idMap: Map<string, string>,
  homePageId: string,
  context: string,
  limitations: string[],
  fallbackStyle?: ButtonConfigV3["style"],
  fallbackLink?: LinkTargetV3,
): ButtonConfigV3 | undefined {
  const slot = registry.getVariant(targetSectionType, targetVariantId)?.buttons?.find((b) => b.id === slotId);
  if (!slot) {
    if (raw && Object.keys(raw).length > 0) {
      limitations.push(`${context} cannot preserve "${slotId}" button settings in V3 ${targetSectionType}/${targetVariantId}.`);
    }
    return undefined;
  }

  if (raw) {
    for (const key of Object.keys(raw) as (keyof ButtonConfig)[]) {
      if (raw[key] === undefined) continue;
      const option = key === "customColor" ? "color" : key;
      if (!slot.supports.includes(option as (typeof slot.supports)[number])) {
        limitations.push(
          `${context} button "${slotId}" sets "${String(key)}", which is unsupported in V3 ${targetSectionType}/${targetVariantId}.`,
        );
      }
    }
  }

  const out: ButtonConfigV3 = {};
  if (raw?.style !== undefined) {
    out.style = raw.style;
  } else if (fallbackStyle !== undefined && fallbackStyle !== slot.defaults.style) {
    out.style = fallbackStyle;
  }
  if (raw?.shape !== undefined) out.shape = raw.shape;
  if (raw?.size !== undefined) out.size = raw.size;
  if (raw?.width !== undefined) out.width = raw.width;
  if (raw?.color !== undefined) {
    out.color = raw.color;
    if (raw.color === "custom" && raw.customColor !== undefined) {
      out.customColor = raw.customColor;
    }
  }
  if (raw?.icon !== undefined) out.icon = { ...raw.icon };

  if (raw?.link !== undefined) {
    const converted = convertLinkTarget(raw.link, idMap, homePageId, `${context} (${slotId})`, limitations);
    if (converted) out.link = converted;
  } else if (fallbackLink) {
    out.link = fallbackLink;
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

function collectLocationBrandData(
  bodySections: LegacySectionInstance[],
  brand: Brand,
  limitations: string[],
): {
  address?: string;
  hours?: string;
  hasAddress: boolean;
  hasPhone: boolean;
  hasEmail: boolean;
  hasHours: boolean;
} {
  const locations = bodySections.filter((s) => s.type === "location");
  if (locations.length === 0) {
    return { hasAddress: false, hasPhone: false, hasEmail: false, hasHours: false };
  }
  if (locations.length > 1) {
    limitations.push(
      `Multiple V2 location sections (${locations.length}) cannot map cleanly to a single V3 brand address/hours record without losing per-section details.`,
    );
    return { hasAddress: false, hasPhone: false, hasEmail: false, hasHours: false };
  }

  const loc = locations[0];
  let address: string | undefined;
  let hoursParts: string[] = [];
  let hasPhone = false;
  let hasEmail = false;

  for (let r = 1; r <= 4; r++) {
    const rawLabel = (loc.props[`row${r}Label`] ?? "").trim();
    const rawValue = (loc.props[`row${r}Value`] ?? "").trim();
    if (!rawLabel && !rawValue) continue;
    const norm = normalizeLabel(rawLabel);
    if (KNOWN_ADDRESS_LABELS.has(norm)) {
      if (address !== undefined) {
        limitations.push(`Duplicate address row "${rawLabel}" in location section "${loc.id}" cannot be stored in a single V3 brand address field.`);
      } else {
        address = rawValue;
      }
    } else if (KNOWN_PHONE_LABELS.has(norm)) {
      hasPhone = true;
      if (rawValue && rawValue !== "{{phone}}" && rawValue !== brand.phone) {
        limitations.push(
          `Location section "${loc.id}" specifies a custom phone ("${rawValue}") that differs from brand.phone ("${brand.phone}").`,
        );
      }
    } else if (KNOWN_EMAIL_LABELS.has(norm)) {
      hasEmail = true;
      if (rawValue && rawValue !== "{{email}}" && rawValue !== brand.email) {
        limitations.push(
          `Location section "${loc.id}" specifies a custom email ("${rawValue}") that differs from brand.email ("${brand.email}").`,
        );
      }
    } else if (KNOWN_SINGLE_HOURS_LABELS.has(norm)) {
      if (rawValue) hoursParts.push(rawValue);
    } else if (KNOWN_GROUPED_HOURS_LABELS.has(norm)) {
      if (rawValue) hoursParts.push(`${rawLabel} · ${rawValue}`);
    } else {
      limitations.push(
        `Location section "${loc.id}" row "${rawLabel}" uses an unrecognized custom label without an equivalent V3 brand contact field.`,
      );
    }
  }

  const hours = hoursParts.length > 0 ? hoursParts.join("\n") : undefined;
  return {
    address,
    hours,
    hasAddress: address !== undefined && address !== "",
    hasPhone,
    hasEmail,
    hasHours: hours !== undefined && hours !== "",
  };
}

function isSwappedFactsRowOrder(rows: { label: string; value: string }[]): boolean {
  if (rows.length === 0) return false;
  // Detect metric-first rows like row1Label="24", row1Value="RESIDENCES" (all labels start with digits, no values contain digits)
  return rows.every((r) => /^\d/.test(r.label.trim()) && !/\d/.test(r.value));
}

function resolveBlueprintFallbackLink(
  link: LinkTargetV3 | undefined,
  idMap: Map<string, string>,
  blueprint: TemplateBlueprintV3,
  validPageIds: Set<string>,
): LinkTargetV3 | undefined {
  if (!link) return undefined;
  if (link.type === "page") {
    return validPageIds.has(link.value) ? { type: "page", value: link.value } : undefined;
  }
  if (link.type === "section") {
    const targetPage = link.pageId ?? blueprint.homePageId;
    if (targetPage === blueprint.homePageId) {
      // Try exact V2 id match or mapped id
      const direct = idMap.get(link.value);
      if (direct) return { type: "section", value: direct, pageId: blueprint.homePageId };
      return undefined;
    }
    if (validPageIds.has(targetPage)) {
      return { ...link };
    }
    return undefined;
  }
  return { ...link };
}

function isSimpleDirectionsOnly(cfg: ButtonConfig | undefined): boolean {
  if (!cfg) return true;
  return (
    cfg.style === undefined &&
    cfg.shape === undefined &&
    cfg.size === undefined &&
    cfg.width === undefined &&
    cfg.color === undefined &&
    cfg.customColor === undefined &&
    cfg.icon === undefined
  );
}

/**
 * Deterministically convert a V2 SiteDocument into a validated WebsiteDocumentV3.
 * Returns `{ ok: false, limitations, reason }` instead of silently dropping customizations or falling back to defaults.
 */
export function convertV2ToV3Document(
  rawDoc: unknown,
  options: LegacyConversionOptions = {},
): LegacyConversionResult {
  const registry = options.registry ?? defaultV3Registry;
  const createdAt = options.createdAt ?? new Date().toISOString();
  const limitations: string[] = [];
  const notes: string[] = [];

  const candidateCheck = validateLegacyV2Candidate(rawDoc);
  if (!candidateCheck.ok) {
    return candidateCheck;
  }
  const doc = candidateCheck.doc;

  const bpEntry = getV3BlueprintEntry(doc.templateId);
  if (!bpEntry || !bpEntry.valid) {
    const msg = `No valid V3 blueprint exists for template "${doc.templateId}".`;
    return { ok: false, limitations: [msg], reason: msg };
  }
  const blueprint = bpEntry.blueprint;
  const templateHints = LEGACY_TEMPLATE_HINTS[doc.templateId.toLowerCase()];

  // Materialize a clean V3 scaffold strictly for secondary/layout pages, chrome defaults, and palette IDs.
  const scaffold = materializeBlueprint(blueprint, {
    websiteId: doc.websiteId,
    createdAt,
  });

  // 1. Design fidelity & custom brandTheme preset check
  if (doc.brandTheme) {
    if (!findThemePreset(doc.brandTheme.preset)) {
      limitations.push(`Brand theme preset "${doc.brandTheme.preset}" is not present in the theme catalogue.`);
    }
    if (doc.brandTheme.primary && !isHexColour(doc.brandTheme.primary)) {
      limitations.push(`Invalid custom primary colour "${doc.brandTheme.primary}".`);
    }
    if (doc.brandTheme.accent && !isHexColour(doc.brandTheme.accent)) {
      limitations.push(`Invalid custom accent colour "${doc.brandTheme.accent}".`);
    }
  }

  // 2. Partition V2 sections into header, body[], footer
  const headerSections = doc.sections.filter((s) => s.type === "header");
  const footerSections = doc.sections.filter((s) => s.type === "footer");
  const bodySections = doc.sections.filter((s) => s.type !== "header" && s.type !== "footer");

  if (headerSections.length !== 1) {
    limitations.push(`Expected exactly 1 header section in V2 document, found ${headerSections.length}.`);
  }
  if (footerSections.length !== 1) {
    limitations.push(`Expected exactly 1 footer section in V2 document, found ${footerSections.length}.`);
  }
  const v2Header = headerSections[0];
  const v2Footer = footerSections[0];

  // Reserve IDs used by chrome & secondary blueprint pages so home IDs never collide
  const reservedIds = new Set<string>();
  const secondaryPages: PageDocumentV3[] = scaffold.pages
    .filter((p) => p.id !== scaffold.homePageId)
    .map((p) => structuredClone(p));
  for (const p of secondaryPages) {
    for (const s of p.sections) reservedIds.add(s.id);
  }
  const headerV3Id = makeUniqueSectionId(scaffold.chrome.header.id, reservedIds);
  const footerV3Id = makeUniqueSectionId(scaffold.chrome.footer.id, reservedIds);
  const validPageIds = new Set(scaffold.pages.map((p) => p.id));

  // Pre-assign stable unique V3 section IDs for V2 sections so internal section links can resolve in a single pass
  const idMap = new Map<string, string>();
  const plannedHomeUnits: Array<
    | { kind: "single"; sec: LegacySectionInstance; v3Id: string }
    | { kind: "paired-portfolio"; titleSec: LegacySectionInstance; cardsSec: LegacySectionInstance; v3Id: string }
  > = [];

  for (let i = 0; i < bodySections.length; i++) {
    const sec = bodySections[i];
    if (sec.type === "page" && sec.variant === "title") {
      const next = bodySections[i + 1];
      if (next && next.type === "properties" && next.variant === "cards") {
        const v3Id = makeUniqueSectionId(next.id, reservedIds);
        idMap.set(sec.id, v3Id);
        idMap.set(next.id, v3Id);
        plannedHomeUnits.push({ kind: "paired-portfolio", titleSec: sec, cardsSec: next, v3Id });
        i++; // consume both
        continue;
      }
      limitations.push(
        `Standalone page/title section "${sec.id}" cannot be represented without an adjacent properties/cards section in V3.`,
      );
      continue;
    }
    const v3Id = makeUniqueSectionId(sec.id, reservedIds);
    idMap.set(sec.id, v3Id);
    plannedHomeUnits.push({ kind: "single", sec, v3Id });
  }
  if (v2Header) idMap.set(v2Header.id, headerV3Id);
  if (v2Footer) idMap.set(v2Footer.id, footerV3Id);

  // Locate primary target IDs on converted home page for default links when V2 left links implicit
  const firstContactUnit = plannedHomeUnits.find(
    (u) => u.kind === "single" && (u.sec.type === "location" || u.sec.type === "offices" || u.sec.type === "form"),
  );
  const firstServicesUnit = plannedHomeUnits.find(
    (u) => u.kind === "single" && (u.sec.type === "services" || u.sec.type === "menu"),
  );
  const firstCtaUnit = plannedHomeUnits.find((u) => u.kind === "single" && u.sec.type === "cta");
  const contactPageId = findBlueprintPageId(blueprint, "contact");

  const defaultActionLink = (): LinkTargetV3 | undefined => {
    if (firstContactUnit) return { type: "section", value: firstContactUnit.v3Id, pageId: scaffold.homePageId };
    if (contactPageId) return { type: "page", value: contactPageId };
    if (firstCtaUnit) return { type: "section", value: firstCtaUnit.v3Id, pageId: scaffold.homePageId };
    return undefined;
  };

  // 3. Location / brand extraction
  const locData = collectLocationBrandData(bodySections, doc.brand, limitations);

  // 4. Convert body sections
  const v3BodySections: SectionInstanceV3[] = [];
  const originMap = new Map<string, string>(); // V2 id -> V3 id

  for (const unit of plannedHomeUnits) {
    if (unit.kind === "paired-portfolio") {
      const { titleSec, cardsSec, v3Id } = unit;
      const tProps = titleSec.props;
      const cProps = cardsSec.props;
      const items: ListItemV3[] = [];
      for (let n = 1; n <= 3; n++) {
        const img = (cProps[`card${n}Image`] ?? "").trim();
        const alt = cProps[`card${n}Alt`] ?? "";
        const title = cProps[`card${n}Name`] ?? "";
        const place = cProps[`card${n}Place`] ?? "";
        const price = cProps[`card${n}Price`] ?? "";
        const pageName = (cProps[`card${n}Page`] ?? "").trim();
        if (!img && !title && !place && !price) continue;
        if (!img) {
          limitations.push(`Property card ${n} in section "${cardsSec.id}" is missing a required photograph URL.`);
          continue;
        }
        let link: LinkTargetV3 | undefined;
        if (pageName) {
          const targetPageId = findBlueprintPageId(blueprint, pageName);
          if (!targetPageId) {
            limitations.push(`Property card ${n} in section "${cardsSec.id}" references missing page "${pageName}".`);
          } else {
            link = { type: "page", value: targetPageId };
          }
        }
        const item: ListItemV3 = {
          id: `card-${n}`,
          image: { url: img, alt, focalPoint: { x: 0.5, y: 0.5 } },
          title,
          description: place,
        };
        if (price.trim()) item.meta = price;
        if (link) item.link = link;
        items.push(item);
      }
      if (items.length === 0) {
        limitations.push(`Property cards section "${cardsSec.id}" has no items to convert.`);
        continue;
      }
      const data: SectionDataV3 = {
        heading: tProps.title || "Selected Works",
        items,
      };
      if (tProps.eyebrow?.trim()) data.eyebrow = tProps.eyebrow;
      if (tProps.note?.trim()) data.intro = tProps.note;

      v3BodySections.push({
        id: v3Id,
        type: "core.services",
        variant: "visual-portfolio",
        options: {
          layoutStyle: "editorial-grid",
          aspectRatio: "landscape",
          showEyebrow: Boolean(tProps.eyebrow?.trim()),
        },
        data,
        ...(cardsSec.style ? { style: { ...cardsSec.style } } : titleSec.style ? { style: { ...titleSec.style } } : {}),
      });
      originMap.set(titleSec.id, v3Id);
      originMap.set(cardsSec.id, v3Id);
      continue;
    }

    const { sec, v3Id } = unit;
    const props = sec.props;

    switch (`${sec.type}/${sec.variant}`) {
      case "hero/split-form":
      case "hero/split-image":
      case "services/split-list":
      case "cta/split": {
        limitations.push(
          `Unsupported V2 section "${sec.id}" (${sec.type}/${sec.variant}) has no lossless V3 equivalent.`,
        );
        break;
      }

      case "hero/split-photo":
      case "hero/full-bleed": {
        const isFull = sec.variant === "hero/full-bleed" || sec.variant === "full-bleed";
        const variantId = isFull ? "immersive" : "split-photo";
        const imageUrl = (props.imageUrl ?? "").trim();
        if (!imageUrl) {
          limitations.push(`Hero section "${sec.id}" (${sec.type}/${sec.variant}) requires a non-empty imageUrl.`);
          break;
        }
        const primaryFallback = defaultActionLink();
        const secondaryFallback = firstServicesUnit
          ? ({ type: "section", value: firstServicesUnit.v3Id, pageId: scaffold.homePageId } as LinkTargetV3)
          : undefined;
        const buttons: Record<string, ButtonConfigV3> = {};
        const pBtn = convertButtonConfig(
          sec.buttons?.primary,
          "core.hero",
          variantId,
          "primary",
          registry,
          idMap,
          scaffold.homePageId,
          `Section "${sec.id}"`,
          limitations,
          undefined,
          primaryFallback,
        );
        const sBtn = convertButtonConfig(
          sec.buttons?.secondary,
          "core.hero",
          variantId,
          "secondary",
          registry,
          idMap,
          scaffold.homePageId,
          `Section "${sec.id}"`,
          limitations,
          undefined,
          secondaryFallback,
        );
        if (pBtn) buttons.primary = pBtn;
        if (sBtn) buttons.secondary = sBtn;

        const data: SectionDataV3 = {
          heading: props.heading ?? "",
          body: props.description ?? "",
          primaryCtaLabel: props.primaryLabel ?? "",
          media: { url: imageUrl, alt: props.photoAlt ?? "", focalPoint: { x: 0.5, y: 0.5 } },
        };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;
        if (props.secondaryLabel?.trim()) data.secondaryCtaLabel = props.secondaryLabel;

        v3BodySections.push({
          id: v3Id,
          type: "core.hero",
          variant: variantId,
          options:
            variantId === "immersive"
              ? { showEyebrow: Boolean(props.eyebrow?.trim()), contentAlign: "bottom-left" }
              : { mediaPosition: "right", showEyebrow: Boolean(props.eyebrow?.trim()) },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
          ...(Object.keys(buttons).length > 0 ? { buttons } : {}),
          ...(sec.buttonGroups ? { buttonGroups: structuredClone(sec.buttonGroups) } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "hero/centered": {
        if ((props.secondaryLabel ?? "").trim() || sec.buttons?.secondary) {
          limitations.push(
            `Hero section "${sec.id}" (hero/centered) includes a secondary button, whereas V3 core.hero/centered supports one primary action button.`,
          );
        }
        const actionsGroup = sec.buttonGroups?.actions;
        if (
          actionsGroup &&
          ((actionsGroup.align && actionsGroup.align !== "center") ||
            actionsGroup.direction ||
            actionsGroup.gap ||
            actionsGroup.order)
        ) {
          limitations.push(
            `Hero section "${sec.id}" (hero/centered) defines custom button group layout options unsupported in single-button V3 core.hero/centered.`,
          );
        }
        const pBtn = convertButtonConfig(
          sec.buttons?.primary,
          "core.hero",
          "centered",
          "primary",
          registry,
          idMap,
          scaffold.homePageId,
          `Section "${sec.id}"`,
          limitations,
          undefined,
          defaultActionLink(),
        );
        const data: SectionDataV3 = {
          heading: props.heading ?? "",
          body: props.description ?? "",
          primaryCtaLabel: props.primaryLabel ?? "",
        };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;

        v3BodySections.push({
          id: v3Id,
          type: "core.hero",
          variant: "centered",
          options: { showEyebrow: Boolean(props.eyebrow?.trim()), density: "narrow" },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
          ...(pBtn ? { buttons: { primary: pBtn } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "stats/four-up": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 4; n++) {
          const val = props[`stat${n}Value`] ?? "";
          const label = props[`stat${n}Label`] ?? "";
          if (!val.trim() && !label.trim()) continue;
          items.push({ id: `stat-${n}`, value: val, label });
        }
        if (items.length === 0) {
          limitations.push(`Stats section "${sec.id}" has zero populated stats.`);
          break;
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.stats",
          variant: "metric-band",
          options: { showEyebrow: false, columns: Math.min(4, Math.max(2, items.length)) },
          data: { items },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "facts/table": {
        const rawRows: { id: string; label: string; value: string }[] = [];
        for (let n = 1; n <= 6; n++) {
          const label = props[`row${n}Label`] ?? "";
          const value = props[`row${n}Value`] ?? "";
          if (!label.trim() && !value.trim()) continue;
          rawRows.push({ id: `fact-${n}`, label, value });
        }
        if (rawRows.length === 0) {
          limitations.push(`Facts section "${sec.id}" has zero populated rows.`);
          break;
        }
        const swapped = isSwappedFactsRowOrder(rawRows);
        const items: ListItemV3[] = rawRows.map((r) => ({
          id: r.id,
          value: swapped ? r.label : r.value,
          label: swapped ? r.value : r.label,
        }));
        const data: SectionDataV3 = { items };
        if (props.heading?.trim()) data.heading = props.heading;

        v3BodySections.push({
          id: v3Id,
          type: "core.stats",
          variant: "metric-band",
          options: { showEyebrow: false, columns: Math.min(3, Math.max(2, items.length)) },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "services/three-cards": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 3; n++) {
          const title = props[`card${n}Title`] ?? "";
          const body = props[`card${n}Body`] ?? "";
          const icon = props[`card${n}Icon`] ?? "";
          if (!title.trim() && !body.trim()) continue;
          const item: ListItemV3 = { id: `svc-${n}`, title, description: body };
          if (icon.trim()) item.icon = icon.trim();
          items.push(item);
        }
        if (items.length === 0) {
          limitations.push(`Services section "${sec.id}" has zero cards.`);
          break;
        }
        if (items.some((it) => typeof it.icon === "string" && it.icon)) {
          notes.push(
            `Service icons on "${sec.id}" were preserved in V3 section data (rendered with editorial index numerals in V3 service cards).`,
          );
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.services",
          variant: "cards",
          options: { columns: Math.min(4, Math.max(2, items.length)) },
          data: { heading: props.heading ?? "", items },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "services/six-cards": {
        const baselineLinkLabel = templateHints?.servicesSixCardsDefaultLinkLabel ?? "";
        const rawLinkLabel = props.linkLabel ?? "";
        const trimmedLink = rawLinkLabel.trim();

        let cardLink: LinkTargetV3 | undefined;
        if (trimmedLink !== "") {
          const isKnownDefaultLabel = trimmedLink === "Learn more →" || trimmedLink === baselineLinkLabel.trim();
          if (!isKnownDefaultLabel) {
            limitations.push(
              `Custom six-cards linkLabel "${rawLinkLabel}" in "${sec.id}" has no editable per-section label override in V3 core.services/cards.`,
            );
          } else if (firstContactUnit) {
            cardLink = { type: "section", value: firstContactUnit.v3Id, pageId: scaffold.homePageId };
          }
        }

        const items: ListItemV3[] = [];
        for (let n = 1; n <= 6; n++) {
          const title = props[`card${n}Title`] ?? "";
          const body = props[`card${n}Body`] ?? "";
          if (!title.trim() && !body.trim()) continue;
          const item: ListItemV3 = { id: `svc-${n}`, title, description: body };
          if (cardLink) item.link = cardLink;
          items.push(item);
        }
        if (items.length === 0) {
          limitations.push(`Services section "${sec.id}" has zero cards.`);
          break;
        }
        const data: SectionDataV3 = { heading: props.heading ?? "", items };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;

        v3BodySections.push({
          id: v3Id,
          type: "core.services",
          variant: "cards",
          options: { columns: 3 },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "features/columns": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 4; n++) {
          const title = props[`item${n}Title`] ?? "";
          const body = props[`item${n}Body`] ?? "";
          if (!title.trim() && !body.trim()) continue;
          items.push({ id: `feat-${n}`, title, description: body });
        }
        if (items.length === 0) {
          limitations.push(`Features section "${sec.id}" has zero items.`);
          break;
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.services",
          variant: "cards",
          options: { columns: Math.min(4, Math.max(2, items.length)) },
          data: { heading: props.heading ?? "", items },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "about/split-details": {
        const imageUrl = (props.imageUrl ?? "").trim();
        if (!imageUrl) {
          limitations.push(`About section "${sec.id}" requires a non-empty imageUrl.`);
          break;
        }
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 3; n++) {
          const title = props[`item${n}Title`] ?? "";
          const body = props[`item${n}Body`] ?? "";
          if (!title.trim() && !body.trim()) continue;
          items.push({ id: `detail-${n}`, title, description: body });
        }
        if (items.length === 0) {
          limitations.push(`About section "${sec.id}" has zero detail points.`);
          break;
        }
        const data: SectionDataV3 = {
          heading: props.heading ?? "",
          items,
          media: { url: imageUrl, alt: props.photoAlt ?? "", focalPoint: { x: 0.5, y: 0.45 } },
        };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;

        v3BodySections.push({
          id: v3Id,
          type: "core.about",
          variant: "split-details",
          options: { mediaPosition: "right", showEyebrow: Boolean(props.eyebrow?.trim()) },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "intro/statement": {
        const data: SectionDataV3 = {
          heading: props.statement ?? "",
          body: props.body1 ?? "",
        };
        if (props.body2?.trim()) data.secondaryBody = props.body2;
        v3BodySections.push({
          id: v3Id,
          type: "core.about",
          variant: "manifesto",
          options: { showEyebrow: false, alignment: "asymmetric" },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "team/three-cards": {
        const items: ListItemV3[] = [];
        let anyPhoto = false;
        let anyBio = false;
        for (let n = 1; n <= 3; n++) {
          const image = (props[`member${n}Image`] ?? "").trim();
          const name = props[`member${n}Name`] ?? "";
          const role = props[`member${n}Role`] ?? "";
          const bio = props[`member${n}Bio`] ?? "";
          if (!name.trim() && !role.trim() && !bio.trim() && !image) continue;
          if (image) anyPhoto = true;
          if (bio.trim()) anyBio = true;
          const item: ListItemV3 = { id: `member-${n}`, name, role };
          if (image) {
            item.image = {
              url: image,
              alt: role.trim() ? `${name}, ${role}` : name || `Team member ${n}`,
              focalPoint: { x: 0.5, y: 0.2 },
            };
          }
          if (bio.trim()) item.bio = bio;
          items.push(item);
        }
        if (items.length === 0) {
          limitations.push(`Team section "${sec.id}" has zero team members.`);
          break;
        }
        const data: SectionDataV3 = { heading: props.heading ?? "", items };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;

        v3BodySections.push({
          id: v3Id,
          type: "core.team",
          variant: "cards",
          options: {
            showEyebrow: Boolean(props.eyebrow?.trim()),
            showPhotos: anyPhoto,
            showBio: anyBio,
            columns: Math.min(4, Math.max(2, items.length)),
            aspectRatio: "landscape",
          },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "testimonials/quote-cards":
      case "testimonials/three-column": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 3; n++) {
          const quote = props[`review${n}Quote`] ?? "";
          const author = props[`review${n}Author`] ?? "";
          const role = props[`review${n}Role`] ?? "";
          if (!quote.trim() && !author.trim() && !role.trim()) continue;
          const item: ListItemV3 = { id: `rev-${n}`, quote, author };
          if (role.trim()) item.role = role;
          items.push(item);
        }
        if (items.length === 0) {
          limitations.push(`Testimonials section "${sec.id}" has zero reviews.`);
          break;
        }
        const data: SectionDataV3 = { heading: props.heading ?? "", items };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;

        v3BodySections.push({
          id: v3Id,
          type: "core.testimonials",
          variant: "editorial-voices",
          options: {
            showEyebrow: Boolean(props.eyebrow?.trim()),
            showPortrait: false,
            columns: Math.min(3, Math.max(2, items.length)),
          },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "testimonials/single": {
        v3BodySections.push({
          id: v3Id,
          type: "core.testimonials",
          variant: "signature-quote",
          options: { showEyebrow: false, showPortrait: false, align: "left" },
          data: {
            quote: props.quote ?? "",
            author: props.authorName ?? "",
            ...(props.authorRole?.trim() ? { role: props.authorRole } : {}),
          },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "cta/centered":
      case "cta/band": {
        const isBand = sec.variant === "band";
        const ctaDefaultLink = defaultActionLink();
        const primaryBtn = convertButtonConfig(
          sec.buttons?.primary,
          "core.cta",
          "grand-statement",
          "primary",
          registry,
          idMap,
          scaffold.homePageId,
          `Section "${sec.id}"`,
          limitations,
          isBand ? "soft" : undefined,
          ctaDefaultLink,
        );
        const secondaryBtn = !isBand
          ? convertButtonConfig(
              sec.buttons?.secondary,
              "core.cta",
              "grand-statement",
              "secondary",
              registry,
              idMap,
              scaffold.homePageId,
              `Section "${sec.id}"`,
              limitations,
              undefined,
              doc.brand.phone ? { type: "phone", value: doc.brand.phone } : undefined,
            )
          : undefined;
        const buttons: Record<string, ButtonConfigV3> = {};
        if (primaryBtn) buttons.primary = primaryBtn;
        if (secondaryBtn) buttons.secondary = secondaryBtn;

        const align = sec.buttonGroups?.actions?.align ?? (isBand ? "left" : "center");
        const data: SectionDataV3 = {
          heading: props.heading ?? "",
          primaryCtaLabel: props.primaryLabel ?? "",
        };
        if (props.description?.trim()) data.body = props.description;
        if (!isBand && props.secondaryLabel?.trim()) data.secondaryCtaLabel = props.secondaryLabel;

        v3BodySections.push({
          id: v3Id,
          type: "core.cta",
          variant: "grand-statement",
          options: { showEyebrow: false, align },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
          ...(Object.keys(buttons).length > 0 ? { buttons } : {}),
          ...(sec.buttonGroups ? { buttonGroups: structuredClone(sec.buttonGroups) } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "menu/categories": {
        const items: ListItemV3[] = [];
        let populatedCats = 0;
        for (let c = 1; c <= 3; c++) {
          const catTitle = (props[`cat${c}Title`] ?? "").trim();
          let catCount = 0;
          for (let d = 1; d <= 4; d++) {
            const name = (props[`cat${c}Item${d}Name`] ?? "").trim();
            const desc = props[`cat${c}Item${d}Desc`] ?? "";
            const price = props[`cat${c}Item${d}Price`] ?? "";
            if (!name) continue;
            catCount++;
            const item: ListItemV3 = {
              id: `cat${c}-item${d}`,
              category: catTitle || `Category ${c}`,
              name,
            };
            if (desc.trim()) item.description = desc;
            if (price.trim()) item.price = price;
            items.push(item);
          }
          if (catCount > 0) populatedCats++;
        }
        if (items.length === 0) {
          limitations.push(`Menu section "${sec.id}" has zero populated menu items.`);
          break;
        }
        const data: SectionDataV3 = {
          heading: props.heading ?? "",
          items,
        };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;
        if (props.intro?.trim()) data.intro = props.intro;

        v3BodySections.push({
          id: v3Id,
          type: "industry.menu",
          variant: "categories",
          options: {
            showEyebrow: Boolean(props.eyebrow?.trim()),
            showIntro: Boolean(props.intro?.trim()),
            columns: Math.min(3, Math.max(1, populatedCats || 1)),
          },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "gallery/mosaic": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 4; n++) {
          const src = (props[`image${n}Src`] ?? "").trim();
          const alt = props[`image${n}Alt`] ?? "";
          if (!src && !alt.trim()) continue;
          if (!src) {
            limitations.push(`Gallery section "${sec.id}" image ${n} is missing a photograph URL.`);
            continue;
          }
          items.push({
            id: `gal-${n}`,
            image: { url: src, alt, focalPoint: { x: 0.5, y: 0.5 } },
            title: alt.trim() || `Photo ${n}`,
          });
        }
        if (items.length === 0) {
          limitations.push(`Gallery section "${sec.id}" has zero photographs.`);
          break;
        }
        const data: SectionDataV3 = {
          heading: props.heading ?? "",
          items,
        };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;

        v3BodySections.push({
          id: v3Id,
          type: "core.gallery",
          variant: "curated-mosaic",
          options: { showEyebrow: Boolean(props.eyebrow?.trim()), showIntro: false, showCaptions: false },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "articles/grid": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 6; n++) {
          const image = (props[`article${n}Image`] ?? "").trim();
          const alt = props[`article${n}Alt`] ?? "";
          const category = props[`article${n}Category`] ?? "";
          const title = props[`article${n}Title`] ?? "";
          const date = props[`article${n}Date`] ?? "";
          if (!image && !title.trim() && !category.trim() && !date.trim()) continue;
          if (!image) {
            limitations.push(`Article ${n} in section "${sec.id}" is missing a photograph URL.`);
            continue;
          }
          items.push({
            id: `art-${n}`,
            image: { url: image, alt, focalPoint: { x: 0.5, y: 0.5 } },
            category: category || "Editorial",
            title,
            date,
          });
        }
        if (items.length === 0) {
          limitations.push(`Articles section "${sec.id}" has zero articles.`);
          break;
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.articles",
          variant: "editorial-grid",
          options: { showEyebrow: false, showIntro: false, showFilter: true, columns: 3 },
          data: { heading: "Articles", items },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "faq/accordion": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 4; n++) {
          const question = props[`question${n}`] ?? "";
          const answer = props[`answer${n}`] ?? "";
          if (!question.trim() && !answer.trim()) continue;
          items.push({ id: `faq-${n}`, question, answer });
        }
        if (items.length === 0) {
          limitations.push(`FAQ section "${sec.id}" has zero questions.`);
          break;
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.faq",
          variant: "accordion",
          data: { heading: props.heading ?? "", items },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "offices/columns": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 4; n++) {
          const title = props[`office${n}Title`] ?? "";
          const line1 = props[`office${n}Line1`] ?? "";
          const line2 = props[`office${n}Line2`] ?? "";
          const line3 = props[`office${n}Line3`] ?? "";
          if (!title.trim() && !line1.trim() && !line2.trim() && !line3.trim()) continue;
          if (!line1.trim()) {
            limitations.push(`Office column ${n} in "${sec.id}" is missing line 1.`);
            continue;
          }
          const item: ListItemV3 = { id: `office-${n}`, title, line1 };
          if (line2.trim()) item.line2 = line2;
          if (line3.trim()) item.line3 = line3;
          items.push(item);
        }
        if (items.length === 0) {
          limitations.push(`Offices section "${sec.id}" has zero populated columns.`);
          break;
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.contact",
          variant: "multi-office",
          options: { showEyebrow: false, columns: Math.min(4, Math.max(2, items.length)) },
          data: { items },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "properties/cards": {
        // Standalone properties/cards without preceding page/title
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 3; n++) {
          const img = (props[`card${n}Image`] ?? "").trim();
          const alt = props[`card${n}Alt`] ?? "";
          const title = props[`card${n}Name`] ?? "";
          const place = props[`card${n}Place`] ?? "";
          const price = props[`card${n}Price`] ?? "";
          const pageName = (props[`card${n}Page`] ?? "").trim();
          if (!img && !title && !place && !price) continue;
          if (!img) {
            limitations.push(`Property card ${n} in "${sec.id}" is missing a photograph URL.`);
            continue;
          }
          let link: LinkTargetV3 | undefined;
          if (pageName) {
            const targetPageId = findBlueprintPageId(blueprint, pageName);
            if (!targetPageId) {
              limitations.push(`Property card ${n} in "${sec.id}" references missing page "${pageName}".`);
            } else {
              link = { type: "page", value: targetPageId };
            }
          }
          const item: ListItemV3 = {
            id: `card-${n}`,
            image: { url: img, alt, focalPoint: { x: 0.5, y: 0.5 } },
            title,
            description: place,
          };
          if (price.trim()) item.meta = price;
          if (link) item.link = link;
          items.push(item);
        }
        if (items.length === 0) {
          limitations.push(`Property cards section "${sec.id}" has zero items.`);
          break;
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.services",
          variant: "visual-portfolio",
          options: { layoutStyle: "editorial-grid", aspectRatio: "landscape", showEyebrow: false },
          data: { heading: "Selected Works", items },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "properties/index": {
        const items: ListItemV3[] = [];
        for (let n = 1; n <= 4; n++) {
          const title = props[`row${n}Name`] ?? "";
          const place = props[`row${n}Place`] ?? "";
          const pageName = (props[`row${n}Page`] ?? "").trim();
          if (!title.trim() && !place.trim()) continue;
          let link: LinkTargetV3 | undefined;
          if (pageName) {
            const targetPageId = findBlueprintPageId(blueprint, pageName);
            if (!targetPageId) {
              limitations.push(`Property index row ${n} in "${sec.id}" references missing page "${pageName}".`);
            } else {
              link = { type: "page", value: targetPageId };
            }
          }
          const item: ListItemV3 = { id: `idx-${n}`, title, description: place };
          if (link) item.link = link;
          items.push(item);
        }
        if (items.length === 0) {
          limitations.push(`Property index section "${sec.id}" has zero rows.`);
          break;
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.services",
          variant: "editorial-index",
          options: { showEyebrow: false, showNumbers: true },
          data: { heading: "Directory", items },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "form/enquiry": {
        if ((props.field5 ?? "").trim()) {
          limitations.push(
            `Enquiry form section "${sec.id}" includes a 5th custom field ("${props.field5}") that V3 editorial-enquiry does not support.`,
          );
          break;
        }
        v3BodySections.push({
          id: v3Id,
          type: "core.contact",
          variant: "editorial-enquiry",
          options: {
            showEyebrow: false,
            showBrandDetails: true,
            showPhoneField: Boolean((props.field3 ?? "").trim()),
            requirePhone: false,
            showSubjectField: Boolean((props.field4 ?? "").trim()),
          },
          data: {
            heading: props.heading ?? "",
            ...(props.intro?.trim() ? { body: props.intro } : {}),
            nameLabel: props.field1 ?? "Name",
            emailLabel: props.field2 ?? "Email",
            ...(props.field3?.trim() ? { phoneLabel: props.field3 } : {}),
            ...(props.field4?.trim() ? { subjectLabel: props.field4 } : {}),
            messageLabel: props.messageLabel ?? "Message",
            submitLabel: props.submitLabel ?? "Send",
            demoNotice: props.note ?? "",
          },
          ...(sec.style ? { style: { ...sec.style } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      case "location/info-split":
      case "location/visit-actions": {
        const isVisitActions = sec.variant === "visit-actions";
        if (isVisitActions && !isSimpleDirectionsOnly(sec.buttons?.directions)) {
          limitations.push(
            `Custom button appearance overrides on "directions" in section "${sec.id}" cannot be preserved because V3 studio-directory renders Directions as an inline link.`,
          );
        }

        const ctaFallbackLink = doc.brand.phone ? ({ type: "phone", value: doc.brand.phone } as LinkTargetV3) : undefined;
        const ctaButton = isVisitActions
          ? convertButtonConfig(
              sec.buttons?.call,
              "core.contact",
              "studio-directory",
              "cta",
              registry,
              idMap,
              scaffold.homePageId,
              `Section "${sec.id}"`,
              limitations,
              "solid",
              ctaFallbackLink,
            )
          : undefined;

        const privacyPageId = findBlueprintPageId(blueprint, "privacy");
        const blueprintDirSection = scaffold.pages
          .find((p) => p.id === scaffold.homePageId)
          ?.sections.find((s) => s.type === "core.contact" && s.variant === "studio-directory");

        const data: SectionDataV3 = {
          heading: props.heading ?? "",
        };
        if (props.eyebrow?.trim()) data.eyebrow = props.eyebrow;
        if (isVisitActions) {
          if (props.callLabel?.trim()) data.ctaLabel = props.callLabel;
          if (props.directionsLabel?.trim()) data.directionsLabel = props.directionsLabel;
          const dirCustomLink = convertLinkTarget(
            sec.buttons?.directions?.link,
            idMap,
            scaffold.homePageId,
            `Section "${sec.id}" (directions)`,
            limitations,
          );
          if (dirCustomLink) {
            data.directionsLink = dirCustomLink;
          } else if (
            blueprintDirSection?.data.directionsLink &&
            typeof blueprintDirSection.data.directionsLink === "object" &&
            !Array.isArray(blueprintDirSection.data.directionsLink)
          ) {
            data.directionsLink = structuredClone(blueprintDirSection.data.directionsLink) as LinkTargetV3;
          }
        } else if (privacyPageId) {
          data.directionsLabel = "Privacy policy";
          data.directionsLink = { type: "page", value: privacyPageId };
        }

        const imageUrl = (props.imageUrl ?? "").trim();
        if (imageUrl) {
          data.media = { url: imageUrl, alt: props.photoAlt ?? "", focalPoint: { x: 0.5, y: 0.5 } };
        }

        v3BodySections.push({
          id: v3Id,
          type: "core.contact",
          variant: "studio-directory",
          options: {
            showEyebrow: Boolean(props.eyebrow?.trim()),
            showAddress: locData.hasAddress,
            showPhone: locData.hasPhone,
            showEmail: locData.hasEmail,
            showHours: locData.hasHours,
            showPhoto: Boolean(imageUrl),
          },
          data,
          ...(sec.style ? { style: { ...sec.style } } : {}),
          ...(ctaButton ? { buttons: { cta: ctaButton } } : {}),
        });
        originMap.set(sec.id, v3Id);
        break;
      }

      default: {
        limitations.push(`Unknown or unsupported V2 section "${sec.id}" (${sec.type}/${sec.variant}).`);
        break;
      }
    }
  }

  // 5. Chrome Header & Navigation
  const navigation: WebsiteDocumentV3["chrome"]["navigation"] = [];
  if (v2Header) {
    const hProps = v2Header.props;
    const headerSectionIds = templateHints?.headerSectionIds ?? [];
    const headerPages = templateHints?.headerPages ?? [];

    for (let i = 0; i < 4; i++) {
      const label = (hProps[`link${i + 1}`] ?? "").trim();
      if (!label) continue;
      const targetPageKey = headerPages[i];
      if (targetPageKey) {
        const bpPageId = findBlueprintPageId(blueprint, targetPageKey);
        if (!bpPageId) {
          limitations.push(`Header link "${label}" references missing page "${targetPageKey}".`);
          continue;
        }
        navigation.push({ id: `nav-${i + 1}`, label, target: { type: "page", value: bpPageId } });
        continue;
      }
      const targetSectionId = headerSectionIds[i];
      if (targetSectionId && idMap.has(targetSectionId)) {
        navigation.push({
          id: `nav-${i + 1}`,
          label,
          target: { type: "section", value: idMap.get(targetSectionId)!, pageId: scaffold.homePageId },
        });
        continue;
      }
      limitations.push(
        `Header navigation link "${label}" points to section "${targetSectionId ?? `link${i + 1}`}", which is no longer present on the page.`,
      );
    }
  }

  const blueprintHeaderFallbackLink = resolveBlueprintFallbackLink(
    scaffold.chrome.header.buttons?.cta?.link,
    idMap,
    blueprint,
    validPageIds,
  );
  const headerCtaBtn = v2Header
    ? convertButtonConfig(
        v2Header.buttons?.cta,
        "core.header",
        "navigation",
        "cta",
        registry,
        idMap,
        scaffold.homePageId,
        "Header",
        limitations,
        undefined,
        blueprintHeaderFallbackLink ?? defaultActionLink(),
      )
    : undefined;

  const headerV3: SectionInstanceV3 = {
    id: headerV3Id,
    type: "core.header",
    variant: "navigation",
    options: structuredClone(scaffold.chrome.header.options),
    data: {
      ctaLabel: v2Header?.props.ctaLabel ?? "",
    },
    ...(v2Header?.style ? { style: { ...v2Header.style } } : {}),
    ...(headerCtaBtn ? { buttons: { cta: headerCtaBtn } } : {}),
  };

  // 6. Chrome Footer
  let footerV3: SectionInstanceV3 = structuredClone(scaffold.chrome.footer);
  footerV3.id = footerV3Id;

  if (v2Footer) {
    const fProps = v2Footer.props;
    const baseFooterProps = templateHints?.footerBaselineProps ?? {};
    if (v2Footer.style) {
      footerV3.style = { ...v2Footer.style };
    }

    if (v2Footer.variant === "simple" || v2Footer.variant === "minimal") {
      if (footerV3.variant === "editorial-signature") {
        // Editorial footer carries two descriptor/tagline lines as footer summary (no link3 slot)
        if ((fProps.link3 ?? "").trim()) {
          limitations.push(
            `Footer link 3 ("${fProps.link3}") cannot be represented in V3 ${footerV3.type}/${footerV3.variant}.`,
          );
        }
        const summaryLines = [fProps.link1, fProps.link2].map((s) => (s ?? "").trim()).filter(Boolean);
        footerV3.data = {
          ...(summaryLines.length > 0 ? { summary: summaryLines.join("\n") } : {}),
          copyright: fProps.copyright ?? "",
          ...(footerV3.data.quickLinks ? { quickLinks: structuredClone(footerV3.data.quickLinks) } : {}),
        };
      } else {
        const privacyPageId = findBlueprintPageId(blueprint, "privacy");
        const termsPageId = findBlueprintPageId(blueprint, "terms");
        const quickLinks: ListItemV3[] = navigation.map((n, idx) => ({
          id: `footer-nav-${idx + 1}`,
          label: n.label,
          target: n.target,
        }));

        for (let k = 1; k <= 3; k++) {
          const val = (fProps[`link${k}`] ?? "").trim();
          if (!val) continue;
          const baseVal = (baseFooterProps[`link${k}`] ?? "").trim();
          const lower = val.toLowerCase();
          if (lower.includes("privacy") && privacyPageId) {
            quickLinks.push({ id: `footer-legal-${k}`, label: val, target: { type: "page", value: privacyPageId } });
          } else if (lower.includes("terms") && termsPageId) {
            quickLinks.push({ id: `footer-legal-${k}`, label: val, target: { type: "page", value: termsPageId } });
          } else if (val !== baseVal) {
            limitations.push(
              `Custom footer link "${val}" cannot be linked because V3 footer quick links require a matching page target.`,
            );
          }
        }

        footerV3.data = {
          ...(typeof footerV3.data.summary === "string" ? { summary: footerV3.data.summary } : {}),
          copyright: fProps.copyright ?? "",
          ...(footerV3.variant !== "simple" ? { quickLinks } : {}),
        };
      }
    } else if (v2Footer.variant === "multi-column") {
      const staticMultiKeys = [
        "group1Title",
        "group1Link1",
        "group1Link2",
        "group1Link3",
        "group1Link4",
        "group2Title",
        "group2Link1",
        "group2Link2",
        "group2Link3",
        "group2Link4",
        "contactTitle",
        "newsletterLabel",
        "newsletterPlaceholder",
        "newsletterButton",
      ];
      for (const key of staticMultiKeys) {
        const cur = (fProps[key] ?? "").trim();
        const base = (baseFooterProps[key] ?? "").trim();
        if (cur !== base) {
          limitations.push(
            `Customized multi-column footer field "${key}" ("${cur}") cannot be faithfully represented in V3 multi-column footer.`,
          );
        }
      }

      const privacyPageId = findBlueprintPageId(blueprint, "privacy");
      const termsPageId = findBlueprintPageId(blueprint, "terms");
      const quickLinks: ListItemV3[] = navigation.map((n, idx) => ({
        id: `footer-nav-${idx + 1}`,
        label: n.label,
        target: n.target,
      }));
      for (const lk of [
        { key: "legalLink1", idx: 1 },
        { key: "legalLink2", idx: 2 },
      ]) {
        const val = (fProps[lk.key] ?? "").trim();
        if (!val) continue;
        const base = (baseFooterProps[lk.key] ?? "").trim();
        const lower = val.toLowerCase();
        if (lower.includes("privacy") && privacyPageId) {
          quickLinks.push({ id: `footer-privacy-${lk.idx}`, label: val, target: { type: "page", value: privacyPageId } });
        } else if (lower.includes("terms") && termsPageId) {
          quickLinks.push({ id: `footer-terms-${lk.idx}`, label: val, target: { type: "page", value: termsPageId } });
        } else if (val !== base) {
          limitations.push(
            `Customized footer legal link "${val}" cannot be faithfully represented without a matching legal page in V3.`,
          );
        }
      }

      footerV3.data = {
        ...(fProps.description !== undefined ? { summary: fProps.description } : {}),
        copyright: fProps.copyright ?? "",
        quickLinks,
      };
    }
  }

  // 7. Mobile action bar (remap target if home section ID changed)
  const mobileBar = scaffold.chrome.mobileActionBar ? structuredClone(scaffold.chrome.mobileActionBar) : undefined;
  if (mobileBar?.primaryTarget) {
    const remapped = resolveBlueprintFallbackLink(mobileBar.primaryTarget, idMap, blueprint, validPageIds);
    if (remapped) {
      mobileBar.primaryTarget = remapped;
    } else if (defaultActionLink()) {
      mobileBar.primaryTarget = defaultActionLink();
    } else {
      delete mobileBar.primaryTarget;
    }
  }

  // 8. Secondary Pages & doc.pageCopy edits
  if (doc.pageCopy) {
    for (const [pageKey, copy] of Object.entries(doc.pageCopy)) {
      if (!copy) continue;
      const targetPageId = findBlueprintPageId(blueprint, pageKey);
      const targetPage = targetPageId ? secondaryPages.find((p) => p.id === targetPageId) : undefined;
      const legalSec = targetPage?.sections.find((s) => s.type === "core.legal" && s.variant === "standard");
      if (!targetPage || !legalSec) {
        limitations.push(
          `Edited page "${pageKey}" cannot be preserved because no corresponding legal page exists in the V3 blueprint.`,
        );
        continue;
      }
      targetPage.title = copy.title;
      legalSec.data = {
        ...legalSec.data,
        eyebrow: copy.eyebrow,
        heading: copy.title,
        lastUpdated: copy.lastUpdated,
        intro: copy.intro,
        clauses: copy.sections.map((s, idx) => ({
          id: `clause-${idx + 1}`,
          heading: s.heading,
          body: s.body,
        })),
      };
    }
  }

  // Abort cleanly before constructing final document if any limitation was recorded
  if (limitations.length > 0) {
    return {
      ok: false,
      limitations,
      reason: limitations[0],
    };
  }

  // 9. Build assembled brand & design
  const brand: WebsiteDocumentV3["brand"] = {
    name: doc.brand.name,
    phone: doc.brand.phone,
    email: doc.brand.email,
    ...(locData.address !== undefined
      ? { address: locData.address }
      : scaffold.brand.address !== undefined
        ? { address: scaffold.brand.address }
        : {}),
    ...(locData.hours !== undefined
      ? { hours: locData.hours }
      : scaffold.brand.hours !== undefined
        ? { hours: scaffold.brand.hours }
        : {}),
  };
  for (const key of SOCIAL_KEYS) {
    const val = doc.brand[key];
    if (typeof val === "string" && val) brand[key] = val;
  }

  const design: WebsiteDocumentV3["design"] = {
    theme: doc.theme ?? templateHints?.defaultTheme ?? scaffold.design.theme,
    ...(scaffold.design.paletteId ? { paletteId: scaffold.design.paletteId } : {}),
    ...(doc.brandTheme ? { brandTheme: { ...doc.brandTheme } } : {}),
    ...(scaffold.design.fontPairingId ? { fontPairingId: scaffold.design.fontPairingId } : {}),
    ...(doc.headingFont ? { headingFont: doc.headingFont } : {}),
  };

  const homePage: PageDocumentV3 = {
    ...scaffold.pages.find((p) => p.id === scaffold.homePageId)!,
    sections: v3BodySections,
  };

  // 10. Re-map pitchBindings so every active binding points accurately to the converted V3 section IDs
  const pitchBindings: Record<string, PitchBindingV3> = {};
  if (scaffold.pitchBindings) {
    const candidateBase: WebsiteDocumentV3 = {
      schemaVersion: SCHEMA_VERSION_V3,
      websiteId: doc.websiteId,
      provenance: structuredClone(scaffold.provenance),
      brand,
      design,
      chrome: {
        header: headerV3,
        footer: footerV3,
        navigation,
        ...(mobileBar ? { mobileActionBar: mobileBar } : {}),
      },
      homePageId: scaffold.homePageId,
      pages: [homePage, ...secondaryPages],
    };

    const bpHome = blueprint.pages.find((p) => p.id === blueprint.homePageId);
    for (const [key, binding] of Object.entries(scaffold.pitchBindings)) {
      if (binding.pageId !== blueprint.homePageId) {
        if (inspectV3PitchBinding(candidateBase, key, binding, registry).status === "bound") {
          pitchBindings[key] = { ...binding };
        }
        continue;
      }

      // First try direct V2 section id remap via historical pitchBindings
      let targetSecId: string | undefined;
      if (templateHints?.pitchBindings && key in templateHints.pitchBindings) {
        const legacySecId = templateHints.pitchBindings[key];
        if (legacySecId && originMap.has(legacySecId)) {
          targetSecId = originMap.get(legacySecId);
        }
      }

      // Otherwise match by blueprint home section type/variant ordinal
      if (!targetSecId && bpHome) {
        const bpSec = bpHome.sections.find((s) => s.id === binding.sectionId);
        if (bpSec) {
          const sameTypeInBp = bpHome.sections.filter((s) => s.type === bpSec.type);
          const ordinal = sameTypeInBp.findIndex((s) => s.id === bpSec.id);
          const sameTypeInConverted = v3BodySections.filter((s) => s.type === bpSec.type);
          targetSecId = sameTypeInConverted[ordinal >= 0 ? ordinal : 0]?.id ?? sameTypeInConverted[0]?.id;
        }
      }

      if (!targetSecId) continue;
      const resolvedBinding: PitchBindingV3 = { ...binding, sectionId: targetSecId };
      if (inspectV3PitchBinding(candidateBase, key, resolvedBinding, registry).status === "bound") {
        pitchBindings[key] = resolvedBinding;
      }
    }
  }

  const candidate: WebsiteDocumentV3 = {
    schemaVersion: SCHEMA_VERSION_V3,
    websiteId: doc.websiteId,
    provenance: structuredClone(scaffold.provenance),
    brand,
    design,
    chrome: {
      header: headerV3,
      footer: footerV3,
      navigation,
      ...(mobileBar ? { mobileActionBar: mobileBar } : {}),
    },
    homePageId: scaffold.homePageId,
    pages: [homePage, ...secondaryPages],
    ...(Object.keys(pitchBindings).length > 0 ? { pitchBindings } : {}),
  };

  const validated = parseWebsiteDocumentV3(candidate, registry);
  if (!validated.ok) {
    return {
      ok: false,
      limitations: [`Converted document failed strict V3 schema validation: ${validated.reason}`],
      reason: validated.reason,
    };
  }

  return { ok: true, doc: validated.doc, notes };
}
