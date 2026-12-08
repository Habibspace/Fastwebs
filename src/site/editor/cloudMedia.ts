// Centralized cloud media manager for private Supabase Storage uploads,
// expiration-aware signed URL resolution with request deduplication,
// account/session isolation, and frozen snapshot packaging.
// Pure TypeScript with dependency injection so unit tests run without a live network.

import { safeImageUrl } from "../urls";
import { isValidWebsiteId } from "../websiteId";
import {
  ALLOWED_WEBSITE_MEDIA_MIME_TYPES,
  MAX_WEBSITE_MEDIA_BYTES,
  buildCloudMediaPath,
  buildCloudMediaUri,
  collectCloudMediaUris,
  mimeToImageExtension,
  parseCloudMediaRef,
  replaceCloudMediaUris,
} from "../v3/mediaRef";
import type { WebsiteDocumentV3 } from "../v3/types";

export const DEFAULT_SIGNED_URL_TTL_SECONDS = 3600;
export const DEFAULT_SIGNED_URL_REFRESH_BUFFER_MS = 60_000;

export type CloudMediaUploadStorageResult =
  | { ok: true; path: string }
  | { ok: false; message: string };

export type CloudMediaSignedUrlStorageResult =
  | { ok: true; signedUrl: string }
  | { ok: false; message: string };

export type CloudMediaDownloadStorageResult =
  | { ok: true; blob: Blob }
  | { ok: false; message: string };

export interface CloudMediaStorageAdapter {
  getSessionUserId: () => Promise<string | null>;
  uploadObject: (params: {
    objectPath: string;
    blob: Blob;
    contentType: string;
    upsert: false;
  }) => Promise<CloudMediaUploadStorageResult>;
  createSignedUrl: (
    objectPath: string,
    expiresInSeconds: number,
  ) => Promise<CloudMediaSignedUrlStorageResult>;
  downloadObject: (objectPath: string) => Promise<CloudMediaDownloadStorageResult>;
}

export type CloudMediaUploadOutcome =
  | { ok: true; mediaUrl: string; signedUrl: string | null }
  | { ok: false; reason: "auth" | "validation" | "stale" | "error"; message: string };

export type CloudSnapshotPrepareOutcome =
  | { ok: true; doc: WebsiteDocumentV3 }
  | { ok: false; message: string };

interface SignedUrlCacheEntry {
  signedUrl: string;
  expiresAtMs: number;
  ownerId: string;
}

export interface CreateCloudMediaManagerOptions {
  adapter: CloudMediaStorageAdapter;
  signedUrlTtlSeconds?: number;
  refreshBufferMs?: number;
  now?: () => number;
  generateId?: () => string;
}

