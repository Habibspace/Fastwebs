// Website persistence in browser storage. Replaces the single-draft-per-template store.
//
// Storage layout
//   fastwebs.website.v1.<websiteId>      envelope: { storageVersion: 1, updatedAt, document }
//   fastwebs.site-draft.<templateId>     legacy v1 draft. Read for migration, never modified.
//   fastwebs.migrations.v1               registry: legacy/compat entries -> websiteId, recovery copies
//   fastwebs.recovery.v1.<source>.<ms>   raw copies of damaged data, written before any recovery action
//
// Rules this module enforces
//   - Saves write only their own website's key, read the write back, and report success only when it matches.
//   - A saved record that is invalid or from a newer schema is never overwritten.
//   - Loading never writes, so mounting a page cannot change saved data.

import { parseLegacySiteDocument, parseSiteDocument } from "../document";
import { buildDocument } from "../defaults";
import { createWebsiteId, isValidWebsiteId } from "../websiteId";
import type { SiteDocument, TemplateId } from "../types";

export const WEBSITE_STORAGE_VERSION = 1 as const;

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The browser's localStorage. Accessing it can throw (disabled storage); callers catch that. */
export function browserStore(): KeyValueStore {
  return {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  };
}

export const websiteKey = (websiteId: string) => `fastwebs.website.v1.${websiteId}`;
export const legacyDraftKey = (templateId: TemplateId) => `fastwebs.site-draft.${templateId}`;
const MIGRATIONS_KEY = "fastwebs.migrations.v1";
const RECOVERY_PREFIX = "fastwebs.recovery.v1.";

export type SaveFailure = "unavailable" | "quota" | "verify-failed" | "conflict" | "wrong-website";

export type SaveResult =
  | { ok: true; updatedAt: string }
  | { ok: false; reason: SaveFailure; message: string };

export type LoadResult =
  | { kind: "ok"; doc: SiteDocument; updatedAt: string }
  | { kind: "missing" }
  | { kind: "invalid"; reason: string; raw: string }
  | { kind: "unsupported-version"; reason: string; raw: string }
  | { kind: "unavailable"; reason: string };

const describe = (e: unknown) => (e instanceof Error ? e.message : String(e));

function isQuotaError(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const err = e as { name?: string; code?: number };
  return err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED" || err.code === 22 || err.code === 1014;
}

type Failure = Extract<SaveResult, { ok: false }>;

function failureFrom(e: unknown): Failure {
  if (isQuotaError(e)) {
    return {
      ok: false,
      reason: "quota",
      message: "Browser storage is full, so your latest changes are not saved. Free up browser storage, then retry.",
    };
  }
  return {
    ok: false,
    reason: "unavailable",
    message: "Browser storage is unavailable, so your latest changes are not saved. Retry once storage is available.",
  };
}

/** Parse a stored envelope. Pure: no writes. */
function parseEnvelope(raw: string, websiteId: string): LoadResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { kind: "invalid", reason: "The saved data is not valid JSON.", raw };
  }
  if (!json || typeof json !== "object") return { kind: "invalid", reason: "The saved data has the wrong shape.", raw };
  const env = json as Record<string, unknown>;
  if (typeof env.storageVersion === "number" && env.storageVersion > WEBSITE_STORAGE_VERSION) {
    return { kind: "unsupported-version", reason: `Saved with storage version ${env.storageVersion}.`, raw };
  }
  if (env.storageVersion !== WEBSITE_STORAGE_VERSION) {
    return { kind: "invalid", reason: "Unknown storage version.", raw };
  }
  if (typeof env.updatedAt !== "string" || Number.isNaN(Date.parse(env.updatedAt))) {
    return { kind: "invalid", reason: "Missing save time.", raw };
  }
  const parsed = parseSiteDocument(env.document);
  if (!parsed.ok) {
    return parsed.unsupportedVersion
      ? { kind: "unsupported-version", reason: parsed.reason, raw }
      : { kind: "invalid", reason: parsed.reason, raw };
  }
  if (parsed.doc.websiteId !== websiteId) {
    return { kind: "invalid", reason: "This record belongs to a different website.", raw };
  }
  return { kind: "ok", doc: parsed.doc, updatedAt: env.updatedAt };
}

/** Load one website. Never writes. */
export function loadWebsite(store: KeyValueStore, websiteId: string): LoadResult {
  if (!isValidWebsiteId(websiteId)) return { kind: "missing" };
  let raw: string | null;
  try {
    raw = store.getItem(websiteKey(websiteId));
  } catch (e) {
    return { kind: "unavailable", reason: describe(e) };
  }
  if (raw === null) return { kind: "missing" };
  return parseEnvelope(raw, websiteId);
}

