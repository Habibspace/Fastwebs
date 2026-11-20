// The visitor's own light/dark choice for one website. It is a browser preference, never part of the website:
// it is not written into the document, so it never triggers autosave or undo, and it never changes the colour
// palette. The palette's light and dark halves are chosen by the scheme class alone (see themes.ts).
//
// Precedence, highest first:
//   1. the visitor's saved choice for this website
//   2. the website's own theme, when its document sets one explicitly
//   3. the template's default theme

import { conceptKey } from "./editor/siteStatus";
import { resolveTheme } from "./themes";
import type { SiteDocument, SiteTheme } from "./types";

export const VISITOR_THEME_PREFIX = "fastwebs.visitor-theme.v1.";

/** The part of the browser store this module uses. Tests pass a plain in-memory object. */
export interface VisitorThemeStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * One preference per website. A concept (template plus business name) is the website a visitor sees, so the
 * viewer, the public concept page and the links to them all share one preference.
 */
export function visitorScope(templateId: string, brandName: string): string {
  return conceptKey(templateId, brandName);
}

/**
 * One preference per saved website, keyed by its websiteId. Used where the website itself is known: the editor
 * preview and draft snapshots (which carry the websiteId of the website they came from). The NUL separator keeps
 * these keys apart from concept keys, which never contain one.
 */
export function websiteScope(websiteId: string): string {
  return `website\u0000${websiteId}`;
}

export function visitorThemeKey(scope: string): string {
  return VISITOR_THEME_PREFIX + encodeURIComponent(scope);
}

/** The saved choice for this website, or null. Anything other than "light" or "dark" is ignored. */
export function readVisitorTheme(store: VisitorThemeStore, scope: string): SiteTheme | null {
  try {
    const value = store.getItem(visitorThemeKey(scope));
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

/** False when storage is unavailable. The choice still applies on the page the visitor is looking at. */
export function writeVisitorTheme(store: VisitorThemeStore, scope: string, theme: SiteTheme): boolean {
  try {
    store.setItem(visitorThemeKey(scope), theme);
    return true;
  } catch {
    return false;
  }
}

/** The mode a visitor sees: their choice, else the website's explicit theme, else the template default. */
export function effectiveTheme(doc: Pick<SiteDocument, "templateId" | "theme">, visitor: SiteTheme | null): SiteTheme {
  return visitor ?? resolveTheme(doc);
}

/**
 * The document to render in the visitor's mode. A copy used for rendering only: the original is never changed and
 * nothing here is saved. With no choice the same object comes back, so nothing changes for visitors who never toggled.
 */
export function withVisitorTheme(doc: SiteDocument, visitor: SiteTheme | null): SiteDocument {
  if (visitor === null || doc.theme === visitor) return doc;
  return { ...doc, theme: visitor };
}
