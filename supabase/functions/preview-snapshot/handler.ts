// Pure request handler for the `preview-snapshot` Supabase Edge Function.
// Kept free of Deno globals and relative imports so both Supabase Edge Runtime
// and Node unit tests execute the exact same validation, authorization, and signing logic.

export const WEBSITE_MEDIA_BUCKET = "website-media" as const;
export const CLOUD_MEDIA_URI_PREFIX = `storage://${WEBSITE_MEDIA_BUCKET}/` as const;
export const SIGNED_URL_TTL_SECONDS = 900; // 15 minutes (short-lived for rendering only)
export const MAX_REQUEST_BODY_BYTES = 8 * 1024;

const MIN_SLUG_LENGTH = 2;
const MAX_SLUG_LENGTH = 63;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TOKEN_PATTERN = /^[A-Za-z0-9._~-]+$/;
const OWNER_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
// Must match ID_PATTERN in src/site/websiteId.ts used by src/site/v3/mediaRef.ts (e.g. `site_<hex>`).
const WEBSITE_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;
const FILE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}\.(jpg|jpeg|png|webp|gif)$/i;

const RESERVED_SLUGS = new Set([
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

export interface StoredWebsitePreviewRecord {
  website_id: string;
  owner_id: string;
  slug: string;
  document: unknown;
  created_at: string;
  revoked_at: string | null;
}

export type BackendLookupResult =
  | { ok: true; record: StoredWebsitePreviewRecord | null }
  | { ok: false };

export type BackendSignedUrlsResult =
  | { ok: true; urls: Array<{ path: string; signedUrl: string | null }> }
  | { ok: false };

export interface PreviewSnapshotBackend {
  findPreviewByTokenAndSlug(token: string, slug: string): Promise<BackendLookupResult>;
  createSignedUrls(objectPaths: string[], expiresInSeconds: number): Promise<BackendSignedUrlsResult>;
}

const SECURITY_AND_CACHE_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
  "Expires": "0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...SECURITY_AND_CACHE_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function validateSlug(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const slug = raw.trim().toLowerCase();
  if (slug.length < MIN_SLUG_LENGTH || slug.length > MAX_SLUG_LENGTH) return null;
  if (!SLUG_PATTERN.test(slug)) return null;
  if (slug.startsWith("xn--") || RESERVED_SLUGS.has(slug)) return null;
  return slug;
}

function validateToken(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const token = raw.trim();
  if (token.length < 16 || token.length > 256) return null;
  if (!TOKEN_PATTERN.test(token)) return null;
  return token;
}

function containsControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export interface ParsedMediaRef {
  ownerId: string;
  websiteId: string;
  fileName: string;
  objectPath: string;
  uri: string;
}

export function parseCloudMediaRefStrict(raw: unknown): ParsedMediaRef | null {
  if (typeof raw !== "string" || !raw || containsControlChars(raw)) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith(CLOUD_MEDIA_URI_PREFIX)) return null;
  if (trimmed.includes("?") || trimmed.includes("#") || trimmed.includes("\\")) return null;

  const rest = trimmed.slice(CLOUD_MEDIA_URI_PREFIX.length);
  const parts = rest.split("/");
  if (parts.length !== 3) return null;

  const [ownerId, websiteId, fileName] = parts;
  if (!OWNER_ID_PATTERN.test(ownerId)) return null;
  if (!WEBSITE_ID_PATTERN.test(websiteId)) return null;
  if (!FILE_NAME_PATTERN.test(fileName)) return null;

  const objectPath = `${ownerId}/${websiteId}/${fileName}`;
  return {
    ownerId,
    websiteId,
    fileName,
    objectPath,
    uri: `${CLOUD_MEDIA_URI_PREFIX}${objectPath}`,
  };
}

function isMediaAssetLike(value: unknown): value is { url: string; alt: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.url === "string" && typeof obj.alt === "string";
}

function collectAssetMedia(asset: { url: string; alt: string }, out: Set<string>): void {
  const collect = (url: unknown) => {
    const ref = parseCloudMediaRefStrict(url);
    if (ref) out.add(ref.uri);
  };
  collect(asset.url);
  const responsive = (asset as Record<string, unknown>).responsive;
  if (!responsive || typeof responsive !== "object" || Array.isArray(responsive)) return;
  for (const device of ["desktop", "tablet", "mobile"]) {
    const entry = (responsive as Record<string, unknown>)[device];
    if (entry && typeof entry === "object" && !Array.isArray(entry)) collect((entry as Record<string, unknown>).url);
  }
}

function collectFromSectionData(data: unknown, out: Set<string>): void {
  if (!data || typeof data !== "object" || Array.isArray(data)) return;
  for (const val of Object.values(data as Record<string, unknown>)) {
    if (isMediaAssetLike(val)) {
      collectAssetMedia(val, out);
    } else if (Array.isArray(val)) {
      for (const item of val) {
        if (!item || typeof item !== "object" || Array.isArray(item)) continue;
        for (const subVal of Object.values(item as Record<string, unknown>)) {
          if (isMediaAssetLike(subVal)) {
            collectAssetMedia(subVal, out);
          }
        }
      }
    }
  }
}

