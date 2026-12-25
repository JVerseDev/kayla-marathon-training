import type { Category } from "../data/types";

/** Display metadata for each workout category. Colors are token references. */
export const CATEGORY: Record<Category, { label: string; short: string; dot: string; soft: string; ink: string }> = {
  easy:     { label: "Easy run",       short: "EASY",    dot: "var(--cat-easy)",     soft: "var(--cat-easy-soft)",     ink: "var(--cat-easy-ink)" },
  long:     { label: "Long run",       short: "LONG",    dot: "var(--cat-long)",     soft: "var(--cat-long-soft)",     ink: "var(--cat-long-ink)" },
  quality:  { label: "Hills & tempo",  short: "QUALITY", dot: "var(--cat-quality)",  soft: "var(--cat-quality-soft)",  ink: "var(--cat-quality-ink)" },
  recovery: { label: "Recovery",       short: "REC",     dot: "var(--cat-recovery)", soft: "var(--cat-recovery-soft)", ink: "var(--cat-recovery-ink)" },
  pilates:  { label: "Pilates",        short: "PILATES", dot: "var(--cat-pilates)",  soft: "var(--cat-pilates-soft)",  ink: "var(--cat-pilates-ink)" },
  speed:    { label: "Speed & tempo",  short: "SPEED",   dot: "var(--cat-quality)",  soft: "var(--cat-quality-soft)",  ink: "var(--cat-quality-ink)" },
  strength: { label: "Strength",       short: "LIFT",    dot: "var(--cat-pilates)",  soft: "var(--cat-pilates-soft)",  ink: "var(--cat-pilates-ink)" },
  rest:     { label: "Rest",           short: "REST",    dot: "var(--cat-rest)",     soft: "var(--cat-rest-soft)",     ink: "var(--cat-rest-ink)" },
  race:     { label: "Race day",       short: "RACE",    dot: "var(--cat-race)",     soft: "var(--cat-race-soft)",     ink: "var(--cat-race-ink)" },
};

/** Display order. No plan uses every category: narrow it with `usedCategories()` from lib/plan. */
export const CATEGORY_ORDER: Category[] = ["easy", "long", "quality", "speed", "recovery", "pilates", "strength", "rest", "race"];

export const PHASE_COLOR = ["", "var(--ph1)", "var(--ph2)", "var(--ph3)", "var(--ph4)", "var(--ph5)"];
export const ZONE_COLOR = ["", "var(--z1)", "var(--z2)", "var(--z3)", "var(--z4)", "var(--z5)"];
