// Canonical cloud media references and traversal helpers for Fastwebs v3 Website Documents.
// Stores immutable private storage object references in WebsiteDocumentV3.media assets
// rather than temporary signed URLs or newly uploaded Base64 blobs.
//
// Format: storage://website-media/{ownerId}/{websiteId}/{uniqueFileId}.{extension}

import { isValidWebsiteId } from "../websiteId";
import type { MediaAssetV3, SectionDataV3, WebsiteDocumentV3 } from "./types";

export const WEBSITE_MEDIA_BUCKET = "website-media" as const;
export const CLOUD_MEDIA_URI_PREFIX = `storage://${WEBSITE_MEDIA_BUCKET}/` as const;
export const MAX_WEBSITE_MEDIA_BYTES = 5 * 1024 * 1024;

export const ALLOWED_WEBSITE_MEDIA_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type AllowedWebsiteMediaMime = (typeof ALLOWED_WEBSITE_MEDIA_MIME_TYPES)[number];

export const ALLOWED_WEBSITE_MEDIA_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif"] as const;

const OWNER_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const FILE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const FILE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}\.(jpg|jpeg|png|webp|gif)$/i;

export interface ParsedCloudMediaRef {
  bucket: typeof WEBSITE_MEDIA_BUCKET;
  ownerId: string;
  websiteId: string;
  fileName: string;
  objectPath: string;
  uri: string;
}

function containsControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function isValidCloudMediaOwnerId(ownerId: unknown): ownerId is string {
  return typeof ownerId === "string" && OWNER_ID_PATTERN.test(ownerId);
}

/** Map an allowed upload MIME type (or filename fallback) to a storage object file extension. */
export function mimeToImageExtension(
  mimeType: string | undefined | null,
  fileName?: string,
): string | null {
  const normalizedMime = typeof mimeType === "string" ? mimeType.trim().toLowerCase() : "";
  switch (normalizedMime) {
    case "image/jpeg":
    case "image/jpg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    default:
      break;
  }
  if (!normalizedMime && typeof fileName === "string") {
    const match = /\.([a-z0-9]+)$/i.exec(fileName.trim());
    const ext = match?.[1]?.toLowerCase() ?? "";
    if ((ALLOWED_WEBSITE_MEDIA_EXTENSIONS as readonly string[]).includes(ext)) {
      return ext === "jpeg" ? "jpg" : ext;
    }
  }
  return null;
}

/** Map a storage filename back to its MIME type. */
export function extensionToImageMime(fileName: string): AllowedWebsiteMediaMime | null {
  const match = /\.([a-z0-9]+)$/i.exec(fileName.trim());
  switch (match?.[1]?.toLowerCase()) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    default:
      return null;
  }
}

/** Build a validated storage object path: `{ownerId}/{websiteId}/{uniqueFileId}.{extension}`. */
export function buildCloudMediaPath(
  ownerId: string,
  websiteId: string,
  uniqueFileId: string,
  extension: string,
): string {
  if (!isValidCloudMediaOwnerId(ownerId)) {
    throw new Error("Invalid cloud media owner identifier.");
  }
  if (!isValidWebsiteId(websiteId)) {
    throw new Error("Invalid cloud media website identifier.");
  }
  if (!FILE_ID_PATTERN.test(uniqueFileId)) {
    throw new Error("Invalid cloud media file identifier.");
  }
  const normalizedExt = extension.replace(/^\./, "").toLowerCase();
  if (!(ALLOWED_WEBSITE_MEDIA_EXTENSIONS as readonly string[]).includes(normalizedExt)) {
    throw new Error("Unsupported cloud media file extension.");
  }
  return `${ownerId}/${websiteId}/${uniqueFileId}.${normalizedExt}`;
}

/** Wrap a validated storage object path into a canonical `storage://website-media/...` URI. */
export function buildCloudMediaUri(objectPath: string): string {
  const candidate = `${CLOUD_MEDIA_URI_PREFIX}${objectPath}`;
  const parsed = parseCloudMediaRef(candidate);
  if (!parsed) {
    throw new Error("Invalid cloud media storage path.");
  }
  return parsed.uri;
}

/**
 * Strictly parse a canonical `storage://website-media/{ownerId}/{websiteId}/{fileName}` reference.
 * Rejects path traversal, queries, fragments, control chars, or malformed path segments.
 */
