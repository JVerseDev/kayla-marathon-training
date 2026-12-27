import { FREE_WEEK, RIBBONS } from "../data/petRibbons";
import { diffDays, parseISO } from "./dates";
import type { Activity, Home } from "./pet";
import { mondayOf } from "./petRoad";

/**
 * Ribbons come from training only. Like growth and coins they're worked out from what people did, never stored, so
 * undoing a workout takes its ribbon back. One purse for the home: nothing here ranks or compares.
 */
export interface Ribbon {
  /** Same ribbon, same key, on every phone. */
  key: string;
  userId: string;
  /** The day it was earned. */
  day: string;
  why: keyof typeof RIBBONS;
  n: number;
}

const trained = (a: Activity) => !!a.result && a.result !== "clover";

/** Every ribbon earned since the home began, oldest first. */
export function ribbonsOf(home: Home, activity: Activity[], today: string): Ribbon[] {
  const out: Ribbon[] = [];
  home.members.forEach(({ id: userId, joinedOn }) => {
    const from = joinedOn > home.startedOn ? joinedOn : home.startedOn;
    const days = activity.filter((a) => a.userId === userId && a.date >= from);
    const weeks = new Map<string, Activity[]>();
    days.forEach((a) => {
      const mon = mondayOf(a.date);
      weeks.set(mon, [...(weeks.get(mon) ?? []), a]);
      if (a.date > today || !trained(a)) return;
      if (a.cat === "race") out.push({ key: `race:${a.date}:${userId}`, userId, day: a.date, why: "race", n: RIBBONS.race });
      if (a.cat === "long") out.push({ key: `long:${a.date}:${userId}`, userId, day: a.date, why: "long", n: RIBBONS.long });
    });
    weeks.forEach((list, monday) => {
      const done = list.filter((a) => a.date <= today && trained(a)).sort((a, b) => (a.date < b.date ? -1 : 1));
      const planned = list.filter((a) => a.plan === "session");
      let day: string | undefined;
      if (planned.length) {
        // Only a week we know all of (each phone writes its plan down two weeks ahead).
        const first = from > monday ? from : monday;
        const known = list.filter((a) => a.plan !== "none").length === 7 - diffDays(parseISO(first), parseISO(monday));
        // In the week someone joins, the days before don't count, but one workout isn't a week.
        const whole = from <= monday || planned.length >= FREE_WEEK;
        if (known && whole && planned.every((a) => a.date <= today && trained(a))) day = done[done.length - 1].date;
      } else day = done[FREE_WEEK - 1]?.date;
      if (day) out.push({ key: `week:${monday}:${userId}`, userId, day, why: "week", n: RIBBONS.week });
    });
  });
  return out.sort((a, b) => (a.day === b.day ? (a.key < b.key ? -1 : 1) : a.day < b.day ? -1 : 1));
}
export const countRibbons = (list: Ribbon[]) => list.reduce((s, r) => s + r.n, 0);
