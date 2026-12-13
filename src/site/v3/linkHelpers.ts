// Pure link & social URL helpers shared by v3 UI components (zero React dependencies).

import { safeImageUrl } from "../urls";
import type { SocialKey } from "../sharedTypes";
import type { ResolvedV3Destination } from "./blueprint";
import type { LinkTargetV3, WebsiteDocumentV3 } from "./types";
import { hasControlChars } from "./validate";

export function buildV3DestinationHref(destination: ResolvedV3Destination): string {
  switch (destination.kind) {
    case "page":
      return destination.slug;
    case "section":
      return destination.slug === "/"
        ? `#${destination.sectionId}`
        : `${destination.slug}#${destination.sectionId}`;
    case "href":
      return destination.href;
  }
}

export function hasVisibleMobileActions(doc: WebsiteDocumentV3): boolean {
  const bar = doc.chrome.mobileActionBar;
  return Boolean(bar?.enabled && (bar.primaryLabel?.trim() || (bar.phoneAction && doc.brand.phone.trim())));
}

export function isLinkActiveForPage(
  target: LinkTargetV3 | undefined,
  doc: WebsiteDocumentV3,
  currentPageId: string,
): boolean {
  if (!target) return false;
  if (target.type === "page") return target.value === currentPageId;
  if (target.type === "section") {
    const resolvedPage = target.pageId ?? doc.homePageId;
    return resolvedPage === currentPageId;
  }
  return false;
}

const SOCIAL_BASE: Record<SocialKey, string> = {
  linkedin: "https://www.linkedin.com/in/",
  instagram: "https://www.instagram.com/",
  facebook: "https://www.facebook.com/",
};

export function safeSocialHref(key: SocialKey, raw: string): string {
  if (typeof raw !== "string" || hasControlChars(raw)) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    if (/^https?:\/\//i.test(trimmed)) {
      return /^data:/i.test(trimmed) ? "" : safeImageUrl(trimmed);
    }
    return "";
  }
  const handle = trimmed.replace(/^@+/, "").replace(/^\/+/, "");
  if (!handle || /[\s"'<>]/.test(handle)) return "";
  return `${SOCIAL_BASE[key]}${handle}`;
}
