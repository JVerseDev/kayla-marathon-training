export type Category = "easy" | "long" | "quality" | "recovery" | "pilates" | "speed" | "strength" | "rest" | "race";

export interface PlanDay {
  i: number;
  week: number;
  /** ISO date, local (yyyy-mm-dd) */
  date: string;
  dow: string;
  phase: number;
  type: string;
  cat: Category;
  desc: string;
  miles: number;
  note: string;
  terrain: string;
  zones: number[];
  /** Suggested shoe / gear, when the plan lists one. */
  gear?: string;
}

export interface PlanWeek {
  n: number;
  range: string;
  phase: number;
  phaseLabel: string;
  focus: string;
  longRun: number;
  miles: number;
  terrain: string;
  milestone: string;
}

export interface Table {
  header: string[];
  rows: string[][];
}

export interface Kpi {
  label: string;
  value: string;
  sub: string;
}
