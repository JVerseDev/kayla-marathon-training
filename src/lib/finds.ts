import { EVERYDAY_FINDS, STOPS } from "../data/petRoad";
import { addDays, iso, parseISO } from "./dates";
import type { Activity, Home } from "./pet";
import type { Arrival } from "./petRoad";
import { seeded } from "./seeded";

/**
 * What the pet found on yesterday's walk. Pure: worked out from everyone's steps, never stored. The most either of you
 * walked counts, one thing a day, and it only shows once the day is over, so it never changes while you're still walking.
 */

export const FIND_STEPS = 5000;
export const FAR_STEPS = 10000;

export interface Find {
  id: string;
  /** The day of the walk. It's home the next morning. */
  day: string;
  /** The first one of its kind. */
  first: boolean;
}

export function findsOf(home: Home, activity: Activity[], arrivals: Arrival[], today: string): Find[] {
  const steps = new Map<string, number>();
  activity.forEach((a) => a.date >= home.startedOn && a.date < today && steps.set(a.date, Math.max(steps.get(a.date) ?? 0, a.steps)));
  const got = new Set<string>();
  const out: Find[] = [];
  for (let d = parseISO(home.startedOn), day = iso(d); day < today; d = addDays(d, 1), day = iso(d)) {
    const n = steps.get(day) ?? 0;
    if (n < FIND_STEPS) continue;
    let id: string | undefined;
    if (n >= FAR_STEPS) {
      // From the stretch it's on, or one it passed without finding anything: nobody misses out for good.
      const on = Math.min(STOPS.length - 1, arrivals.filter((a) => a.date < day).length);
      id = [on, ...STOPS.keys()].filter((i) => i <= on).map((i) => STOPS[i].find).find((f) => !got.has(f));
    }
    id ??= EVERYDAY_FINDS[Math.floor(seeded(`find ${home.id} ${day}`) * EVERYDAY_FINDS.length)];
    out.push({ id, day, first: !got.has(id) });
    got.add(id);
  }
  return out;
}
