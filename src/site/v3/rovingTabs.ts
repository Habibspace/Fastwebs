// Shared automatic-activation tab keyboard behavior (no DOM or global listeners).
export function nextTabIndex(key: string, current: number, count: number, vertical = false): number | undefined {
  if (count <= 0) return undefined;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (key === (vertical ? "ArrowDown" : "ArrowRight")) return (current + 1) % count;
  if (key === (vertical ? "ArrowUp" : "ArrowLeft")) return (current + count - 1) % count;
  return undefined;
}
