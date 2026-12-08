// Supabase Edge Function: preview-snapshot
// Narrowly scoped anonymous read endpoint for hosted client previews.
// Validates (token, slug) against non-revoked rows in `public.website_previews`,
// signs only media assets belonging to the snapshot owner inside `website-media`,
// and never exposes owner IDs, account records, or service credentials.

import { createClient } from "npm:@supabase/supabase-js@2";
import {
  WEBSITE_MEDIA_BUCKET,
  handlePreviewSnapshotRequest,
  type PreviewSnapshotBackend,
  type StoredWebsitePreviewRecord,
} from "./handler.ts";

function createAdminClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim() ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

Deno.serve(async (req: Request) => {
  const admin = createAdminClient();
  if (!admin) {
    return new Response(
      JSON.stringify({
        ok: false,
        code: "unavailable",
        message: "Preview service is not configured.",
      }),
      {
        status: 503,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
          "Referrer-Policy": "no-referrer",
          "Content-Type": "application/json; charset=utf-8",
        },
      },
    );
  }

  const backend: PreviewSnapshotBackend = {
    async findPreviewByTokenAndSlug(token, slug) {
      const { data, error } = await admin
        .from("website_previews")
        .select("website_id, owner_id, slug, document, created_at, revoked_at")
        .eq("token", token)
        .eq("slug", slug)
        .maybeSingle();

      if (error) {
        return { ok: false };
      }

      return {
        ok: true,
        record: (data as StoredWebsitePreviewRecord | null) ?? null,
      };
    },

    async createSignedUrls(objectPaths, expiresInSeconds) {
      const { data, error } = await admin.storage
        .from(WEBSITE_MEDIA_BUCKET)
        .createSignedUrls(objectPaths, expiresInSeconds);

      if (error || !Array.isArray(data)) {
        return { ok: false };
      }

      return {
        ok: true,
        urls: data.map((item) => ({
          path: item.path ?? "",
          signedUrl: item.signedUrl ?? null,
        })),
      };
    },
  };

  return handlePreviewSnapshotRequest(req, backend);
});
