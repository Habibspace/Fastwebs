// Turns a section's stored style choices into class names. Only the fixed choices in style.ts map
// to classes, so nothing from the document ever reaches a class attribute as free text.

import type { SectionStyle, SiteTheme } from "./sharedTypes";

const SPACING_CLASSES = {
  default: "",
  roomy: "py-8 mobile:py-4",
  spacious: "py-16 mobile:py-8",
} as const;

export function sectionStyleClasses(style: SectionStyle | undefined, siteTheme: SiteTheme): string {
  if (!style) return "";
  const classes: string[] = [];
  switch (style.tone) {
    case "soft":
      classes.push("tone-soft");
      break;
    case "muted":
      classes.push("tone-muted");
      break;
    case "contrast":
      // Invert the site's own theme for this section only.
      classes.push(siteTheme === "dark" ? "theme-light" : "theme-dark");
      break;
    default:
      break;
  }
  if (style.spacing && Object.hasOwn(SPACING_CLASSES, style.spacing)) classes.push(SPACING_CLASSES[style.spacing]);
  return classes.join(" ");
}
