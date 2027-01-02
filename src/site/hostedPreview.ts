import { withoutPrivateEnquiryRouting } from "./forms/delivery";
// Hosted client preview URL architecture, slug validation, route parsing,
// and cloud persistence operations against `public.website_previews`.
//
// URL convention:
// - Current development / path routing:
//     https://fastwebs.vercel.app/{slug}/preview?k={token}
//     (subpages: /{slug}/preview?k={token}&page={pageSlug})
// - Future custom domain / subdomain routing:
//     https://{slug}.fastwebs.in/preview?k={token}
//     (subpages: /preview?k={token}&page={pageSlug})
//
// Pure TypeScript with injected database adapter so URL logic, validation,
// snapshot immutability, and account checks can be unit-tested deterministically.

import { normalizeBrandName } from "./personalize";
import { isValidWebsiteId } from "./websiteId";
import { parseWebsiteDocumentV3, type WebsiteDocumentV3 } from "./v3";
import { collectCloudMediaUris, parseCloudMediaRef } from "./v3/mediaRef";
import type {
  CloudQueryError,
  CloudResult,
} from "./editor/cloudWebsites";
import type { AsyncSaveFailure } from "./editor/asyncAutosaveController";

export const HOSTED_PREVIEW_SEGMENT = "preview" as const;
export const HOSTED_PREVIEW_TOKEN_PARAM = "k" as const;
export const HOSTED_PREVIEW_PAGE_PARAM = "page" as const;

export const MIN_PREVIEW_SLUG_LENGTH = 2;
export const MAX_PREVIEW_SLUG_LENGTH = 63;

export const MIN_PREVIEW_TOKEN_LENGTH = 16;
export const MAX_PREVIEW_TOKEN_LENGTH = 256;

const PREVIEW_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PREVIEW_TOKEN_PATTERN = /^[A-Za-z0-9._~-]+$/;

/** Reserved platform route segments and domain/infrastructure labels. */
export const RESERVED_PREVIEW_SLUGS: ReadonlySet<string> = new Set([
  "dashboard",
  "editor",
  "websites",
  "website",
  "templates",
  "template",
  "preview",
  "previews",
  "draft",
  "drafts",
  "features",
  "privacy",
  "terms",
  "signin",
  "signup",
  "login",
  "logout",
  "register",
  "forgot-password",
  "auth",
  "callback",
  "site-frame",
  "v3-frame",
  "publish",
  "pricing",
  "about",
  "contact",
  "blog",
  "docs",
  "help",
  "support",
  "status",
  "legal",
  "account",
  "accounts",
  "settings",
  "billing",
  "www",
  "app",
  "api",
  "cdn",
  "static",
  "assets",
  "public",
  "media",
  "storage",
  "supabase",
  "vercel",
  "fastwebs",
  "admin",
  "administrator",
  "root",
  "system",
  "mail",
  "email",
  "smtp",
  "imap",
  "pop",
  "ftp",
  "ns1",
  "ns2",
  "localhost",
  "internal",
  "dev",
  "staging",
  "prod",
  "production",
  "test",
  "testing",
  "demo",
  "null",
  "undefined",
]);

export type HostedPreviewRoutingMode = "path" | "subdomain";

export interface HostedPreviewUrlConfig {
  mode: HostedPreviewRoutingMode;
  /** Origin used in "path" mode, e.g. "https://fastwebs.vercel.app" or window.location.origin. */
  origin?: string;
  /** Root domain used in "subdomain" mode, e.g. "fastwebs.in". */
  baseDomain?: string;
  /** Protocol used in "subdomain" mode (defaults to "https:"). */
  protocol?: "https:" | "http:";
}

/**
 * Centralized preview URL configuration.
 * Currently uses path-based URLs (`/{slug}/preview?k={token}`); switching to custom
 * subdomains (`{slug}.fastwebs.in/preview?k={token}`) requires updating only this config.
 */
export function getHostedPreviewUrlConfig(origin?: string): HostedPreviewUrlConfig {
  return {
    mode: "path",
    origin,
  };
}

export type PreviewSlugValidation =
  | { ok: true; slug: string }
  | { ok: false; reason: string };

/**
 * Derive a readable, DNS-safe preview slug from the website's business name (never its template ID).
 */
