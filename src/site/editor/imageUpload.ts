// Client-side image file reading and lightweight optimization for editor drag-and-drop uploads.
// Outputs validated raster data URLs (PNG, JPG, WebP, GIF) safe for localStorage and draft links.

import { safeImageUrl } from "../urls";

export const ACCEPTED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export const ACCEPTED_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif"] as const;

const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024;
const DIRECT_PASSTHROUGH_BYTES = 140 * 1024;
const MAX_OUTPUT_DATA_URL_CHARS = 1_200_000;
const PRIMARY_MAX_DIMENSION = 1600;
const COMPACT_MAX_DIMENSION = 1100;

export type ImageUploadResult =
  | { ok: true; dataUrl: string; suggestedAlt: string; fileName: string }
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
        const smaller = encodeScaledImage(img, COMPACT_MAX_DIMENSION, mime, 0.74);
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
