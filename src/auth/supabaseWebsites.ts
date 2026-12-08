// Concrete Supabase adapter implementing CloudWebsiteAdapter against public.websites.
// Lives in src/auth/ so pure engine modules under src/site/ remain Vite-env-free for unit testing.

import { supabase, supabaseConfigError } from "./supabaseClient";
import type {
  CloudQueryError,
  CloudResult,
  CloudWebsiteAdapter,
  CloudWebsiteRow,
} from "@/site/editor/cloudWebsites";

const WEBSITE_COLUMNS =
  "id, owner_id, document, revision, creation_fingerprint, origin, created_at, updated_at";

function toCloudError(err: { message?: string; code?: string } | null, status?: number): CloudQueryError {
  return {
    message: err?.message ?? "Database request failed.",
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

export const supabaseWebsiteAdapter: CloudWebsiteAdapter = {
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

  async listRows(ownerId) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("websites")
        .select(WEBSITE_COLUMNS)
        .eq("owner_id", ownerId)
        .order("updated_at", { ascending: false });

      if (error) return { ok: false, error: toCloudError(error, status) };
      return { ok: true, data: (data ?? []) as CloudWebsiteRow[] };
    } catch (err) {
      return {
        ok: false,
        error: { message: err instanceof Error ? err.message : "Failed to load websites." },
      };
    }
  },

  async getRow(ownerId, websiteId) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("websites")
        .select(WEBSITE_COLUMNS)
        .eq("id", websiteId)
        .eq("owner_id", ownerId)
        .maybeSingle();

      if (error) return { ok: false, error: toCloudError(error, status) };
      return { ok: true, data: (data as CloudWebsiteRow | null) ?? null };
    } catch (err) {
      return {
        ok: false,
        error: { message: err instanceof Error ? err.message : "Failed to load website." },
      };
    }
  },

  async insertRow(input) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("websites")
        .insert({
          id: input.id,
          owner_id: input.owner_id,
          document: input.document,
          creation_fingerprint: input.creation_fingerprint,
          origin: input.origin,
        })
        .select(WEBSITE_COLUMNS)
        .single();

      if (error || !data) {
        return { ok: false, error: toCloudError(error, status) };
      }
      return { ok: true, data: data as CloudWebsiteRow };
    } catch (err) {
      return {
        ok: false,
        error: { message: err instanceof Error ? err.message : "Failed to create website." },
      };
    }
  },

  async updateRowWithRevision({ ownerId, websiteId, expectedRevision, document }) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("websites")
        .update({ document })
        .eq("id", websiteId)
        .eq("owner_id", ownerId)
        .eq("revision", expectedRevision)
        .select(WEBSITE_COLUMNS)
        .maybeSingle();

      if (error) return { ok: false, error: toCloudError(error, status) };
      return { ok: true, data: (data as CloudWebsiteRow | null) ?? null };
    } catch (err) {
      return {
        ok: false,
        error: { message: err instanceof Error ? err.message : "Failed to save website." },
      };
    }
  },

  async getRowRevision(ownerId, websiteId) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("websites")
        .select("id, revision, updated_at")
        .eq("id", websiteId)
        .eq("owner_id", ownerId)
        .maybeSingle();

      if (error) return { ok: false, error: toCloudError(error, status) };
      return {
        ok: true,
        data: (data as { id: string; revision: number | string; updated_at: string } | null) ?? null,
      };
    } catch (err) {
      return {
        ok: false,
        error: { message: err instanceof Error ? err.message : "Failed to check website revision." },
      };
    }
  },

  async deleteRow(ownerId, websiteId) {
    if (!supabase) return unconfiguredResult();
    try {
      const { data, error, status } = await supabase
        .from("websites")
        .delete()
        .eq("id", websiteId)
        .eq("owner_id", ownerId)
        .select("id")
        .maybeSingle();

      if (error) return { ok: false, error: toCloudError(error, status) };
      return { ok: true, data: (data as { id: string } | null) ?? null };
    } catch (err) {
      return {
        ok: false,
        error: { message: err instanceof Error ? err.message : "Failed to delete website." },
      };
    }
  },
};
