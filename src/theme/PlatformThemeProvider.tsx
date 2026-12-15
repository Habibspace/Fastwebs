import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  PLATFORM_THEME_STORAGE_KEY,
  applyPlatformThemeToDocument,
  normalizePlatformTheme,
  readStoredPlatformTheme,
  writeStoredPlatformTheme,
  type PlatformTheme,
} from "./platformTheme";
import { PlatformThemeContext } from "./platformThemeContext";

/** Syncs `.dark` onto `<html>` for platform routes while keeping standalone client previews untouched. */
function PlatformThemeDocumentSync({ theme }: { theme: PlatformTheme }) {
  const { pathname } = useLocation();

  useEffect(() => {
    applyPlatformThemeToDocument(theme, pathname);
  }, [theme, pathname]);

  return null;
}

export function PlatformThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<PlatformTheme>(() => readStoredPlatformTheme());

  const setTheme = useCallback((next: PlatformTheme) => {
    setThemeState(next);
    writeStoredPlatformTheme(next);
    applyPlatformThemeToDocument(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: PlatformTheme = prev === "dark" ? "light" : "dark";
      writeStoredPlatformTheme(next);
      applyPlatformThemeToDocument(next);
      return next;
    });
  }, []);

  useEffect(() => {
    applyPlatformThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== PLATFORM_THEME_STORAGE_KEY) return;
      const next = normalizePlatformTheme(event.newValue) ?? "light";
      setThemeState(next);
      applyPlatformThemeToDocument(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <PlatformThemeContext.Provider value={value}>
      <PlatformThemeDocumentSync theme={theme} />
      {children}
    </PlatformThemeContext.Provider>
  );
}
