export const MAX_DISPLAY_NAME_LENGTH = 60;

export type DisplayNameSource = "profile" | "email" | "fallback";

export interface UserDisplayInfo {
  displayName: string;
  email: string;
  source: DisplayNameSource;
  isCustom: boolean;
}

export interface DisplayNameUserLike {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

export function normalizeDisplayName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export function validateDisplayNameForSave(
  raw: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const normalized = normalizeDisplayName(raw);
  if (!normalized) {
    return { ok: false, error: "Enter a display name." };
  }
  if (normalized.length > MAX_DISPLAY_NAME_LENGTH) {
    return {
      ok: false,
      error: `Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, value: normalized };
}

function titleCaseWord(word: string): string {
  if (!word) return "";
  const [first, ...rest] = Array.from(word);
  return first.toLocaleUpperCase() + rest.join("").toLocaleLowerCase();
}

/**
 * Extracts a clean, human-readable fallback name from an email's local part.
 * Returns "" if the address does not contain any usable name words (e.g. purely numeric).
 */
export function deriveDisplayNameFromEmail(email?: string | null): string {
  if (typeof email !== "string") return "";
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return "";

  const localWithoutTag = trimmed.slice(0, atIndex).split("+")[0] ?? "";
  if (!localWithoutTag) return "";

  const rawSegments = localWithoutTag
    .split(/[._\-\s]+/)
    .flatMap((part) => part.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2").split(" "))
    .map((part) => part.trim())
    .filter(Boolean);

  const cleanedTokens: string[] = [];
  for (const segment of rawSegments) {
    // Strip trailing digits from username-style tokens like "bibash99" -> "bibash".
    const withoutTrailingDigits = segment.replace(/^(\p{L}{2,})\d+$/u, "$1");
    // Drop pure numeric tokens ("1998") or opaque single-letter+digit codes ("u1", "x99").
    if (/^\d+$/.test(withoutTrailingDigits) || /^\p{L}\d+$/u.test(withoutTrailingDigits)) continue;
    // Require at least one letter so punctuation tokens do not render as names.
    if (!/\p{L}/u.test(withoutTrailingDigits)) continue;
    cleanedTokens.push(titleCaseWord(withoutTrailingDigits));
  }

  if (cleanedTokens.length === 0) return "";
  const joined = cleanedTokens.slice(0, 3).join(" ");
  return joined.slice(0, MAX_DISPLAY_NAME_LENGTH).trim();
}

export function resolveUserDisplayInfo(user: DisplayNameUserLike | null | undefined): UserDisplayInfo {
  const email = typeof user?.email === "string" ? user.email.trim() : "";
  const meta = user?.user_metadata;

  const rawFullName = meta && typeof meta === "object" ? meta.full_name : undefined;
  const rawOAuthName = meta && typeof meta === "object" ? meta.name : undefined;

  if (typeof rawFullName === "string") {
    const cleaned = normalizeDisplayName(rawFullName).slice(0, MAX_DISPLAY_NAME_LENGTH).trim();
    if (cleaned) {
      return {
        displayName: cleaned,
        email,
        source: "profile",
        isCustom: true,
      };
    }
    // An explicit empty string means the user cleared a custom name to return to the email-derived name;
    // do not fall back to a stale OAuth `name` field.
  } else if (rawFullName === undefined && typeof rawOAuthName === "string") {
    const cleaned = normalizeDisplayName(rawOAuthName).slice(0, MAX_DISPLAY_NAME_LENGTH).trim();
    if (cleaned) {
      return {
        displayName: cleaned,
        email,
        source: "profile",
        isCustom: true,
      };
    }
  }

  const fromEmail = deriveDisplayNameFromEmail(email);
  if (fromEmail) {
    return {
      displayName: fromEmail,
      email,
      source: "email",
      isCustom: false,
    };
  }

  return {
    displayName: "Account",
    email,
    source: "fallback",
    isCustom: false,
  };
}
