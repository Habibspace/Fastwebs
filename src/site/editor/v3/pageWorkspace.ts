/**
 * Pure helpers for the customer-facing V3 Pages workspace.
 * No React, browser APIs or dependencies on the website renderer.
 */
import type { WebsiteDocumentV3 } from "../../v3/types";

export function normalizePageTitle(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function pageSlugFromTitle(title: string): string {
  const ascii = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
  return `/${ascii || "page"}`;
}

export function uniquePageSlug(
  doc: WebsiteDocumentV3,
  title: string,
): string {
  const base = pageSlugFromTitle(title);
  const taken = new Set(doc.pages.map((p) => p.slug));
  if (!taken.has(base)) return base;

  for (let n = 2; n <= 999; n += 1) {
    const suffix = `-${n}`;
    const available = base
      .slice(0, 65 - suffix.length)
      .replace(/-+$/g, "");
    const candidate = `${available}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }

  return "/page-new";
}

export function validatePageDetails(
  doc: WebsiteDocumentV3,
  pageId: string,
  title: string,
  slug: string,
): string | null {
  if (!normalizePageTitle(title))
    return "Give the page a name.";

  if (normalizePageTitle(title).length > 200)
    return "Page names must be 200 characters or fewer.";

  if (pageId === doc.homePageId && slug !== "/") {
    return "The home page address must remain /.";
  }

  if (
    !/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/.test(slug)
  ) {
    return "Use a path such as /about-us (lowercase letters, numbers and hyphens).";
  }

  if (doc.pages.some((p) => p.id !== pageId && p.slug === slug)) {
    return "Another page already uses this address.";
  }

  return null;
}

export interface PageReferences {
  navigation: number;
  buttons: number;
  content: number;
  mobileAction: number;
  pitchBindings: number;
  total: number;
}

function countPageTargets(
  value: unknown,
  targetPageId: string,
  seen = new WeakSet<object>(),
): number {
  if (!value || typeof value !== "object") return 0;
  if (seen.has(value)) return 0;
  seen.add(value);

  if (Array.isArray(value)) {
    return value.reduce<number>(
      (sum, item) => sum + countPageTargets(item, targetPageId, seen),
      0,
    );
  }

  const record = value as Record<string, unknown>;

  if (
    (record.type === "page" && record.value === targetPageId) ||
    (record.type === "section" && record.pageId === targetPageId)
  ) {
    return 1;
  }

  return Object.values(record).reduce<number>(
    (sum, item) => sum + countPageTargets(item, targetPageId, seen),
    0,
  );
}

/** Guard page deletion against dangling targets and stale Pitch bindings. */
export function findPageReferences(
  doc: WebsiteDocumentV3,
  pageId: string,
): PageReferences {
  const navigation = countPageTargets(doc.chrome.navigation, pageId);
  const mobileAction = countPageTargets(doc.chrome.mobileActionBar, pageId);

  let buttons =
    countPageTargets(doc.chrome.header.buttons, pageId) +
    countPageTargets(doc.chrome.footer.buttons, pageId);

  let content =
    countPageTargets(doc.chrome.header.data, pageId) +
    countPageTargets(doc.chrome.footer.data, pageId);

  for (const page of doc.pages) {
    if (page.id === pageId) continue;

    for (const section of page.sections) {
      buttons += countPageTargets(section.buttons, pageId);
      content += countPageTargets(section.data, pageId);
    }
  }

  const pitchBindings = Object.values(doc.pitchBindings ?? {})
    .filter((binding) => binding.pageId === pageId).length;

  return {
    navigation,
    buttons,
    content,
    mobileAction,
    pitchBindings,
    total: navigation + buttons + content + mobileAction + pitchBindings,
  };
}
