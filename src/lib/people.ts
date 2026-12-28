import type { SceneId } from "../data/petCatalog";
import type { Outfit } from "../design-system/pixel/people";
import type { HomeLayout } from "../design-system/pixel/home";
import { homeAt, homeDay } from "./homeTime";

/**
 * When Kayla and Jan show up themselves. Only at special moments, never on an ordinary day. Pure and never stored: it
 * comes from the date at home, so both phones agree.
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

/* ---------- where they are ---------- */

export interface Together {
  why: "newyear";
  /** The day it is, so a phone knows whether it has said hello yet. */
  day: string;
  scene: SceneId;
  outfit: Outfit;
  /** The year that's coming, or has just begun. */
  year: number;
  /** Still the old year. */
  eve: boolean;
}
/** Where they are on this day (at home), and what they wear. `undefined` on an ordinary day. */
export function togetherOn(day: string): Together | undefined {
  const md = day.slice(5);
  if (md !== "12-31" && md !== "01-01") return;
  const eve = md === "12-31";
  return { why: "newyear", day, scene: "yard", outfit: "winter", year: Number(day.slice(0, 4)) + (eve ? 1 : 0), eve };
}
/** Their place, side by side behind the pet: the middle between them, and the line they stand on. */
export const theirSpot = (l: HomeLayout) => {
  const gate = l.stands?.gate?.[0];
  return { x: gate?.x ?? l.pet.x, y: (gate?.y ?? l.floor + 17) - 2 };
};
/** The same place in the yard with its buttons. On a very low screen those would cover their faces, so they stand beside the pet, under them. */
export const theirSpotUnder = (l: HomeLayout) => (l.floor < 62 ? { x: l.w - 30, y: Math.max(112, l.floor + 48) } : theirSpot(l));
/** The room the two of them take there. */
export const THEIR_SIZE = { w: 56, h: 50 };
