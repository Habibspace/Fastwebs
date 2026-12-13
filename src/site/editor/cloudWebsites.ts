// Centralized cloud persistence operations for public.websites.
// Framework-free and database-client-injected so all validation, optimistic concurrency,
// creation-fingerprint filtering, and account checks can be unit tested deterministically.

import type { BrandDetails, BrandValues } from "../personalize";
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
import { loadTemplateBlueprint } from "../../templates/loadBlueprint";
import { creationFingerprint } from "./websiteStorage";
import { copyName } from "./websiteLibrary";
import type { AsyncSaveFailure, AsyncSaveOutcome } from "./asyncAutosaveController";

export type WebsiteOrigin = "template" | "copy" | "import";

export interface CloudWebsiteRow {
  id: string;
  owner_id: string;
  document: unknown;
  revision: number | string;
  creation_fingerprint: string | null;
  origin: WebsiteOrigin | string;
  created_at: string;
  updated_at: string;
}

export interface CloudQueryError {
  message: string;
  code?: string;
  status?: number;
}

export type CloudResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: CloudQueryError };

export interface CloudWebsiteAdapter {
  getSessionUserId(): Promise<string | null>;
  listRows(ownerId: string): Promise<CloudResult<CloudWebsiteRow[]>>;
  getRow(ownerId: string, websiteId: string): Promise<CloudResult<CloudWebsiteRow | null>>;
  insertRow(input: {
    id: string;
    owner_id: string;
    document: WebsiteDocumentV3;
    creation_fingerprint: string | null;
    origin: WebsiteOrigin;
  }): Promise<CloudResult<CloudWebsiteRow>>;
  updateRowWithRevision(input: {
    ownerId: string;
    websiteId: string;
    expectedRevision: number;
    document: WebsiteDocumentV3;
  }): Promise<CloudResult<CloudWebsiteRow | null>>;
  getRowRevision(
    ownerId: string,
    websiteId: string,
  ): Promise<CloudResult<{ id: string; revision: number | string; updated_at: string } | null>>;
  deleteRow(ownerId: string, websiteId: string): Promise<CloudResult<{ id: string } | null>>;
}

export interface HydratedCloudWebsite {
  id: string;
  doc: WebsiteDocumentV3;
  revision: number;
  creationFingerprint: string | null;
  origin: WebsiteOrigin;
  createdAt: string;
  updatedAt: string;
}

export type CloudLoadOutcome =
  | { kind: "ok"; site: HydratedCloudWebsite }
  | { kind: "missing" }
  | { kind: "invalid"; reason: string; raw: string }
  | { kind: "auth"; message: string }
  | { kind: "error"; message: string };

export type CloudListOutcome =
  | { ok: true; sites: HydratedCloudWebsite[]; skippedInvalid: number }
  | { ok: false; reason: "auth" | "network" | "unavailable"; message: string };

export type CloudCreateOutcome =
  | { ok: true; websiteId: string; site: HydratedCloudWebsite }
  | { ok: false; reason: AsyncSaveFailure; message: string };

export type CloudRenameOutcome =
  | { ok: true; websiteId: string; name: string; site: HydratedCloudWebsite }
  | { ok: false; reason: AsyncSaveFailure; message: string; serverRevision?: number };

export type CloudDeleteOutcome =
  | { ok: true; websiteId: string }
  | { ok: false; reason: AsyncSaveFailure; message: string };

function normalizeRevision(raw: number | string): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

function normalizeOrigin(raw: string): WebsiteOrigin {
  if (raw === "copy" || raw === "import") return raw;
  return "template";
}

