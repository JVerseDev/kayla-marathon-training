import * as SF from "../data/plan.generated";
import { NAPA_DAYS, NAPA_TOTAL, NAPA_WEEKS, NAPA_ZONES } from "../data/napa";
import type { Category, PlanDay, PlanWeek } from "../data/types";
import { diffDays, parseISO } from "./dates";
import { entry, type LogEntry } from "../state/log";

/** Which training plan an account follows — `profiles.plan`. Anything unknown means Kayla's SF plan. */
export type PlanId = "sf27" | "napa27";

export interface Zone {
  n: number;
  name: string;
  hr: string;
  pace: string;
  purpose: string;
  sessions: string;
  feel: string;
}

interface PlanDef {
  id: PlanId;
  days: PlanDay[];
  weeks: PlanWeek[];
  total: number;
  phaseNames: string[];
  phaseShort: string[];
  /** Phase cards on the Plan tab: stage label ("" for none), dates, goal, milestone. */
  phases: Array<{ stage: string; dates: string; goal: string; milestone: string }>;
  zones: Zone[];
  /** Who the plan belongs to: greeting, garden title and last tab. */
  athlete: string;
  /** The other half of the team. */
  partner: string;
  /** Kayla chooses every pet; Jan joins it with a code. */
  picksPet: boolean;
  /** Hash route of the athlete tab. */
  tab: string;
  docTitle: string;
  title: string;
  subtitle: string;
  startText: string;
  roadTitle: string;
  planEyebrow: string;
  finishTarget: string;
  raceText: string;
  restNotes: string;
  /** Labels under the timeline (none for a single-stage plan). */
  stages: Array<{ weeks: number; label: string }>;
  /** Week marked with a star on the timeline (exam week). */
  starWeek?: number;
  /** Developer notes are written to Kayla, so only her plan shows them. */
  devNotes: boolean;
}

const PLANS: Record<PlanId, PlanDef> = {
  sf27: {
    id: "sf27",
    days: SF.DAYS,
    weeks: SF.WEEKS,
    total: SF.TOTAL_PLANNED,
    phaseNames: ["", "Aerobic Base & Exam", "Hills & Exam Peak", "Volume Build", "Peak Specificity", "Taper & Race"],
    phaseShort: ["", "Base", "Hills", "Build", "Peak", "Taper"],
    phases: SF.CONTENT.phases.rows.map((r) => ({ stage: r[0].split("•")[0].trim(), dates: r[1], goal: r[3], milestone: r[6] })),
    // Overview CSV columns: [name, hr/rpe, pace, purpose, sfApplication, sessions, feel].
    zones: SF.CONTENT.zones.rows.map((r, i) => ({ n: i + 1, name: r[0].replace(/^Zone \d:\s*/, ""), hr: r[1], pace: r[2], purpose: r[3], sessions: r[5], feel: r[6] })),
    athlete: "Kayla",
    partner: "Jan",
    picksPet: true,
    tab: "kayla",
    docTitle: "Kayla · Road to SF",
    title: "Road to SF",
    subtitle: "4:45–5:00 · Jul 25, 2027",
    startText: "Monday, Dec 7",
    roadTitle: "The road to SF",
    planEyebrow: "Dec 7, 2026 – Jul 25, 2027 · 2 stages · 5 phases",
    finishTarget: "4:45–5:00",
    raceText: "July 25, 2027 at 5:15 AM",
    restNotes: "Sleep, soreness, study load…",
    stages: [
      { weeks: 13, label: "Stage 1 · Exam prep · 3 runs/wk" },
      { weeks: 20, label: "Stage 2 · Build · 4 runs/wk" },
    ],
    starWeek: 13,
    devNotes: true,
  },
  napa27: {
    id: "napa27",
    days: NAPA_DAYS,
    weeks: NAPA_WEEKS,
    total: NAPA_TOTAL,
    phaseNames: ["", "Base / Aerobic", "Strength / Build", "Peak Specific", "Taper & Race"],
    phaseShort: ["", "Base", "Build", "Peak", "Taper"],
    phases: [
      { stage: "", dates: "Weeks 1–4 (Nov 30 – Dec 27, 2026)", goal: "Base re-entry, then long runs up to 13 miles, with a cutback week to absorb it.", milestone: "13 mi long run" },
      { stage: "", dates: "Weeks 5–8 (Dec 28, 2026 – Jan 24, 2027)", goal: "Longer tempos, heavier Friday strength and marathon-pace finishes, then a cutback week.", milestone: "17 mi long run" },
      { stage: "", dates: "Weeks 9–11 (Jan 25 – Feb 14, 2027)", goal: "Highest mileage of the plan: two 20-milers and a race-pace dress rehearsal.", milestone: "20 mi with 8 at marathon pace" },
      { stage: "", dates: "Weeks 12–14 (Feb 15 – Mar 7, 2027)", goal: "Cut volume, stay sharp, carb-load, then race.", milestone: "Napa Valley Marathon" },
    ],
    zones: NAPA_ZONES.map((z) => ({ n: z.n, name: z.name, hr: `${z.pct} HRmax`, pace: z.pace, purpose: z.purpose, sessions: "", feel: "" })),
    athlete: "Jan",
    partner: "Kayla",
    picksPet: false,
    tab: "jan",
    docTitle: "Jan · Road to Napa",
    title: "Road to Napa",
    subtitle: "Sub-4:00 · Mar 7, 2027",
    startText: "Monday, Nov 30",
    roadTitle: "The road to Napa",
    planEyebrow: "Nov 30, 2026 – Mar 7, 2027 · 4 phases",
    finishTarget: "sub-4:00",
    raceText: "March 7, 2027 at 7:00 AM",
    restNotes: "Sleep, soreness, mobility…",
    stages: [],
    devNotes: false,
  },
};

