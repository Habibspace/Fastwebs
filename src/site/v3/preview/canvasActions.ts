export const CANVAS_ACTIONS = [
  "content",
  "layout",
  "style",
  "up",
  "down",
  "duplicate",
  "delete",
  "add-before",
  "add-after",
] as const;

export type CanvasAction = (typeof CANVAS_ACTIONS)[number];

export interface CanvasSectionActionMessage {
  pageId: string;
  sectionId: string;
  action: CanvasAction;
}

export function validateCanvasSectionAction(
  data: { type?: string; pageId?: unknown; sectionId?: unknown; action?: unknown } | null | undefined,
  current: { selectable: boolean; pageId: string; selectedSectionId: string | null },
): CanvasSectionActionMessage | null {
  if (
    !data ||
    data.type !== "v3-preview:section-action" ||
    !current.selectable ||
    typeof data.pageId !== "string" ||
    data.pageId !== current.pageId ||
    typeof data.sectionId !== "string" ||
    data.sectionId !== current.selectedSectionId ||
    typeof data.action !== "string" ||
    !(CANVAS_ACTIONS as readonly string[]).includes(data.action)
  ) {
    return null;
  }
  return {
    pageId: data.pageId,
    sectionId: data.sectionId,
    action: data.action as CanvasAction,
  };
}
