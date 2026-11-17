// Element-level selection helpers. The renderer shows resolved copy, so a clicked
// element is matched back to the section prop whose resolved value it displays.
// Used by the preview (SiteRenderer in selectable mode) only.

import { getVariant } from "./registry";
import { resolveTokens } from "./document";
import type { Brand, SectionInstance } from "./types";

export interface FieldRef {
  key: string;
  label: string;
  /** Resolved value as rendered (tokens replaced). */
  value: string;
  image: boolean;
}

const norm = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

const isImageKey = (key: string) => /image/i.test(key);

/** Every text-like prop of the section's active variant, with rendered values. */
export function sectionFields(section: SectionInstance, brand: Brand): FieldRef[] {
  const variant = getVariant(section.type, section.variant);
  if (!variant) return [];
  return variant.props
    .filter((p) => p.kind === "text" || p.kind === "multiline")
    .map((p) => ({
      key: p.key,
      label: p.label,
      value: isImageKey(p.key) ? section.props[p.key] ?? "" : resolveTokens(section.props[p.key] ?? "", brand),
      image: isImageKey(p.key),
    }));
}

/** Which field a click landed on, or null when it isn't on a field (e.g. padding). */
export function fieldKeyAt(
  root: HTMLElement,
  target: HTMLElement,
  section: SectionInstance,
  brand: Brand,
): string | null {
  const fields = sectionFields(section, brand);

  if (target instanceof HTMLImageElement) {
    const src = target.getAttribute("src");
    return fields.find((f) => f.image && f.value === src)?.key ?? null;
  }

  // Walk up from the clicked element; the first one whose text is exactly a field value wins.
  let el: HTMLElement | null = target;
  while (el && el !== root) {
    const text = norm(el.textContent);
    if (text) {
      const hit = fields.find((f) => !f.image && norm(f.value) === text);
      if (hit) return hit.key;
    }
    el = el.parentElement;
  }

  // Links and labels often add a glyph (e.g. "Learn more →"): accept a prefix match on the target only.
  const own = norm(target.textContent);
  const prefix = fields
    .filter((f) => !f.image && norm(f.value).length >= 3 && own.startsWith(norm(f.value)))
    .sort((a, b) => norm(b.value).length - norm(a.value).length)[0];
  return prefix?.key ?? null;
}

/** The innermost element that displays a field's value, for highlighting. */
export function fieldElement(root: HTMLElement, section: SectionInstance, brand: Brand, key: string): HTMLElement | null {
  const field = sectionFields(section, brand).find((f) => f.key === key);
  if (!field || !field.value) return null;

  if (field.image) {
    const imgs = Array.from(root.querySelectorAll("img"));
    return imgs.find((img) => img.getAttribute("src") === field.value) ?? null;
  }

  // Descendants come after ancestors in document order, so the last exact match is the innermost.
  const text = norm(field.value);
  let found: HTMLElement | null = null;
  root.querySelectorAll<HTMLElement>("*").forEach((el) => {
    if (norm(el.textContent) === text) found = el;
  });
  return found;
}
