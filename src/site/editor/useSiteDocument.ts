// Document state with undo/redo. Consecutive edits sharing a coalesceKey
// (e.g. typing in one field) merge into a single undo step.

import { useCallback, useState } from "react";
import type { SiteDocument } from "../types";

const HISTORY_LIMIT = 100;

interface History {
  past: SiteDocument[];
  present: SiteDocument;
  future: SiteDocument[];
  coalesceKey: string | null;
}

export function useSiteDocument(init: () => SiteDocument) {
  const [h, setH] = useState<History>(() => ({
    past: [],
    present: init(),
    future: [],
    coalesceKey: null,
  }));

  const commit = useCallback((change: (d: SiteDocument) => SiteDocument, coalesceKey: string | null = null) => {
    setH((prev) => {
      const next = change(prev.present);
      if (next === prev.present) return prev;
      if (coalesceKey !== null && coalesceKey === prev.coalesceKey) {
        return { ...prev, present: next };
      }
      return {
        past: [...prev.past, prev.present].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
        coalesceKey,
      };
    });
  }, []);

  /** Load a different document and clear history. Not undoable. */
  const replace = useCallback((doc: SiteDocument) => {
    setH({ past: [], present: doc, future: [], coalesceKey: null });
  }, []);

  const undo = useCallback(() => {
    setH((prev) => {
      const previous = prev.past[prev.past.length - 1];
      if (!previous) return prev;
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future],
        coalesceKey: null,
      };
    });
  }, []);

  const redo = useCallback(() => {
    setH((prev) => {
      const [next, ...rest] = prev.future;
      if (!next) return prev;
      return {
        past: [...prev.past, prev.present],
        present: next,
        future: rest,
        coalesceKey: null,
      };
    });
  }, []);

  return {
    doc: h.present,
    commit,
    replace,
    undo,
    redo,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
  };
}
