import {
  updateChromeFooterData,
  updateChromeHeaderData,
  updateChromeListItem,
  updateListItem,
  updateSectionData,
} from "../operations";
import type { V3ComponentRegistry } from "../registry";
import { defaultV3Registry } from "../starterSchemas";
import type {
  FocalPointV3,
  ListItemV3,
  MediaAssetV3,
  WebsiteDocumentV3,
} from "../types";
import { parseMediaAssetV3 } from "../validate";
import type { RectLike } from "./contextualGeometry";

export const MEDIA_ACTIONS = [
  "replace",
  "adjust",
  "alt",
  "reset",
  "remove",
] as const;

export type MediaAction = (typeof MEDIA_ACTIONS)[number];

export interface InlineMediaAddress {
  pageId: string;
  sectionId: string;
  field: string;
  itemId?: string;
  itemField?: string;
}

export interface InlineMediaTarget extends InlineMediaAddress {
  value: MediaAssetV3;
  label: string;
  required: boolean;
  removable: boolean;
  variant: string;
  sectionType: string;
}

export interface InlineMediaChange extends InlineMediaAddress {
  previous?: MediaAssetV3;
  variant: string;
  next: MediaAssetV3;
}

/**
 * Only optional media slots whose section renderers collapse cleanly when empty
 * (verified across V3Team, V3Testimonials, V3Contact) may offer image removal.
 */
const REMOVABLE_MEDIA_SLOTS = new Set<string>([
  "core.team:items.image",
  "core.testimonials:portrait",
  "core.testimonials:items.portrait",
  "core.contact:media",
]);

function findTargetSection(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
) {
  const page = doc.pages.find((p) => p.id === pageId);
  if (!page) return null;
  const section =
    page.sections.find((s) => s.id === sectionId) ??
    (doc.chrome.header.id === sectionId
      ? doc.chrome.header
      : doc.chrome.footer.id === sectionId
        ? doc.chrome.footer
        : undefined);
  return section ? { page, section } : null;
}

function asMediaValue(raw: unknown): MediaAssetV3 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.url !== "string" || typeof obj.alt !== "string") return null;
  const fp = obj.focalPoint as Record<string, unknown> | undefined;
  return {
    url: obj.url,
    alt: obj.alt,
    ...(obj.responsive ? { responsive: structuredClone(obj.responsive) as MediaAssetV3["responsive"] } : {}),
    ...(fp &&
    typeof fp.x === "number" &&
    typeof fp.y === "number" &&
    Number.isFinite(fp.x) &&
    Number.isFinite(fp.y)
      ? {
          focalPoint: {
            x: Math.max(0, Math.min(1, fp.x)),
            y: Math.max(0, Math.min(1, fp.y)),
          },
        }
      : {}),
  };
}

export function clampFocalPoint(fp: FocalPointV3): FocalPointV3 {
  const clamp = (n: number) =>
    Number.isFinite(n) ? Math.round(Math.max(0, Math.min(1, n)) * 1000) / 1000 : 0.5;
  return { x: clamp(fp.x), y: clamp(fp.y) };
}

export function normalizeMediaAsset(asset: MediaAssetV3): MediaAssetV3 {
  const fp = asset.focalPoint ? clampFocalPoint(asset.focalPoint) : { x: 0.5, y: 0.5 };
  const isDefaultCenter = Math.abs(fp.x - 0.5) < 1e-4 && Math.abs(fp.y - 0.5) < 1e-4;
  return {
    url: asset.url.trim(),
    alt: asset.alt.trim(),
    ...(asset.responsive ? { responsive: structuredClone(asset.responsive) } : {}),
    ...(isDefaultCenter ? {} : { focalPoint: fp }),
  };
}

export function mediaAssetsEqual(a: MediaAssetV3, b: MediaAssetV3): boolean {
  const na = normalizeMediaAsset(a);
  const nb = normalizeMediaAsset(b);
  const fa = na.focalPoint ?? { x: 0.5, y: 0.5 };
  const fb = nb.focalPoint ?? { x: 0.5, y: 0.5 };
  return (
    na.url === nb.url &&
    na.alt === nb.alt &&
    JSON.stringify(na.responsive) === JSON.stringify(nb.responsive) &&
    Math.abs(fa.x - fb.x) < 1e-4 &&
    Math.abs(fa.y - fb.y) < 1e-4
  );
}

