import { ribbonThing } from "../data/petRibbons";
import { glows } from "../design-system/pixel/decor";
import type { RoomPlaces } from "../data/petCatalog";
import { parseISO } from "./dates";
import { homeAt, nextDay } from "./homeTime";
import type { Activity, Home, PetEvent } from "./pet";
import type { WeatherKind } from "./weather";

/**
 * The rare guests' moments. Pure: from the plan, what was done, what stands out and the weather somebody's phone wrote
 * down (`sky` events), so both phones agree. A moment that's there brings its guest for certain; how often, and where they
 * sit, is up to lib/visits.ts.
 */

/** Days between two visits of the same rare guest. */
export const RARE_REST = 6;
/** Without fog or rain for this many days, a gray sky will do. */
export const DROUGHT = 21;
const EVENING = 20;
/** Friday, as `Date` counts them. */
const FIGHT_NIGHT = 5;
export const isFightNight = (day: string) => parseISO(day).getDay() === FIGHT_NIGHT;
const MIN = 60000;

/* ---------- the sky, as somebody saw it ---------- */

/** What's worth writing down. Only the word is saved, never where the phone was. */
export type SkyKind = "fog" | "rain" | "gray";
export const skyKind = (w: WeatherKind): SkyKind | undefined => (w === "fog" ? "fog" : w === "rain" || w === "storm" ? "rain" : w === "cloudy" ? "gray" : undefined);
/** `2027-03-02m:fog`: once for each visiting time, whoever saw it first. */
export const skyItem = (slot: string, kind: SkyKind) => `${slot}:${kind}`;
export type Skies = Map<string, number>;
export function skiesOf(events: PetEvent[]): Skies {
  const out: Skies = new Map();
  events.forEach((e) => {
    if (e.kind === "sky" && e.item && /^\d{4}-\d\d-\d\d[mae]:(fog|rain|gray)$/.test(e.item) && !out.has(e.item)) out.set(e.item, new Date(e.at).getTime());
  });
  return out;
}

/* ---------- New Year ---------- */

/** December 31 to January 7, at home: the gate is open, and the royal couple may come. */
export const isNewYear = (day: string) => day.slice(5) >= "12-31" || day.slice(5) <= "01-07";
export const NEW_YEAR_ENDS = "January 7";

/* ---------- moments ---------- */

export interface RareWorld {
  home: Home;
  activity: Activity[];
  /** Days on which everyone met their goal. */
  team: Set<string>;
  skies: Skies;
  /** Days in a race week. */
  race: (day: string) => boolean;
  /** From when, between two moments, the pet had something on its face. */
  disguised: (from: number, to: number) => number | undefined;
}
export interface RareSlot {
  day: string;
  time: "m" | "a" | "e";
  /** From when somebody could come at all, and when this visiting time ends. */
  from: number;
  to: number;
  /** No fog or rain for too long. */
  drought: boolean;
  /** What was put on the plate for this visiting time, and when. */
  plates: Array<{ food: string; at: number }>;
}
export interface RareMoment {
  /** When it's known to be there. */
  at: number;
  /** What has to stand somewhere at home, too. */
  needs?: (id: string) => boolean;
}

/** When everyone had met their goal that day. Steps don't say when: then it's known the next morning. */
function teamAt({ home, activity, team }: RareWorld, day: string): number {
  if (!team.has(day)) return Infinity;
  const at = home.members
    .filter((m) => m.joinedOn <= day)
    .map((m) => {
      const a = activity.find((x) => x.userId === m.id && x.date === day);
      if (a?.plan === "rest") return 0;
      return a?.result && a.doneAt ? new Date(a.doneAt).getTime() : Infinity;
    });
  return Math.max(...at);
}

const isRibbonThing = (id: string) => id.startsWith("rb-") && !!ribbonThing(id);

/** Whether this guest's moment comes in this visiting time, and when. */
export function momentFor(id: string, w: RareWorld, s: RareSlot): RareMoment | undefined {
  const sky = (kind: SkyKind) => w.skies.get(skyItem(s.day + s.time, kind));
  const seen = (kind: SkyKind) => sky(kind) ?? (s.drought ? sky("gray") : undefined);
  /** Its dish is out. */
  const dish = (food: string): RareMoment | undefined => {
    const p = s.plates.find((x) => x.food === food && x.at < s.to);
    return p && { at: Math.max(s.from, p.at) };
  };
  switch (id) {
    case "horang":
      return isNewYear(s.day) ? dish("tteokguk") : undefined;
    case "nacho":
      return s.time === "e" && isFightNight(s.day) ? dish("elote") : undefined;
    case "pooh":
      return dish("honeypot");
    case "hana": {
      const at = s.time === "e" ? w.disguised(s.from, s.to) : undefined;
      return at === undefined ? undefined : { at };
    }
    case "karl": {
      const at = s.time === "m" ? seen("fog") : undefined;
      return at === undefined ? undefined : { at };
    }
    case "duck": {
      const at = seen("rain");
      return at === undefined ? undefined : { at, needs: (x) => x === "rb-umbrella" };
    }
    case "owl":
      return s.time === "e" ? { at: homeAt(w.home.tz, s.day, EVENING), needs: glows } : undefined;
    case "tortoise": {
      const rests = w.activity.filter((a) => a.date === s.day && a.result === "clover").map((a) => (a.doneAt ? new Date(a.doneAt).getTime() : 0));
      return rests.length ? { at: Math.min(...rests) } : undefined;
    }
    case "otter": {
      const today = teamAt(w, s.day);
      if (today < s.to) return { at: today, needs: isRibbonThing };
      // Both done late, or by steps alone: it hears about it the next morning.
      const before = nextDay(s.day, -1);
      return s.time === "m" && w.team.has(before) && teamAt(w, before) > homeAt(w.home.tz, before, 21.5) ? { at: s.from, needs: isRibbonThing } : undefined;
    }
    case "mayor":
      return w.race(s.day) ? { at: s.from } : undefined;
  }
}
/** Too late to still drop by. */
export const LAST_CALL = 30 * MIN;

/** Everything that stands at home, for `needs`. */
export const standing = (room: RoomPlaces) => Object.values(room);
