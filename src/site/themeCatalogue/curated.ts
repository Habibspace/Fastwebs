// The four themes designed by hand first. Their colours are final; they are not generated.

import type { ThemePreset } from "../brandtheme";

export const CURATED_THEMES: ThemePreset[] = [
  {
    id: "warm-heritage",
    name: "Warm Heritage",
    description: "Cream, terracotta and brass. Classic and welcoming.",
    category: "Warm",
    specimen: "serif",
    tokens: {
      light: {
        page: "#FBF6EE",
        surface: "#F4EADB",
        border: "#E5D6C2",
        text: "#2B1A12",
        muted: "#6B5649",
        primary: "#A94F2C",
        accent: "#8A5A1E",
      },
      dark: {
        page: "#1E1410",
        surface: "#2A1D17",
        border: "#4A3628",
        text: "#F6EDE0",
        muted: "#BBA58F",
        primary: "#C9703F",
        accent: "#D9A65A",
      },
    },
  },
  {
    id: "natural-olive",
    name: "Natural Olive",
    description: "Paper, olive and clay. Relaxed and seasonal.",
    category: "Quiet",
    specimen: "serif",
    tokens: {
      light: {
        page: "#F4F2E6",
        surface: "#EAE7D4",
        border: "#D4D0B6",
        text: "#20241A",
        muted: "#5C6250",
        primary: "#4D5B2A",
        accent: "#9A5A2A",
      },
      dark: {
        page: "#1A1D14",
        surface: "#242819",
        border: "#3D4330",
        text: "#EFEBDD",
        muted: "#A8AC95",
        primary: "#8FA05C",
        accent: "#C98A55",
      },
    },
  },
  {
    id: "midnight-luxury",
    name: "Midnight Luxury",
    description: "Ink black with gold and wine. Evening dining.",
    category: "Bold",
    specimen: "serif",
    // Midnight is a dark identity, so both tones use the same dark palette.
    tokens: {
      light: {
        page: "#14111A",
        surface: "#1E1A26",
        border: "#3A3346",
        text: "#F4ECDD",
        muted: "#B9AFA0",
        primary: "#C9A45C",
        accent: "#C0465D",
      },
      dark: {
        page: "#14111A",
        surface: "#1E1A26",
        border: "#3A3346",
        text: "#F4ECDD",
        muted: "#B9AFA0",
        primary: "#C9A45C",
        accent: "#C0465D",
      },
    },
  },
  {
    id: "fresh-vibrant",
    name: "Fresh & Vibrant",
    description: "Clean white, teal and coral. Bright and casual.",
    category: "Fresh",
    specimen: "sans",
    tokens: {
      light: {
        page: "#FFFFFF",
        surface: "#F2FAF7",
        border: "#D5E6E0",
        text: "#112420",
        muted: "#4F6661",
        primary: "#0E7C6B",
        accent: "#C2442A",
      },
      dark: {
        page: "#0C1A17",
        surface: "#132823",
        border: "#24443C",
        text: "#E8F5F0",
        muted: "#9CC3B8",
        primary: "#2FB59C",
        accent: "#FF8A6B",
      },
    },
  },
];