export function isMediaRemovable(
  doc: WebsiteDocumentV3,
  address: InlineMediaAddress,
  registry: V3ComponentRegistry = defaultV3Registry,
): boolean {
  const found = findTargetSection(doc, address.pageId, address.sectionId);
  if (!found) return false;
  const { section } = found;
  const variant = registry.getVariant(section.type, section.variant);
  const field = variant?.fields.find((f) => f.key === address.field);
  if (!field) return false;

  const scalar =
    field.kind === "list"
      ? field.itemFields.find((f) => f.key === address.itemField)
      : field;
  if (!scalar || scalar.kind !== "media" || scalar.required !== false) {
    return false;
  }

  const slotKey =
    field.kind === "list"
      ? `${section.type}:${address.field}.${address.itemField ?? ""}`
      : `${section.type}:${address.field}`;
  return REMOVABLE_MEDIA_SLOTS.has(slotKey);
}

export function resolveMedia(
  doc: WebsiteDocumentV3,
  address: InlineMediaAddress,
  registry: V3ComponentRegistry = defaultV3Registry,
): InlineMediaTarget | null {
  const found = findTargetSection(doc, address.pageId, address.sectionId);
  if (!found) return null;
  const { section } = found;

  const variant = registry.getVariant(section.type, section.variant);
  const field = variant?.fields.find((f) => f.key === address.field);
  if (!field) return null;

  const scalar =
    field.kind === "list"
      ? field.itemFields.find((f) => f.key === address.itemField)
      : field;

  let rawValue: unknown = section.data[address.field];
  if (field.kind === "list") {
    if (!address.itemId || !address.itemField || !Array.isArray(rawValue)) return null;
    rawValue = (rawValue as ListItemV3[]).find((i) => i.id === address.itemId)?.[address.itemField];
  } else if (address.itemId !== undefined || address.itemField !== undefined) {
    return null;
  }

  if (!scalar || scalar.kind !== "media") return null;
  const asset = asMediaValue(rawValue);
  if (!asset) return null;

  return {
    ...address,
    value: asset,
    label: scalar.label,
    required: scalar.required !== false,
    removable: isMediaRemovable(doc, address, registry),
    variant: section.variant,
    sectionType: section.type,
  };
}

export function resolveMediaPath(
  doc: WebsiteDocumentV3,
  pageId: string,
  sectionId: string,
  path: string,
  registry: V3ComponentRegistry = defaultV3Registry,
): InlineMediaTarget | null {
  if (!path) return null;
  const match = /^([^.[\]]+)\[(\d+)\]\.([^.[\]]+)$/.exec(path);
  if (!match) {
    return resolveMedia(doc, { pageId, sectionId, field: path }, registry);
  }
  const found = findTargetSection(doc, pageId, sectionId);
  const list = found?.section.data[match[1]];
  const item = Array.isArray(list) ? list[Number(match[2])] : undefined;
  if (!item || typeof item !== "object" || typeof (item as { id?: unknown }).id !== "string") {
    return null;
  }
  return resolveMedia(
    doc,
    {
      pageId,
      sectionId,
      field: match[1],
      itemId: (item as ListItemV3).id,
      itemField: match[3],
    },
    registry,
  );
}

