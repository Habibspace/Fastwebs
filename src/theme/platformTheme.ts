// Pure helpers for Fastwebs platform appearance ("light" | "dark").
// Intentionally kept free of React imports so Node tests can verify route isolation and storage logic directly.

export type PlatformTheme = "light" | "dark";

export const PLATFORM_THEME_STORAGE_KEY = "fastwebs:platform-theme";

/**
 * Client-site / standalone preview routes render their own document theme (`doc.design.theme` or visitor theme),
 * so the Fastwebs platform `.dark` class must never be applied to `<html>` on those routes.
 */
export function isPlatformThemeRoute(pathname: string): boolean {
  const clean = pathname.split(/[?#]/, 1)[0] || "/";
  if (clean === "/v3-frame" || clean.startsWith("/v3-frame/")) return false;
  if (clean === "/site-frame" || clean.startsWith("/site-frame/")) return false;
  if (clean === "/draft" || clean.startsWith("/draft/")) return false;
  if (clean === "/preview" || clean.startsWith("/preview/")) return false;
  if (clean === "/__v3-preview" || clean.startsWith("/__v3-preview/")) return false;
  if (clean === "/__section-studio" || clean.startsWith("/__section-studio/")) return false;

  // Hosted client snapshots and shared concept previews under `/<brandSlug>/preview/...`
  const segments = clean.split("/").filter(Boolean);
  if (segments.length >= 2 && segments[1] === "preview") return false;

  return true;
}

export function normalizePlatformTheme(value: unknown): PlatformTheme | null {
  if (value === "light" || value === "dark") return value;
  return null;
}

export function readStoredPlatformTheme(storage?: Pick<Storage, "getItem"> | null): PlatformTheme {
  const store = storage ?? (typeof window !== "undefined" ? safeLocalStorage() : null);
  if (!store) return "light";
  try {
    return normalizePlatformTheme(store.getItem(PLATFORM_THEME_STORAGE_KEY)) ?? "light";
  } catch {
    return "light";
  }
}

export function writeStoredPlatformTheme(
  theme: PlatformTheme,
  storage?: Pick<Storage, "setItem"> | null,
): void {
  const store = storage ?? (typeof window !== "undefined" ? safeLocalStorage() : null);
  if (!store) return;
  try {
    store.setItem(PLATFORM_THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota or private-mode access errors.
  }
}

export function applyPlatformThemeToDocument(
  theme: PlatformTheme,
  pathname?: string,
  root?: HTMLElement | null,
): boolean {
  if (typeof document === "undefined" && !root) return false;
  const el = root ?? document.documentElement;
  const path = pathname ?? (typeof window !== "undefined" ? window.location.pathname : "/");
  const shouldBeDark = isPlatformThemeRoute(path) && theme === "dark";
  el.classList.toggle("dark", shouldBeDark);
  if (isPlatformThemeRoute(path)) {
    el.style.colorScheme = shouldBeDark ? "dark" : "light";
  } else {
    el.style.removeProperty("color-scheme");
  }
  return shouldBeDark;
}

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
