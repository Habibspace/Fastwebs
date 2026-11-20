// Draft snapshots: a website as it is saved now, carried inside the link itself.
//
// Link:      /draft#fw1.<base64url(gzip(JSON))>
// JSON:      { format, version, sharedAt, doc }
//
// The part after "#" is never sent to a server by the browser, so no backend is involved. The gzip stream carries a
// checksum and a length, so a damaged or edited link fails to open instead of showing altered text. The document is
// then checked by the same strict parser that checks saved websites, and its links and images go through the same
// safe-URL rules as every other site. Nothing here reads or writes browser storage.
//
// A snapshot is frozen: it is the copy at the moment it was made, and a later edit never changes a link already sent.

import { parseSiteDocument } from "./document";
import type { SiteDocument } from "./types";

export const SNAPSHOT_FORMAT = "fastwebs-draft";
export const SNAPSHOT_VERSION = 1;
export const SNAPSHOT_PREFIX = "fw1.";
/** Longest fragment accepted, in characters. Ordinary sites are a few kilobytes; this leaves room for large ones. */
export const SNAPSHOT_MAX_FRAGMENT = 120_000;
/** Largest decompressed JSON accepted. Stops a small link from expanding into something huge. */
export const SNAPSHOT_MAX_JSON_BYTES = 2_000_000;

const ENVELOPE_KEYS = ["format", "version", "sharedAt", "doc"];
const TOO_LARGE = "This website is too large to share as a link.";
const DAMAGED = "The link is incomplete or damaged. Ask for a new one.";

export type SnapshotOpen = { ok: true; doc: SiteDocument; sharedAt: string } | { ok: false; reason: string };
export type SnapshotMake = { ok: true; fragment: string } | { ok: false; reason: string };

/** Whether this browser can build and open snapshot links (needs the compression streams). */
export function snapshotSupported(): boolean {
  return typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined" && typeof Blob !== "undefined";
}

/**
 * The fragment for a website as it is now. Built, then opened again with the same reader a client's browser will use,
 * so a link is only offered if it will open.
 */
export async function makeSnapshot(doc: SiteDocument, sharedAt: string): Promise<SnapshotMake> {
  if (!snapshotSupported()) {
    return { ok: false, reason: "This browser can't prepare a draft link. Try a current version of Chrome, Edge, Firefox or Safari." };
  }
  const bytes = new TextEncoder().encode(JSON.stringify({ format: SNAPSHOT_FORMAT, version: SNAPSHOT_VERSION, sharedAt, doc }));
  if (bytes.length > SNAPSHOT_MAX_JSON_BYTES) return { ok: false, reason: TOO_LARGE };
  let packed: Uint8Array;
  try {
    packed = await gzip(bytes);
  } catch {
    return { ok: false, reason: "This browser couldn't prepare the draft link. Try again." };
  }
  const fragment = SNAPSHOT_PREFIX + toBase64Url(packed);
  if (fragment.length > SNAPSHOT_MAX_FRAGMENT) return { ok: false, reason: TOO_LARGE };
  const check = await openSnapshot(fragment);
  if (!check.ok) return { ok: false, reason: `This website can't be shared yet: ${check.reason}` };
  return { ok: true, fragment };
}

/** Read a snapshot from a link's fragment (with or without the leading "#"). Returns the checked document. */
export async function openSnapshot(input: string): Promise<SnapshotOpen> {
  const text = input.startsWith("#") ? input.slice(1) : input;
  if (!text.startsWith(SNAPSHOT_PREFIX)) return { ok: false, reason: "This isn't a draft link." };
  if (text.length > SNAPSHOT_MAX_FRAGMENT) return { ok: false, reason: "This link is too long to be a draft link." };
  const body = text.slice(SNAPSHOT_PREFIX.length);
  if (!/^[A-Za-z0-9_-]+$/.test(body)) return { ok: false, reason: DAMAGED };
  const packed = fromBase64Url(body);
  if (!packed) return { ok: false, reason: DAMAGED };

  let bytes: Uint8Array;
  try {
    bytes = await gunzip(packed);
  } catch (e) {
    if (e instanceof Error && e.message === "too-large") return { ok: false, reason: TOO_LARGE };
    return { ok: false, reason: DAMAGED };
  }

  let envelope: unknown;
  try {
    envelope = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { ok: false, reason: DAMAGED };
  }
  if (!envelope || typeof envelope !== "object") return { ok: false, reason: "This isn't a draft link." };
  const e = envelope as Record<string, unknown>;
  if (e.format !== SNAPSHOT_FORMAT) return { ok: false, reason: "This isn't a draft link." };
  if (typeof e.version !== "number" || e.version > SNAPSHOT_VERSION) {
    return { ok: false, reason: "This draft was made by a newer version of Fastwebs. Ask for a new link." };
  }
  if (e.version !== SNAPSHOT_VERSION) return { ok: false, reason: DAMAGED };
  if (Object.keys(e).some((k) => !ENVELOPE_KEYS.includes(k))) return { ok: false, reason: DAMAGED };
  if (typeof e.sharedAt !== "string" || Number.isNaN(Date.parse(e.sharedAt))) return { ok: false, reason: DAMAGED };

  const parsed = parseSiteDocument(e.doc);
  if (!parsed.ok) {
    return {
      ok: false,
      reason: parsed.unsupportedVersion
        ? "This draft was made by a newer version of Fastwebs. Ask for a new link."
        : "The website in this link can't be shown.",
    };
  }
  return { ok: true, doc: parsed.doc, sharedAt: e.sharedAt };
}

async function gzip(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Decompress, stopping as soon as the output passes the size limit. Throws "too-large" or a decoding error. */
async function gunzip(packed: Uint8Array): Promise<Uint8Array> {
  const reader = new Blob([packed as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > SNAPSHOT_MAX_JSON_BYTES) {
      await reader.cancel();
      throw new Error("too-large");
    }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.byteLength;
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array | null {
  const standard = text.replace(/-/g, "+").replace(/_/g, "/");
  const padded = standard + "=".repeat((4 - (standard.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    return null;
  }
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}