export function derivePreviewSlug(businessName?: string): string {
  const normalized = normalizeBrandName(businessName)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_PREVIEW_SLUG_LENGTH)
    .replace(/-+$/, "");

  if (!normalized || normalized.length < MIN_PREVIEW_SLUG_LENGTH) {
    return "client-site";
  }

  if (normalized.startsWith("xn--")) {
    return "client-site";
  }

  if (RESERVED_PREVIEW_SLUGS.has(normalized)) {
    const suffix = "-site";
    const prefix = normalized
      .slice(0, MAX_PREVIEW_SLUG_LENGTH - suffix.length)
      .replace(/-+$/, "");
    const candidate = `${prefix}${suffix}`;
    return validatePreviewSlug(candidate).ok ? candidate : "client-site";
  }

  return normalized;
}

/**
 * Validate a freelancer-supplied or URL-parsed preview slug for format, length, and reserved names.
 */
export function validatePreviewSlug(rawSlug: unknown): PreviewSlugValidation {
  if (typeof rawSlug !== "string") {
    return { ok: false, reason: "Enter a preview slug." };
  }
  const slug = rawSlug.trim().toLowerCase();
  if (!slug) {
    return { ok: false, reason: "Enter a preview slug." };
  }
  if (slug.length < MIN_PREVIEW_SLUG_LENGTH) {
    return {
      ok: false,
      reason: `Preview slug must be at least ${MIN_PREVIEW_SLUG_LENGTH} characters.`,
    };
  }
  if (slug.length > MAX_PREVIEW_SLUG_LENGTH) {
    return {
      ok: false,
      reason: `Preview slug must be ${MAX_PREVIEW_SLUG_LENGTH} characters or fewer.`,
    };
  }
  if (slug.startsWith("-") || slug.endsWith("-")) {
    return { ok: false, reason: "Preview slug cannot start or end with a hyphen." };
  }
  if (slug.includes("--")) {
    return { ok: false, reason: "Preview slug cannot contain consecutive hyphens." };
  }
  if (!PREVIEW_SLUG_PATTERN.test(slug)) {
    return {
      ok: false,
      reason: "Use only lowercase letters, numbers, and hyphens.",
    };
  }
  if (slug.startsWith("xn--")) {
    return { ok: false, reason: "That preview slug prefix is reserved." };
  }
  if (RESERVED_PREVIEW_SLUGS.has(slug)) {
    return {
      ok: false,
      reason: "This name is reserved by Fastwebs. Choose a different preview slug.",
    };
  }
  return { ok: true, slug };
}

/** Validate a preview token format without logging or altering its contents. */
export function validatePreviewToken(rawToken: unknown): string | null {
  if (typeof rawToken !== "string") return null;
  const trimmed = rawToken.trim();
  if (
    trimmed.length < MIN_PREVIEW_TOKEN_LENGTH ||
    trimmed.length > MAX_PREVIEW_TOKEN_LENGTH
  ) {
    return null;
  }
  if (!PREVIEW_TOKEN_PATTERN.test(trimmed)) return null;
  return trimmed;
}

export interface HostedPreviewLinkParams {
  slug: string;
  token: string;
  page?: string;
  sectionId?: string;
}

/**
 * Format the path + query + optional hash for a hosted client preview.
 * Never embeds document data or Base64 media in the URL.
 */
export function formatHostedPreviewPath(
  params: HostedPreviewLinkParams & { mode?: HostedPreviewRoutingMode },
): string {
  const slugCheck = validatePreviewSlug(params.slug);
  if (!slugCheck.ok) {
    throw new Error(slugCheck.reason);
  }
  const token = validatePreviewToken(params.token);
  if (!token) {
    throw new Error("Invalid preview token.");
  }

  const search = new URLSearchParams();
  search.set(HOSTED_PREVIEW_TOKEN_PARAM, token);
  const page = typeof params.page === "string" ? params.page.trim().replace(/^\/+/, "") : "";
  if (page) {
    search.set(HOSTED_PREVIEW_PAGE_PARAM, page);
  }
  const section = typeof params.sectionId === "string" ? params.sectionId.trim() : "";
  const hash = section ? `#${encodeURIComponent(section)}` : "";

  const mode = params.mode ?? "path";
  if (mode === "subdomain") {
    return `/${HOSTED_PREVIEW_SEGMENT}?${search.toString()}${hash}`;
  }
  return `/${slugCheck.slug}/${HOSTED_PREVIEW_SEGMENT}?${search.toString()}${hash}`;
}