function isValidFrozenV3Envelope(doc: unknown, expectedWebsiteId: string): doc is Record<string, unknown> {
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return false;
  const d = doc as Record<string, unknown>;
  if (d.schemaVersion !== 3) return false;
  if (d.websiteId !== expectedWebsiteId) return false;
  if (!d.brand || typeof d.brand !== "object" || Array.isArray(d.brand)) return false;
  if (!d.chrome || typeof d.chrome !== "object" || Array.isArray(d.chrome)) return false;
  const chrome = d.chrome as Record<string, unknown>;
  if (!chrome.header || typeof chrome.header !== "object") return false;
  if (!chrome.footer || typeof chrome.footer !== "object") return false;
  if (!Array.isArray(d.pages) || d.pages.length === 0) return false;
  return true;
}

function collectAuthorizedDocumentMedia(
  doc: Record<string, unknown>,
  snapshotOwnerId: string,
): ParsedMediaRef[] {
  const rawUris = new Set<string>();
  const brand = doc.brand as Record<string, unknown> | undefined;
  if (isMediaAssetLike(brand?.logo)) {
    collectAssetMedia(brand.logo, rawUris);
  }
  const chrome = doc.chrome as Record<string, Record<string, unknown>>;
  collectFromSectionData(chrome.header?.data, rawUris);
  collectFromSectionData(chrome.footer?.data, rawUris);

  const pages = doc.pages as Array<Record<string, unknown>>;
  for (const page of pages) {
    if (!page || typeof page !== "object" || !Array.isArray(page.sections)) continue;
    for (const section of page.sections as Array<Record<string, unknown>>) {
      if (!section || typeof section !== "object") continue;
      collectFromSectionData(section.data, rawUris);
    }
  }

  const authorized: ParsedMediaRef[] = [];
  for (const uri of rawUris) {
    const ref = parseCloudMediaRefStrict(uri);
    if (!ref) continue;
    // Strict owner boundary: only sign objects inside the snapshot owner's folder in `website-media`.
    if (ref.ownerId !== snapshotOwnerId || !ref.objectPath.startsWith(`${snapshotOwnerId}/`)) {
      continue;
    }
    authorized.push(ref);
  }
  return authorized;
}

function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function handlePreviewSnapshotRequest(
  req: Request,
  backend: PreviewSnapshotBackend,
): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: SECURITY_AND_CACHE_HEADERS,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, {
      ok: false,
      code: "method_not_allowed",
      message: "Method not allowed.",
    });
  }

  let bodyText: string;
  try {
    bodyText = await req.text();
  } catch {
    return jsonResponse(400, {
      ok: false,
      code: "invalid_request",
      message: "Invalid preview request.",
    });
  }

  if (!bodyText || bodyText.length > MAX_REQUEST_BODY_BYTES) {
    return jsonResponse(400, {
      ok: false,
      code: "invalid_request",
      message: "Invalid preview request.",
    });
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(bodyText);
  } catch {
    return jsonResponse(400, {
      ok: false,
      code: "invalid_request",
      message: "Invalid preview request.",
    });
  }

  if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
    return jsonResponse(400, {
      ok: false,
      code: "invalid_request",
      message: "Invalid preview request.",
    });
  }

  const input = parsedBody as Record<string, unknown>;
  const slug = validateSlug(input.slug);
  const token = validateToken(input.token);

  if (!slug || !token) {
    return jsonResponse(404, {
      ok: false,
      code: "not_found",
      message: "This preview isn't available.",
    });
  }

  let lookup: BackendLookupResult;
  try {
    lookup = await backend.findPreviewByTokenAndSlug(token, slug);
  } catch {
    return jsonResponse(503, {
      ok: false,
      code: "unavailable",
      message: "Preview service is temporarily unavailable.",
    });
  }

  if (!lookup.ok) {
    return jsonResponse(503, {
      ok: false,
      code: "unavailable",
      message: "Preview service is temporarily unavailable.",
    });
  }

  const record = lookup.record;
  if (!record || record.slug !== slug) {
    return jsonResponse(404, {
      ok: false,
      code: "not_found",
      message: "This preview isn't available.",
    });
  }

  if (record.revoked_at !== null && record.revoked_at !== undefined) {
    return jsonResponse(410, {
      ok: false,
      code: "revoked",
      message: "This preview link is no longer active.",
    });
  }

  if (!isValidFrozenV3Envelope(record.document, record.website_id)) {
    return jsonResponse(500, {
      ok: false,
      code: "invalid_snapshot",
      message: "This preview snapshot cannot be rendered.",
    });
  }

  const authorizedRefs = collectAuthorizedDocumentMedia(record.document, record.owner_id);
  const signedMediaUrls: Record<string, string> = {};

  if (authorizedRefs.length > 0) {
    const paths = authorizedRefs.map((r) => r.objectPath);
    try {
      const signedRes = await backend.createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
      if (signedRes.ok) {
        const refByPath = new Map(authorizedRefs.map((r) => [r.objectPath, r.uri]));
        for (const item of signedRes.urls) {
          const uri = refByPath.get(item.path);
          if (uri && isSafeHttpUrl(item.signedUrl)) {
            signedMediaUrls[uri] = item.signedUrl;
          }
        }
      }
    } catch {
      // Return snapshot without signed media if storage signing transiently fails; client can refresh.
    }
  }

  // Return strictly the frozen rendering payload without owner_id, preview id, or token.
  return jsonResponse(200, {
    ok: true,
    slug: record.slug,
    createdAt: record.created_at,
    document: record.document,
    signedMediaUrls,
    mediaExpiresInSeconds: SIGNED_URL_TTL_SECONDS,
  });
}
