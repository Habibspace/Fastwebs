// Cloud media hooks and context contract for resolving private Supabase Storage URIs.
// Kept in a `.ts` module so Fast Refresh (`only-export-components`) and standalone V3 SSR compile cleanly.

import { createContext, useContext, useEffect, useState } from "react";
import { isCloudMediaUrl } from "../mediaRef";

export type V3MediaUploadResult =
  | { ok: true; mediaUrl: string; signedUrl: string | null; suggestedAlt: string; fileName: string }
  | { ok: false; error: string };

export interface V3CloudMediaResolver {
  getCachedUrl?: (mediaUrl: string) => string | null;
  resolveSignedUrl: (
    mediaUrl: string,
    options?: { forceRefresh?: boolean },
  ) => Promise<string | null>;
  subscribe?: (listener: () => void) => () => void;
  uploadWebsiteImage?: (params: {
    websiteId: string;
    file: File;
  }) => Promise<V3MediaUploadResult>;
}

export const V3MediaContext = createContext<V3CloudMediaResolver | null>(null);

export function useV3CloudMediaResolver(): V3CloudMediaResolver | null {
  return useContext(V3MediaContext);
}

export function useResolvedCloudMediaUrl(rawUrl: string | undefined): {
  resolvedUrl: string;
  loading: boolean;
  failed: boolean;
  refresh: () => void;
} {
  const resolver = useContext(V3MediaContext);
  const trimmed = typeof rawUrl === "string" ? rawUrl.trim() : "";
  const isCloud = Boolean(trimmed && isCloudMediaUrl(trimmed));

  const [revision, setRevision] = useState(0);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [resolved, setResolved] = useState<{
    key: string;
    signedUrl: string;
    failed: boolean;
  } | null>(null);

  useEffect(() => {
    if (!resolver?.subscribe) return;
    return resolver.subscribe(() => {
      setRevision((n) => n + 1);
      setRefreshNonce(0);
    });
  }, [resolver]);

  const cachedUrl =
    isCloud && trimmed && refreshNonce === 0 ? resolver?.getCachedUrl?.(trimmed) ?? "" : "";
  const targetKey = isCloud && trimmed ? `${revision}:${trimmed}:${refreshNonce}` : "";

  useEffect(() => {
    if (!isCloud || !trimmed || !resolver || cachedUrl) return;
    let active = true;
    resolver
      .resolveSignedUrl(trimmed, { forceRefresh: refreshNonce > 0 })
      .then((signed) => {
        if (!active) return;
        setResolved({
          key: targetKey,
          signedUrl: signed ?? "",
          failed: !signed,
        });
      })
      .catch(() => {
        if (!active) return;
        setResolved({
          key: targetKey,
          signedUrl: "",
          failed: true,
        });
      });
    return () => {
      active = false;
    };
  }, [isCloud, trimmed, resolver, cachedUrl, refreshNonce, targetKey]);

  const refresh = () => {
    setRefreshNonce((n) => n + 1);
  };

  if (!isCloud) {
    return { resolvedUrl: "", loading: false, failed: false, refresh };
  }

  if (cachedUrl) {
    return { resolvedUrl: cachedUrl, loading: false, failed: false, refresh };
  }

  if (resolved && resolved.key === targetKey) {
    return {
      resolvedUrl: resolved.signedUrl,
      loading: false,
      failed: resolved.failed,
      refresh,
    };
  }

  return {
    resolvedUrl: "",
    loading: Boolean(resolver),
    failed: !resolver,
    refresh,
  };
}