/**
 * Format a full shareable hosted preview URL according to the active routing configuration.
 * - "path" mode -> `{origin}/{slug}/preview?k={token}`
 * - "subdomain" mode -> `{protocol}//{slug}.{baseDomain}/preview?k={token}`
 */
export function formatHostedPreviewUrl(
  params: HostedPreviewLinkParams,
  config: HostedPreviewUrlConfig = getHostedPreviewUrlConfig(),
): string {
  if (config.mode === "subdomain") {
    const baseDomain = (config.baseDomain ?? "").trim().replace(/^\.+|\.+$/g, "").toLowerCase();
    if (!baseDomain) {
      throw new Error("Base domain is required for subdomain preview URLs.");
    }
    const slugCheck = validatePreviewSlug(params.slug);
    if (!slugCheck.ok) {
      throw new Error(slugCheck.reason);
    }
    const protocol = config.protocol ?? "https:";
    const path = formatHostedPreviewPath({ ...params, slug: slugCheck.slug, mode: "subdomain" });
    return `${protocol}//${slugCheck.slug}.${baseDomain}${path}`;
  }

  const origin = (config.origin ?? "").trim().replace(/\/+$/, "");
  const path = formatHostedPreviewPath({ ...params, mode: "path" });
  return origin ? `${origin}${path}` : path;
}

export type ParsedHostedPreviewRoute =
  | {
      ok: true;
      slug: string;
      token: string;
      page?: string;
      mode: HostedPreviewRoutingMode;
    }
  | {
      ok: false;
      reason: "invalid-route" | "invalid-slug" | "missing-token" | "invalid-token";
      message: string;
    };

/**
 * Parse a hosted client preview URL (supporting both path-based and subdomain-based routes).
 */
export function parseHostedPreviewLocation(
  location: { hostname?: string; pathname: string; search: string },
  options: { baseDomain?: string } = {},
): ParsedHostedPreviewRoute {
  const pathname = (location.pathname || "").trim();
  const baseDomain = (options.baseDomain ?? "").trim().replace(/^\.+|\.+$/g, "").toLowerCase();
  const hostname = (location.hostname ?? "").trim().toLowerCase();

  let rawSlug: string | null = null;
  let mode: HostedPreviewRoutingMode = "path";

  if (baseDomain && hostname.endsWith(`.${baseDomain}`)) {
    const subdomainPart = hostname.slice(0, -(baseDomain.length + 1));
    if (!subdomainPart || subdomainPart.includes(".")) {
      return {
        ok: false,
        reason: "invalid-route",
        message: "This preview link isn't valid.",
      };
    }
    if (pathname !== `/${HOSTED_PREVIEW_SEGMENT}` && pathname !== `/${HOSTED_PREVIEW_SEGMENT}/`) {
      return {
        ok: false,
        reason: "invalid-route",
        message: "This preview link isn't valid.",
      };
    }
    rawSlug = subdomainPart;
    mode = "subdomain";
  } else {
    const match = /^\/([^/]+)\/preview\/?$/.exec(pathname);
    if (!match) {
      return {
        ok: false,
        reason: "invalid-route",
        message: "This preview link isn't valid.",
      };
    }
    try {
      rawSlug = decodeURIComponent(match[1]);
    } catch {
      return {
        ok: false,
        reason: "invalid-slug",
        message: "This preview link isn't valid.",
      };
    }
    mode = "path";
  }

  const slugCheck = validatePreviewSlug(rawSlug);
  if (!slugCheck.ok) {
    return {
      ok: false,
      reason: "invalid-slug",
      message: "This preview isn't available.",
    };
  }

  const params = new URLSearchParams(location.search || "");
  const rawToken = params.get(HOSTED_PREVIEW_TOKEN_PARAM);
  if (rawToken === null || !rawToken.trim()) {
    return {
      ok: false,
      reason: "missing-token",
      message: "This preview link is incomplete. Ask for a fresh link.",
    };
  }

  const token = validatePreviewToken(rawToken);
  if (!token) {
    return {
      ok: false,
      reason: "invalid-token",
      message: "This preview link isn't valid or has expired.",
    };
  }

  const rawPage = params.get(HOSTED_PREVIEW_PAGE_PARAM)?.trim().replace(/^\/+/, "");
  return {
    ok: true,
    slug: slugCheck.slug,
    token,
    ...(rawPage ? { page: rawPage } : {}),
    mode,
  };
}