function defaultGenerateFileId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `img_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 12);
  return `img_${ts}_${rand}`;
}

function isAllowedSignedHttpUrl(value: string): boolean {
  const safe = safeImageUrl(value);
  return Boolean(safe && /^https?:/i.test(safe));
}

export function createCloudMediaManager({
  adapter,
  signedUrlTtlSeconds = DEFAULT_SIGNED_URL_TTL_SECONDS,
  refreshBufferMs = DEFAULT_SIGNED_URL_REFRESH_BUFFER_MS,
  now = () => Date.now(),
  generateId = defaultGenerateFileId,
}: CreateCloudMediaManagerOptions) {
  let activeUserId: string | null = null;
  let accountEpoch = 0;
  const signedCache = new Map<string, SignedUrlCacheEntry>();
  const inFlightSigned = new Map<string, Promise<string | null>>();
  const listeners = new Set<() => void>();

  const notifyListeners = () => {
    for (const listener of listeners) {
      try {
        listener();
      } catch {
        // Isolate subscriber errors.
      }
    }
  };

  const clearCache = () => {
    accountEpoch += 1;
    signedCache.clear();
    inFlightSigned.clear();
    notifyListeners();
  };

  const syncAccount = (nextUserId: string | null | undefined) => {
    const normalized = typeof nextUserId === "string" && nextUserId.trim() ? nextUserId.trim() : null;
    if (normalized === activeUserId) return;
    activeUserId = normalized;
    clearCache();
  };

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const getCachedSignedUrl = (
    mediaUrl: string,
    expectedUserId?: string | null,
  ): string | null => {
    const ref = parseCloudMediaRef(mediaUrl);
    if (!ref) return null;
    const owner = expectedUserId !== undefined ? expectedUserId : activeUserId;
    if (!owner || ref.ownerId !== owner) return null;
    const entry = signedCache.get(ref.uri);
    if (!entry || entry.ownerId !== owner) return null;
    if (now() >= entry.expiresAtMs - refreshBufferMs) {
      signedCache.delete(ref.uri);
      return null;
    }
    return entry.signedUrl;
  };

  const resolveSignedUrl = async (
    mediaUrl: string,
    options: { expectedUserId?: string | null; forceRefresh?: boolean } = {},
  ): Promise<string | null> => {
    const ref = parseCloudMediaRef(mediaUrl);
    if (!ref) return null;

    const startEpoch = accountEpoch;
    const expectedOwner = options.expectedUserId !== undefined ? options.expectedUserId : activeUserId;
    if (expectedOwner !== undefined && expectedOwner !== null && ref.ownerId !== expectedOwner) {
      return null;
    }
    if (expectedOwner === null) {
      return null;
    }

    if (!options.forceRefresh) {
      const cached = getCachedSignedUrl(ref.uri, expectedOwner);
      if (cached) return cached;
      const existing = inFlightSigned.get(`${startEpoch}:${ref.uri}`);
      if (existing) return existing;
    }

    const requestKey = `${startEpoch}:${ref.uri}`;
    let promise: Promise<string | null> | undefined;
    promise = (async (): Promise<string | null> => {
      try {
        const sessionUserId = await adapter.getSessionUserId();
        if (accountEpoch !== startEpoch || !sessionUserId) return null;
        if (expectedOwner && sessionUserId !== expectedOwner) return null;
        if (ref.ownerId !== sessionUserId) return null;
        if (activeUserId && activeUserId !== sessionUserId) return null;

        const signed = await adapter.createSignedUrl(ref.objectPath, signedUrlTtlSeconds);
        if (accountEpoch !== startEpoch) return null;
        if (activeUserId && activeUserId !== sessionUserId) return null;
        if (!signed.ok || !isAllowedSignedHttpUrl(signed.signedUrl)) return null;

        signedCache.set(ref.uri, {
          signedUrl: signed.signedUrl,
          expiresAtMs: now() + signedUrlTtlSeconds * 1000,
          ownerId: sessionUserId,
        });
        return signed.signedUrl;
      } catch {
        return null;
      } finally {
        if (promise && inFlightSigned.get(requestKey) === promise) {
          inFlightSigned.delete(requestKey);
        }
      }
    })();

    inFlightSigned.set(requestKey, promise);
    return promise;
  };

  const uploadWebsiteImage = async (params: {
    expectedUserId?: string | null;
    websiteId: string;
    blob: Blob;
    fileName: string;
    contentType: string;
  }): Promise<CloudMediaUploadOutcome> => {
    if (!isValidWebsiteId(params.websiteId)) {
      return { ok: false, reason: "validation", message: "Invalid website identifier for media upload." };
    }

    const mime = params.contentType.trim().toLowerCase();
    if (!(ALLOWED_WEBSITE_MEDIA_MIME_TYPES as readonly string[]).includes(mime)) {
      return { ok: false, reason: "validation", message: "Please choose a PNG, JPG, WebP, or GIF image." };
    }

    const ext = mimeToImageExtension(mime, params.fileName);
    if (!ext) {
      return { ok: false, reason: "validation", message: "Please choose a PNG, JPG, WebP, or GIF image." };
    }

    if (params.blob.size <= 0) {
      return { ok: false, reason: "validation", message: "Image file is empty." };
    }
    if (params.blob.size > MAX_WEBSITE_MEDIA_BYTES) {
      return {
        ok: false,
        reason: "validation",
        message: "Image exceeds the 5 MB upload limit. Please choose a smaller image.",
      };
    }

    const startEpoch = accountEpoch;
    const expected = params.expectedUserId !== undefined ? params.expectedUserId : activeUserId;
    if (expected === null) {
      return { ok: false, reason: "auth", message: "Sign in to upload images." };
    }

    let sessionUserId: string | null = null;
    try {
      sessionUserId = await adapter.getSessionUserId();
    } catch {
      sessionUserId = null;
    }

    if (!sessionUserId) {
      return { ok: false, reason: "auth", message: "Sign in to upload images." };
    }
    if (accountEpoch !== startEpoch || (expected && expected !== sessionUserId)) {
      return {
        ok: false,
        reason: "stale",
        message: "Your account session changed. Retry uploading to save this image.",
      };
    }

    if (!activeUserId) {
      activeUserId = sessionUserId;
    } else if (activeUserId !== sessionUserId) {
      return {
        ok: false,
        reason: "stale",
        message: "Your account session changed. Retry uploading to save this image.",
      };
    }

    let objectPath: string;
    let mediaUrl: string;
    try {
      objectPath = buildCloudMediaPath(sessionUserId, params.websiteId, generateId(), ext);
      mediaUrl = buildCloudMediaUri(objectPath);
    } catch (err) {
      return {
        ok: false,
        reason: "validation",
        message: err instanceof Error ? err.message : "Could not prepare upload path.",
      };
    }

    let uploadRes: CloudMediaUploadStorageResult;
    try {
      uploadRes = await adapter.uploadObject({
        objectPath,
        blob: params.blob,
        contentType: mime,
        upsert: false,
      });
    } catch (err) {
      return {
        ok: false,
        reason: "error",
        message: err instanceof Error && err.message ? err.message : "Could not upload image. Try again.",
      };
    }

    if (accountEpoch !== startEpoch || activeUserId !== sessionUserId) {
      return {
        ok: false,
        reason: "stale",
        message: "Account session changed while uploading. Please try again.",
      };
    }

    if (!uploadRes.ok) {
      return {
        ok: false,
        reason: "error",
        message: uploadRes.message || "Could not upload image. Try again.",
      };
    }

    const signedUrl = await resolveSignedUrl(mediaUrl, {
      expectedUserId: sessionUserId,
      forceRefresh: true,
    });

    if (accountEpoch !== startEpoch || activeUserId !== sessionUserId) {
      return {
        ok: false,
        reason: "stale",
        message: "Account session changed while uploading. Please try again.",
      };
    }

    return { ok: true, mediaUrl, signedUrl };
  };

  /**
   * Prepare a frozen snapshot copy of `doc` by embedding authorized private cloud images as inline data URLs.
   * Never mutates the input document. Fails cleanly if any private image cannot be accessed or converted.
   */
  const prepareSnapshotDoc = async (
    doc: WebsiteDocumentV3,
    blobToDataUrl: (blob: Blob) => Promise<string | null>,
    expectedUserId?: string | null,
  ): Promise<CloudSnapshotPrepareOutcome> => {
    const cloudUris = collectCloudMediaUris(doc);
    if (cloudUris.length === 0) {
      return { ok: true, doc: structuredClone(doc) };
    }

    const startEpoch = accountEpoch;
    let sessionUserId: string | null = null;
    try {
      sessionUserId = await adapter.getSessionUserId();
    } catch {
      sessionUserId = null;
    }

    const owner = expectedUserId !== undefined ? expectedUserId : activeUserId ?? sessionUserId;
    if (!sessionUserId || !owner || sessionUserId !== owner) {
      return {
        ok: false,
        message: "Sign in with your account to include uploaded images in a shareable link.",
      };
    }

    const replacements = new Map<string, string>();
    const results = await Promise.all(
      cloudUris.map(async (uri): Promise<{ ok: true; uri: string; dataUrl: string } | { ok: false; message: string }> => {
        const ref = parseCloudMediaRef(uri);
        if (!ref || ref.ownerId !== sessionUserId) {
          return {
            ok: false,
            message: "One or more uploaded images belong to a different account and can't be included in this link.",
          };
        }

        const downloaded = await adapter.downloadObject(ref.objectPath);
        if (accountEpoch !== startEpoch) {
          return { ok: false, message: "Your account changed while preparing the share link. Try again." };
        }
        if (!downloaded.ok) {
          return {
            ok: false,
            message: "Could not download an uploaded image to include in this share link. Check your connection and try again.",
          };
        }

        const dataUrl = await blobToDataUrl(downloaded.blob);
        if (!dataUrl || !safeImageUrl(dataUrl)) {
          return {
            ok: false,
            message: "An uploaded image could not be packaged into this share link.",
          };
        }
        return { ok: true, uri: ref.uri, dataUrl };
      }),
    );

    if (accountEpoch !== startEpoch) {
      return { ok: false, message: "Your account changed while preparing the share link. Try again." };
    }

    for (const item of results) {
      if (!item.ok) return { ok: false, message: item.message };
      replacements.set(item.uri, item.dataUrl);
    }

    return { ok: true, doc: replaceCloudMediaUris(doc, replacements) };
  };

  return {
    syncAccount,
    clearCache,
    subscribe,
    getCachedSignedUrl,
    resolveSignedUrl,
    uploadWebsiteImage,
    prepareSnapshotDoc,
  };
}

export type CloudMediaManager = ReturnType<typeof createCloudMediaManager>;
