// The saved-website list the dashboard works from: which websites are shown, how copies and deletions are made,
// and what a copy is called. Built on websiteStorage.ts for V3 websites.

import { createWebsiteId, isValidWebsiteId } from "../websiteId";
import {
  applyBrandValuesToV3Document,
  getV3BlueprintEntry,
  materializeBlueprint,
  MAX_TEXT_LENGTH_V3,
  parseWebsiteDocumentV3,
  updateBrand,
  type WebsiteDocumentV3,
} from "../v3";
import {
  COPY_ORIGIN,
  creationFingerprint,
  loadWebsite,
  originKey,
  saveWebsite,
  TEMPLATE_ORIGIN,
  upgradeStoredWebsiteV2ToV3,
  websiteKey,
  type AnySiteDocument,
  type KeyValueStore,
} from "./websiteStorage";
import {
  canAccountAccessLocalWebsite,
  claimLocalWebsiteOwner,
  releaseLocalWebsiteOwner,
} from "./localAccountScope";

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

function asStoredV3(doc: WebsiteDocumentV3): WebsiteDocumentV3 {
  const parsed = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(doc)));
  return parsed.ok ? parsed.doc : doc;
}

/**
 * True once someone has worked on a website, so it belongs on the dashboard.
 *  - Created from a template: shown only once its content differs from the starting point recorded at creation.
 *  - Duplicated: always shown, because someone chose to make it.
 *  - Created before starting points were recorded (no record): compared with the blueprint's current starting
 *    document. If the source blueprint is absent or changed, the site is shown rather than hidden.
 */
export function hasBeenWorkedOn(store: KeyValueStore, doc: AnySiteDocument): boolean {
  const origin = readOrigin(store, doc.websiteId);
  if (origin === COPY_ORIGIN) return true;
  if (origin !== null && origin.startsWith(TEMPLATE_ORIGIN)) {
    return origin.slice(TEMPLATE_ORIGIN.length) !== creationFingerprint(doc);
  }
  const entry = getV3BlueprintEntry(doc.provenance.blueprintId);
  if (!entry || !entry.valid) return true;
  const starting = asStoredV3(
    applyBrandValuesToV3Document(
      materializeBlueprint(entry.blueprint, {
        websiteId: doc.websiteId,
        createdAt: doc.provenance.createdAt,
      }),
      { name: doc.brand.name },
    ),
  );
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
export function duplicateWebsite(
  store: LibraryStore,
  sourceId: string,
  now: Date = new Date(),
  ownerUserId?: string,
): LibraryResult {
  if (!isValidWebsiteId(sourceId)) return { ok: false, message: "This website could not be found." };
  if (ownerUserId !== undefined && !canAccountAccessLocalWebsite(store, sourceId, ownerUserId)) {
    return { ok: false, message: "This website could not be found." };
  }
  const source = loadWebsite(store, sourceId);
  if (source.kind !== "ok") return { ok: false, message: "This website could not be opened, so it was not copied." };

  const taken = storedWebsiteIds(store).flatMap((id) => {
    if (ownerUserId !== undefined && !canAccountAccessLocalWebsite(store, id, ownerUserId)) {
      return [];
    }
    const result = loadWebsite(store, id);
    return result.kind === "ok" ? [result.doc.brand.name] : [];
  });

  let websiteId = createWebsiteId();
  for (let attempt = 0; attempt < 3; attempt++) {
    if (readOrigin(store, websiteId) === null && !hasKey(store, websiteKey(websiteId))) break;
    websiteId = createWebsiteId();
  }
  const nextName = copyName(source.doc.brand.name, taken);
  const copy: WebsiteDocumentV3 = {
    ...JSON.parse(JSON.stringify(source.doc)),
    websiteId,
    brand: { ...source.doc.brand, name: nextName },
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
  if (ownerUserId) {
    claimLocalWebsiteOwner(store, websiteId, ownerUserId);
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
export function deleteWebsite(
  store: LibraryStore,
  websiteId: string,
  ownerUserId?: string,
): LibraryResult {
  if (!isValidWebsiteId(websiteId)) return { ok: false, message: "This website could not be found." };
  if (ownerUserId !== undefined && !canAccountAccessLocalWebsite(store, websiteId, ownerUserId)) {
    return { ok: false, message: "This website could not be found." };
  }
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
  if (ownerUserId) {
    releaseLocalWebsiteOwner(store, websiteId, ownerUserId);
  }
  return { ok: true, websiteId };
}

export type RenameResult =
  | { ok: true; websiteId: string; name: string }
  | { ok: false; message: string };

/**
 * Rename a saved website and its brand name (`brand.name`). Other websites and brand fields are untouched.
 */
export function renameWebsite(
  store: KeyValueStore,
  websiteId: string,
  rawName: string,
  now: Date = new Date(),
  ownerUserId?: string,
): RenameResult {
  if (!isValidWebsiteId(websiteId)) return { ok: false, message: "This website could not be found." };
  if (ownerUserId !== undefined && !canAccountAccessLocalWebsite(store, websiteId, ownerUserId)) {
    return { ok: false, message: "This website could not be found." };
  }
  const nextName = rawName.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim();
  if (!nextName) return { ok: false, message: "Enter a name for this website." };
  if (nextName.length > MAX_TEXT_LENGTH_V3) {
    return {
      ok: false,
      message: `Keep the name within ${MAX_TEXT_LENGTH_V3.toLocaleString()} characters.`,
    };
  }

  const loaded = loadWebsite(store, websiteId);
  let doc: WebsiteDocumentV3;
  if (loaded.kind === "ok") {
    doc = loaded.doc;
  } else if (loaded.kind === "legacy-v2") {
    const upgraded = upgradeStoredWebsiteV2ToV3(store, websiteId, now);
    if (upgraded.status !== "upgraded" && upgraded.status !== "already-v3") {
      return {
        ok: false,
        message: "This earlier website could not be renamed here. Open it in the editor to recover your data.",
      };
    }
    doc = upgraded.doc;
  } else {
    return { ok: false, message: "This website could not be opened, so it was not renamed." };
  }

  if (nextName === doc.brand.name) {
    return { ok: true, websiteId, name: nextName };
  }

  const updated = updateBrand(doc, { name: nextName });
  if (updated === doc) {
    return { ok: false, message: "That name could not be saved." };
  }

  const saved = saveWebsite(store, websiteId, updated, now);
  if (!saved.ok) {
    return { ok: false, message: saved.message };
  }

  return { ok: true, websiteId, name: nextName };
}