/** Resolve a requested page slug or page ID against a frozen V3 document. */
export function resolveHostedPreviewPageId(
  doc: WebsiteDocumentV3,
  pageParam: string | undefined,
): string {
  if (!pageParam) return doc.homePageId;
  const normalized = pageParam.trim().replace(/^\/+/, "").toLowerCase();
  if (!normalized) return doc.homePageId;
  const match = doc.pages.find(
    (p) =>
      p.id.toLowerCase() === normalized ||
      p.slug.replace(/^\/+/, "").toLowerCase() === normalized,
  );
  return match?.id ?? doc.homePageId;
}

/** Compute the URL `page` query value for navigating to `targetPageId` (undefined for home page). */
export function hostedPreviewPageParam(
  doc: WebsiteDocumentV3,
  targetPageId: string,
): string | undefined {
  if (!targetPageId || targetPageId === doc.homePageId) return undefined;
  const target = doc.pages.find((p) => p.id === targetPageId);
  if (!target) return undefined;
  const slugPart = target.slug.replace(/^\/+/, "").trim();
  return slugPart || target.id;
}

export interface WebsitePreviewRow {
  id: string;
  website_id: string;
  owner_id: string;
  slug: string;
  token: string;
  created_at: string;
  revoked_at: string | null;
}

export interface WebsitePreviewSummary {
  id: string;
  websiteId: string;
  slug: string;
  token: string;
  createdAt: string;
  revokedAt: string | null;
  active: boolean;
}

export interface HostedPreviewAdapter {
  getSessionUserId(): Promise<string | null>;
  listPreviews(ownerId: string, websiteId: string): Promise<CloudResult<WebsitePreviewRow[]>>;
  getPreviewDocument?(ownerId: string, previewId: string): Promise<CloudResult<unknown>>;
  createPreview(input: {
    website_id: string;
    owner_id: string;
    slug: string;
    document: WebsiteDocumentV3;
  }): Promise<CloudResult<WebsitePreviewRow>>;
  /** Replace the document behind an existing active link without changing its slug or token. */
  updatePreview(input: {
    preview_id: string;
    website_id: string;
    owner_id: string;
    document: WebsiteDocumentV3;
  }): Promise<CloudResult<WebsitePreviewRow>>;
  revokePreview(
    ownerId: string,
    previewId: string,
    revokedAtIso: string,
  ): Promise<CloudResult<WebsitePreviewRow | null>>;
}

export type HostedPreviewListOutcome =
  | { ok: true; previews: WebsitePreviewSummary[] }
  | { ok: false; reason: AsyncSaveFailure; message: string };

export type HostedPreviewCreateOutcome =
  | { ok: true; preview: WebsitePreviewSummary }
  | { ok: false; reason: AsyncSaveFailure; message: string };

export type HostedPreviewRevokeOutcome =
  | { ok: true; preview: WebsitePreviewSummary }
  | { ok: false; reason: AsyncSaveFailure; message: string };

export type HostedPreviewUpdateOutcome =
  | { ok: true; preview: WebsitePreviewSummary }
  | { ok: false; reason: AsyncSaveFailure; message: string };

function toPreviewSummary(row: WebsitePreviewRow): WebsitePreviewSummary {
  return {
    id: row.id,
    websiteId: row.website_id,
    slug: row.slug,
    token: row.token,
    createdAt: row.created_at,
    revokedAt: row.revoked_at ?? null,
    active: row.revoked_at === null || row.revoked_at === undefined,
  };
}

export type HostedPreviewOperation =
  | "list"
  | "save"
  | "inspect"
  | "create"
  | "update"
  | "revoke";

function fallbackPreviewMessage(operation: HostedPreviewOperation): string {
  switch (operation) {
    case "list":
      return "Unable to load existing preview links right now. Retry in a moment.";
    case "save":
      return "Unable to save your latest changes before sharing. Retry in a moment.";
    case "inspect":
      return "Unable to check the current preview link right now. The existing link was left unchanged.";
    case "create":
      return "Unable to create a preview link right now. Retry in a moment.";
    case "update":
      return "Unable to update the existing preview link right now. The existing link was left unchanged.";
    case "revoke":
      return "Unable to revoke this preview link right now. Retry in a moment.";
  }
}

