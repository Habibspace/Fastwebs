import { createContext, useContext } from "react";
import type { PlatformTheme } from "./platformTheme";

export interface PlatformThemeContextValue {
  theme: PlatformTheme;
  setTheme: (theme: PlatformTheme) => void;
  toggleTheme: () => void;
}

export const PlatformThemeContext = createContext<PlatformThemeContextValue>({
  theme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
});

export function usePlatformTheme(): PlatformThemeContextValue {
  return useContext(PlatformThemeContext);
}
