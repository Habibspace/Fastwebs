// Website persistence in browser storage.
//
// Storage layout
//   fastwebs.website.v1.<websiteId>      envelope: { storageVersion: 1, updatedAt, document } (V3 documents)
//   fastwebs.site-draft.<templateId>     legacy v1 draft. Read for one-time migration, never modified.
//   fastwebs.migrations.v1               registry: legacy/compat entries -> websiteId, recovery copies
//   fastwebs.recovery.v1.<source>.<ms>   raw copies of damaged or pre-upgrade data
//
// Rules this module enforces
//   - Saves write only their own website's key, read the write back, and report success only when it matches.
//   - A saved record that is invalid, legacy-v2, or from a newer schema is never overwritten by normal saves.
//   - Loading never writes, so mounting a page cannot change saved data.

import { convertV2ToV3Document } from "../legacyToV3";
import type { BrandDetails, BrandValues } from "../personalize";
import { createWebsiteId, isValidWebsiteId } from "../websiteId";
import {
  applyBrandValuesToV3Document,
  getV3BlueprintEntry,
  materializeBlueprint,
  parseWebsiteDocumentV3,
  SCHEMA_VERSION_V3,
  type WebsiteDocumentV3,
} from "../v3";
import {
  accountCompatStorageKey,
  canAccountAccessLocalWebsite,
  claimLocalWebsiteOwner,
} from "./localAccountScope";

export const WEBSITE_STORAGE_VERSION = 1 as const;

export type AnySiteDocument = WebsiteDocumentV3;

export function isV3Document(doc: unknown): doc is WebsiteDocumentV3 {
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return false;
  const obj = doc as Record<string, unknown>;
  return obj.schemaVersion === SCHEMA_VERSION_V3 && !isLegacyV2ShapedDoc(obj);
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The browser's localStorage. Accessing it can throw (disabled storage); callers catch that. */
export function browserStore(): KeyValueStore & { removeItem(key: string): void; keys(): string[] } {
  return {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: (key) => window.localStorage.removeItem(key),
    keys: () => {
      try {
        const keys: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const key = window.localStorage.key(i);
          if (key !== null) keys.push(key);
        }
        return keys;
      } catch {
        return [];
      }
    },
  };
}

export const websiteKey = (websiteId: string) => `fastwebs.website.v1.${websiteId}`;
export const legacyDraftKey = (templateId: string) => `fastwebs.site-draft.${templateId}`;
const MIGRATIONS_KEY = "fastwebs.migrations.v1";
const RECOVERY_PREFIX = "fastwebs.recovery.v1.";
const LEGACY_TEMPLATE_IDS = new Set(["smithdental", "restaurant", "legal", "forma"]);

export type SaveFailure = "unavailable" | "quota" | "verify-failed" | "conflict" | "wrong-website";

export type SaveResult =
  | { ok: true; updatedAt: string }
  | { ok: false; reason: SaveFailure; message: string };

export type LoadResult =
  | { kind: "ok"; doc: WebsiteDocumentV3; updatedAt: string }
  | { kind: "legacy-v2"; reason: string; raw: string; updatedAt: string; rawDoc: Record<string, unknown> }
  | { kind: "missing" }
  | { kind: "invalid"; reason: string; raw: string }
  | { kind: "unsupported-version"; reason: string; raw: string }
  | { kind: "unavailable"; reason: string };

const describe = (e: unknown) => (e instanceof Error ? e.message : String(e));

