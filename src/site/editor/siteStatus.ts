// Where a saved website stands on the dashboard:
//   Concept sent: a message or link for its template and business name has been copied to send to a client.
//   Published: marked by hand once the site is live somewhere else (Subframe does not host sites).
//   Draft: everything else.
// The record lives under its own key, not in the website document, so a status never changes the content or undo history.

import { normalizeBrandName } from "../personalize";
import type { KeyValueStore } from "./websiteStorage";

export type SiteStatus = "draft" | "sent" | "published";

export const SITE_STATUS_KEY = "fastwebs.site-status.v1";

interface StatusRecord {
  /** Website id -> when it was marked published. */
  published: Record<string, string>;
  /** Concept key (see conceptKey) -> when a message or link for it was copied. */
  sent: Record<string, string>;
}

const empty = (): StatusRecord => ({ published: {}, sent: {} });

/** The same template and business name always give the same key, whichever website they came from. */
export function conceptKey(templateId: string, brandName: string): string {
  return `${templateId}\u0000${normalizeBrandName(brandName).toLowerCase()}`;
}

function isStringMap(value: unknown): value is Record<string, string> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function statusStorageKey(ownerUserId?: string | null): string {
  return ownerUserId ? `${SITE_STATUS_KEY}.${ownerUserId}` : SITE_STATUS_KEY;
}

function readRecord(store: KeyValueStore, ownerUserId?: string | null): StatusRecord {
  try {
    const raw = store.getItem(statusStorageKey(ownerUserId));
    if (!raw) return empty();
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return empty();
    const { published, sent } = parsed as Partial<StatusRecord>;
    return {
      published: isStringMap(published) ? published : {},
      sent: isStringMap(sent) ? sent : {},
    };
  } catch {
    // Unreadable or unavailable storage: every site falls back to Draft rather than breaking the dashboard.
    return empty();
  }
}

function writeRecord(store: KeyValueStore, record: StatusRecord, ownerUserId?: string | null): void {
  try {
    store.setItem(statusStorageKey(ownerUserId), JSON.stringify(record));
  } catch {
    // Storage is full or disabled: the status simply is not kept.
  }
}

/** The status shown for one saved website. */
export function siteStatus(
  store: KeyValueStore,
  site: { id: string; templateId: string; brandName: string },
  ownerUserId?: string | null,
): SiteStatus {
  const record = readRecord(store, ownerUserId);
  if (site.id in record.published) return "published";
  if (conceptKey(site.templateId, site.brandName) in record.sent) return "sent";
  return "draft";
}

export function markPublished(
  store: KeyValueStore,
  websiteId: string,
  now: Date = new Date(),
  ownerUserId?: string | null,
): void {
  const record = readRecord(store, ownerUserId);
  record.published[websiteId] = now.toISOString();
  writeRecord(store, record, ownerUserId);
}

/** Back to Draft, or to Concept sent when a message for the site has been copied. */
export function markUnpublished(
  store: KeyValueStore,
  websiteId: string,
  ownerUserId?: string | null,
): void {
  const record = readRecord(store, ownerUserId);
  delete record.published[websiteId];
  writeRecord(store, record, ownerUserId);
}

export function markConceptSent(
  store: KeyValueStore,
  templateId: string,
  brandName: string,
  now: Date = new Date(),
  ownerUserId?: string | null,
): void {
  const record = readRecord(store, ownerUserId);
  record.sent[conceptKey(templateId, brandName)] = now.toISOString();
  writeRecord(store, record, ownerUserId);
}
