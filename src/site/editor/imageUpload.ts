// Client-side image file validation, resizing, and compression for editor uploads and draft snapshots.
// Cloud uploads output validated raster Blobs (JPG, PNG, WebP, GIF <= 5 MB) for Supabase Storage;
// legacy helpers retain Data URL reading for existing tests and frozen draft snapshot packaging.

import { safeImageUrl } from "../urls";
import {
  ALLOWED_WEBSITE_MEDIA_MIME_TYPES,
  MAX_WEBSITE_MEDIA_BYTES,
  mimeToImageExtension,
  type AllowedWebsiteMediaMime,
} from "../v3/mediaRef";

export const ACCEPTED_IMAGE_MIME_TYPES = ALLOWED_WEBSITE_MEDIA_MIME_TYPES;

export const ACCEPTED_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif"] as const;

const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024;
const DIRECT_PASSTHROUGH_BYTES = 140 * 1024;
const MAX_OUTPUT_DATA_URL_CHARS = 1_200_000;
const PRIMARY_MAX_DIMENSION = 1600;
const COMPACT_MAX_DIMENSION = 1200;
const FALLBACK_MAX_DIMENSION = 900;

export type ImageUploadResult =
  | { ok: true; dataUrl: string; suggestedAlt: string; fileName: string }
  | { ok: false; error: string };

export type PreparedImageBlobResult =
  | {
      ok: true;
      blob: Blob;
      contentType: AllowedWebsiteMediaMime;
      extension: string;
      suggestedAlt: string;
      fileName: string;
    }
  | { ok: false; error: string };

export function isDataImageUrl(value: string | undefined | null): boolean {
  return typeof value === "string" && /^data:image\//i.test(value.trim());
}

export function isSupportedImageFile(file: { name: string; type: string }): boolean {
  const mime = file.type.trim().toLowerCase();
  if (mime) {
    return (ACCEPTED_IMAGE_MIME_TYPES as readonly string[]).includes(mime);
  }
  const lower = file.name.trim().toLowerCase();
  return ACCEPTED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function humanizeImageFilename(fileName: string): string {
  const stem = fileName.replace(/\.[^.]+$/, "");
  const cleaned = stem.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader !== "undefined") {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Could not read file."));
        }
      };
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
      return;
    }
    file
      .arrayBuffer()
      .then((buf) => {
        const bytes = new Uint8Array(buf);
        let binary = "";
        for (let i = 0; i < bytes.length; i += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        }
        const mime = file.type || "image/png";
        resolve(`data:${mime};base64,${btoa(binary)}`);
      })
      .catch(reject);
  });
}

function loadHtmlImage(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image."));
    img.src = objectUrl;
  });
}

function encodeScaledImage(
  img: HTMLImageElement,
  maxDimension: number,
  mimeType: string,
  quality: number,
): string {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) return "";

  const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
  const targetW = Math.max(1, Math.round(naturalW * scale));
  const targetH = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Prefer WebP (compact and supports alpha); fall back if the browser returns PNG instead.
  const webp = canvas.toDataURL("image/webp", quality);
  if (webp.startsWith("data:image/webp")) return webp;

  const fallbackMime = mimeType === "image/png" ? "image/png" : "image/jpeg";
  return canvas.toDataURL(fallbackMime, quality);
}

function canvasToBlob(
  img: HTMLImageElement,
  maxDimension: number,
  mimeType: AllowedWebsiteMediaMime,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) {
      resolve(null);
      return;
    }

    const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      resolve(null);
      return;
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const preferredMime: AllowedWebsiteMediaMime =
      mimeType === "image/png" ? "image/webp" : "image/webp";

    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.type === "image/webp") {
          resolve(webpBlob);
          return;
        }
        const fallbackMime: AllowedWebsiteMediaMime =
          mimeType === "image/png" ? "image/png" : "image/jpeg";
        canvas.toBlob(
          (fallbackBlob) => resolve(fallbackBlob),
          fallbackMime,
          quality,
        );
      },
      preferredMime,
      quality,
    );
  });
}