function classifyPreviewError(
  error: CloudQueryError,
  operation: HostedPreviewOperation,
): {
  reason: AsyncSaveFailure;
  message: string;
} {
  const msg = (error.message || "").toLowerCase();
  const code = (error.code || "").toUpperCase();

  if (
    error.status === 401 ||
    code === "PGRST301" ||
    code === "PGRST302" ||
    msg.includes("jwt") ||
    msg.includes("not authenticated") ||
    msg.includes("auth")
  ) {
    return {
      reason: "auth",
      message: "Your session expired. Please sign in again to continue.",
    };
  }

  if (
    error.status === 403 ||
    code === "42501" ||
    msg.includes("row-level security") ||
    msg.includes("permission")
  ) {
    const permissionMessages: Record<HostedPreviewOperation, string> = {
      list: "You do not have permission to view preview links for this website.",
      save: "You do not have permission to save changes to this website.",
      inspect: "You do not have permission to inspect this preview link.",
      create: "You do not have permission to create a preview link for this website.",
      update:
        "You do not have permission to update this preview link. The existing link was left unchanged.",
      revoke: "You do not have permission to revoke this preview link.",
    };
    return {
      reason: "auth",
      message: permissionMessages[operation],
    };
  }

  if (error.status === 404 || code === "PREVIEW_NOT_FOUND" || code === "PGRST116") {
    const notFoundMessages: Record<HostedPreviewOperation, string> = {
      list: "Existing preview links could not be found.",
      save: "This website could not be found to save changes.",
      inspect:
        "This preview link is no longer active or was revoked. Retry to create a new link.",
      create: "This website could not be found to create a preview link.",
      update:
        "This preview link is no longer active or was revoked. Retry to create a new link.",
      revoke: "This preview link was not found or was already revoked.",
    };
    return {
      reason: "not-found",
      message: notFoundMessages[operation],
    };
  }

  if (
    code === "23514" ||
    code === "22P02" ||
    msg.includes("violates check constraint") ||
    msg.includes("invalid input")
  ) {
    const validationMessages: Record<HostedPreviewOperation, string> = {
      list: "Unable to validate the preview request.",
      save: "The website document failed validation and could not be saved.",
      inspect: "The existing preview snapshot failed validation.",
      create: "The preview document failed validation and could not be created.",
      update:
        "The preview document failed validation and could not be updated. The existing link was left unchanged.",
      revoke: "Unable to validate the revoke request.",
    };
    return {
      reason: "invalid",
      message: validationMessages[operation],
    };
  }

  if (
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    msg.includes("networkerror") ||
    msg.includes("load failed") ||
    msg.includes("timeout")
  ) {
    return {
      reason: "network",
      message:
        operation === "update"
          ? "Network error while updating this preview link. The existing link was left unchanged; check your connection and retry."
          : "Network error while contacting Fastwebs. Check your connection and retry.",
    };
  }

  return {
    reason: "unavailable",
    message: fallbackPreviewMessage(operation),
  };
}

async function verifyActivePreviewOwner(
  adapter: HostedPreviewAdapter,
  expectedUserId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!expectedUserId) {
    return { ok: false, message: "Sign in to manage client preview links." };
  }
  const activeUserId = await adapter.getSessionUserId();
  if (!activeUserId) {
    return { ok: false, message: "Your session expired. Sign in again to continue." };
  }
  if (activeUserId !== expectedUserId) {
    return { ok: false, message: "Account changed. Refresh and try again." };
  }
  return { ok: true };
}

/** List hosted previews for one website belonging to the authenticated owner, newest first. */
export async function listHostedPreviews(
  adapter: HostedPreviewAdapter,
  ownerId: string,
  websiteId: string,
): Promise<HostedPreviewListOutcome> {
  if (!isValidWebsiteId(websiteId)) {
    return { ok: false, reason: "invalid", message: "Invalid website identifier." };
  }
  const authCheck = await verifyActivePreviewOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }

  const res = await adapter.listPreviews(ownerId, websiteId);
  if (!res.ok) {
    const classified = classifyPreviewError(res.error, "list");
    return { ok: false, reason: classified.reason, message: classified.message };
  }

  const previews = res.data
    .filter((row) => row.owner_id === ownerId && row.website_id === websiteId)
    .map(toPreviewSummary)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));

  return { ok: true, previews };
}

