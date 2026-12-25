import type { PlanDay } from "../data/types";
import { CONTENT } from "../data/plan.generated";
import { N_WEEKS, PLAN } from "./plan";

export interface Fuel {
  title: string;
  macros: string;
  items: string[];
}

const macroRow = (phase: number) => CONTENT.macros.rows[phase - 1];
/** Meal template column: Stage 1 (exam, phases 1–2) or Stage 2 (build). */
const meal = (row: number, phase: number) => CONTENT.meals.rows[row][phase <= 2 ? 2 : 3];
const gutRow = (miles: number) => CONTENT.gut.rows[miles <= 8 ? 0 : miles <= 12 ? 1 : miles <= 16 ? 2 : 3];

const NAPA_CARB_DAYS = ["Thursday", "Friday", "Saturday"];

/** Napa plan guidance: same rules and wording as the original Napa tracker. */
function napaFuel(d: PlanDay): Fuel {
  if (d.cat === "race")
    return {
      title: "Race day fueling",
      macros: "4:15 AM: oatmeal w/ banana, maple syrup, white toast & jam (~110g carbs), 16 oz water + electrolyte, black coffee.",
      items: [
        "Gel 10 min before the start, then a gel at miles 3.5, 7, 10.5, 14, 17.5 (caffeine) and 21.",
        "4 oz water at each aid station; SaltStick chew with gels #2 and #4.",
        "Nothing new on race day.",
      ],
    };
  if (d.week === N_WEEKS && NAPA_CARB_DAYS.includes(d.dow))
    return {
      title: `Carb-load day ${NAPA_CARB_DAYS.indexOf(d.dow) + 1} of 3`,
      macros: "2,700–3,000 kcal · 520–600g carbs (70–75%) · 85–100g protein · 40–50g fat.",
      items: ["Low fiber, low fat to avoid GI fullness on race morning.", "3.0–3.5 L fluids + 1,500 mg sodium."],
    };
  if (d.cat === "strength" || d.cat === "rest") {
    const macros = "2,300–2,500 kcal · 270–310g carbs · 145–160g protein · 55–65g fat.";
    const water = "2.8–3.2 L water + 1,200 mg sodium.";
    return d.cat === "strength"
      ? {
          title: "Strength day fuel",
          macros,
          items: [
            "25–30g protein within 45 min post-lift (e.g. whey isolate + banana, or Greek yogurt w/ honey & berries).",
            water,
            "Friday night: white rice or pasta, chicken, sweet potato. Moderate fiber and fat ahead of Saturday's long run.",
          ],
        }
      : { title: "Rest day fuel", macros, items: [water, "Pre-bed: Greek yogurt or cottage cheese + tart cherry juice for overnight recovery."] };
  }
  const macros =
    d.week <= 8
      ? "2,400–2,700 kcal · 330–370g carbs · 120–135g protein · 3.0–3.5 L water + 1,500 mg sodium."
      : d.week <= 11
        ? "2,800–3,200 kcal · 420–500g carbs · 125–140g protein · 3.5–4.0 L fluids + 2,000 mg sodium."
        : "2,200–2,500 kcal · 300–350g carbs · 115–125g protein · 2.5–3.0 L fluids + 1,200 mg sodium.";
  if (d.cat === "long") {
    const gels = /(\d)[ -]gel/.exec(d.desc)?.[1];
    return {
      title: "Long run fueling",
      macros,
      items: [
        "30–60 min before: white toast w/ honey or a ripe banana (30–50g carbs).",
        `${gels ? `${gels} gels planned. ` : ""}50–60g carbs/hr: one gel every 30–35 min from minute 30, washed down with water.`,
        "500–700 mg sodium/hr and 16–24 oz fluid/hr.",
        "Within 30–45 min after: 3:1 carb-to-protein (shake w/ banana & oats, or chocolate milk).",
      ],
    };
  }
  return {
    title: "Run day fuel",
    macros,
    items: ["30–60 min before: white toast w/ honey or a ripe banana, no fiber or dairy.", "Within 30–45 min after: 3:1 carb-to-protein recovery."],
  };
}

/** Daily fueling guidance by phase and day type (SF: from the nutrition CSV). */
export function fuel(d: PlanDay): Fuel {
  if (PLAN.id === "napa27") return napaFuel(d);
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
