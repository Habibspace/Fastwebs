export function normalizeCanvasScale(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.max(0.25, Math.min(4, value))
    : 1;
}

export function canvasUnits(screenPixels: number, scale: number): number {
  return screenPixels / normalizeCanvasScale(scale);
}
