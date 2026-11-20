// The two plain themes at the top of the theme list: a light look and a dark look. They are ordinary
// themes, like every other entry: choosing one changes the website's colours and never the site tone.
// Each has the same colours in both tones, as Midnight Luxury does, so the site does not flip.

import type { ThemePreset } from "../brandtheme";

const LIGHT = {
  page: "#FFFFFF",
  surface: "#F5F5F5",
  border: "#E5E5E5",
  text: "#1A1A1A",
  muted: "#4B5563",
  primary: "#1A1A1A",
  accent: "#6B7280",
};

const DARK = {
  page: "#141414",
  surface: "#1F1F1F",
  border: "#333333",
  text: "#F5F5F5",
  muted: "#9CA3AF",
  primary: "#F5F5F5",
  accent: "#9CA3AF",
};

export const BASE_THEMES: ThemePreset[] = [
  {
    id: "plain-light",
    name: "Light",
    description: "Plain light colours: dark buttons on a white page",
    category: "Base",
    specimen: "sans",
    tokens: { light: LIGHT, dark: LIGHT },
  },
  {
    id: "plain-dark",
    name: "Dark",
    description: "Plain dark colours: light buttons on a near-black page",
    category: "Base",
    specimen: "sans",
    tokens: { light: DARK, dark: DARK },
  },
];
