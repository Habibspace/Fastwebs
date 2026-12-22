// Keep rendered menu grouping and category renames in agreement.
export function menuCategoryTitle(value: unknown): string {
  return (typeof value === "string" ? value.trim() : "") || "Menu";
}