export function applyMedia(
  doc: WebsiteDocumentV3,
  change: InlineMediaChange,
  allowClear = false,
  registry: V3ComponentRegistry = defaultV3Registry,
): WebsiteDocumentV3 {
  const target = resolveMedia(doc, change, registry);
  if (!target || target.variant !== change.variant) return doc;
  if (change.previous && !mediaAssetsEqual(target.value, change.previous)) return doc;

  const trimmedUrl = typeof change.next?.url === "string" ? change.next.url.trim() : "";
  const isClearing = trimmedUrl.length === 0;
  if (isClearing && (!allowClear || !isMediaRemovable(doc, change, registry))) {
    return doc;
  }

  const parsed = parseMediaAssetV3(change.next, !isClearing, target.label);
  if (!parsed.ok) return doc;

  const normalized = normalizeMediaAsset(parsed.value);
  if (mediaAssetsEqual(target.value, normalized)) return doc;

  const role =
    doc.chrome.header.id === target.sectionId
      ? "header"
      : doc.chrome.footer.id === target.sectionId
        ? "footer"
        : null;

  if (target.itemId && target.itemField) {
    const patch = { [target.itemField]: normalized };
    return role
      ? updateChromeListItem(doc, role, target.field, target.itemId, patch, registry)
      : updateListItem(doc, target.pageId, target.sectionId, target.field, target.itemId, patch, registry);
  }
  return role === "header"
    ? updateChromeHeaderData(doc, target.field, normalized, registry)
    : role === "footer"
      ? updateChromeFooterData(doc, target.field, normalized, registry)
      : updateSectionData(doc, target.pageId, target.sectionId, target.field, normalized, registry);
}

export function focalFromPoint(
  clientX: number,
  clientY: number,
  rect: Pick<RectLike, "left" | "top" | "width" | "height">,
): FocalPointV3 {
  const width = rect.width > 0 ? rect.width : 1;
  const height = rect.height > 0 ? rect.height : 1;
  return clampFocalPoint({
    x: (clientX - rect.left) / width,
    y: (clientY - rect.top) / height,
  });
}

export function resolveMediaSlotPreviewAspect(
  doc: WebsiteDocumentV3,
  target: InlineMediaTarget,
): { ratio: number; label: string; adaptive: boolean } {
  const found = findTargetSection(doc, target.pageId, target.sectionId);
  const options = found?.section.options;
  const optRatio = typeof options?.aspectRatio === "string" ? options.aspectRatio : "";

  if (target.sectionType === "core.team" && target.itemField === "image") {
    if (optRatio === "portrait") return { ratio: 4 / 5, label: "4:5", adaptive: false };
    if (optRatio === "square") return { ratio: 1, label: "1:1", adaptive: false };
    return { ratio: 4 / 3, label: "4:3", adaptive: false };
  }
  if (target.sectionType === "core.testimonials" && (target.field === "portrait" || target.itemField === "portrait")) {
    return { ratio: 1, label: "1:1", adaptive: false };
  }
  if (target.sectionType === "core.contact" && target.field === "media") {
    return { ratio: 16 / 9, label: "16:9", adaptive: false };
  }
  if (target.sectionType === "core.about") {
    return { ratio: 4 / 5, label: "4:5", adaptive: true };
  }
  if (target.sectionType === "core.services" && target.field === "media") {
    return { ratio: 4 / 5, label: "4:5", adaptive: true };
  }
  return { ratio: 16 / 10, label: "16:10", adaptive: true };
}

export function parseMediaActionMessage(
  raw: unknown,
  state: { doc: WebsiteDocumentV3; pageId: string; selectable: boolean },
  registry: V3ComponentRegistry = defaultV3Registry,
): { action: MediaAction; target: InlineMediaTarget } | null {
  if (!state.selectable || !raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.type !== "v3-preview:media-action" || r.pageId !== state.pageId) return null;
  if (
    typeof r.pageId !== "string" ||
    typeof r.sectionId !== "string" ||
    typeof r.field !== "string" ||
    typeof r.action !== "string" ||
    !MEDIA_ACTIONS.includes(r.action as MediaAction)
  ) {
    return null;
  }
  if (r.itemId !== undefined && typeof r.itemId !== "string") return null;
  if (r.itemField !== undefined && typeof r.itemField !== "string") return null;
  if (r.variant !== undefined && typeof r.variant !== "string") return null;

  const target = resolveMedia(
    state.doc,
    {
      pageId: r.pageId,
      sectionId: r.sectionId,
      field: r.field,
      itemId: r.itemId,
      itemField: r.itemField,
    },
    registry,
  );
  if (!target) return null;
  if (r.variant !== undefined && r.variant !== target.variant) return null;

  const action = r.action as MediaAction;
  // Never trust an allowClear/removable flag from the iframe payload; enforce on parent doc.
  if (action === "remove" && !target.removable) return null;
  return { action, target };
}
