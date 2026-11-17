// Pure helpers behind the Build panel: how a section's fields are grouped for editing, and how
// sections are named in the navigator. No React, so they are covered by the engine tests.

import { SECTION_REGISTRY } from "../registry";
import type { PropSpec, SectionInstance, SiteDocument } from "../types";

export interface FieldGroup {
  /** "Card 2", "Member 1"... or null for fields that stand alone (headline, description, buttons). */
  label: string | null;
  props: PropSpec[];
}

/** "card2Title" -> "card2". Returns undefined for keys without a number in the middle. */
const groupKey = (key: string) => key.match(/^([a-z]+\d+)(?=[A-Z])/)?.[1];

/** "Card 2 title" -> "Card 2". */
const groupLabel = (label: string) => label.match(/^(.*?\d+)/)?.[1] ?? null;

/**
 * Split a variant's fields into numbered groups (one per card, member, review...) and standalone
 * fields, keeping their original order. A numbered key that has no siblings stays standalone.
 */
export function groupFields(props: PropSpec[]): FieldGroup[] {
  const counts = new Map<string, number>();
  for (const p of props) {
    const k = groupKey(p.key);
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const groups: FieldGroup[] = [];
  for (const p of props) {
    const k = groupKey(p.key);
    const grouped = k !== undefined && (counts.get(k) ?? 0) > 1;
    const label = grouped ? groupLabel(p.label) : null;
    const last = groups[groups.length - 1];
    const joins = last && (grouped ? last.label === label : last.label === null);
    if (joins) last.props.push(p);
    else groups.push({ label, props: [p] });
  }
  return groups;
}

/** Navigator names: "Services", or "Services 2" when the page has more than one of that type. */
export function sectionLabels(doc: SiteDocument): Record<string, string> {
  const totals = new Map<string, number>();
  for (const s of doc.sections) totals.set(s.type, (totals.get(s.type) ?? 0) + 1);
  const seen = new Map<string, number>();
  const out: Record<string, string> = {};
  for (const s of doc.sections) {
    const n = (seen.get(s.type) ?? 0) + 1;
    seen.set(s.type, n);
    const base = SECTION_REGISTRY[s.type].label;
    out[s.id] = (totals.get(s.type) ?? 0) > 1 ? `${base} ${n}` : base;
  }
  return out;
}

/** The id the user should land on after the section at `index` is deleted: the next one, else the previous. */
export function selectionAfterRemoval(before: SiteDocument, after: SiteDocument, removedId: string): string | null {
  const index = before.sections.findIndex((s) => s.id === removedId);
  const neighbour: SectionInstance | undefined = before.sections[index + 1] ?? before.sections[index - 1];
  return neighbour && after.sections.some((s) => s.id === neighbour.id) ? neighbour.id : null;
}
