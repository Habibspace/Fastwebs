// Account-level isolation for browser-stored website drafts & saves.
//
// Preserves all existing pre-auth or other-account localStorage records intact (never deletes or auto-imports them)
// while preventing them from being automatically exposed to a different signed-in account.

import type { KeyValueStore } from "./websiteStorage";

export const LOCAL_SITE_OWNERS_KEY = "fastwebs.local-owners.v1";

export type LocalOwnerMap = Record<string, string>;

export function readLocalOwnerMap(store: KeyValueStore): LocalOwnerMap {
  try {
    const raw = store.getItem(LOCAL_SITE_OWNERS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: LocalOwnerMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === "string" && v.trim().length > 0) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeLocalOwnerMap(store: KeyValueStore, map: LocalOwnerMap): boolean {
  try {
    const text = JSON.stringify(map);
    store.setItem(LOCAL_SITE_OWNERS_KEY, text);
    return store.getItem(LOCAL_SITE_OWNERS_KEY) === text;
  } catch {
    return false;
  }
}

/**
 * Determine whether the currently signed-in account may access a locally stored website record.
 * - Pre-auth unowned records (no entry in fastwebs.local-owners.v1) are kept untouched in storage and NOT exposed.
 * - Records owned by another userId are kept untouched in storage and NOT exposed.
 * - Only records explicitly claimed by `activeUserId` are accessible.
 */
export function canAccountAccessLocalWebsite(
  store: KeyValueStore,
  websiteId: string,
  activeUserId: string | null | undefined,
): boolean {
  if (!activeUserId) return false;
  const owners = readLocalOwnerMap(store);
  return owners[websiteId] === activeUserId;
}

/** Record local ownership of a newly created, duplicated, or recovered website for `userId`. */
export function claimLocalWebsiteOwner(
  store: KeyValueStore,
  websiteId: string,
  userId: string | null | undefined,
): boolean {
  if (!websiteId || !userId) return false;
  const owners = readLocalOwnerMap(store);
  if (owners[websiteId] === userId) return true;
  return writeLocalOwnerMap(store, { ...owners, [websiteId]: userId });
}

/** Remove only the ownership index entry when a user explicitly deletes their own website. */
export function releaseLocalWebsiteOwner(
  store: KeyValueStore,
  websiteId: string,
  activeUserId: string | null | undefined,
): void {
  if (!websiteId || !activeUserId) return;
  const owners = readLocalOwnerMap(store);
  if (owners[websiteId] !== activeUserId) return;
  const next = { ...owners };
  delete next[websiteId];
  writeLocalOwnerMap(store, next);
}

/** Per-account registry key for /editor?template=... compatibility workspaces without importing legacy unowned drafts. */
export function accountCompatStorageKey(userId: string, templateId: string): string {
  return `compat:${userId}:${templateId}`;
}