/**
 * Save one website. Writes only its own key, refuses to overwrite a record it cannot read,
 * and reports success only after reading the same text back.
 */
export function saveWebsite(store: KeyValueStore, websiteId: string, doc: SiteDocument, now: Date = new Date()): SaveResult {
  if (doc.websiteId !== websiteId) {
    return { ok: false, reason: "wrong-website", message: "This change belongs to a different website and was not saved." };
  }
  const key = websiteKey(websiteId);
  let existing: string | null;
  try {
    existing = store.getItem(key);
  } catch (e) {
    return failureFrom(e);
  }
  if (existing !== null) {
    const current = parseEnvelope(existing, websiteId);
    if (current.kind !== "ok") {
      return {
        ok: false,
        reason: "conflict",
        message: "The saved copy of this website can't be read, so it was not overwritten.",
      };
    }
  }

  const updatedAt = now.toISOString();
  const text = JSON.stringify({ storageVersion: WEBSITE_STORAGE_VERSION, updatedAt, document: doc });
  try {
    store.setItem(key, text);
  } catch (e) {
    return failureFrom(e);
  }
  let readBack: string | null;
  try {
    readBack = store.getItem(key);
  } catch (e) {
    return failureFrom(e);
  }
  if (readBack !== text) {
    return { ok: false, reason: "verify-failed", message: "The browser did not confirm the save. Retry." };
  }
  return { ok: true, updatedAt };
}

/** Create a new website from a template with its own identity. Never reuses an existing record. */
export function createWebsite(
  store: KeyValueStore,
  templateId: TemplateId,
  now: Date = new Date(),
): { ok: true; websiteId: string; doc: SiteDocument; updatedAt: string } | Failure {
  let websiteId = createWebsiteId();
  for (let attempt = 0; attempt < 3; attempt++) {
    const exists = (() => {
      try {
        return store.getItem(websiteKey(websiteId)) !== null;
      } catch {
        return false;
      }
    })();
    if (!exists) break;
    websiteId = createWebsiteId();
  }
  const doc = buildDocument(templateId, websiteId);
  const saved = saveWebsite(store, websiteId, doc, now);
  if (!saved.ok) return saved;
  return { ok: true, websiteId, doc, updatedAt: saved.updatedAt };
}

// ---- Recovery copies ----------------------------------------------------------

/** Keep the raw text of damaged data under a new key. Returns the key, or a failure. */
export function backupRaw(
  store: KeyValueStore,
  source: string,
  raw: string,
  now: Date = new Date(),
): { ok: true; key: string } | Failure {
  let key = `${RECOVERY_PREFIX}${source}.${now.getTime()}`;
  let n = 1;
  try {
    while (store.getItem(key) !== null) key = `${RECOVERY_PREFIX}${source}.${now.getTime()}-${n++}`;
    store.setItem(key, raw);
    if (store.getItem(key) !== raw) {
      return { ok: false, reason: "verify-failed", message: "The recovery copy could not be confirmed." };
    }
  } catch (e) {
    return failureFrom(e);
  }
  return { ok: true, key };
}

// ---- Migration registry -------------------------------------------------------

export type RegistryEntry =
  | { status: "migrated"; websiteId: string; at: string }
  | { status: "compat"; websiteId: string; at: string }
  | { status: "resolved"; websiteId: string; recoveryKey: string; at: string }
  | { status: "unreadable"; recoveryKey: string; unsupported: boolean; at: string };

type Registry = Record<string, RegistryEntry>;

function readRegistry(store: KeyValueStore): { ok: true; map: Registry } | Failure {
  let raw: string | null;
  try {
    raw = store.getItem(MIGRATIONS_KEY);
  } catch (e) {
    return failureFrom(e);
  }
  if (raw === null) return { ok: true, map: {} };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return { ok: true, map: parsed as Registry };
  } catch {
    /* fall through */
  }
  // Refuse to continue: overwriting an unreadable registry could lose a migration record.
  return { ok: false, reason: "conflict", message: "The migration record can't be read, so nothing was changed." };
}

function writeRegistry(store: KeyValueStore, map: Registry): SaveResult {
  const text = JSON.stringify(map);
  try {
    store.setItem(MIGRATIONS_KEY, text);
    if (store.getItem(MIGRATIONS_KEY) !== text) {
      return { ok: false, reason: "verify-failed", message: "The browser did not confirm the migration record." };
    }
  } catch (e) {
    return failureFrom(e);
  }
  return { ok: true, updatedAt: new Date().toISOString() };
}