export function classifyCloudError(err: CloudQueryError): {
  reason: AsyncSaveFailure;
  message: string;
} {
  const msg = (err.message || "").toLowerCase();
  const code = (err.code || "").toUpperCase();

  if (
    err.status === 401 ||
    code === "PGRST301" ||
    code === "PGRST302" ||
    msg.includes("jwt") ||
    msg.includes("auth") ||
    msg.includes("not authenticated")
  ) {
    return {
      reason: "auth",
      message: "Your session expired. Please sign in again to continue.",
    };
  }

  if (err.status === 403 || code === "42501" || msg.includes("row-level security") || msg.includes("permission")) {
    return {
      reason: "auth",
      message: "You do not have permission to access this website.",
    };
  }

  if (
    code === "23514" ||
    code === "22P02" ||
    msg.includes("violates check constraint") ||
    msg.includes("invalid input")
  ) {
    return {
      reason: "invalid",
      message: "The website document failed validation and could not be saved.",
    };
  }

  if (msg.includes("failed to fetch") || msg.includes("network") || msg.includes("timeout")) {
    return {
      reason: "network",
      message: "Network error while contacting Fastwebs cloud storage. Check your connection and retry.",
    };
  }

  return {
    reason: "unavailable",
    message: err.message?.trim() || "Unable to complete cloud save right now.",
  };
}

async function verifyActiveOwner(
  adapter: CloudWebsiteAdapter,
  expectedUserId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!expectedUserId) {
    return { ok: false, message: "Sign in to access your websites." };
  }
  const activeUserId = await adapter.getSessionUserId();
  if (!activeUserId) {
    return { ok: false, message: "Your session expired. Sign in again to continue." };
  }
  if (activeUserId !== expectedUserId) {
    return { ok: false, message: "Account changed while loading. Refreshing workspace." };
  }
  return { ok: true };
}

function hydrateRow(row: CloudWebsiteRow): { ok: true; site: HydratedCloudWebsite } | { ok: false; reason: string; raw: string } {
  const parsed = parseWebsiteDocumentV3(row.document);
  if (!parsed.ok) {
    let raw = "";
    try {
      raw = JSON.stringify(row.document, null, 2);
    } catch {
      raw = String(row.document ?? "");
    }
    return { ok: false, reason: parsed.reason, raw };
  }

  if (parsed.doc.websiteId !== row.id) {
    return {
      ok: false,
      reason: "Saved cloud document websiteId does not match record id.",
      raw: JSON.stringify(row.document, null, 2),
    };
  }

  return {
    ok: true,
    site: {
      id: row.id,
      doc: parsed.doc,
      revision: normalizeRevision(row.revision),
      creationFingerprint: row.creation_fingerprint,
      origin: normalizeOrigin(row.origin),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
  };
}

/**
 * Preserves Fastwebs' dashboard visibility rule:
 * - "copy" and "import" origins are always visible.
 * - "template" origin stays hidden until document content differs from its recorded creation_fingerprint
 *   (or blueprint baseline if creation_fingerprint is null).
 */
export function hasBeenWorkedOnCloud(site: HydratedCloudWebsite): boolean {
  if (site.origin === "copy" || site.origin === "import") return true;
  if (site.creationFingerprint !== null) {
    return site.creationFingerprint !== creationFingerprint(site.doc);
  }
  const entry = getV3BlueprintEntry(site.doc.provenance.blueprintId);
  if (!entry || !entry.valid) return true;
  const startingRaw = applyBrandValuesToV3Document(
    materializeBlueprint(entry.blueprint, {
      websiteId: site.doc.websiteId,
      createdAt: site.doc.provenance.createdAt,
    }),
    { name: site.doc.brand.name },
  );
  const parsed = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(startingRaw)));
  const starting = parsed.ok ? parsed.doc : startingRaw;
  return creationFingerprint(starting) !== creationFingerprint(site.doc);
}

/**
 * Ensure blueprints exist in the local registry only for legacy template-origin cloud websites
 * that lack a stored creation_fingerprint. Modern rows with creation_fingerprint trigger zero imports.
 */
export async function ensureCloudBaselineBlueprints(
  sites: readonly HydratedCloudWebsite[],
): Promise<void> {
  const missing = new Set<string>();
  for (const site of sites) {
    if (site.origin !== "template" || site.creationFingerprint !== null) continue;
    const blueprintId = site.doc.provenance.blueprintId;
    if (blueprintId && !getV3BlueprintEntry(blueprintId)) {
      missing.add(blueprintId);
    }
  }
  if (missing.size === 0) return;
  await Promise.all([...missing].map((id) => loadTemplateBlueprint(id).catch(() => null)));
}

