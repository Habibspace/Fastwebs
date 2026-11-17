// Undo/redo history for one open website, held in memory only. Pure functions, so the rules can be
// tested without React: every commit that changes the document adds one step, repeated edits to the
// same field share a step, and a commit that changes nothing adds none.

import type { SiteDocument } from "../types";

export const HISTORY_LIMIT = 100;

export interface History {
  past: SiteDocument[];
  present: SiteDocument;
  future: SiteDocument[];
  /** Identifies the field being typed in, so consecutive keystrokes become one undo step. */
  coalesceKey: string | null;
}

export function createHistory(present: SiteDocument): History {
  return { past: [], present, future: [], coalesceKey: null };
}

/** Documents are small and plain JSON, so structural equality is cheap and exact. */
const sameDocument = (a: SiteDocument, b: SiteDocument) => a === b || JSON.stringify(a) === JSON.stringify(b);

export function commitHistory(
  h: History,
  change: (d: SiteDocument) => SiteDocument,
  coalesceKey: string | null = null,
): History {
  const next = change(h.present);
  if (sameDocument(next, h.present)) return h;
  if (coalesceKey !== null && coalesceKey === h.coalesceKey) {
    return { ...h, present: next, future: [] };
  }
  return {
    past: [...h.past, h.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
    coalesceKey,
  };
}

export function undoHistory(h: History): History {
  const previous = h.past[h.past.length - 1];
  if (!previous) return h;
  return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future], coalesceKey: null };
}

export function redoHistory(h: History): History {
  const [next, ...rest] = h.future;
  if (!next) return h;
  return { past: [...h.past, h.present], present: next, future: rest, coalesceKey: null };
}

/** Stop merging edits: the next keystroke starts a new undo step. Used when focus leaves a field. */
export function breakCoalescing(h: History): History {
  return h.coalesceKey === null ? h : { ...h, coalesceKey: null };
}
