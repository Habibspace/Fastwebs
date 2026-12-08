// Expiration-aware signed URL resolver for anonymous hosted preview pages.
// Seeds an in-memory cache from the Edge Function's initial `signedMediaUrls` response
// and refreshes expired URLs via the same token-validated endpoint (with deduplication).
// If the preview has been revoked or removed, clears cached media URLs and notifies the page.

import { safeImageUrl } from "./urls";
import { parseCloudMediaRef } from "./v3/mediaRef";
import type { V3CloudMediaResolver } from "./v3/components/useV3Media";

export const HOSTED_MEDIA_REFRESH_BUFFER_MS = 60_000;

export interface HostedMediaFetchResult {
  ok: true;
  signedMediaUrls: Record<string, string>;
  mediaExpiresInSeconds: number;
}

export interface HostedMediaFetchFailure {
  ok: false;
  kind: "not_found" | "revoked" | "unavailable";
  message: string;
}

export function sanitizeSignedMediaMap(
  rawMap: unknown,
): Record<string, string> {
  if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return {};
  const clean: Record<string, string> = {};
  for (const [uri, signedUrl] of Object.entries(rawMap)) {
    const ref = parseCloudMediaRef(uri);
    if (!ref) continue;
    if (typeof signedUrl !== "string") continue;
    const safe = safeImageUrl(signedUrl);
    if (!safe || !/^https?:/i.test(safe)) continue;
    clean[ref.uri] = safe;
  }
  return clean;
}

export function createHostedPreviewMediaResolver({
  initialSignedMediaUrls,
  expiresInSeconds,
  refreshSnapshot,
  onUnavailable,
  now = () => Date.now(),
}: {
  initialSignedMediaUrls: Record<string, string>;
  expiresInSeconds: number;
  refreshSnapshot: () => Promise<HostedMediaFetchResult | HostedMediaFetchFailure>;
  onUnavailable?: (kind: "not_found" | "revoked", message: string) => void;
  now?: () => number;
}): V3CloudMediaResolver {
  const cache = new Map<string, { signedUrl: string; expiresAtMs: number }>();
  const listeners = new Set<() => void>();
  let inFlightRefresh: Promise<boolean> | null = null;
  let permanentlyUnavailable = false;

  const seed = (urls: Record<string, string>, ttlSeconds: number) => {
    const clean = sanitizeSignedMediaMap(urls);
    const ttlMs = Math.max(60, ttlSeconds) * 1000;
    const expiresAtMs = now() + ttlMs;
    for (const [uri, signedUrl] of Object.entries(clean)) {
      cache.set(uri, { signedUrl, expiresAtMs });
    }
  };

  seed(initialSignedMediaUrls, expiresInSeconds);

  const notify = () => {
    for (const listener of listeners) {
      try {
        listener();
      } catch {
        // Isolate subscriber failures.
      }
    }
  };

  const getCachedUrl = (mediaUrl: string): string | null => {
    if (permanentlyUnavailable) return null;
    const ref = parseCloudMediaRef(mediaUrl);
    if (!ref) return null;
    const entry = cache.get(ref.uri);
    if (!entry) return null;
    if (now() >= entry.expiresAtMs - HOSTED_MEDIA_REFRESH_BUFFER_MS) {
      cache.delete(ref.uri);
      return null;
    }
    return entry.signedUrl;
  };

  const runRefresh = async (): Promise<boolean> => {
    if (permanentlyUnavailable) return false;
    if (inFlightRefresh) return inFlightRefresh;

    let task: Promise<boolean> | undefined;
    task = (async () => {
      try {
        const res = await refreshSnapshot();
        if (!res.ok) {
          if (res.kind === "revoked" || res.kind === "not_found") {
            permanentlyUnavailable = true;
            cache.clear();
            onUnavailable?.(res.kind, res.message);
            notify();
          }
          return false;
        }
        seed(res.signedMediaUrls, res.mediaExpiresInSeconds);
        return true;
      } catch {
        return false;
      } finally {
        if (task && inFlightRefresh === task) {
          inFlightRefresh = null;
        }
      }
    })();

    inFlightRefresh = task;
    return task;
  };

  return {
    getCachedUrl,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async resolveSignedUrl(mediaUrl, options) {
      const ref = parseCloudMediaRef(mediaUrl);
      if (!ref || permanentlyUnavailable) return null;

      if (!options?.forceRefresh) {
        const cached = getCachedUrl(ref.uri);
        if (cached) return cached;
      } else {
        cache.delete(ref.uri);
      }

      const refreshed = await runRefresh();
      if (!refreshed || permanentlyUnavailable) return null;

      const entry = cache.get(ref.uri);
      if (!entry) return null;
      return entry.signedUrl;
    },
  };
}
