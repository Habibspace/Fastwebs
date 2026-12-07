// The social profile row shown under a footer, for whichever profiles the business has given.
// Templates need no slot for it: a site with no profiles shows nothing, and a site with some shows only those.

import React from "react";
import { SOCIAL_KEYS, type Brand, type SocialKey } from "./sharedTypes";

const PROFILE_BASE: Record<SocialKey, string> = {
  linkedin: "https://www.linkedin.com/in/",
  instagram: "https://www.instagram.com/",
  facebook: "https://www.facebook.com/",
};

const LABEL: Record<SocialKey, string> = { linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" };

/** A full address is used as it is; a handle (with or without "@") is joined to the platform's address. */
function socialHref(key: SocialKey, value: string): string {
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${PROFILE_BASE[key]}${trimmed.replace(/^@+/, "").replace(/^\/+/, "")}`;
}

/** Simple 24px line icons. Drawn here so no icon library needs brand logos. */
function SocialIcon({ name }: { name: SocialKey }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": true } as const;
  if (name === "linkedin") {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M8 11v6M8 8v.01M12 17v-6M12 13a2 2 0 0 1 4 0v4" />
      </svg>
    );
  }
  if (name === "instagram") {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.5 6.5v.01" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export function SocialLinks({ brand }: { brand: Brand }) {
  const profiles = SOCIAL_KEYS.filter((k) => (brand[k] ?? "").trim() !== "");
  if (profiles.length === 0) return null;
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-3 px-6 pb-8" aria-label="Social profiles">
      {profiles.map((key) => (
        <a
          key={key}
          href={socialHref(key, brand[key] ?? "")}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${brand.name} on ${LABEL[key]}`}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-solid border-border-subtle text-text-primary transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <SocialIcon name={key} />
        </a>
      ))}
    </div>
  );
}
