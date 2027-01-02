// Concrete Supabase adapters for:
// 1. Authenticated freelancer preview management against `public.website_previews`.
// 2. Anonymous client preview retrieval via the `preview-snapshot` Supabase Edge Function.
//
// Never exposes service-role keys in frontend code; anonymous requests use only
// VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the `apikey` header.

import {
  supabase,
  supabaseConfigError,
} from "./supabaseClient";
import type {
  HostedPreviewAdapter,
  WebsitePreviewRow,
} from "@/site/hostedPreview";
import { sanitizeSignedMediaMap } from "@/site/hostedPreviewMedia";
import { parseWebsiteDocumentV3, type WebsiteDocumentV3 } from "@/site/v3";
import type { CloudQueryError, CloudResult } from "@/site/editor/cloudWebsites";

const PREVIEW_SUMMARY_COLUMNS =
  "id, website_id, owner_id, slug, token, created_at, revoked_at";

function logPreviewQueryError(
  operation: string,
  err: { message?: string; code?: string; details?: string; hint?: string } | null,
  status?: number,
): void {
  if (!import.meta.env?.DEV) return;
  console.error("[hosted-preview]", {
    operation,
    status: status ?? null,
    code: err?.code ?? null,
    message: err?.message ?? null,
    details: err?.details ?? null,
    hint: err?.hint ?? null,
  });
}

function toCloudError(
  err: { message?: string; code?: string } | null,
  status?: number,
): CloudQueryError {
  return {
    message: err?.message ?? "Preview request failed.",
    code: err?.code,
    status,
  };
}

function unconfiguredResult<T>(): CloudResult<T> {
  return {
    ok: false,
    error: {
      message: supabaseConfigError ?? "Supabase is not configured.",
    },
  };
}

export const supabasePreviewAdapter: HostedPreviewAdapter = {
  async getSessionUserId() {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) return null;
      return data.session?.user?.id ?? null;
    } catch {
      return null;
    }
  },

  async listPreviews(ownerId, websiteId) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("website_previews")
        .select(PREVIEW_SUMMARY_COLUMNS)
        .eq("owner_id", ownerId)
        .eq("website_id", websiteId)
        .order("created_at", { ascending: false });

      if (error) {
        logPreviewQueryError("list", error, status);
        return { ok: false, error: toCloudError(error, status) };
      }
      return { ok: true, data: (data ?? []) as WebsitePreviewRow[] };
    } catch (err) {
      return {
        ok: false,
        error: {
          message: err instanceof Error ? err.message : "Failed to load previews.",
        },
      };
    }
  },

  async getPreviewDocument(ownerId, previewId) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("website_previews")
        .select("document")
        .eq("id", previewId)
        .eq("owner_id", ownerId)
        .maybeSingle();

      if (error) {
        logPreviewQueryError("inspect", error, status);
        return { ok: false, error: toCloudError(error, status) };
      }
      return { ok: true, data: data?.document ?? null };
    } catch (err) {
      return {
        ok: false,
        error: {
          message: err instanceof Error ? err.message : "Failed to inspect preview snapshot.",
        },
      };
    }
  },

  async createPreview(input) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("website_previews")
        .insert({
          website_id: input.website_id,
          owner_id: input.owner_id,
          slug: input.slug,
          document: input.document,
        })
        .select(PREVIEW_SUMMARY_COLUMNS)
        .single();

      if (error || !data) {
        logPreviewQueryError("create", error, status);
        return { ok: false, error: toCloudError(error, status) };
      }
      return { ok: true, data: data as WebsitePreviewRow };
    } catch (err) {
      return {
        ok: false,
        error: {
          message: err instanceof Error ? err.message : "Failed to create preview link.",
        },
      };
    }
  },

  async updatePreview(input) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("website_previews")
        .update({ document: input.document })
        .eq("id", input.preview_id)
        .eq("owner_id", input.owner_id)
        .eq("website_id", input.website_id)
        .is("revoked_at", null)
        .select(PREVIEW_SUMMARY_COLUMNS)
        .maybeSingle();

      if (error) {
        logPreviewQueryError("update", error, status);
        return { ok: false, error: toCloudError(error, status) };
      }
      if (!data) {
        logPreviewQueryError(
          "update",
          { message: "No active preview row matched update.", code: "PREVIEW_NOT_FOUND" },
          404,
        );
        return {
          ok: false,
          error: { message: "The active preview link could not be found.", code: "PREVIEW_NOT_FOUND", status: 404 },
        };
      }
      return { ok: true, data: data as WebsitePreviewRow };
    } catch (err) {
      return {
        ok: false,
        error: {
          message: err instanceof Error ? err.message : "Failed to update preview link.",
        },
      };
    }
  },

  async revokePreview(ownerId, previewId, revokedAtIso) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("website_previews")
        .update({ revoked_at: revokedAtIso })
        .eq("id", previewId)
        .eq("owner_id", ownerId)
        .is("revoked_at", null)
        .select(PREVIEW_SUMMARY_COLUMNS)
        .maybeSingle();

      if (error) {
        logPreviewQueryError("revoke", error, status);
        return { ok: false, error: toCloudError(error, status) };
      }
      if (data) return { ok: true, data: data as WebsitePreviewRow };

      // Handle idempotent retry if the preview was already revoked.
      const existing = await supabase
        .from("website_previews")
        .select(PREVIEW_SUMMARY_COLUMNS)
        .eq("id", previewId)
        .eq("owner_id", ownerId)
        .maybeSingle();

      if (existing.error) {
        logPreviewQueryError("revoke", existing.error, existing.status);
        return { ok: false, error: toCloudError(existing.error, existing.status) };
      }
      return { ok: true, data: (existing.data as WebsitePreviewRow | null) ?? null };
    } catch (err) {
      return {
        ok: false,
        error: {
          message: err instanceof Error ? err.message : "Failed to revoke preview link.",
        },
      };
    }
  },
};

