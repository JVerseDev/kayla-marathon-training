import { DAYS, WEEKS, TOTAL_PLANNED, CONTENT } from "../data/plan.generated";
import type { PlanDay, PlanWeek } from "../data/types";
import { diffDays, parseISO } from "./dates";
import { entry, type LogEntry } from "../state/log";

export { DAYS, WEEKS, TOTAL_PLANNED, CONTENT };
export const START = parseISO(DAYS[0].date);
export const RACE = DAYS[DAYS.length - 1];
export const RACE_DATE = parseISO(RACE.date);
export const N_WEEKS = WEEKS.length;

const dateCache = new Map<number, Date>();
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

export const PHASE_NAMES = ["", "Aerobic Base & Exam", "Hills & Exam Peak", "Volume Build", "Peak Specificity", "Taper & Race"];
export const PHASE_SHORT = ["", "Base", "Hills", "Build", "Peak", "Taper"];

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

/** Pace zone rows from the overview CSV: [name, hr/rpe, pace, purpose, sfApplication, sessions, feel]. */
export const ZONES = CONTENT.zones.rows.map((r, i) => ({
  n: i + 1,
  name: r[0].replace(/^Zone \d:\s*/, ""),
  hr: r[1],
  pace: r[2],
  purpose: r[3],
  sf: r[4],
  sessions: r[5],
  feel: r[6],
}));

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
