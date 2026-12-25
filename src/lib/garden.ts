import type { BloomState, Species } from "../design-system";
import type { Category, PlanDay } from "../data/types";
import { entry, type LogEntry } from "../state/log";
import { DAYS, actual, isDone } from "./plan";

type Log = Record<string, LogEntry>;

/** Each workout category grows its own doodle flower. */
export const SPECIES: Record<Category, Species> = {
  easy: "buttercup",
  long: "rose",
  quality: "tulip",
  recovery: "sprig",
  pilates: "daisy",
  speed: "tulip",
  strength: "daisy",
  rest: "buttercup",
  race: "star",
};

/** Miles over plan that count as "above & beyond" (or 10% over, whichever is smaller). */
const BONUS_MI = 0.5;

/**
 * Flower state for a day:
 * empty (future) · today · seed (missed) · sprout (partial miles) · bloom (full) ·
 * rainbow (beyond plan or bonus) · rest / clover (rest day, checked off).
 */
export function bloomState(log: Log, d: PlanDay, todayIdx: number): BloomState {
  const e = entry(log, d);
  const done = isDone(log, d);
  if (d.cat === "rest") return done ? "clover" : "rest";
  if (!done) {
    if (d.i === todayIdx) return "today";
    return d.i < todayIdx ? "seed" : "empty";
  }
  if (e.bonus) return "rainbow";
  if (d.miles > 0 && typeof e.miles === "number") {
    const a = actual(log, d);
    if (a >= d.miles + Math.min(BONUS_MI, d.miles * 0.1)) return "rainbow";
    if (a < d.miles - 0.05) return "sprout";
  }
  return "bloom";
}

export const STATE_LABEL: Record<BloomState, string> = {
  empty: "Waiting to be planted",
  today: "Plant today",
  seed: "Seed (not done yet)",
  sprout: "Sprout (part of the miles)",
  bloom: "Full bloom",
  rainbow: "Rainbow bloom (above & beyond!)",
  rest: "Rest day",
  clover: "Rest day honored",
};

/** True when the state counts as something grown (for tallies and celebrations). */
export const isGrown = (s: string) => s === "sprout" || s === "bloom" || s === "rainbow";

export function gardenStats(log: Log, todayIdx: number) {
  const c = { sprout: 0, bloom: 0, rainbow: 0, seed: 0, clover: 0, planned: 0 };
  DAYS.forEach((d) => {
    const s = bloomState(log, d, todayIdx);
    if (d.cat !== "rest") c.planned++;
    if (s in c) c[s as keyof typeof c]++;
  });
  const grown = c.sprout + c.bloom + c.rainbow;
  return { ...c, grown, pct: c.planned ? grown / c.planned : 0 };
}

/** Per-week bouquet: every session done → bouquet; all full blooms or better → golden bouquet. */
export function weekBouquet(log: Log, n: number, todayIdx: number): "none" | "bouquet" | "gold" {
  const sessions = DAYS.filter((d) => d.week === n && d.cat !== "rest");
  const states = sessions.map((d) => bloomState(log, d, todayIdx));
  if (!states.every(isGrown)) return "none";
  return states.every((s) => s === "bloom" || s === "rainbow") ? "gold" : "bouquet";
}

/** What went into a week's bouquet: the session days (in order), their states, and miles logged. */
export function weekBouquetSummary(log: Log, n: number, todayIdx: number) {
  const sessions = DAYS.filter((d) => d.week === n && d.cat !== "rest");
  const miles = sessions.reduce((t, d) => t + (d.miles > 0 ? actual(log, d) : 0), 0);
  return {
    kind: weekBouquet(log, n, todayIdx),
    sessions: sessions.map((d) => ({ day: d, state: bloomState(log, d, todayIdx) })),
    miles,
  };
}

/** Bouquets earned that haven't been celebrated yet (or were upgraded to gold), oldest first. */
export function newBouquets(log: Log, todayIdx: number, seen: Record<string, string>, weeks: number): number[] {
  const out: number[] = [];
  for (let n = 1; n <= weeks; n++) {
    const k = weekBouquet(log, n, todayIdx);
    if (k !== "none" && seen[n] !== k && !(seen[n] === "gold" && k === "bouquet")) out.push(n);
  }
  return out;
}