export type FetchHostedPreviewOutcome =
  | {
      ok: true;
      slug: string;
      createdAt: string;
      doc: WebsiteDocumentV3;
      signedMediaUrls: Record<string, string>;
      mediaExpiresInSeconds: number;
    }
  | {
      ok: false;
      kind: "not_found" | "revoked" | "unavailable";
      message: string;
    };

function getEdgeFunctionEndpoint(): { url: string; apikey: string } | null {
  const rawUrl =
    typeof import.meta.env?.VITE_SUPABASE_URL === "string"
      ? import.meta.env.VITE_SUPABASE_URL.trim().replace(/\/+$/, "")
      : "";
  const rawKey =
    typeof import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY === "string"
      ? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY.trim()
      : "";
  if (!rawUrl || !rawKey) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return {
      url: `${rawUrl}/functions/v1/preview-snapshot`,
      apikey: rawKey,
    };
  } catch {
    return null;
  }
}

/**
 * Fetch a frozen preview snapshot and authorized short-lived signed media URLs
 * anonymously via the `preview-snapshot` Edge Function.
 * Token is sent strictly in the POST JSON body to avoid server URL access logs.
 */
export async function fetchHostedPreviewSnapshot({
  slug,
  token,
  signal,
}: {
  slug: string;
  token: string;
  signal?: AbortSignal;
}): Promise<FetchHostedPreviewOutcome> {
  const endpoint = getEdgeFunctionEndpoint();
  if (!endpoint) {
    return {
      ok: false,
      kind: "unavailable",
      message: "Hosted previews are not configured in this environment.",
    };
  }

  let response: Response;
  try {
    response = await fetch(endpoint.url, {
      method: "POST",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal,
      headers: {
        "Content-Type": "application/json",
        apikey: endpoint.apikey,
      },
      body: JSON.stringify({ slug, token }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { ok: false, kind: "unavailable", message: "Request cancelled." };
    }
    return {
      ok: false,
      kind: "unavailable",
      message: "Could not load this preview right now. Check your connection and try again.",
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const obj =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : null;

  if (!response.ok || !obj || obj.ok !== true) {
    const code = typeof obj?.code === "string" ? obj.code : "";
    if (response.status === 410 || code === "revoked") {
      return {
        ok: false,
        kind: "revoked",
        message: "This preview link is no longer active. Ask the sender for an updated link.",
      };
    }
    if (
      response.status === 404 ||
      response.status === 400 ||
      code === "not_found" ||
      code === "invalid_request"
    ) {
      return {
        ok: false,
        kind: "not_found",
        message: "This preview isn't available. The link may be incomplete, revoked, or out of date.",
      };
    }
    return {
      ok: false,
      kind: "unavailable",
      message: "Could not load this preview right now. Try again in a moment.",
    };
  }

  const parsedDoc = parseWebsiteDocumentV3(obj.document);
  if (!parsedDoc.ok) {
    return {
      ok: false,
      kind: "unavailable",
      message: "This preview snapshot cannot be displayed.",
    };
  }

  const signedMediaUrls = sanitizeSignedMediaMap(obj.signedMediaUrls);
  const rawTtl = typeof obj.mediaExpiresInSeconds === "number" ? obj.mediaExpiresInSeconds : 900;
  const mediaExpiresInSeconds = Number.isFinite(rawTtl) && rawTtl > 0 ? Math.floor(rawTtl) : 900;
  const returnedSlug = typeof obj.slug === "string" && obj.slug ? obj.slug : slug;
  const createdAt = typeof obj.createdAt === "string" ? obj.createdAt : "";

  return {
    ok: true,
    slug: returnedSlug,
    createdAt,
    doc: parsedDoc.doc,
    signedMediaUrls,
    mediaExpiresInSeconds,
  };
}
