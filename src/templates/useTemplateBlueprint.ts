// React hook for on-demand V3 template blueprint loading with stale-request protection,
// React StrictMode safety, and recoverable retry handling.

import { useCallback, useEffect, useState } from "react";
import { getV3BlueprintEntry, type V3BlueprintRegistration } from "../site/v3/blueprintRegistry";
import { loadTemplateBlueprint } from "./loadBlueprint";

export type TemplateBlueprintState =
  | { id: string; status: "loading" }
  | { id: string; status: "ready"; entry: V3BlueprintRegistration }
  | { id: string; status: "unavailable" }
  | { id: string; status: "error"; message: string; retry: () => void };

type AsyncLoadResult =
  | { id: string; attempt: number; status: "ready"; entry: V3BlueprintRegistration }
  | { id: string; attempt: number; status: "unavailable" }
  | { id: string; attempt: number; status: "error"; message: string };

export function useTemplateBlueprint(id: string): TemplateBlueprintState {
  const normalizedId = id.trim();
  const [attempt, setAttempt] = useState(0);
  const [asyncResult, setAsyncResult] = useState<AsyncLoadResult | null>(null);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  const cached = normalizedId ? getV3BlueprintEntry(normalizedId) : undefined;

  useEffect(() => {
    if (!normalizedId) return;
    if (getV3BlueprintEntry(normalizedId)) return;

    let active = true;
    loadTemplateBlueprint(normalizedId).then(
      (entry) => {
        if (!active) return;
        if (entry && entry.valid && entry.available) {
          setAsyncResult({ id: normalizedId, attempt, status: "ready", entry });
        } else {
          setAsyncResult({ id: normalizedId, attempt, status: "unavailable" });
        }
      },
      (err: unknown) => {
        if (!active) return;
        const message =
          err instanceof Error && err.message.trim()
            ? err.message
            : "The template could not be loaded right now.";
        setAsyncResult({ id: normalizedId, attempt, status: "error", message });
      },
    );

    return () => {
      active = false;
    };
  }, [normalizedId, attempt]);

  if (!normalizedId) {
    return { id: normalizedId, status: "unavailable" };
  }

  if (cached) {
    return cached.valid && cached.available
      ? { id: normalizedId, status: "ready", entry: cached }
      : { id: normalizedId, status: "unavailable" };
  }

  if (asyncResult && asyncResult.id === normalizedId && asyncResult.attempt === attempt) {
    if (asyncResult.status === "ready") {
      return { id: normalizedId, status: "ready", entry: asyncResult.entry };
    }
    if (asyncResult.status === "unavailable") {
      return { id: normalizedId, status: "unavailable" };
    }
    return {
      id: normalizedId,
      status: "error",
      message: asyncResult.message,
      retry,
    };
  }

  return { id: normalizedId, status: "loading" };
}