export async function listCloudWebsites(
  adapter: CloudWebsiteAdapter,
  ownerId: string,
): Promise<CloudListOutcome> {
  const authCheck = await verifyActiveOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }

  const res = await adapter.listRows(ownerId);
  if (!res.ok) {
    const classified = classifyCloudError(res.error);
    return {
      ok: false,
      reason: classified.reason === "auth" ? "auth" : classified.reason === "network" ? "network" : "unavailable",
      message: classified.message,
    };
  }

  const sites: HydratedCloudWebsite[] = [];
  let skippedInvalid = 0;

  for (const row of res.data) {
    if (row.owner_id !== ownerId) continue;
    const hydrated = hydrateRow(row);
    if (!hydrated.ok) {
      skippedInvalid++;
      continue;
    }
    sites.push(hydrated.site);
  }

  sites.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return { ok: true, sites, skippedInvalid };
}

export async function loadCloudWebsite(
  adapter: CloudWebsiteAdapter,
  ownerId: string,
  websiteId: string,
): Promise<CloudLoadOutcome> {
  if (!isValidWebsiteId(websiteId)) {
    return { kind: "missing" };
  }

  const authCheck = await verifyActiveOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { kind: "auth", message: authCheck.message };
  }

  const res = await adapter.getRow(ownerId, websiteId);
  if (!res.ok) {
    const classified = classifyCloudError(res.error);
    if (classified.reason === "auth") {
      return { kind: "auth", message: classified.message };
    }
    return { kind: "error", message: classified.message };
  }

  if (!res.data || res.data.owner_id !== ownerId) {
    return { kind: "missing" };
  }

  const hydrated = hydrateRow(res.data);
  if (!hydrated.ok) {
    return { kind: "invalid", reason: hydrated.reason, raw: hydrated.raw };
  }

  return { kind: "ok", site: hydrated.site };
}

export async function createCloudWebsite(
  adapter: CloudWebsiteAdapter,
  ownerId: string,
  templateId: string,
  now: Date = new Date(),
  options: { brandName?: string } & BrandDetails = {},
): Promise<CloudCreateOutcome> {
  const authCheck = await verifyActiveOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }

  let v3Entry = getV3BlueprintEntry(templateId);
  if (!v3Entry) {
    try {
      v3Entry = (await loadTemplateBlueprint(templateId)) ?? undefined;
    } catch (err) {
      return {
        ok: false,
        reason: "network",
        message:
          err instanceof Error && err.message.trim()
            ? `Unable to load template "${templateId}". ${err.message}`
            : `Unable to load template "${templateId}". Check your connection and retry.`,
      };
    }
    const ownerStillValid = await verifyActiveOwner(adapter, ownerId);
    if (!ownerStillValid.ok) {
      return { ok: false, reason: "auth", message: ownerStillValid.message };
    }
  }

  if (!v3Entry || !v3Entry.valid || !v3Entry.available) {
    return {
      ok: false,
      reason: "unavailable",
      message: `Template "${templateId}" is not available.`,
    };
  }

  const websiteId = createWebsiteId();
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
  const withBrand = applyBrandValuesToV3Document(base, brandValues);
  const parsed = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(withBrand)));
  if (!parsed.ok) {
    return { ok: false, reason: "invalid", message: parsed.reason };
  }

  const doc = parsed.doc;
  const fingerprint = creationFingerprint(doc);

  const inserted = await adapter.insertRow({
    id: websiteId,
    owner_id: ownerId,
    document: doc,
    creation_fingerprint: fingerprint,
    origin: "template",
  });

  if (!inserted.ok) {
    const classified = classifyCloudError(inserted.error);
    return { ok: false, reason: classified.reason, message: classified.message };
  }

  const hydrated = hydrateRow(inserted.data);
  if (!hydrated.ok) {
    return { ok: false, reason: "invalid", message: hydrated.reason };
  }

  return { ok: true, websiteId: hydrated.site.id, site: hydrated.site };
}

