// Pure immutable undo/redo history for WebsiteDocumentV3 editor sessions.
// Coalesces consecutive keystrokes sharing a coalesceKey into one undo step and
// ensures every committed document satisfies parseWebsiteDocumentV3.
// Zero React, DOM, or UI framework dependencies.

import type { V3ComponentRegistry } from "./registry";
import { defaultV3Registry } from "./starterSchemas";
import type { WebsiteDocumentV3 } from "./types";
import { parseWebsiteDocumentV3 } from "./validate";

export const V3_HISTORY_LIMIT = 100;

export interface V3EditorHistory {
  past: WebsiteDocumentV3[];
  present: WebsiteDocumentV3;
  future: WebsiteDocumentV3[];
  coalesceKey: string | null;
}

export function createV3History(present: WebsiteDocumentV3): V3EditorHistory {
  return {
    past: [],
    present,
    future: [],
    coalesceKey: null,
  };
}

function sameV3Document(a: WebsiteDocumentV3, b: WebsiteDocumentV3): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

export function commitV3History(
  history: V3EditorHistory,
  change: (doc: WebsiteDocumentV3) => WebsiteDocumentV3,
  coalesceKey: string | null = null,
  registry: V3ComponentRegistry = defaultV3Registry,
): V3EditorHistory {
  const candidate = change(history.present);
  if (sameV3Document(candidate, history.present)) {
    return history;
  }

  const validated = parseWebsiteDocumentV3(candidate, registry);
  if (!validated.ok) {
    return history;
  }

  const next = validated.doc;
  if (coalesceKey !== null && coalesceKey === history.coalesceKey) {
    return {
      ...history,
      present: next,
      future: [],
    };
  }

  return {
    past: [...history.past, history.present].slice(-V3_HISTORY_LIMIT),
    present: next,
    future: [],
    coalesceKey,
  };
}

export function undoV3History(history: V3EditorHistory): V3EditorHistory {
  const previous = history.past[history.past.length - 1];
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    coalesceKey: null,
  };
}

export function redoV3History(history: V3EditorHistory): V3EditorHistory {
  const [next, ...rest] = history.future;
  if (!next) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: rest,
    coalesceKey: null,
  };
}

export function breakV3Coalescing(history: V3EditorHistory): V3EditorHistory {
  return history.coalesceKey === null ? history : { ...history, coalesceKey: null };
}