/** Website ID for the one-time migration of a legacy draft. Derived, so a retry reuses the same record. */
export const migratedWebsiteId = (templateId: TemplateId) => `site_migrated_${templateId}`;

export type LegacyEntry =
  | { kind: "website"; websiteId: string }
  | { kind: "created"; websiteId: string }
  | { kind: "unreadable"; templateId: TemplateId; recoveryKey: string; unsupported: boolean; reason: string; legacyRaw: string }
  | { kind: "error"; message: string };

/**
 * Decide which website the compatibility route (/editor?template=…) should open.
 *   1. An earlier resolution wins (migrated, recovered, or the compat website).
 *   2. A legacy draft is migrated once into a website with a derived ID.
 *   3. A damaged legacy draft is copied to recovery and the user chooses what to do.
 *   4. Otherwise a new website is created and remembered for this route.
 * The legacy draft itself is never modified.
 */
export function resolveLegacyEntry(store: KeyValueStore, templateId: TemplateId, now: Date = new Date()): LegacyEntry {
  const registry = readRegistry(store);
  if (!registry.ok) return { kind: "error", message: registry.message };
  const map = registry.map;
  const legacyId = legacyDraftKey(templateId);
  const compatId = `compat:${templateId}`;

  const known = map[legacyId];
  if (known && known.status !== "unreadable") return { kind: "website", websiteId: known.websiteId };
  if (known && known.status === "unreadable") {
    return {
      kind: "unreadable",
      templateId,
      recoveryKey: known.recoveryKey,
      unsupported: known.unsupported,
      reason: known.unsupported ? "Saved by a newer version of Fastwebs." : "The saved draft can't be read.",
      legacyRaw: safeGet(store, legacyId) ?? "",
    };
  }

  let legacyRaw: string | null;
  try {
    legacyRaw = store.getItem(legacyId);
  } catch (e) {
    return { kind: "error", message: failureFrom(e).message };
  }

  if (legacyRaw !== null) {
    const websiteId = migratedWebsiteId(templateId);
    const at = now.toISOString();
    const existing = loadWebsite(store, websiteId);
    if (existing.kind !== "ok") {
      let json: unknown;
      try {
        json = JSON.parse(legacyRaw);
      } catch {
        json = undefined;
      }
      const parsed = parseLegacySiteDocument(json, websiteId);
      if (!parsed.ok) {
        const backup = backupRaw(store, `legacy-draft-${templateId}`, legacyRaw, now);
        if (!backup.ok) return { kind: "error", message: backup.message };
        const next: Registry = { ...registry.map, [legacyId]: { status: "unreadable", recoveryKey: backup.key, unsupported: Boolean(parsed.unsupportedVersion), at } };
        const written = writeRegistry(store, next);
        if (!written.ok) return { kind: "error", message: written.message };
        return {
          kind: "unreadable",
          templateId,
          recoveryKey: backup.key,
          unsupported: Boolean(parsed.unsupportedVersion),
          reason: parsed.reason,
          legacyRaw,
        };
      }
      const saved = saveWebsite(store, websiteId, parsed.doc, now);
      if (!saved.ok) return { kind: "error", message: saved.message };
    }
    const written = writeRegistry(store, { ...registry.map, [legacyId]: { status: "migrated", websiteId, at } });
    if (!written.ok) return { kind: "error", message: written.message };
    return { kind: "website", websiteId };
  }

  const compat = map[compatId];
  if (compat && compat.status === "compat") return { kind: "website", websiteId: compat.websiteId };

  const created = createWebsite(store, templateId, now);
  if (!created.ok) return { kind: "error", message: created.message };
  const written = writeRegistry(store, { ...registry.map, [compatId]: { status: "compat", websiteId: created.websiteId, at: created.updatedAt } });
  if (!written.ok) return { kind: "error", message: written.message };
  return { kind: "created", websiteId: created.websiteId };
}

function safeGet(store: KeyValueStore, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

/** Record how a damaged legacy draft was resolved (recovered or replaced) so the route stays stable. */
export function recordLegacyResolution(
  store: KeyValueStore,
  templateId: TemplateId,
  websiteId: string,
  recoveryKey: string,
  now: Date = new Date(),
): SaveResult {
  const registry = readRegistry(store);
  if (!registry.ok) return registry;
  return writeRegistry(store, {
    ...registry.map,
    [legacyDraftKey(templateId)]: { status: "resolved", websiteId, recoveryKey, at: now.toISOString() },
  });
}
