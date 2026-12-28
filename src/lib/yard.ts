import { RACE_MEDALS, YARD, type SceneId } from "../data/petCatalog";
import { homeAt, homeDay, localHour, nextDay } from "./homeTime";
import { bought, type Activity, type Home, type Mood, type PetEvent } from "./pet";
import { seeded } from "./seeded";

/**
 * The yard: when you can go out there, and when the pet does. Pure and never stored, like the rest: both phones work out
 * the same pet at the same side of the door.
 */

/* ---------- tuning ---------- */

/** The gate is open for everyone from this many days before a race. */
export const RACE_DAYS = 6;
/** The pet decides anew this often, in minutes. */
const TURN = 40;
/** Hours in which it may be outside. */
const FROM = 8;
const TO = 20;
/** How likely it is outside: by itself, for each toy out there (three at most), and when a friend is there. */
const OUTSIDE = { alone: 0.34, toy: 0.07, friend: 0.2 };

/* ---------- the gate ---------- */

export interface RaceWeek {
  /** Race day. */
  date: string;
  id: "napa" | "sf" | "race";
  name: string;
  /** Whose race it is. */
  by?: string;
  /** It's run, and logged. */
  done?: boolean;
}
export function raceOf(race: Pick<Activity, "date" | "userId" | "result">): RaceWeek {
  const id = RACE_MEDALS[race.date] === "medal-napa" ? "napa" : RACE_MEDALS[race.date] === "medal-sf" ? "sf" : "race";
  return { date: race.date, id, name: id === "napa" ? "Napa Valley" : id === "sf" ? "San Francisco" : "Race week", by: race.userId, done: !!race.result };
}
/** The race that's at most a week ahead. Both plans are written down two weeks before, so both phones know. */
export function raceWeekOf(activity: Activity[], day: string): RaceWeek | undefined {
  const last = nextDay(day, RACE_DAYS);
  const race = activity.find((a) => a.cat === "race" && a.date >= day && a.date <= last);
  return race && raceOf(race);
}
/** The finish line still plays on this many days after the race, for whoever opens the app later. */
export const FINISH_DAYS = 3;
/** A finished race whose finish line may still be shown. A race nobody logged isn't mentioned at all. */
export function finishedRace(activity: Activity[], day: string): RaceWeek | undefined {
  const first = nextDay(day, -FINISH_DAYS);
  const race = activity.filter((a) => a.cat === "race" && a.result && a.date <= day && a.date >= first).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  return race && raceOf(race);
}
/** Since when the yard is yours. The playground can simply own it. */
export function yardSince(events: PetEvent[], owned: Set<string>): number | undefined {
  if (!owned.has(YARD.id)) return;
  const e = events.find((e) => e.kind === "buy" && bought(e).id === YARD.id);
  return e ? new Date(e.at).getTime() : 0;
}

/* ---------- in or out ---------- */

export interface Whereabouts {
  home: Home;
  mood: Mood;
  /** The yard is yours, or the gate is open. */
  open: boolean;
  /** Toys standing out there, and whether a friend is. */
  toys: number;
  friend: boolean;
}
/** Which side of the door the pet is on right now, and when it thinks about it again. */
export function petScene({ home, mood, open, toys, friend }: Whereabouts, now: number): SceneId {
  if (!open || (mood !== "happy" && mood !== "ok")) return "room";
  const hour = localHour(home.tz, now);
  if (hour < FROM || hour >= TO) return "room";
  const day = homeDay(home.tz, now);
  const turn = Math.floor((hour * 60) / TURN);
  const likes = OUTSIDE.alone + OUTSIDE.toy * Math.min(3, toys) + (friend ? OUTSIDE.friend : 0);
  return seeded(`out ${home.id} ${day} ${turn}`) < likes ? "yard" : "room";
}
/** The moment it next makes up its mind. */
export const nextTurn = (home: Home, now: number) => {
  const turn = Math.floor((localHour(home.tz, now) * 60) / TURN) + 1;
  return homeAt(home.tz, homeDay(home.tz, now), (turn * TURN) / 60);
};
