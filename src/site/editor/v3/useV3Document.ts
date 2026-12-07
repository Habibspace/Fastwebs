// In-memory state and undo/redo history hook for v3 website editing sessions.

import { useCallback, useState } from "react";
import {
  breakV3Coalescing,
  commitV3History,
  createV3History,
  redoV3History,
  undoV3History,
  type V3EditorHistory,
  type WebsiteDocumentV3,
} from "../../v3";

export type V3Commit = (
  change: (doc: WebsiteDocumentV3) => WebsiteDocumentV3,
  coalesceKey?: string | null,
) => void;

export function useV3Document(init: () => WebsiteDocumentV3) {
  const [history, setHistory] = useState<V3EditorHistory>(() => createV3History(init()));

  const commit: V3Commit = useCallback(
    (change, coalesceKey = null) => {
      setHistory((prev) => commitV3History(prev, change, coalesceKey));
    },
    [],
  );

  const replace = useCallback((doc: WebsiteDocumentV3) => {
    setHistory(createV3History(doc));
  }, []);

  const undo = useCallback(() => setHistory(undoV3History), []);
  const redo = useCallback(() => setHistory(redoV3History), []);
  const endTyping = useCallback(() => setHistory(breakV3Coalescing), []);

  return {
    doc: history.present,
    commit,
    replace,
    undo,
    redo,
    endTyping,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