function normalizeAllowedMime(mime: string, fileName: string): AllowedWebsiteMediaMime | null {
  const lower = mime.trim().toLowerCase();
  if ((ALLOWED_WEBSITE_MEDIA_MIME_TYPES as readonly string[]).includes(lower)) {
    return lower as AllowedWebsiteMediaMime;
  }
  const ext = mimeToImageExtension(lower, fileName);
  switch (ext) {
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

/**
 * Validate, resize, and compress an image File into a Blob ready for Supabase Storage (`<= 5 MB`).
 * Preserves GIF animation by uploading the GIF directly (when <= 5 MB).
 */
export async function prepareImageUploadBlob(file: File): Promise<PreparedImageBlobResult> {
  if (!isSupportedImageFile(file)) {
    return {
      ok: false,
      error: "Please drop a PNG, JPG, WebP, or GIF image.",
    };
  }

  if (file.size <= 0) {
    return {
      ok: false,
      error: "This image file is empty. Choose a valid PNG, JPG, WebP, or GIF.",
    };
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    return {
      ok: false,
      error: "Image is too large. Choose an image under 15 MB.",
    };
  }

  const normalizedMime = normalizeAllowedMime(file.type, file.name);
  if (!normalizedMime) {
    return {
      ok: false,
      error: "Please drop a PNG, JPG, WebP, or GIF image.",
    };
  }

  const suggestedAlt = humanizeImageFilename(file.name);
  const extFor = (mime: AllowedWebsiteMediaMime): string =>
    mimeToImageExtension(mime, file.name) ?? "jpg";

  if (normalizedMime === "image/gif") {
    if (file.size > MAX_WEBSITE_MEDIA_BYTES) {
      return {
        ok: false,
        error: "GIF exceeds the 5 MB upload limit. Choose a smaller GIF or paste an image URL.",
      };
    }
    return {
      ok: true,
      blob: file,
      contentType: "image/gif",
      extension: "gif",
      suggestedAlt,
      fileName: file.name,
    };
  }

  if (file.size <= DIRECT_PASSTHROUGH_BYTES) {
    return {
      ok: true,
      blob: file,
      contentType: normalizedMime,
      extension: extFor(normalizedMime),
      suggestedAlt,
      fileName: file.name,
    };
  }

  if (typeof document === "undefined" || typeof URL?.createObjectURL !== "function") {
    if (file.size <= MAX_WEBSITE_MEDIA_BYTES) {
      return {
        ok: true,
        blob: file,
        contentType: normalizedMime,
        extension: extFor(normalizedMime),
        suggestedAlt,
        fileName: file.name,
      };
    }
    return {
      ok: false,
      error: "Image exceeds the 5 MB upload limit. Please choose a smaller image.",
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const naturalMax = Math.max(img.naturalWidth || img.width || 0, img.naturalHeight || img.height || 0);

    let candidate = await canvasToBlob(img, PRIMARY_MAX_DIMENSION, normalizedMime, 0.85);
    if (!candidate || candidate.size > 1_800_000) {
      const compact = await canvasToBlob(img, COMPACT_MAX_DIMENSION, normalizedMime, 0.78);
      if (compact && (!candidate || compact.size < candidate.size)) {
        candidate = compact;
      }
    }
    if (candidate && candidate.size > MAX_WEBSITE_MEDIA_BYTES) {
      const smaller = await canvasToBlob(img, FALLBACK_MAX_DIMENSION, "image/jpeg", 0.72);
      if (smaller && smaller.size < candidate.size) {
        candidate = smaller;
      }
    }

    // If re-encoding didn't resize down and grew larger than a compact original, keep the original file.
    let finalBlob: Blob = candidate ?? file;
    if (
      file.size <= MAX_WEBSITE_MEDIA_BYTES &&
      naturalMax > 0 &&
      naturalMax <= PRIMARY_MAX_DIMENSION &&
      candidate &&
      candidate.size > file.size
    ) {
      finalBlob = file;
    }

    if (finalBlob.size > MAX_WEBSITE_MEDIA_BYTES) {
      return {
        ok: false,
        error: "Image exceeds the 5 MB upload limit. Please choose a smaller image.",
      };
    }

    const finalMime =
      normalizeAllowedMime(finalBlob.type, file.name) ?? normalizedMime;
    return {
      ok: true,
      blob: finalBlob,
      contentType: finalMime,
      extension: extFor(finalMime),
      suggestedAlt,
      fileName: file.name,
    };
  } catch {
    return {
      ok: false,
      error: "Could not load that image file. Try another PNG, JPG, WebP, or GIF.",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Convert a downloaded cloud Blob into an optimized `data:image/...` URL for frozen `/draft` snapshots.
 * Keeps snapshot URLs compact whenever possible while failing cleanly on oversized or unreadable blobs.
 */
export async function blobToSnapshotDataUrl(blob: Blob): Promise<string | null> {
  if (!blob || blob.size <= 0) return null;
  const mime = blob.type.trim().toLowerCase();

  if (
    mime === "image/gif" ||
    blob.size <= 75_000 ||
    typeof document === "undefined" ||
    typeof URL?.createObjectURL !== "function"
  ) {
    try {
      const direct = await readAsDataUrl(blob);
      if (direct.length <= MAX_OUTPUT_DATA_URL_CHARS && safeImageUrl(direct)) {
        return direct;
      }
      return null;
    } catch {
      return null;
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await loadHtmlImage(objectUrl);
    let dataUrl = encodeScaledImage(img, 1000, mime, 0.74);
    if (!dataUrl || dataUrl.length > 90_000) {
      const tighter = encodeScaledImage(img, 760, mime, 0.64);
      if (tighter && (!dataUrl || tighter.length < dataUrl.length)) {
        dataUrl = tighter;
      }
    }
    if (!dataUrl) {
      dataUrl = await readAsDataUrl(blob);
    }
    if (dataUrl.length > MAX_OUTPUT_DATA_URL_CHARS || !safeImageUrl(dataUrl)) {
      return null;
    }
    return dataUrl;
  } catch {
    try {
      const fallback = await readAsDataUrl(blob);
      return fallback.length <= MAX_OUTPUT_DATA_URL_CHARS && safeImageUrl(fallback)
        ? fallback
        : null;
    } catch {
      return null;
    }
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function readImageFileAsDataUrl(file: File): Promise<ImageUploadResult> {
  if (!isSupportedImageFile(file)) {
    return {
      ok: false,
      error: "Please drop a PNG, JPG, WebP, or GIF image.",
    };
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    return {
      ok: false,
      error: "Image is too large. Choose an image under 15 MB.",
    };
  }

  const mime = file.type.trim().toLowerCase();
  const isGif = mime === "image/gif" || file.name.trim().toLowerCase().endsWith(".gif");
  const suggestedAlt = humanizeImageFilename(file.name);

  try {
    if (isGif || file.size <= DIRECT_PASSTHROUGH_BYTES) {
      const direct = await readAsDataUrl(file);
      if (direct.length > MAX_OUTPUT_DATA_URL_CHARS) {
        return {
          ok: false,
          error: isGif
            ? "GIF is too large. Use a GIF under 900 KB or paste an image URL."
            : "Image is too large after encoding. Try a smaller file.",
        };
      }
      if (!safeImageUrl(direct)) {
        return {
          ok: false,
          error: "This image format cannot be used. Try PNG, JPG, WebP, or GIF.",
        };
      }
      return { ok: true, dataUrl: direct, suggestedAlt, fileName: file.name };
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(objectUrl);
      let dataUrl = encodeScaledImage(img, PRIMARY_MAX_DIMENSION, mime, 0.84);
      if (dataUrl.length > 320_000) {
        const smaller = encodeScaledImage(img, 1100, mime, 0.74);
        if (smaller && smaller.length < dataUrl.length) {
          dataUrl = smaller;
        }
      }
      if (!dataUrl) {
        dataUrl = await readAsDataUrl(file);
      }
      if (dataUrl.length > MAX_OUTPUT_DATA_URL_CHARS || !safeImageUrl(dataUrl)) {
        return {
          ok: false,
          error: "Could not optimize this image. Try a smaller file or paste an image URL.",
        };
      }
      return { ok: true, dataUrl, suggestedAlt, fileName: file.name };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return {
      ok: false,
      error: "Could not load that image file. Try another PNG, JPG, WebP, or GIF.",
    };
  }
}
