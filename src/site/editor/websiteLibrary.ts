// The saved-website list the dashboard works from: which websites are shown, how copies and deletions are made,
// and what a copy is called. Built on the storage in websiteStorage.ts; nothing here changes how a website is saved.

import { buildDocument } from "../defaults";
import { parseSiteDocument } from "../document";
import { createWebsiteId, isValidWebsiteId } from "../websiteId";
import type { SiteDocument } from "../types";
import {
  COPY_ORIGIN,
  creationFingerprint,
  loadWebsite,
  originKey,
  saveWebsite,
  TEMPLATE_ORIGIN,
  websiteKey,
  type KeyValueStore,
} from "./websiteStorage";

/** A store that can also list and remove keys: the browser's localStorage, or a test double. */
export type LibraryStore = KeyValueStore & { removeItem(key: string): void; keys(): string[] };

/** The ids of every saved website (keys only). Keys that are not valid website ids are ignored. */
export function storedWebsiteIds(store: { keys(): string[] }): string[] {
  const prefix = websiteKey("");
  return store
    .keys()
    .filter((key) => key.startsWith(prefix))
    .map((key) => key.slice(prefix.length))
    .filter((id) => isValidWebsiteId(id));
}

function readOrigin(store: KeyValueStore, websiteId: string): string | null {
  try {
    return store.getItem(originKey(websiteId));
  } catch {
    return null;
  }
}

/** The document as it reads back from storage, so both sides of a comparison are normalised the same way. */
function asStored(doc: SiteDocument): SiteDocument {
  const parsed = parseSiteDocument(JSON.parse(JSON.stringify(doc)));
  return parsed.ok ? parsed.doc : doc;
}

/**
 * True once someone has worked on a website, so it belongs on the dashboard.
 *  - Created from a template: shown only once its content differs from the starting point recorded at creation.
 *    The recorded point does not depend on the template's current defaults, so future template changes do not
 *    change which websites are shown.
 *  - Duplicated: always shown, because someone chose to make it.
 *  - Created before starting points were recorded (no record): compared with the template's current starting
 *    document, as before. If the template has changed since, such a site is shown rather than hidden, so no
 *    website the person may have worked on is ever hidden.
 */
export function hasBeenWorkedOn(store: KeyValueStore, doc: SiteDocument): boolean {
  const origin = readOrigin(store, doc.websiteId);
  if (origin === COPY_ORIGIN) return true;
  if (origin !== null && origin.startsWith(TEMPLATE_ORIGIN)) {
    return origin.slice(TEMPLATE_ORIGIN.length) !== creationFingerprint(doc);
  }
  const starting = asStored(buildDocument(doc.templateId, doc.websiteId, { brandName: doc.brand.name }));
  return creationFingerprint(starting) !== creationFingerprint(doc);
}

/**
 * The name for a copy: "<name> (copy)", then "(copy 2)", "(copy 3)" and so on, skipping any name already in use
 * (case-insensitively). Copying a copy counts from the original name, so names never stack up as "(copy) (copy)".
 */
export function copyName(name: string, taken: readonly string[]): string {
  const base = name.trim().replace(/\s*\(copy(?: \d+)?\)$/i, "").trim() || "Untitled site";
  const used = new Set(taken.map((t) => t.trim().toLowerCase()));
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? `${base} (copy)` : `${base} (copy ${n})`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}

export type LibraryResult = { ok: true; websiteId: string } | { ok: false; message: string };

/**
 * Save a copy of a website under a new id, named with copyName. The source is not changed.
 * The copy's starting point is recorded before it is saved, so a copy never exists without its record.
 */
export function duplicateWebsite(store: LibraryStore, sourceId: string, now: Date = new Date()): LibraryResult {
  if (!isValidWebsiteId(sourceId)) return { ok: false, message: "This website could not be found." };
  const source = loadWebsite(store, sourceId);
  if (source.kind !== "ok") return { ok: false, message: "This website could not be opened, so it was not copied." };

  const taken = storedWebsiteIds(store).flatMap((id) => {
    const result = loadWebsite(store, id);
    return result.kind === "ok" ? [result.doc.brand.name] : [];
  });

  let websiteId = createWebsiteId();
  for (let attempt = 0; attempt < 3; attempt++) {
    if (readOrigin(store, websiteId) === null && !hasKey(store, websiteKey(websiteId))) break;
    websiteId = createWebsiteId();
  }
  const copy: SiteDocument = {
    ...source.doc,
    websiteId,
    brand: { ...source.doc.brand, name: copyName(source.doc.brand.name, taken) },
  };
  try {
    store.setItem(originKey(websiteId), COPY_ORIGIN);
  } catch {
    return { ok: false, message: "The copy could not be saved. Nothing was changed." };
  }
  const saved = saveWebsite(store, websiteId, copy, now);
  if (!saved.ok) {
    try {
      store.removeItem(originKey(websiteId));
    } catch {
      // The orphaned record is harmless: it has no website to attach to.
    }
    return { ok: false, message: saved.message };
  }
  return { ok: true, websiteId };
}

function hasKey(store: KeyValueStore, key: string): boolean {
  try {
    return store.getItem(key) !== null;
  } catch {
    return false;
  }
}

/**
 * Remove one saved website and its starting-point record. Nothing else is touched. Failure leaves the website in place.
 */
export function deleteWebsite(store: LibraryStore, websiteId: string): LibraryResult {
  if (!isValidWebsiteId(websiteId)) return { ok: false, message: "This website could not be found." };
  try {
    store.removeItem(websiteKey(websiteId));
  } catch {
    return { ok: false, message: "The website could not be removed. Nothing was changed." };
  }
  try {
    store.removeItem(originKey(websiteId));
  } catch {
    // A leftover starting-point record has no website to attach to, so it is harmless.
  }
  return { ok: true, websiteId };
}
