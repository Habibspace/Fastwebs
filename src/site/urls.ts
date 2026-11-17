// URL safety for document values that become image sources or links.
// Only http(s), root-relative paths and inline raster images are allowed. Anything else
// (javascript:, file:, data:text/html, protocol-relative URLs) renders as an empty placeholder.

const RASTER_DATA_URL = /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i;

/** Returns the value when it is a safe image source, otherwise an empty string. */
export function safeImageUrl(value: string | undefined | null): string {
  const url = (value ?? "").trim();
  if (!url) return "";
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (RASTER_DATA_URL.test(url)) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? url : "";
  } catch {
    return "";
  }
}