function isQuotaError(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const err = e as { name?: string; code?: number };
  return (
    err.name === "QuotaExceededError" ||
    err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    err.code === 22 ||
    err.code === 1014
  );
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

function isLegacyV2ShapedDoc(doc: Record<string, unknown>): boolean {
  return typeof doc.templateId === "string" && !("pages" in doc) && !("provenance" in doc);
}

/** Parse a stored envelope. Pure: no writes. */
function parseEnvelope(raw: string, websiteId: string): LoadResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { kind: "invalid", reason: "The saved data is not valid JSON.", raw };
  }
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return { kind: "invalid", reason: "The saved data has the wrong shape.", raw };
  }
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

  const rawDoc = env.document;
  if (!rawDoc || typeof rawDoc !== "object" || Array.isArray(rawDoc)) {
    return { kind: "invalid", reason: "The saved document is missing or invalid.", raw };
  }
  const docObj = rawDoc as Record<string, unknown>;
  const sv = docObj.schemaVersion;

  if (typeof sv === "number" && sv > SCHEMA_VERSION_V3) {
    return {
      kind: "unsupported-version",
      reason: `Saved with a newer document version (${sv}).`,
      raw,
    };
  }

  if (isLegacyV2ShapedDoc(docObj)) {
    if (typeof docObj.websiteId === "string" && docObj.websiteId !== websiteId) {
      return { kind: "invalid", reason: "This record belongs to a different website.", raw };
    }
    if (typeof sv === "number" && sv >= SCHEMA_VERSION_V3) {
      return {
        kind: "unsupported-version",
        reason: `Saved with an unsupported document version (${sv}).`,
        raw,
      };
    }
    if (sv !== undefined && sv !== 1 && sv !== 2) {
      return { kind: "invalid", reason: "Invalid legacy schema version.", raw };
    }
    if (typeof docObj.websiteId !== "string" || !isValidWebsiteId(docObj.websiteId)) {
      return { kind: "invalid", reason: "Legacy record is missing a valid website ID.", raw };
    }
    if (!docObj.brand || typeof docObj.brand !== "object" || Array.isArray(docObj.brand)) {
      return { kind: "invalid", reason: "Legacy record has invalid brand details.", raw };
    }
    if (!Array.isArray(docObj.sections) || docObj.sections.length === 0) {
      return { kind: "invalid", reason: "Legacy record has no sections.", raw };
    }
    return {
      kind: "legacy-v2",
      reason: "This saved website uses an earlier document format.",
      raw,
      updatedAt: env.updatedAt,
      rawDoc: docObj,
    };
  }

  const parsedV3 = parseWebsiteDocumentV3(rawDoc);
  if (!parsedV3.ok) {
    return parsedV3.unsupportedVersion
      ? { kind: "unsupported-version", reason: parsedV3.reason, raw }
      : { kind: "invalid", reason: parsedV3.reason, raw };
  }
  if (parsedV3.doc.websiteId !== websiteId) {
    return { kind: "invalid", reason: "This record belongs to a different website.", raw };
  }
  return { kind: "ok", doc: parsedV3.doc, updatedAt: env.updatedAt };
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

/** Where a website's starting point is recorded. Kept under its own key, apart from the website itself. */
export const originKey = (websiteId: string) => `fastwebs.website-origin.v1.${websiteId}`;

/** Recorded when a website is created from a template: it stays off the dashboard until its content changes. */
export const TEMPLATE_ORIGIN = "template:";
/** Recorded when a website is duplicated: someone chose to make it, so it is always shown. */
export const COPY_ORIGIN = "copy";

/**
 * A fingerprint of a V3 website's content. Section and chrome IDs + createdAt are normalized so fresh materializations
 * compare cleanly while any content/style/layout change alters the hash.
 */