/**
 * Validate and store an immutable V3 snapshot in `public.website_previews`.
 * Preserves stable `storage://website-media/...` references untouched and verifies
 * all referenced cloud media belongs to `ownerId`.
 */
export async function createHostedPreview(
  adapter: HostedPreviewAdapter,
  ownerId: string,
  input: {
    websiteId: string;
    slug: string;
    doc: WebsiteDocumentV3;
  },
): Promise<HostedPreviewCreateOutcome> {
  if (!isValidWebsiteId(input.websiteId)) {
    return { ok: false, reason: "invalid", message: "Invalid website identifier." };
  }

  const slugCheck = validatePreviewSlug(input.slug);
  if (!slugCheck.ok) {
    return { ok: false, reason: "invalid", message: slugCheck.reason };
  }

  const authCheck = await verifyActivePreviewOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }

  let clonedRaw: unknown;
  try {
    clonedRaw = JSON.parse(JSON.stringify(input.doc));
  } catch {
    return { ok: false, reason: "invalid", message: "This website could not be serialized for preview." };
  }

  const parsed = parseWebsiteDocumentV3(clonedRaw);
  if (!parsed.ok) {
    return { ok: false, reason: "invalid", message: parsed.reason };
  }
  if (parsed.doc.websiteId !== input.websiteId) {
    return {
      ok: false,
      reason: "invalid",
      message: "Website document identifier mismatch. Reload and retry.",
    };
  }

  // Ensure every cloud media URI belongs strictly to the snapshot owner and stays as a stable reference.
  const cloudUris = collectCloudMediaUris(parsed.doc);
  for (const uri of cloudUris) {
    const ref = parseCloudMediaRef(uri);
    if (!ref || ref.ownerId !== ownerId) {
      return {
        ok: false,
        reason: "auth",
        message: "One or more uploaded images belong to a different account and cannot be shared.",
      };
    }
  }

  const inserted = await adapter.createPreview({
    website_id: input.websiteId,
    owner_id: ownerId,
    slug: slugCheck.slug,
    document: withoutPrivateEnquiryRouting(parsed.doc),
  });

  if (!inserted.ok) {
    const classified = classifyPreviewError(inserted.error, "create");
    return { ok: false, reason: classified.reason, message: classified.message };
  }

  if (inserted.data.owner_id !== ownerId || inserted.data.website_id !== input.websiteId) {
    return {
      ok: false,
      reason: "unavailable",
      message: "Preview could not be verified after creation.",
    };
  }

  if (!validatePreviewToken(inserted.data.token)) {
    return {
      ok: false,
      reason: "unavailable",
      message: "Preview token returned by server was invalid.",
    };
  }

  return { ok: true, preview: toPreviewSummary(inserted.data) };
}


/**
 * Update the document behind an existing active hosted preview.
 * The row's slug and token are intentionally preserved so the client's URL stays identical.
 * The stored document is replaced atomically; no second snapshot row or duplicate media is created.
 */
export async function updateHostedPreview(
  adapter: HostedPreviewAdapter,
  ownerId: string,
  previewId: string,
  doc: WebsiteDocumentV3,
): Promise<HostedPreviewUpdateOutcome> {
  if (!isValidWebsiteId(doc.websiteId)) {
    return { ok: false, reason: "invalid", message: "Invalid website identifier." };
  }
  const cleanId = typeof previewId === "string" ? previewId.trim() : "";
  if (!cleanId) {
    return { ok: false, reason: "invalid", message: "Invalid preview identifier." };
  }

  const authCheck = await verifyActivePreviewOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }

  let clonedRaw: unknown;
  try {
    clonedRaw = JSON.parse(JSON.stringify(doc));
  } catch {
    return { ok: false, reason: "invalid", message: "This website could not be serialized for preview." };
  }

  const parsed = parseWebsiteDocumentV3(clonedRaw);
  if (!parsed.ok) {
    return { ok: false, reason: "invalid", message: parsed.reason };
  }
  if (parsed.doc.websiteId !== doc.websiteId) {
    return { ok: false, reason: "invalid", message: "Website document identifier mismatch. Reload and retry." };
  }

  for (const uri of collectCloudMediaUris(parsed.doc)) {
    const ref = parseCloudMediaRef(uri);
    if (!ref || ref.ownerId !== ownerId) {
      return {
        ok: false,
        reason: "auth",
        message: "One or more uploaded images belong to a different account and cannot be shared.",
      };
    }
  }

  const updated = await adapter.updatePreview({
    preview_id: cleanId,
    website_id: parsed.doc.websiteId,
    owner_id: ownerId,
    document: withoutPrivateEnquiryRouting(parsed.doc),
  });
  if (!updated.ok) {
    const classified = classifyPreviewError(updated.error, "update");
    return { ok: false, reason: classified.reason, message: classified.message };
  }
  if (
    updated.data.owner_id !== ownerId ||
    updated.data.website_id !== parsed.doc.websiteId ||
    updated.data.revoked_at !== null ||
    !validatePreviewToken(updated.data.token)
  ) {
    return { ok: false, reason: "unavailable", message: "The active preview could not be verified after updating." };
  }

  return { ok: true, preview: toPreviewSummary(updated.data) };
}

