// Small helpers shared by the desktop and mobile renderers.

/** Builds numbered component props, e.g. pick(get, [1,2], "stat", ["Value"]) -> { stat1Value, stat2Value }. */
export function pick(get: (key: string) => string, numbers: number[], prefix: string, suffixes: string[]) {
  const result: Record<string, string> = {};
  for (const n of numbers) for (const s of suffixes) result[`${prefix}${n}${s}`] = get(`${prefix}${n}${s}`);
  return result;
}
