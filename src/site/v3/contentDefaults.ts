// Canonical optional display defaults and default-aware lookup helpers for v3 sections.
// Distinguishes omitted (`undefined` -> display fallback) from explicit `""` (intentionally hidden).
// Pure TypeScript (zero React, zero DOM, erasableSyntaxOnly-compliant).

import { defaultContactRowLabel, isContactRowSource, isContactRowsVariant } from "./contactRows";
import type { ListItemV3, SectionInstanceV3 } from "./types";

export type DefaultRestoreKind = "default" | "automatic";

export interface OptionalFieldDisplaySpec {
  restoreKind: DefaultRestoreKind;
  resolveFallback: (section: SectionInstanceV3, itemIndex?: number) => string;
}

export function optionalDisplayText(value: unknown, fallback: string): string {
  if (typeof value === "string") return value;
  return fallback;
}

export function serviceIndexLabel(override: unknown, index: number): string {
  if (typeof override === "string") return override;
  return String(index + 1).padStart(2, "0");
}

function autoIndexFallback(_section: SectionInstanceV3, itemIndex = 0): string {
  return String(itemIndex + 1).padStart(2, "0");
}

export function getScalarFieldDisplayDefault(
  section: SectionInstanceV3,
  fieldKey: string,
): OptionalFieldDisplaySpec | null {
  if (section.type === "core.services" && section.variant === "visual-portfolio" && fieldKey === "itemLinkLabel") {
    return {
      restoreKind: "default",
      resolveFallback: () => "View Service",
    };
  }
  if (section.type === "core.faq" && section.variant === "accordion" && fieldKey === "eyebrow") {
    return {
      restoreKind: "default",
      resolveFallback: () => "Information",
    };
  }
  if (section.type === "core.legal" && section.variant === "standard" && fieldKey === "lastUpdatedLabel") {
    return {
      restoreKind: "default",
      resolveFallback: () => "Last updated",
    };
  }
  if (
    section.type === "core.contact" &&
    (section.variant === "studio-directory" || section.variant === "editorial-enquiry")
  ) {
    if (fieldKey === "addressLabel") {
      return { restoreKind: "default", resolveFallback: () => "Address" };
    }
    if (fieldKey === "telephoneLabel") {
      return { restoreKind: "default", resolveFallback: () => "Telephone" };
    }
    if (fieldKey === "contactEmailLabel") {
      return { restoreKind: "default", resolveFallback: () => "Email" };
    }
    if (section.variant === "studio-directory" && fieldKey === "hoursLabel") {
      return { restoreKind: "default", resolveFallback: () => "Hours" };
    }
  }
  return null;
}

export function getListItemFieldDisplayDefault(
  section: SectionInstanceV3,
  listFieldKey: string,
  itemFieldKey: string,
): OptionalFieldDisplaySpec | null {
  if (
    listFieldKey === "contactRows" &&
    itemFieldKey === "label" &&
    isContactRowsVariant(section.type, section.variant)
  ) {
    return {
      restoreKind: "default",
      resolveFallback: (sec, itemIndex = 0) => {
        const list = Array.isArray(sec.data.contactRows) ? (sec.data.contactRows as ListItemV3[]) : [];
        const item = list[itemIndex];
        const source = item && isContactRowSource(item.source) ? item.source : "custom";
        return defaultContactRowLabel(source);
      },
    };
  }
  if (listFieldKey !== "items") return null;

  if (itemFieldKey === "indexLabel") {
    const supportsIndexLabel =
      (section.type === "core.services" &&
        (section.variant === "cards" ||
          section.variant === "list" ||
          section.variant === "editorial-index" ||
          section.variant === "visual-portfolio")) ||
      (section.type === "core.team" &&
        (section.variant === "cards" || section.variant === "editorial-portraits")) ||
      (section.type === "core.gallery" &&
        (section.variant === "curated-mosaic" || section.variant === "project-journal")) ||
      (section.type === "core.about" && section.variant === "split-details") ||
      (section.type === "core.testimonials" &&
        (section.variant === "editorial-voices" || section.variant === "review-grid")) ||
      (section.type === "core.faq" && section.variant === "accordion");

    if (supportsIndexLabel) {
      return {
        restoreKind: "automatic",
        resolveFallback: autoIndexFallback,
      };
    }
  }

  if (itemFieldKey === "linkLabel") {
    if (section.type === "core.services") {
      if (section.variant === "cards") {
        return { restoreKind: "default", resolveFallback: () => "Learn more" };
      }
      if (section.variant === "editorial-index") {
        return { restoreKind: "default", resolveFallback: () => "Explore" };
      }
      if (section.variant === "visual-portfolio") {
        return {
          restoreKind: "default",
          resolveFallback: (sec) => optionalDisplayText(sec.data.itemLinkLabel, "View Service"),
        };
      }
    }
    if (section.type === "core.team") {
      if (section.variant === "cards") {
        return { restoreKind: "default", resolveFallback: () => "Learn more" };
      }
      if (section.variant === "editorial-portraits") {
        return { restoreKind: "default", resolveFallback: () => "View profile" };
      }
    }
    if (section.type === "core.gallery") {
      if (section.variant === "curated-mosaic") {
        return { restoreKind: "default", resolveFallback: () => "View" };
      }
      if (section.variant === "project-journal") {
        return { restoreKind: "default", resolveFallback: () => "Explore project" };
      }
    }
    if (section.type === "core.articles" && section.variant === "editorial-grid") {
      return { restoreKind: "default", resolveFallback: () => "Read Article" };
    }
  }

  return null;
}

export function resolveEffectiveScalarDisplayValue(
  section: SectionInstanceV3,
  fieldKey: string,
): { value: string; isOverridden: boolean; spec: OptionalFieldDisplaySpec | null } {
  const raw = section.data[fieldKey];
  const spec = getScalarFieldDisplayDefault(section, fieldKey);
  if (typeof raw === "string") {
    return { value: raw, isOverridden: Boolean(spec), spec };
  }
  return {
    value: spec ? spec.resolveFallback(section) : "",
    isOverridden: false,
    spec,
  };
}

export function resolveEffectiveListItemDisplayValue(
  section: SectionInstanceV3,
  listFieldKey: string,
  itemIndex: number,
  rawValue: unknown,
  itemFieldKey: string,
): { value: string; isOverridden: boolean; spec: OptionalFieldDisplaySpec | null } {
  const spec = getListItemFieldDisplayDefault(section, listFieldKey, itemFieldKey);
  if (typeof rawValue === "string") {
    return { value: rawValue, isOverridden: Boolean(spec), spec };
  }
  return {
    value: spec ? spec.resolveFallback(section, itemIndex) : "",
    isOverridden: false,
    spec,
  };
}