export function parseCloudMediaRef(raw: unknown): ParsedCloudMediaRef | null {
  if (typeof raw !== "string" || !raw || containsControlChars(raw)) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith(CLOUD_MEDIA_URI_PREFIX)) return null;
  if (trimmed.includes("?") || trimmed.includes("#") || trimmed.includes("\\")) return null;

  const rest = trimmed.slice(CLOUD_MEDIA_URI_PREFIX.length);
  const parts = rest.split("/");
  if (parts.length !== 3) return null;

  const [ownerId, websiteId, fileName] = parts;
  if (!isValidCloudMediaOwnerId(ownerId)) return null;
  if (!isValidWebsiteId(websiteId)) return null;
  if (!FILE_NAME_PATTERN.test(fileName)) return null;

  const objectPath = `${ownerId}/${websiteId}/${fileName}`;
  return {
    bucket: WEBSITE_MEDIA_BUCKET,
    ownerId,
    websiteId,
    fileName,
    objectPath,
    uri: `${CLOUD_MEDIA_URI_PREFIX}${objectPath}`,
  };
}

export function isCloudMediaUrl(raw: unknown): boolean {
  return parseCloudMediaRef(raw) !== null;
}

function isMediaAssetLike(value: unknown): value is MediaAssetV3 {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.url === "string" && typeof obj.alt === "string";
}

function collectAsset(asset: MediaAssetV3, out: Set<string>): void {
  for (const url of [asset.url, ...Object.values(asset.responsive ?? {}).map(entry => entry?.url)]) {
    const ref = parseCloudMediaRef(url);
    if (ref) out.add(ref.uri);
  }
}

function replaceAsset(asset: MediaAssetV3, replacements: ReadonlyMap<string, string>): MediaAssetV3 {
  const replace = (url: string) => {
    const ref = parseCloudMediaRef(url);
    return ref ? replacements.get(ref.uri) ?? url : url;
  };
  return { ...asset, url: replace(asset.url), ...(asset.responsive ? { responsive: Object.fromEntries(Object.entries(asset.responsive).map(([device, entry]) => [device, { ...entry, ...(entry?.url ? { url: replace(entry.url) } : {}) }])) } : {}) };
}

function collectFromSectionData(data: SectionDataV3, out: Set<string>): void {
  for (const val of Object.values(data)) {
    if (isMediaAssetLike(val)) {
      collectAsset(val, out);
    } else if (Array.isArray(val)) {
      for (const item of val) {
        if (!item || typeof item !== "object" || Array.isArray(item)) continue;
        for (const subVal of Object.values(item)) {
          if (isMediaAssetLike(subVal)) {
            collectAsset(subVal, out);
          }
        }
      }
    }
  }
}

/** Collect all unique canonical `storage://website-media/...` URIs referenced by a V3 website document. */
export function collectCloudMediaUris(doc: WebsiteDocumentV3): string[] {
  const out = new Set<string>();
  if (isMediaAssetLike(doc.brand.logo)) {
    collectAsset(doc.brand.logo, out);
  }
  collectFromSectionData(doc.chrome.header.data, out);
  collectFromSectionData(doc.chrome.footer.data, out);
  for (const page of doc.pages) {
    for (const section of page.sections) {
      collectFromSectionData(section.data, out);
    }
  }
  return Array.from(out);
}

function replaceInSectionData(
  data: SectionDataV3,
  replacements: ReadonlyMap<string, string>,
): SectionDataV3 {
  const nextData: SectionDataV3 = {};
  for (const [key, val] of Object.entries(data)) {
    if (isMediaAssetLike(val)) {
      nextData[key] = replaceAsset(val, replacements);
    } else if (Array.isArray(val)) {
      nextData[key] = val.map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return item;
        const nextItem: typeof item = { ...item };
        for (const [subKey, subVal] of Object.entries(item)) {
          if (isMediaAssetLike(subVal)) {
            nextItem[subKey] = replaceAsset(subVal, replacements);
          }
        }
        return nextItem;
      });
    } else {
      nextData[key] = val;
    }
  }
  return nextData;
}

/**
 * Return a deep-cloned copy of `doc` with matching cloud media URIs replaced (e.g., for frozen draft snapshots).
 * Never mutates the original document.
 */
export function replaceCloudMediaUris(
  doc: WebsiteDocumentV3,
  replacements: ReadonlyMap<string, string>,
): WebsiteDocumentV3 {
  const cloned = structuredClone(doc);
  if (replacements.size === 0) return cloned;

  if (isMediaAssetLike(cloned.brand.logo)) {
    cloned.brand.logo = replaceAsset(cloned.brand.logo, replacements);
  }
  cloned.chrome.header.data = replaceInSectionData(cloned.chrome.header.data, replacements);
  cloned.chrome.footer.data = replaceInSectionData(cloned.chrome.footer.data, replacements);
  cloned.pages = cloned.pages.map((page) => ({
    ...page,
    sections: page.sections.map((section) => ({
      ...section,
      data: replaceInSectionData(section.data, replacements),
    })),
  }));
  return cloned;
}
