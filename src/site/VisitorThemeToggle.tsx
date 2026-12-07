// The visitor's light/dark switch in a website's header. It shows the mode it switches to, and is labelled with the
// same wording for screen readers. It uses the site's own tokens, so it follows the palette in both modes.

import React from "react";
import { FeatherMoon, FeatherSun } from "@subframe/core";
import type { SiteTheme } from "./sharedTypes";

export type ToggleShape = "rounded-lg" | "rounded-full";

export function VisitorThemeToggle({
  theme,
  onToggle,
  shape = "rounded-lg",
}: {
  /** The mode the visitor sees now. */
  theme: SiteTheme;
  onToggle: () => void;
  /** Matches the header's other controls: squared buttons on the desktop header, round ones in the phone bar. */
  shape?: ToggleShape;
}) {
  const goingDark = theme !== "dark";
  const label = goingDark ? "Switch to dark mode" : "Switch to light mode";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`flex h-11 w-11 flex-none items-center justify-center ${shape} border border-solid border-border-strong bg-surface-page text-text-primary transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
    >
      {goingDark ? <FeatherMoon /> : <FeatherSun />}
    </button>
  );
}