/*
 * The active plan. These are live bindings: `setPlan` swaps them all when an account loads, before <App>
 * mounts (Boot keys <App> by plan). Read them inside components and functions, never into module-level constants.
 */
export let PLAN: PlanDef = PLANS.sf27;
export let DAYS: PlanDay[];
export let WEEKS: PlanWeek[];
export let TOTAL_PLANNED: number;
export let START: Date;
export let RACE: PlanDay;
export let RACE_DATE: Date;
export let N_WEEKS: number;
export let PHASE_NAMES: string[];
export let PHASE_SHORT: string[];
export let ZONES: Zone[];

const dateCache = new Map<number, Date>();

/** Switch to an account's plan. Missing or unknown ids fall back to the SF plan. */
export function setPlan(id: unknown) {
  PLAN = id === "napa27" ? PLANS.napa27 : PLANS.sf27;
  DAYS = PLAN.days;
  WEEKS = PLAN.weeks;
  TOTAL_PLANNED = PLAN.total;
  START = parseISO(DAYS[0].date);
  RACE = DAYS[DAYS.length - 1];
  RACE_DATE = parseISO(RACE.date);
  N_WEEKS = WEEKS.length;
  PHASE_NAMES = PLAN.phaseNames;
  PHASE_SHORT = PLAN.phaseShort;
  ZONES = PLAN.zones;
  dateCache.clear();
}
setPlan("sf27");

/** The categories this plan uses, in the given order (for legends and filters). */
export const usedCategories = (order: Category[]) => order.filter((c) => DAYS.some((d) => d.cat === c));

export function dateOf(d: PlanDay): Date {
  let v = dateCache.get(d.i);
  if (!v) dateCache.set(d.i, (v = parseISO(d.date)));
  return v;
}
export const clampIdx = (i: number) => Math.max(0, Math.min(DAYS.length - 1, i));
export const dayIndexOf = (date: Date) => diffDays(date, START);
export const weekDays = (n: number) => DAYS.filter((d) => d.week === n);
/** Week number containing `today`, clamped to the plan. */
export const currentWeek = (todayIdx: number) => Math.max(1, Math.min(N_WEEKS, Math.floor(Math.max(todayIdx, 0) / 7) + 1));

