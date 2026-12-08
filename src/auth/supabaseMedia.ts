// Concrete Supabase Storage adapter wired to the private `website-media` bucket.
// Uses authenticated INSERT and SELECT policies restricted to `{userId}/{websiteId}/{fileName}`.
// Never overwrites existing objects (`upsert: false`) and never deletes storage objects.

import {
  createCloudMediaManager,
  type CloudMediaStorageAdapter,
} from "../site/editor/cloudMedia";
import { WEBSITE_MEDIA_BUCKET } from "../site/v3/mediaRef";
import { supabase, supabaseConfigError } from "./supabaseClient";

function formatStorageError(err: { message?: string; statusCode?: string | number } | null | undefined, fallback: string): string {
  const raw = err?.message?.trim() ?? "";
  const lower = raw.toLowerCase();
  const status = String(err?.statusCode ?? "");

  if (status === "413" || lower.includes("payload too large") || lower.includes("maximum allowed size")) {
    return "Image exceeds the 5 MB storage limit. Choose a smaller image.";
  }
  if (status === "401" || status === "403" || lower.includes("row-level security") || lower.includes("unauthorized") || lower.includes("forbidden")) {
    return "Your account doesn't have permission to access this image. Sign in again and retry.";
  }
  if (lower.includes("mime") || lower.includes("content-type")) {
    return "Unsupported image format. Please use PNG, JPG, WebP, or GIF.";
  }
  if (lower.includes("already exists") || lower.includes("duplicate")) {
    return "Upload path already exists. Please retry.";
  }
  if (lower.includes("network") || lower.includes("failed to fetch")) {
    return "Network error while uploading image. Check your connection and retry.";
  }
  return raw || fallback;
}

export const supabaseMediaAdapter: CloudMediaStorageAdapter = {
  async getSessionUserId(): Promise<string | null> {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session?.user?.id) return null;
      return data.session.user.id;
    } catch {
      return null;
    }
  },

  async uploadObject({ objectPath, blob, contentType }) {
    if (!supabase) {
      return {
        ok: false,
        message: supabaseConfigError ?? "Cloud media storage is unavailable.",
      };
    }

    const { data, error } = await supabase.storage
      .from(WEBSITE_MEDIA_BUCKET)
      .upload(objectPath, blob, {
        contentType,
        upsert: false,
        cacheControl: "31536000",
      });

    if (error || !data?.path) {
      return {
        ok: false,
        message: formatStorageError(error, "Could not upload image. Try again."),
      };
    }

    return { ok: true, path: data.path };
  },

  async createSignedUrl(objectPath, expiresInSeconds) {
    if (!supabase) {
      return {
        ok: false,
        message: supabaseConfigError ?? "Cloud media storage is unavailable.",
      };
    }

    const { data, error } = await supabase.storage
      .from(WEBSITE_MEDIA_BUCKET)
      .createSignedUrl(objectPath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      return {
        ok: false,
        message: formatStorageError(error, "Could not load private image."),
      };
    }

    return { ok: true, signedUrl: data.signedUrl };
  },

  async downloadObject(objectPath) {
    if (!supabase) {
      return {
        ok: false,
        message: supabaseConfigError ?? "Cloud media storage is unavailable.",
      };
    }

    const { data, error } = await supabase.storage
      .from(WEBSITE_MEDIA_BUCKET)
      .download(objectPath);

    if (error || !data) {
      return {
        ok: false,
        message: formatStorageError(error, "Could not download private image."),
      };
    }

    return { ok: true, blob: data };
  },
};

export const supabaseMediaManager = createCloudMediaManager({
  adapter: supabaseMediaAdapter,
});
