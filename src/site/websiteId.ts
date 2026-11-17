// Website identity. Each website gets its own random ID when created; the ID never
// comes from the template. Uses getRandomValues (works on any origin, unlike randomUUID).

const ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

/** Only the one-time migration of the legacy draft uses a derived ID (see websiteStorage.ts). */
export function createWebsiteId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `site_${hex}`;
}

export function isValidWebsiteId(value: unknown): value is string {
  return typeof value === "string" && ID_PATTERN.test(value);
}
