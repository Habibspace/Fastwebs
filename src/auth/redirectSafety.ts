// Pure helpers for return-destination validation and auth route protection decisions.
// Rejects open redirects, unsafe schemes, control characters, and loops back to auth routes.

export const DEFAULT_AUTH_REDIRECT = "/dashboard";
export const PENDING_RETURN_STORAGE_KEY = "fastwebs.auth.returnTo.v1";

const AUTH_FLOW_PATHS = new Set([
  "/signin",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth/callback",
]);

function hasControlCharsOrBackslash(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return true;
  }
  return false;
}

/**
 * Validate and normalize an internal return path (preserving pathname + search + hash).
 * Rejects protocol-relative URLs, external origins, script/data URIs, encoded traversal tricks,
 * and self-referential auth routes so login/OAuth callbacks never create open redirects or loops.
 */
export function sanitizeReturnTo(
  raw: string | null | undefined,
  fallback: string = DEFAULT_AUTH_REDIRECT,
): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return fallback;
  if (hasControlCharsOrBackslash(trimmed)) return fallback;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;

  // Reject encoded slash/backslash tricks immediately after the leading slash (e.g. "/%2f", "/%5c").
  if (/^\/%(?:2f|5c|09|0a|0d)/i.test(trimmed)) return fallback;

  let parsed: URL;
  try {
    parsed = new URL(trimmed, "https://fastwebs.local");
  } catch {
    return fallback;
  }

  if (parsed.origin !== "https://fastwebs.local") return fallback;
  if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) return fallback;

  const normalizedPath =
    parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, "") : parsed.pathname;

  if (AUTH_FLOW_PATHS.has(normalizedPath.toLowerCase())) {
    return fallback;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/** Build a `/signin?redirect=...` destination preserving the full internal path, query, and hash. */
export function buildSignInUrl(pathname: string, search: string = "", hash: string = ""): string {
  const candidate = `${pathname}${search}${hash}`;
  const safeTarget = sanitizeReturnTo(candidate, DEFAULT_AUTH_REDIRECT);
  return `/signin?redirect=${encodeURIComponent(safeTarget)}`;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function browserSessionStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

/** Persist a validated return path across an external OAuth redirect round-trip. */
export function savePendingReturnTo(
  rawTarget: string | null | undefined,
  storage: StorageLike | null = browserSessionStorage(),
): string | null {
  const safe = sanitizeReturnTo(rawTarget, "");
  if (!safe || !storage) return null;
  try {
    storage.setItem(PENDING_RETURN_STORAGE_KEY, safe);
    return safe;
  } catch {
    return null;
  }
}

/** Read and remove the pending OAuth return path, validating it again on consumption. */
export function consumePendingReturnTo(
  storage: StorageLike | null = browserSessionStorage(),
  fallback: string = DEFAULT_AUTH_REDIRECT,
): string {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(PENDING_RETURN_STORAGE_KEY);
    storage.removeItem(PENDING_RETURN_STORAGE_KEY);
    return sanitizeReturnTo(raw, fallback);
  } catch {
    return fallback;
  }
}

export function clearPendingReturnTo(
  storage: StorageLike | null = browserSessionStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(PENDING_RETURN_STORAGE_KEY);
  } catch {
    // Ignore restricted storage environments.
  }
}

export type AuthGuardDecision =
  | { action: "loading" }
  | { action: "redirect"; to: string }
  | { action: "allow" };

/** Pure route-protection decision used by <RequireAuth> and verified by unit tests. */
export function evaluateAuthGuard(input: {
  loading: boolean;
  authenticated: boolean;
  pathname: string;
  search?: string;
  hash?: string;
}): AuthGuardDecision {
  if (input.loading) return { action: "loading" };
  if (!input.authenticated) {
    return {
      action: "redirect",
      to: buildSignInUrl(input.pathname, input.search ?? "", input.hash ?? ""),
    };
  }
  return { action: "allow" };
}
