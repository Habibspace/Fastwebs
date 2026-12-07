// Centralized, typed Supabase browser client.
// Credentials come strictly from Vite public environment variables (VITE_*).
// Missing or invalid configuration is handled gracefully without throwing at import time.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const rawUrl = typeof import.meta.env?.VITE_SUPABASE_URL === "string"
  ? import.meta.env.VITE_SUPABASE_URL.trim()
  : "";
const rawKey = typeof import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY === "string"
  ? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY.trim()
  : "";

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean = isValidHttpUrl(rawUrl) && rawKey.length > 0;

export const supabaseConfigError: string | null = isSupabaseConfigured
  ? null
  : "Authentication is not configured in this environment. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.";

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: "pkce",
      },
    })
  : null;

/** Callback URL used for OAuth, email confirmation, and password recovery redirects. */
export function getAuthCallbackUrl(): string {
  if (typeof window === "undefined") return "/auth/callback";
  return `${window.location.origin}/auth/callback`;
}
