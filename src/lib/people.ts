import type { SceneId } from "../data/petCatalog";
import type { Outfit, PersonId } from "../design-system/pixel/people";
import type { HomeLayout } from "../design-system/pixel/home";
import { homeAt, homeDay } from "./homeTime";
import type { RaceWeek } from "./yard";

/**
 * When Kayla and Jan show up themselves. Only at special moments, never on an ordinary day. Pure and never stored: it
 * comes from the date at home, the races, the birthdays and the pet's trips, so both phones agree.
 */

/* ---------- New Year ---------- */

/** The welcome still plays on the days up to this one, for whoever opens the app later. */
const WELCOME_TILL = "01-03";
/** It starts this long before midnight, so the count ends right on it. Milliseconds. */
export const COUNT = 3000;

/** The year to welcome right now, if any: from the count on December 31 until the evening of January 3. */
export function yearToWelcome(tz: string, now: number): number | undefined {
  // Three seconds ahead, it's already the new year.
  const day = homeDay(tz, now + COUNT);
  return day.slice(5) <= WELCOME_TILL ? Number(day.slice(0, 4)) : undefined;
}
/** When the next count starts. */
export const nextCount = (tz: string, now: number) => {
  const year = Number(homeDay(tz, now + COUNT).slice(0, 4)) + 1;
  return homeAt(tz, `${year}-01-01`, 0) - COUNT;
};
/** Midnight at home, at the start of this year. */
export const midnightOf = (tz: string, year: number) => homeAt(tz, `${year}-01-01`, 0);

/* ---------- who is who ---------- */

/** The one of them with this name in the home. `me` is who uses this phone: the playground calls them “You”. */
export function personOf(name: string | undefined, me?: string): PersonId | undefined {
  const n = (name === "You" ? me : name)?.trim().split(/\s/)[0].toLowerCase();
  return n === "kayla" || n === "jan" ? n : undefined;
}
export const otherOf = (who: PersonId): PersonId => (who === "jan" ? "kayla" : "jan");

/* ---------- races ---------- */

/** Whose race it is. Any other race belongs to whoever has it in their plan. */
export function runnerOf(race: Pick<RaceWeek, "id" | "by">, members: Array<{ id: string; name: string }>, me?: string): PersonId | undefined {
  if (race.id === "napa") return "jan";
  if (race.id === "sf") return "kayla";
  return personOf(members.find((m) => m.id === race.by)?.name, me);
}

/* ---------- where they are ---------- */

export type Why = "newyear" | "birthday" | "raceweek" | "raceday" | "home";
export interface Together {
  why: Why;
  /** One moment, so a phone knows whether it has said hello yet. */
  day: string;
  scene: SceneId;
  outfit: Outfit;
  /** New Year: the year that's coming, or has just begun. */
  year: number;
  /** Still the old year. */
  eve: boolean;
  /** Party hats, and whose day it is. */
  star?: PersonId;
  /** Who runs. The other one cheers. */
  runner?: PersonId;
  /** The race is run and logged. */
  done?: boolean;
}
/** What else is special today. */
export interface Special {
  race?: { date: string; done?: boolean; runner?: PersonId };
  /** Whose birthday it is. */
  star?: PersonId;
  /** The pet came home from a friend today. */
  home?: boolean;
}
/** Where they are on this day (at home), and what they wear: one place at a time, the rarest reason first. `undefined` on an ordinary day. */
export function togetherOn(day: string, { race, star, home }: Special = {}): Together | undefined {
  const year = Number(day.slice(0, 4));
  if (race?.runner && race.date === day) return { why: "raceday", day: `race ${day}`, scene: "yard", outfit: "race", year, eve: false, runner: race.runner, done: race.done };
  if (star) return { why: "birthday", day, scene: "room", outfit: "photo", year, eve: false, star };
  if (home) return { why: "home", day, scene: "room", outfit: "photo", year, eve: false };
  const md = day.slice(5);
  const eve = md === "12-31";
  if (eve || md === "01-01") return { why: "newyear", day, scene: "yard", outfit: "winter", year: year + (eve ? 1 : 0), eve };
  if (race?.runner && race.date > day) return { why: "raceweek", day: `week ${race.date}`, scene: "yard", outfit: "race", year, eve: false, runner: race.runner };
}
/** Their place, side by side behind the pet: the middle between them, and the line they stand on. In the room by the wall, so the pet never covers their faces. */
export const theirSpot = (l: HomeLayout) => {
  if (l.scene === "room") return { x: l.pet.x, y: l.floor + 6 };
  const gate = l.stands?.gate?.[0];
  return { x: gate?.x ?? l.pet.x, y: (gate?.y ?? l.floor + 17) - 2 };
};
/** The yard is so low that its buttons would cover their faces. */
export const isLow = (l: HomeLayout) => l.scene === "yard" && l.floor < 62;
/** The same place with the buttons over it. In a low yard they stand beside the pet, under them. */
export const theirSpotUnder = (l: HomeLayout) => (isLow(l) ? { x: l.w - 30, y: Math.max(112, l.floor + 48) } : theirSpot(l));
/** The room the two of them take there. */
export const THEIR_SIZE = { w: 56, h: 50 };
/** The ground nobody else takes: their place, and in race week the way they jog. */
export function theirGround(t: Together, l: HomeLayout) {
  const at = theirSpotUnder(l);
  const [out, back] = t.why === "raceweek" || (t.why === "raceday" && !t.done) ? lapsOf(t, l.w, at.x) : [0, 0];
  return [{ ...at, x: at.x + Math.round((out + back) / 2), w: THEIR_SIZE.w + out - back, h: THEIR_SIZE.h }];
}
/** How far they jog, to the right and (below zero) to the left: together to the side with more room, on race day the runner away from the other one. Without room, on the spot. */
export function lapsOf(t: Pick<Together, "why" | "runner">, w: number, x: number): [right: number, left: number] {
  const free = (n: number, most: number) => (n < 8 ? 0 : Math.min(most, Math.round(n)));
  const right = w - 28 - x;
  const left = x - 28;
  if (t.why === "raceday") return t.runner === "kayla" ? [free(right, 18), 0] : [0, -free(left, 18) || 0];
  return right >= left ? [free(right, 18), 0] : [0, -free(left, 18) || 0];
}
/** While they welcome the pet home, one on each side of it: this far from its middle. */
export const WELCOME_AT = 29;
export const welcomeSpots = (l: HomeLayout) => [-1, 1].map((s) => ({ x: l.pet.x + s * WELCOME_AT, y: l.pet.y, w: 26, h: 44 }));