export async function saveCloudWebsite(
  adapter: CloudWebsiteAdapter,
  ownerId: string,
  websiteId: string,
  doc: WebsiteDocumentV3,
  expectedRevision: number,
): Promise<AsyncSaveOutcome> {
  if (!isValidWebsiteId(websiteId) || doc.websiteId !== websiteId) {
    return {
      ok: false,
      reason: "invalid",
      message: "This change belongs to a different website and was not saved.",
    };
  }

  const authCheck = await verifyActiveOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }

  const parsed = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(doc)));
  if (!parsed.ok) {
    return { ok: false, reason: "invalid", message: parsed.reason };
  }

  const updated = await adapter.updateRowWithRevision({
    ownerId,
    websiteId,
    expectedRevision,
    document: parsed.doc,
  });

  if (!updated.ok) {
    const classified = classifyCloudError(updated.error);
    return { ok: false, reason: classified.reason, message: classified.message };
  }

  if (updated.data) {
    return {
      ok: true,
      revision: normalizeRevision(updated.data.revision),
      updatedAt: updated.data.updated_at,
    };
  }

  // Zero rows updated: distinguish revision conflict vs missing/deleted record.
  const latestMeta = await adapter.getRowRevision(ownerId, websiteId);
  if (!latestMeta.ok) {
    const classified = classifyCloudError(latestMeta.error);
    return { ok: false, reason: classified.reason, message: classified.message };
  }

  if (!latestMeta.data) {
    return {
      ok: false,
      reason: "not-found",
      message: "This website no longer exists in your account.",
    };
  }

  const serverRevision = normalizeRevision(latestMeta.data.revision);
  return {
    ok: false,
    reason: "conflict",
    serverRevision,
    message:
      "A newer version of this website was saved elsewhere. Reload to view the latest version before saving.",
  };
}

export async function renameCloudWebsite(
  adapter: CloudWebsiteAdapter,
  ownerId: string,
  websiteId: string,
  rawName: string,
  expectedRevision?: number,
): Promise<CloudRenameOutcome> {
  if (!isValidWebsiteId(websiteId)) {
    return { ok: false, reason: "not-found", message: "This website could not be found." };
  }

  const nextName = rawName.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim();
  if (!nextName) {
    return { ok: false, reason: "invalid", message: "Enter a name for this website." };
  }
  if (nextName.length > MAX_TEXT_LENGTH_V3) {
    return {
      ok: false,
      reason: "invalid",
      message: `Keep the name within ${MAX_TEXT_LENGTH_V3.toLocaleString()} characters.`,
    };
  }

  const loaded = await loadCloudWebsite(adapter, ownerId, websiteId);
  if (loaded.kind === "auth") {
    return { ok: false, reason: "auth", message: loaded.message };
  }
  if (loaded.kind === "error") {
    return { ok: false, reason: "network", message: loaded.message };
  }
  if (loaded.kind === "missing") {
    return { ok: false, reason: "not-found", message: "This website could not be found." };
  }
  if (loaded.kind === "invalid") {
    return { ok: false, reason: "invalid", message: "This website could not be opened, so it was not renamed." };
  }

  const targetRevision = expectedRevision ?? loaded.site.revision;
  if (targetRevision !== loaded.site.revision) {
    return {
      ok: false,
      reason: "conflict",
      serverRevision: loaded.site.revision,
      message: "This website was updated elsewhere. Refresh your dashboard and try renaming again.",
    };
  }

  if (nextName === loaded.site.doc.brand.name) {
    return { ok: true, websiteId, name: nextName, site: loaded.site };
  }

  const updatedDoc = updateBrand(loaded.site.doc, { name: nextName });
  if (updatedDoc === loaded.site.doc) {
    return { ok: false, reason: "invalid", message: "That name could not be saved." };
  }

  const saved = await saveCloudWebsite(adapter, ownerId, websiteId, updatedDoc, targetRevision);
  if (!saved.ok) {
    return {
      ok: false,
      reason: saved.reason,
      message: saved.message,
      serverRevision: saved.serverRevision,
    };
  }

  return {
    ok: true,
    websiteId,
    name: nextName,
    site: {
      ...loaded.site,
      doc: updatedDoc,
      revision: saved.revision,
      updatedAt: saved.updatedAt,
    },
  };
}

