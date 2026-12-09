export interface DropBox {
  id: string;
  top: number;
  bottom: number;
}

// Index in the FINAL array, after removing the dragged item.
export function canvasDropIndex(boxes: readonly DropBox[], sourceId: string, y: number): number {
  return boxes.filter((b) => b.id !== sourceId && y >= (b.top + b.bottom) / 2).length;
}

export function validateCanvasReorder(
  data: unknown,
  current: {
    selectable: boolean;
    pageId: string;
    selectedSectionId: string | null;
    doc: { pages: readonly { id: string; sections: readonly { id: string }[] }[] };
  },
): { pageId: string; sectionId: string; index: number } | null {
  if (!data || typeof data !== "object" || !current.selectable) return null;
  const d = data as Record<string, unknown>;
  if (
    d.type !== "v3-preview:section-reorder" ||
    d.pageId !== current.pageId ||
    typeof d.sectionId !== "string" ||
    d.sectionId !== current.selectedSectionId ||
    typeof d.index !== "number" ||
    !Number.isInteger(d.index)
  ) {
    return null;
  }
  const sections = current.doc.pages.find((p) => p.id === current.pageId)?.sections;
  if (!sections || !sections.some((s) => s.id === d.sectionId) || d.index < 0 || d.index >= sections.length) {
    return null;
  }
  return { pageId: current.pageId, sectionId: d.sectionId, index: d.index };
}