/** Revoke an active hosted preview so anonymous visitors can no longer retrieve it. */
export async function revokeHostedPreview(
  adapter: HostedPreviewAdapter,
  ownerId: string,
  previewId: string,
  now: Date = new Date(),
): Promise<HostedPreviewRevokeOutcome> {
  const cleanId = typeof previewId === "string" ? previewId.trim() : "";
  if (!cleanId) {
    return { ok: false, reason: "invalid", message: "Invalid preview identifier." };
  }

  const authCheck = await verifyActivePreviewOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }

  const updated = await adapter.revokePreview(ownerId, cleanId, now.toISOString());
  if (!updated.ok) {
    const classified = classifyPreviewError(updated.error, "revoke");
    return { ok: false, reason: classified.reason, message: classified.message };
  }
  if (!updated.data || updated.data.owner_id !== ownerId) {
    return { ok: false, reason: "not-found", message: "This preview link was not found." };
  }

  return { ok: true, preview: toPreviewSummary(updated.data) };
}

function deepJsonEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return false;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!deepJsonEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(objB, key)) return false;
    if (!deepJsonEqual(objA[key], objB[key])) return false;
  }
  return true;
}

/**
 * Compare a stored snapshot document against the current WebsiteDocumentV3
 * independently of Postgres jsonb object key ordering.
 */
export function areWebsiteDocumentsEqual(snapshotRaw: unknown, currentDoc: WebsiteDocumentV3): boolean {
  if (snapshotRaw === null || snapshotRaw === undefined) return false;
  try {
    const normalizedSnapshot = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(snapshotRaw)));
    const normalizedCurrent = parseWebsiteDocumentV3(JSON.parse(JSON.stringify(currentDoc)));
    if (!normalizedSnapshot.ok || !normalizedCurrent.ok) return false;
    return deepJsonEqual(withoutPrivateEnquiryRouting(normalizedSnapshot.doc), withoutPrivateEnquiryRouting(normalizedCurrent.doc));
  } catch {
    return false;
  }
}

export type HostedPreviewDocumentOutcome =
  | { ok: true; document: unknown }
  | { ok: false; reason: AsyncSaveFailure; message: string };

/** Fetch the frozen JSON document for a single hosted preview owned by `ownerId`. */
export async function getHostedPreviewDocument(
  adapter: HostedPreviewAdapter,
  ownerId: string,
  previewId: string,
): Promise<HostedPreviewDocumentOutcome> {
  if (!adapter.getPreviewDocument) {
    return { ok: true, document: null };
  }
  const cleanId = typeof previewId === "string" ? previewId.trim() : "";
  if (!cleanId) {
    return { ok: false, reason: "invalid", message: "Invalid preview identifier." };
  }
  const authCheck = await verifyActivePreviewOwner(adapter, ownerId);
  if (!authCheck.ok) {
    return { ok: false, reason: "auth", message: authCheck.message };
  }
  const res = await adapter.getPreviewDocument(ownerId, cleanId);
  if (!res.ok) {
    const classified = classifyPreviewError(res.error, "inspect");
    return { ok: false, reason: classified.reason, message: classified.message };
  }
  return { ok: true, document: res.data };
}