export async function duplicateCloudWebsite(
  adapter: CloudWebsiteAdapter,
  ownerId: string,
  sourceId: string,
  existingNames?: readonly string[],
): Promise<CloudCreateOutcome> {
  if (!isValidWebsiteId(sourceId)) {
    return { ok: false, reason: "not-found", message: "This website could not be found." };
  }

  const source = await loadCloudWebsite(adapter, ownerId, sourceId);
  if (source.kind === "auth") {
    return { ok: false, reason: "auth", message: source.message };
  }
  if (source.kind === "error") {
    return { ok: false, reason: "network", message: source.message };
  }
  if (source.kind !== "ok") {
    return { ok: false, reason: "not-found", message: "This website could not be opened, so it was not copied." };
  }

  let taken: readonly string[] = existingNames ?? [];
  if (!existingNames) {
    const listed = await listCloudWebsites(adapter, ownerId);
    if (listed.ok) {
      taken = listed.sites.map((s) => s.doc.brand.name);
    }
  }

  const websiteId = createWebsiteId();
  const nextName = copyName(source.site.doc.brand.name, taken);
  const copyRaw: WebsiteDocumentV3 = {
    ...JSON.parse(JSON.stringify(source.site.doc)),
    websiteId,
    brand: { ...source.site.doc.brand, name: nextName },
  };
  const parsed = parseWebsiteDocumentV3(copyRaw);
  if (!parsed.ok) {
    return { ok: false, reason: "invalid", message: parsed.reason };
  }

  const inserted = await adapter.insertRow({
    id: websiteId,
    owner_id: ownerId,
    document: parsed.doc,
    creation_fingerprint: null,
    origin: "copy",
  });

  if (!inserted.ok) {
    const classified = classifyCloudError(inserted.error);
    return { ok: false, reason: classified.reason, message: classified.message };
  }

  const hydrated = hydrateRow(inserted.data);
  if (!hydrated.ok) {
    return { ok: false, reason: "invalid", message: hydrated.reason };
  }

  return { ok: true, websiteId: hydrated.site.id, site: hydrated.site };
}

export async function deleteCloudWebsite(
  adapter: CloudWebsiteAdapter,
  ownerId: string,
  websiteId: string,
): Promise<CloudDeleteOutcome> {
  if (!isValidWebsiteId(websiteId)) {
    return { ok: false, reason: "not-found", message: "This website could not be found." };
  }

  const authCheck = await verifyActiveOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }

  const deleted = await adapter.deleteRow(ownerId, websiteId);
  if (!deleted.ok) {
    const classified = classifyCloudError(deleted.error);
    return { ok: false, reason: classified.reason, message: classified.message };
  }

  return { ok: true, websiteId };
}

/**
 * Compatibility entry helper for /editor?template=...:
 * Returns an existing cloud website for that template belonging to the user if one exists,
 * otherwise creates a new cloud website for that template. Never imports legacy localStorage drafts.
 */
export async function resolveCloudCompatEntry(
  adapter: CloudWebsiteAdapter,
  ownerId: string,
  templateId: string,
  now: Date = new Date(),
): Promise<CloudCreateOutcome> {
  const listed = await listCloudWebsites(adapter, ownerId);
  if (!listed.ok) {
    return { ok: false, reason: listed.reason, message: listed.message };
  }

  const matching = listed.sites.find((s) => s.doc.provenance.blueprintId === templateId);
  if (matching) {
    return { ok: true, websiteId: matching.id, site: matching };
  }

  return createCloudWebsite(adapter, ownerId, templateId, now);
}
