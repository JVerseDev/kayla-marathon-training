import { FRIENDS, friendById } from "../data/petFriends";
import { HOMECOMING, SNACKS_FOR_KEEPSAKE, STOPS, type Stop } from "../data/petRoad";
import { addDays, iso, parseISO } from "./dates";
import type { Activity, Home, PetEvent } from "./pet";

/** The Road to SF. Pure, like lib/pet.ts: worked out from activity and events. */

const STEP_GOAL = 10000;

export interface Arrival {
  stop: Stop;
  /** The day everyone's miles got there. */
  date: string;
}
export interface Road {
  miles: number;
  arrivals: Arrival[];
  next?: Stop;
  /** Road miles left to the next stop. */
  toNext: number;
  /** Progress from the last stop to the next, 0–1. */
  progress: number;
  /** The SF race is done: the pet is back home. */
  home: boolean;
}

/** Workout miles from everyone, plus 1 for each 10,000-step day. `extra`: the playground's, walked yesterday. */
export function roadOf(home: Home, activity: Activity[], today: string, extra = 0): Road {
  const byDay = new Map<string, number>(extra ? [[iso(addDays(parseISO(today), -1)), extra]] : []);
  let homecoming = false;
  activity.forEach((a) => {
    if (a.date < home.startedOn || a.date > today) return;
    const m = a.miles + (a.steps >= STEP_GOAL ? 1 : 0);
    if (m) byDay.set(a.date, (byDay.get(a.date) ?? 0) + m);
    if (a.date === HOMECOMING && a.cat === "race" && a.result) homecoming = true;
  });
  const arrivals: Arrival[] = [];
  let miles = 0;
  [...byDay].sort(([a], [b]) => (a < b ? -1 : 1)).forEach(([date, m]) => {
    miles += m;
    STOPS.forEach((stop) => miles + 1e-6 >= stop.at && !arrivals.some((x) => x.stop.id === stop.id) && arrivals.push({ stop, date }));
  });
  const last = STOPS[STOPS.length - 1];
  // Finishing in San Francisco brings it home from wherever it is.
  if (homecoming && !arrivals.some((x) => x.stop.id === last.id)) arrivals.push({ stop: last, date: HOMECOMING });
  const next = STOPS.find((s) => !arrivals.some((x) => x.stop.id === s.id));
  const from = Math.max(0, ...STOPS.filter((s) => next && s.at < next.at).map((s) => s.at));
  return {
    miles,
    arrivals,
    next,
    toNext: next ? Math.max(0, next.at - miles) : 0,
    progress: next ? Math.min(1, Math.max(0, (miles - from) / (next.at - from))) : 1,
    home: arrivals.some((x) => x.stop.id === last.id),
  };
}

/** Monday of this day's week. */
export const mondayOf = (day: string) => {
  const d = parseISO(day);
  return iso(addDays(d, -((d.getDay() + 6) % 7)));
};

/** The first way friends were going to work: snacks shared with each, one per person per day. A `friend` event is `friend:food`. No screen makes these; visits (lib/visits.ts) took their place. */
export function snacksShared(events: PetEvent[]): Record<string, number> {
  const once = new Set<string>();
  const n: Record<string, number> = {};
  events.forEach((e) => {
    if (e.kind !== "friend" || !e.item) return;
    const id = e.item.split(":")[0];
    const key = id + e.userId + e.day;
    if (!friendById(id) || once.has(key)) return;
    once.add(key);
    n[id] = (n[id] ?? 0) + 1;
  });
  return n;
}
export const keepsakesFrom = (snacks: Record<string, number>) => FRIENDS.filter((f) => (snacks[f.id] ?? 0) >= SNACKS_FOR_KEEPSAKE);