type Log = Record<string, LogEntry>;

export const isDone = (log: Log, d: PlanDay) => !!entry(log, d).done;
export function actual(log: Log, d: PlanDay): number {
  const e = entry(log, d);
  if (typeof e.miles === "number" && !isNaN(e.miles)) return e.miles;
  return e.done ? d.miles : 0;
}

export type DayStatus = "done" | "today" | "miss" | "up" | "rest";
/** Past rest days are never "missed" — only sessions are. */
export function status(log: Log, d: PlanDay, todayIdx: number): DayStatus {
  if (isDone(log, d)) return "done";
  if (d.i === todayIdx) return "today";
  if (d.i < todayIdx) return d.cat === "rest" ? "rest" : "miss";
  return "up";
}
export const checkState = (s: DayStatus) => (s === "done" ? "done" : s === "miss" ? "miss" : "todo") as "done" | "miss" | "todo";

export interface WeekStats {
  w: PlanWeek;
  ds: PlanDay[];
  logged: number;
  done: number;
  sessions: number;
  status: "complete" | "progress" | "missed" | "upcoming";
  statusLabel: string;
  isCurrent: boolean;
}
export function weekStats(log: Log, n: number, todayIdx: number): WeekStats {
  const w = WEEKS[n - 1];
  const ds = weekDays(n);
  const sessions = ds.filter((d) => d.cat !== "rest");
  const logged = ds.reduce((s, d) => s + actual(log, d), 0);
  const done = sessions.filter((d) => isDone(log, d)).length;
  const last = ds[ds.length - 1].i;
  const first = ds[0].i;
  let status: WeekStats["status"] = "upcoming";
  let statusLabel = "Upcoming";
  if (done === sessions.length) {
    status = "complete";
    statusLabel = "Complete";
  } else if (last < todayIdx) {
    status = "missed";
    statusLabel = `${sessions.length - done} missed`;
  } else if (first <= todayIdx) {
    status = "progress";
    statusLabel = "In progress";
  }
  return { w, ds, logged, done, sessions: sessions.length, status, statusLabel, isCurrent: todayIdx >= first && todayIdx <= last };
}

export function totals(log: Log, todayIdx: number) {
  let miles = 0, sessionsDone = 0, planTo = 0, longRuns = 0;
  const sessionsTotal = DAYS.filter((d) => d.cat !== "rest").length;
  DAYS.forEach((d) => {
    miles += actual(log, d);
    if (isDone(log, d) && d.cat !== "rest") {
      sessionsDone++;
      if (d.cat === "long" || d.cat === "race") longRuns++;
    }
    if (d.i <= todayIdx) planTo += d.miles;
  });
  // Streak: consecutive sessions done, ending today (or yesterday if today isn't logged yet). Rest days don't break it.
  let streak = 0;
  let i = clampIdx(todayIdx);
  if (todayIdx >= DAYS.length) i = DAYS.length - 1;
  if (todayIdx >= 0 && todayIdx < DAYS.length && !isDone(log, DAYS[i])) i--;
  while (i >= 0) {
    const d = DAYS[i];
    if (isDone(log, d)) streak++;
    else if (d.cat !== "rest") break;
    i--;
  }
  return { miles, sessionsDone, sessionsTotal, planTo, longRuns, streak, adherence: planTo > 0 ? miles / planTo : 0 };
}

/** Split "35 min Full-Body Circuit (3 rounds …): 1) A, 2) B" into an intro and numbered items. */
export function parseCircuit(desc: string): { intro: string; items: string[] } | null {
  if (!/\b1\)/.test(desc)) return null;
  const at = desc.search(/\b1\)/);
  const intro = desc.slice(0, at).replace(/[:\s]+$/, "");
  const items = desc
    .slice(at)
    .split(/,?\s*\b\d\)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  return { intro, items };
}
