import type { Category } from "../data/types";

/** What each kind of workout is called. Its color comes from `catColor` in ./pocket. */
export const CATEGORY: Record<Category, { label: string }> = {
  easy: { label: "Easy run" },
  long: { label: "Long run" },
  quality: { label: "Hills & tempo" },
  recovery: { label: "Recovery" },
  pilates: { label: "Pilates" },
  speed: { label: "Speed & tempo" },
  strength: { label: "Strength" },
  rest: { label: "Rest" },
  race: { label: "Race day" },
};

/** Display order. No plan uses every category: narrow it with `usedCategories()` from lib/plan. */
export const CATEGORY_ORDER: Category[] = ["easy", "long", "quality", "speed", "recovery", "pilates", "strength", "rest", "race"];
