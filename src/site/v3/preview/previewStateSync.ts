import type { WebsiteDocumentV3 } from "../types";

export interface PreviewState {
  doc: WebsiteDocumentV3;
  pageId: string;
  autoHeight: boolean;
  selectable: boolean;
  canvasScale: number;
  selectedSectionId: string | null;
  selectedFieldKey: string | null;
  selectedButtonSlotId: string | null;
}

export interface PreviewStateMessage {
  type: "v3-preview:state";
  doc?: WebsiteDocumentV3;
  pageId: string;
  autoHeight: boolean;
  selectable: boolean;
  canvasScale: number;
  selectedSectionId: string | null;
  selectedFieldKey: string | null;
  selectedButtonSlotId: string | null;
}

export interface ReadyHandshakeDecision {
  shouldResetSync: boolean;
  nextReceiverId: string | null;
  isDuplicate: boolean;
}

export function buildPreviewStateMessage(
  current: PreviewState,
  previous: PreviewState | null,
): PreviewStateMessage | null {
  const documentChanged =
    previous === null || previous.doc !== current.doc;

  const viewChanged =
    previous === null ||
    previous.pageId !== current.pageId ||
    previous.autoHeight !== current.autoHeight ||
    previous.selectable !== current.selectable ||
    previous.canvasScale !== current.canvasScale ||
    previous.selectedSectionId !== current.selectedSectionId ||
    previous.selectedFieldKey !== current.selectedFieldKey ||
    previous.selectedButtonSlotId !== current.selectedButtonSlotId;

  if (!documentChanged && !viewChanged) return null;

  return {
    type: "v3-preview:state",
    ...(documentChanged ? { doc: current.doc } : {}),
    pageId: current.pageId,
    autoHeight: current.autoHeight,
    selectable: current.selectable,
    canvasScale: current.canvasScale,
    selectedSectionId: current.selectedSectionId,
    selectedFieldKey: current.selectedFieldKey,
    selectedButtonSlotId: current.selectedButtonSlotId,
  };
}

export function createPreviewReceiverId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `v3-receiver-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function evaluateReadyHandshake(
  incomingReceiverId: unknown,
  lastAcceptedReceiverId: string | null,
): ReadyHandshakeDecision {
  const normalizedId =
    typeof incomingReceiverId === "string" && incomingReceiverId.trim().length > 0
      ? incomingReceiverId
      : null;

  if (normalizedId === null) {
    return {
      shouldResetSync: true,
      nextReceiverId: null,
      isDuplicate: false,
    };
  }

  if (normalizedId === lastAcceptedReceiverId) {
    return {
      shouldResetSync: false,
      nextReceiverId: normalizedId,
      isDuplicate: true,
    };
  }

  return {
    shouldResetSync: true,
    nextReceiverId: normalizedId,
    isDuplicate: false,
  };
}

export function resolveIncomingPageId(options: {
  incomingPageId: unknown;
  currentPageId: string;
  pages: readonly { readonly id: string }[];
  fallbackHomePageId?: string | null;
  docUpdated: boolean;
}): string | null {
  const { incomingPageId, currentPageId, pages, fallbackHomePageId, docUpdated } = options;
  if (typeof incomingPageId === "string" && incomingPageId.length > 0) {
    if (pages.some((p) => p.id === incomingPageId)) {
      return incomingPageId;
    }
  }
  if (docUpdated) {
    if (pages.some((p) => p.id === currentPageId)) {
      return currentPageId;
    }
    if (fallbackHomePageId && pages.some((p) => p.id === fallbackHomePageId)) {
      return fallbackHomePageId;
    }
    return pages[0]?.id ?? null;
  }
  return null;
}

export function normalizePreviewHeight(measuredHeight: number): number {
  if (!Number.isFinite(measuredHeight)) return 400;
  return Math.max(400, Math.ceil(measuredHeight));
}

export function nextReportedPreviewHeight(
  measuredHeight: number,
  lastReportedHeight: number | null,
): number | null {
  const normalized = normalizePreviewHeight(measuredHeight);
  if (lastReportedHeight === normalized) return null;
  return normalized;
}
