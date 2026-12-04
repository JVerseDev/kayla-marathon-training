import type { PlanDay } from "../data/types";
import { CONTENT, N_WEEKS } from "./plan";

export interface Fuel {
  title: string;
  macros: string;
  items: string[];
}

const macroRow = (phase: number) => CONTENT.macros.rows[phase - 1];
/** Meal template column: Stage 1 (exam, phases 1–2) or Stage 2 (build). */
const meal = (row: number, phase: number) => CONTENT.meals.rows[row][phase <= 2 ? 2 : 3];
const gutRow = (miles: number) => CONTENT.gut.rows[miles <= 8 ? 0 : miles <= 12 ? 1 : miles <= 16 ? 2 : 3];

/** Daily fueling guidance from the nutrition CSV, by phase and day type. */
export function fuel(d: PlanDay): Fuel {
  const m = macroRow(d.phase);
  const macros = `${m[1]} · ${m[2].replace(/ \(.*\)/, "")} carbs · ${m[3].replace(/ \(.*\)/, "")} protein · ${m[4].replace(/ \(.*\)/, "")} fat`;

  if (d.cat === "race") {
    const race = CONTENT.gut.rows[4];
    return {
      title: "Race day fueling",
      macros: "2:15 AM breakfast: 1.5 bagels + 2 tbsp honey + banana + black coffee (100–120g easy carbs)",
      items: [
        `${race[2]} · ${race[3]}`,
        race[4],
        "Gel #1 at 5:00 AM (15 min pre-start) with 4 oz water.",
        race[6],
        "Nothing new on race morning!",
      ],
    };
  }
  // Last 72h before the race (Thu–Sat of race week): carb-load.
  if (d.week === N_WEEKS && ["Thursday", "Friday", "Saturday"].includes(d.dow)) {
    const p5 = macroRow(5);
    return {
      title: "Carb-load day",
      macros: `2,700 kcal · ${p5[2]} carbs · ${p5[3]} protein · ${p5[4]} fat`,
      items: [p5[5], `Go-to foods: ${p5[6]}.`, "Sip electrolytes through the day; keep meals familiar."],
    };
  }
  if (d.cat === "long") {
    const g = gutRow(d.miles);
    return {
      title: `Long run fueling · ${g[0]}`,
      macros,
      items: [
        `Before: ${meal(0, d.phase)} (eat ~90 min before).`,
        `During: ${g[2]} — ${g[3]}.`,
        `Fluids: ${g[4]}.`,
        `${g[5]}. ${g[6]}.`,
        `After: ${meal(4, d.phase)}.`,
      ],
    };
  }
  if (d.cat === "pilates")
    return {
      title: "Pilates day fuel",
      macros,
      items: ["Hydration + 25g whey protein recovery shake after the session.", `Lunch: ${meal(2, d.phase)}.`, `Evening: ${meal(5, d.phase)}.`],
    };
  if (d.cat === "rest") {
    const items = [`Lunch: ${meal(2, d.phase)}.`, `Evening: ${meal(5, d.phase)}.`];
    if (d.dow === "Friday") items.unshift("Carb priming for tomorrow's long run: 8+ hours sleep and Nuun electrolytes.");
    return { title: "Rest day fuel", macros, items };
  }
  return {
    title: "Run day fuel",
    macros,
    items: [`Before: ${meal(0, d.phase)}.`, `Pre-workout (1h before): ${meal(3, d.phase)}.`, `After: ${meal(4, d.phase)}.`],
  };
}