export function creationFingerprint(doc: WebsiteDocumentV3): string {
  const text = contentKey(doc);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

function contentKey(doc: WebsiteDocumentV3): string {
  return stableJson({
    ...doc,
    provenance: { ...doc.provenance, createdAt: "" },
    chrome: {
      ...doc.chrome,
      header: { ...doc.chrome.header, id: "" },
      footer: { ...doc.chrome.footer, id: "" },
    },
    pages: doc.pages.map((page) => ({
      ...page,
      sections: page.sections.map((section) => ({ ...section, id: "" })),
    })),
  });
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const parts = Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`);
    return `{${parts.join(",")}}`;
  }
  return JSON.stringify(value);
}

function writeEnvelopeVerified(
  store: KeyValueStore,
  websiteId: string,
  doc: WebsiteDocumentV3,
  now: Date,
): SaveResult {
  const key = websiteKey(websiteId);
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

/**
 * Save one website. Writes only its own key, refuses to overwrite a record it cannot read as V3,
 * and reports success only after reading the same text back.
 */
export function saveWebsite(
  store: KeyValueStore,
  websiteId: string,
  doc: WebsiteDocumentV3,
  now: Date = new Date(),
): SaveResult {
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
  return writeEnvelopeVerified(store, websiteId, doc, now);
}

function buildStarterDocument(
  templateId: string,
  websiteId: string,
  now: Date,
  options: { brandName?: string } & BrandDetails,
): { ok: true; doc: WebsiteDocumentV3 } | Failure {
  const v3Entry = getV3BlueprintEntry(templateId);
  if (v3Entry && v3Entry.valid && v3Entry.available) {
    const base = materializeBlueprint(v3Entry.blueprint, {
      websiteId,
      createdAt: now.toISOString(),
    });
    const brandValues: BrandValues = {
      name: options.brandName,
      phone: options.phone,
      email: options.email,
      linkedin: options.linkedin,
      instagram: options.instagram,
      facebook: options.facebook,
    };
    return { ok: true, doc: applyBrandValuesToV3Document(base, brandValues) };
  }
  return {
    ok: false,
    reason: "unavailable",
    message: `Template "${templateId}" is not available.`,
  };
}

/**
 * Create a new V3 website from an available blueprint with its own identity.
 * Never reuses an existing record.
 */
export function createWebsite(
  store: KeyValueStore,
  templateId: string,
  now: Date = new Date(),
  options: { brandName?: string } & BrandDetails = {},
): { ok: true; websiteId: string; doc: WebsiteDocumentV3; updatedAt: string } | Failure {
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
  const built = buildStarterDocument(templateId, websiteId, now, options);
  if (!built.ok) return built;
  const doc = built.doc;
  const saved = saveWebsite(store, websiteId, doc, now);
  if (!saved.ok) return saved;
  const stored = loadWebsite(store, websiteId);
  if (stored.kind === "ok") {
    try {
      store.setItem(originKey(websiteId), TEMPLATE_ORIGIN + creationFingerprint(stored.doc));
    } catch {
      // Non-fatal: dashboard checks fall back to template baseline comparison.
    }
  }
  return { ok: true, websiteId, doc, updatedAt: saved.updatedAt };
}

// ---- Recovery copies ----------------------------------------------------------

/** Keep the raw text of damaged or pre-upgrade data under a new key. Returns the key, or a failure. */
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

/** Website ID for the one-time migration of a legacy v1 draft. Derived, so a retry reuses the same record. */
export const migratedWebsiteId = (templateId: string) => `site_migrated_${templateId}`;

export type LegacyEntry =
  | { kind: "website"; websiteId: string }
  | { kind: "created"; websiteId: string }
  | { kind: "unreadable"; templateId: string; recoveryKey: string; unsupported: boolean; reason: string; legacyRaw: string }
  | { kind: "error"; message: string };

/**
 * Decide which website the compatibility route (/editor?template=…) should open.
 * Legacy v1 drafts (fastwebs.site-draft.<templateId>) convert cleanly to V3 via legacyToV3 when lossless;
 * damaged or unsupported drafts are backed up untouched and surfaced via recovery.
 */
export function resolveLegacyEntry(store: KeyValueStore, templateId: string, now: Date = new Date()): LegacyEntry {
  const registry = readRegistry(store);
  if (!registry.ok) return { kind: "error", message: registry.message };
  const map = registry.map;
  const compatId = `compat:${templateId}`;

  if (LEGACY_TEMPLATE_IDS.has(templateId)) {
    const legacyId = legacyDraftKey(templateId);

    const known = map[legacyId];
    if (known && known.status !== "unreadable") return { kind: "website", websiteId: known.websiteId };
    if (known && known.status === "unreadable") {
      return {
        kind: "unreadable",
        templateId,
        recoveryKey: known.recoveryKey,
        unsupported: known.unsupported,
        reason: known.unsupported ? "Saved by a newer or unsupported version of Fastwebs." : "The saved draft can't be read.",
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
        const obj = json && typeof json === "object" && !Array.isArray(json) ? (json as Record<string, unknown>) : null;
        const sv = obj?.schemaVersion;
        const isNewerVersion = typeof sv === "number" && sv > SCHEMA_VERSION_V3;

        let migratedDoc: WebsiteDocumentV3 | null = null;
        let failReason = "The saved draft can't be read.";

        if (!isNewerVersion && obj) {
          const normalized = {
            ...obj,
            schemaVersion: sv === 1 || sv === undefined ? 2 : sv,
            websiteId,
          };
          const converted = convertV2ToV3Document(normalized, { createdAt: at });
          if (converted.ok) {
            const validated = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(converted.doc)));
            if (validated.ok) {
              migratedDoc = validated.doc;
            } else {
              failReason = validated.reason;
            }
          } else {
            failReason = converted.reason;
          }
        } else if (isNewerVersion) {
          failReason = `Saved by a newer version of Fastwebs (${sv}).`;
        }

        if (!migratedDoc) {
          const backup = backupRaw(store, `legacy-draft-${templateId}`, legacyRaw, now);
          if (!backup.ok) return { kind: "error", message: backup.message };
          const next: Registry = {
            ...registry.map,
            [legacyId]: { status: "unreadable", recoveryKey: backup.key, unsupported: isNewerVersion, at },
          };
          const written = writeRegistry(store, next);
          if (!written.ok) return { kind: "error", message: written.message };
          return {
            kind: "unreadable",
            templateId,
            recoveryKey: backup.key,
            unsupported: isNewerVersion,
            reason: failReason,
            legacyRaw,
          };
        }

        const saved = writeEnvelopeVerified(store, websiteId, migratedDoc, now);
        if (!saved.ok) return { kind: "error", message: saved.message };
      }

      const written = writeRegistry(store, { ...registry.map, [legacyId]: { status: "migrated", websiteId, at } });
      if (!written.ok) return { kind: "error", message: written.message };
      return { kind: "website", websiteId };
    }
  }

  const compat = map[compatId];
  if (compat && compat.status === "compat") return { kind: "website", websiteId: compat.websiteId };

  const created = createWebsite(store, templateId, now);
  if (!created.ok) return { kind: "error", message: created.message };
  const written = writeRegistry(store, {
    ...registry.map,
    [compatId]: { status: "compat", websiteId: created.websiteId, at: created.updatedAt },
  });
  if (!written.ok) return { kind: "error", message: written.message };
  return { kind: "created", websiteId: created.websiteId };
}

/**
 * Account-scoped version of compatibility entry (/editor?template=…) for signed-in users:
 * preserves existing unowned/other-account local drafts untouched without exposing or importing them,
 * while giving each signed-in account its own stable compat workspace per template.
 */
export function resolveAccountCompatEntry(
  store: KeyValueStore,
  templateId: string,
  userId: string,
  now: Date = new Date(),
): LegacyEntry {
  const registry = readRegistry(store);
  if (!registry.ok) return { kind: "error", message: registry.message };
  const map = registry.map;
  const scopedKey = accountCompatStorageKey(userId, templateId);
  const existingCompat = map[scopedKey];
  if (existingCompat && existingCompat.status === "compat") {
    if (
      canAccountAccessLocalWebsite(store, existingCompat.websiteId, userId) &&
      loadWebsite(store, existingCompat.websiteId).kind === "ok"
    ) {
      return { kind: "website", websiteId: existingCompat.websiteId };
    }
  }

  const created = createWebsite(store, templateId, now);
  if (!created.ok) return { kind: "error", message: created.message };
  claimLocalWebsiteOwner(store, created.websiteId, userId);

  const written = writeRegistry(store, {
    ...registry.map,
    [scopedKey]: { status: "compat", websiteId: created.websiteId, at: created.updatedAt },
  });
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
  templateId: string,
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

// ---- V2 -> V3 one-site upgrade ------------------------------------------------

export type LegacyUpgradeResult =
  | { status: "already-v3"; doc: WebsiteDocumentV3; updatedAt: string }
  | { status: "upgraded"; doc: WebsiteDocumentV3; updatedAt: string; recoveryKey: string; notes: string[] }
  | { status: "unsupported"; updatedAt: string; raw: string; limitations: string[]; reason: string }
  | {
      status: "error";
      updatedAt?: string;
      message: string;
      reason: SaveFailure | "missing" | "invalid" | "unsupported-version" | "unavailable";
    };

function isConvertedDocAtV3TemplateBaseline(convertedV3: WebsiteDocumentV3): boolean {
  const entry = getV3BlueprintEntry(convertedV3.provenance.blueprintId);
  if (!entry || !entry.valid) return false;
  const startingRaw = applyBrandValuesToV3Document(
    materializeBlueprint(entry.blueprint, {
      websiteId: convertedV3.websiteId,
      createdAt: convertedV3.provenance.createdAt,
    }),
    { name: convertedV3.brand.name },
  );
  const parsedStart = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(startingRaw)));
  const baseline = parsedStart.ok ? parsedStart.doc : startingRaw;
  return creationFingerprint(baseline) === creationFingerprint(convertedV3);
}

/**
 * Safely upgrade a single stored V2 website to V3:
 *  - Idempotent: returns `already-v3` with zero writes if already V3.
 *  - Non-destructive: validates V3 conversion before touching storage; unsupported V2 sites stay untouched.
 *  - Recovery-first: saves raw V2 envelope under `fastwebs.recovery.v1.pre-v3-<websiteId>.<ms>` before overwriting.
 *  - Preserves websiteId, siteStatus, and dashboard visibility (`originKey` untouched/worked-on semantics).
 */
export function upgradeStoredWebsiteV2ToV3(
  store: KeyValueStore,
  websiteId: string,
  now: Date = new Date(),
): LegacyUpgradeResult {
  if (!isValidWebsiteId(websiteId)) {
    return { status: "error", reason: "missing", message: "This website could not be found." };
  }

  let raw: string | null;
  try {
    raw = store.getItem(websiteKey(websiteId));
  } catch (e) {
    return { status: "error", reason: "unavailable", message: failureFrom(e).message };
  }
  if (raw === null) {
    return { status: "error", reason: "missing", message: "This website could not be found." };
  }

  const loaded = loadWebsite(store, websiteId);
  if (loaded.kind === "ok") {
    return { status: "already-v3", doc: loaded.doc, updatedAt: loaded.updatedAt };
  }
  if (loaded.kind !== "legacy-v2") {
    return {
      status: "error",
      reason: loaded.kind === "missing" ? "missing" : loaded.kind,
      message: loaded.kind === "missing" ? "This website could not be found." : loaded.reason,
    };
  }

  const prevOrigin = safeGet(store, originKey(websiteId));
  const converted = convertV2ToV3Document(loaded.rawDoc, { createdAt: loaded.updatedAt });
  if (!converted.ok) {
    return {
      status: "unsupported",
      updatedAt: loaded.updatedAt,
      raw,
      limitations: converted.limitations,
      reason: converted.reason,
    };
  }

  const validated = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(converted.doc)));
  if (!validated.ok) {
    return {
      status: "unsupported",
      updatedAt: loaded.updatedAt,
      raw,
      limitations: [validated.reason],
      reason: validated.reason,
    };
  }

  const wasUntouched =
    prevOrigin === COPY_ORIGIN
      ? false
      : prevOrigin === null
        ? isConvertedDocAtV3TemplateBaseline(validated.doc)
        : prevOrigin.startsWith(TEMPLATE_ORIGIN)
          ? isConvertedDocAtV3TemplateBaseline(validated.doc) &&
            prevOrigin !== `${TEMPLATE_ORIGIN}old-v2-worked` &&
            prevOrigin !== `${TEMPLATE_ORIGIN}0000000000000000`
          : false;

  const backup = backupRaw(store, `pre-v3-${websiteId}`, raw, now);
  if (!backup.ok) {
    return {
      status: "error",
      updatedAt: loaded.updatedAt,
      reason: backup.reason,
      message: backup.message,
    };
  }

  const saved = writeEnvelopeVerified(store, websiteId, validated.doc, now);
  if (!saved.ok) {
    return {
      status: "error",
      updatedAt: loaded.updatedAt,
      reason: saved.reason,
      message: saved.message,
    };
  }

  const stored = loadWebsite(store, websiteId);
  const v3Doc = stored.kind === "ok" ? stored.doc : validated.doc;

  try {
    if (wasUntouched) {
      store.setItem(originKey(websiteId), TEMPLATE_ORIGIN + creationFingerprint(v3Doc));
    } else if (prevOrigin === null) {
      store.setItem(originKey(websiteId), `${TEMPLATE_ORIGIN}legacy-v2-worked`);
    }
  } catch {
    // Non-fatal: writeEnvelopeVerified already succeeded.
  }

  return {
    status: "upgraded",
    doc: v3Doc,
    updatedAt: saved.updatedAt,
    recoveryKey: backup.key,
    notes: converted.notes,
  };
}
