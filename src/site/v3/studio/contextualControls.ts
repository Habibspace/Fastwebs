// Visibility and grouping only: no document normalization or removal of inactive settings.
import { DEPTH_BACKGROUND, DEPTH_FOREGROUND } from "../depthLayer";
import type { LayoutOptionDefV3, SectionInstanceV3 } from "../types";

const SHOWCASE_OPTIONS = new Set(["showListingActions", "showcaseCircleAction", "showBrandEmblem"]);
const SHOWCASE_FIELDS = new Set([
  "showcaseIntro", "noteHeading", "noteBody", "showcaseLocation", "showcaseFinderLabel",
  "showcaseFinderTarget", "showcaseTools", "showcaseThumbnails", "showcaseFacts", "quickLinks",
]);

export function depthComposition(section: SectionInstanceV3): "plain" | "framed" | "showcase" | undefined {
  if (section.type !== "core.hero" || section.variant !== "depth-layer") return undefined;
  if (section.options?.showcaseComposition === true) return "showcase";
  return section.options?.framedComposition === true ? "framed" : "plain";
}

export function isContextualFieldVisible(section: SectionInstanceV3, key: string): boolean {
  if (section.type === "core.process" && section.variant === "timetable" &&
      section.options?.scheduleLayout === "directory" && ["allLabel", "unscheduledLabel"].includes(key)) return false;
  if (section.type === "core.contact" && section.variant === "enquiry-card") {
    const photo = section.options?.cardWidth === "photo";
    const scenic = section.options?.cardWidth === "scenic";
    if (["eyebrow", "highlight", "projectLabel"].includes(key)) return scenic;
    if (key === "media") return scenic || photo;
    if (key === "phoneLabel") return section.options?.showPhoneField !== false;
  }
  const depth = depthComposition(section);
  if (!depth) return true;
  if (SHOWCASE_FIELDS.has(key)) return depth === "showcase";
  if (key === "metrics") return depth !== "plain";
  return true;
}

export function isContextualListItemFieldVisible(section: SectionInstanceV3, key: string): boolean {
  if (section.type !== "core.process" || section.variant !== "timetable") return true;
  const directory = section.options?.scheduleLayout === "directory";
  if (["day", "time"].includes(key)) return !directory;
  if (key === "image") return directory;
  if (key === "description") return section.options?.showDescriptions !== false;
  if (key === "instructor") return section.options?.showInstructor !== false;
  if (key === "location") return section.options?.showLocation !== false;
  if (["link", "linkLabel"].includes(key)) return section.options?.showActions !== false;
  return true;
}

export function isContextualOptionVisible(section: SectionInstanceV3, key: string): boolean {
  if (section.type === "core.process" && section.variant === "timetable" &&
      section.options?.scheduleLayout === "directory" && key === "showDayFilter") return false;
  if (key === "galleryTransition" && section.options?.lightbox !== true) return false;
  if (section.type === "core.contact" && section.variant === "enquiry-card" &&
      key === "requirePhone" && section.options?.showPhoneField === false) return false;
  const depth = depthComposition(section);
  if (!depth) return true;
  if (SHOWCASE_OPTIONS.has(key)) return depth === "showcase";
  if (key === "heroOverlay") return depth === "plain";
  if (key === "depthPosition") return depth !== "framed";
  if (key === "confirmDepthPair") {
    const imageUrl = (value: unknown) => value && typeof value === "object" && "url" in value &&
      typeof value.url === "string" ? value.url.trim() : "";
    const background = imageUrl(section.data.media);
    const foreground = imageUrl(section.data.foreground);
    const stock = [DEPTH_BACKGROUND, DEPTH_FOREGROUND];
    return Boolean(background && foreground && background !== foreground &&
      !stock.includes(background) && !stock.includes(foreground));
  }
  // The showcase renderer takes precedence over the framed renderer. Arrival is
  // a non-showcase animation and is also suppressed by explicit section motion.
  if (key === "framedComposition") return depth !== "showcase";
  if (key === "showArrival") return depth !== "showcase" && !section.motion;
  return true;
}

type OptionGroup = "Composition" | "Media & surface" | "Content visibility" | "Interactions" | "Other layout settings";
const optionGroupOrder: OptionGroup[] = [
  "Composition", "Media & surface", "Content visibility", "Interactions", "Other layout settings",
];

function optionGroup(opt: LayoutOptionDefV3): OptionGroup {
  const key = opt.key;
  if (["showcaseComposition", "framedComposition", "sculptedSurface", "waveEdges", "depthPosition", "wordScale"].includes(key) ||
      /composition|arrangement|layout|columns|align|position|layering/i.test(key)) return "Composition";
  if (["confirmDepthPair", "heroOverlay"].includes(key) ||
      /image|photo|crop|media|mask|frame|ratio|scrim|surface|density|finish|corner/i.test(key) && !/hover|scroll|show/i.test(key)) return "Media & surface";
  if (/motion|scroll|hover|arrival|lightbox|galleryTransition|sticky|filter|showListingActions|showcaseCircleAction/i.test(key)) return "Interactions";
  if (/^show|^hide/.test(key)) return "Content visibility";
  return "Other layout settings";
}

export function groupContextualOptions(options: readonly LayoutOptionDefV3[]) {
  return optionGroupOrder.map(label => ({
    label, options: options.filter(opt => optionGroup(opt) === label),
  })).filter(group => group.options.length > 0);
}
