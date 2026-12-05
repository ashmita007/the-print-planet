import type { Category } from "@/lib/types";

/** The owner's category order (set in the admin as display_order), then name. */
export function compareCategories(a: Category, b: Category) {
  return (a.display_order ?? 0) - (b.display_order ?? 0) || a.name.localeCompare(b.name);
}
