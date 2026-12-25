/** Direct local files and HTTPS videos only. No embeds, insecure schemes or arbitrary HTML. */
export function cinematicVideoSource(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 2048) return;
  const source = value.trim();
  if (!source || source.includes("\\") || [...source].some((c) => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127)) return;
  try {
    const local = source.startsWith("/") && !source.startsWith("//");
    if (!local && !source.startsWith("https://")) return;
    const u = new URL(source, "https://local.invalid");
    if (u.protocol !== "https:" || u.username || u.password || u.hash || !/\.(mp4|webm)$/i.test(u.pathname)) return;
    return source;
  } catch { return; }
}

export function scrollFilmProgress(top: number, sectionHeight: number, stageHeight: number): number {
  const travel = sectionHeight - stageHeight;
  return travel > 0 && Number.isFinite(top) && Number.isFinite(travel)
    ? Math.min(1, Math.max(0, -top / travel)) : 0;
}
