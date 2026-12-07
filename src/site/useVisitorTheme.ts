// React state for the visitor's light/dark choice on one website. Saves each change to the browser, and applies it
// at once even when the browser refuses to store it. Never touches the website document.

import { useState } from "react";
import { browserStore } from "./editor/websiteStorage";
import { readVisitorTheme, writeVisitorTheme } from "./visitorTheme";
import type { SiteTheme } from "./sharedTypes";

/**
 * `scope` identifies the website (see visitorScope). Null means this page has no toggle, so no preference is read.
 * `toggle(current)` switches to the other mode, given the mode the visitor sees now.
 */
export function useVisitorTheme(scope: string | null): { theme: SiteTheme | null; toggle: (current: SiteTheme) => void } {
  // The choice made in this page view. It covers the case where storage refuses the write.
  const [session, setSession] = useState<{ scope: string; theme: SiteTheme } | null>(null);
  if (scope === null) return { theme: null, toggle: () => {} };

  const store = browserStore();
  const stored = readVisitorTheme(store, scope);
  const theme = session && session.scope === scope ? session.theme : stored;
  const toggle = (current: SiteTheme) => {
    const next: SiteTheme = current === "dark" ? "light" : "dark";
    writeVisitorTheme(store, scope, next);
    setSession({ scope, theme: next });
  };
  return { theme, toggle };
}
