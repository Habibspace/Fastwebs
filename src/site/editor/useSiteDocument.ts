// Document state with undo/redo (see history.ts for the rules). History lives in memory only:
// it is never saved, and loading a different document clears it.

import { useCallback, useState } from "react";
import type { SiteDocument } from "../types";
import { breakCoalescing, commitHistory, createHistory, redoHistory, undoHistory, type History } from "./history";

export function useSiteDocument(init: () => SiteDocument) {
  const [h, setH] = useState<History>(() => createHistory(init()));

  const commit = useCallback((change: (d: SiteDocument) => SiteDocument, coalesceKey: string | null = null) => {
    setH((prev) => commitHistory(prev, change, coalesceKey));
  }, []);

  /** Load a different document and clear history. Not undoable. */
  const replace = useCallback((doc: SiteDocument) => setH(createHistory(doc)), []);
  const undo = useCallback(() => setH(undoHistory), []);
  const redo = useCallback(() => setH(redoHistory), []);
  const endTyping = useCallback(() => setH(breakCoalescing), []);

  return {
    doc: h.present,
    commit,
    replace,
    undo,
    redo,
    endTyping,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
  };
}
