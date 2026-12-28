import { GAMES, type GameId } from "../data/petGames";
import { addDays, iso, parseISO } from "./dates";
import type { Twist } from "./games/core";
import type { Home, PetEvent } from "./pet";
import { LIGHTS, coinsFor, played } from "./petPlays";
import { mondayOf } from "./petRoad";

/**
 * The Arcade: lights, stars, trophies, the week's twist and the Sunday duet. Pure, and worked out from the rounds that were
 * played, never stored. House rules: a light never goes out, nobody sees the other person's, and stars and duets never say who won how many.
 */

/* ---------- tuning ---------- */

/** A strong round wins this many coins at the lights it's played with. */
export const STRONG = 8;
/** Strong rounds for the next light, on at least this many days. */
export const LIGHT_ROUNDS = 3;
export const LIGHT_DAYS = 2;
/** Treats for the first star, the same at every light. */
export const STAR_TREATS = 25;
/** Stars in one game, both of you together, for a bronze, silver and gold trophy. */
export const TROPHY_STARS = [5, 30, 90];
/** Treats that fill the Sunday bar, with two and alone. */
export const DUET_TREATS = { pair: 80, solo: 45 };
/** From this day on a duet takes a round from each of you. Sundays before it keep the old rule (one could fill it alone): never change this date. */
const BOTH_FROM = "2026-12-28";

/* ---------- lights ---------- */

const inOrder = (events: PetEvent[]) => [...events].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1));

export interface Lights {
  on: number;
  /** Strong rounds since the last light came on. */
  strong: number;
  /** Enough rounds, but all on one day: the light comes on with the next strong round on another day. */
  waits: boolean;
}
/** How many lights someone has on one machine. Only that game's own weekday counts. */
export function lightsOf(events: PetEvent[], game: GameId, me: string): Lights {
  let on = 1;
  let rounds = 0;
  let days = new Set<string>();
  for (const e of inOrder(events)) {
    const r = e.userId === me ? played(e) : undefined;
    if (!r || r.game !== game || r.fun || r.treats === undefined) continue;
    // A round with more lights is proof that they were on, even if the rounds before it haven't arrived from another phone yet.
    if (r.light > on) (on = r.light), (rounds = 0), (days = new Set());
    if (r.light < on || on >= LIGHTS || coinsFor(r.treats, game, on) < STRONG) continue;
    rounds++;
    days.add(e.day);
    if (rounds >= LIGHT_ROUNDS && days.size >= LIGHT_DAYS) on++, (rounds = 0), (days = new Set());
  }
  return { on, strong: Math.min(rounds, LIGHT_ROUNDS), waits: rounds >= LIGHT_ROUNDS };
}

/* ---------- stars and trophies ---------- */

/** 25 treats, the game's own feat, a strong round. */
export type Stars = [treats: boolean, feat: boolean, strong: boolean];
export const NO_STARS: Stars = [false, false, false];
export const starsFor = (game: GameId, treats: number, light: number, feat: boolean): Stars => [treats >= STAR_TREATS, feat, coinsFor(treats, game, light) >= STRONG];
export const addStars = (a: Stars, b: Stars): Stars => [a[0] || b[0], a[1] || b[1], a[2] || b[2]];
export const countStars = (s: Stars) => s.filter(Boolean).length;

/** Someone's stars on one day: every round that day adds to them. */
export const starsOf = (events: PetEvent[], game: GameId, me: string, day: string): Stars =>
  events.reduce<Stars>((s, e) => {
    const r = e.userId === me && e.day === day ? played(e) : undefined;
    return r && r.game === game && !r.fun ? addStars(s, starsFor(game, r.treats ?? 0, r.light, r.feat)) : s;
  }, NO_STARS);

export interface Trophy {
  game: GameId;
  /** Stars from everyone in the home. */
  stars: number;
  /** 0 = not yet, then bronze, silver, gold. */
  metal: number;
  /** Stars for the next one. */
  next?: number;
}
export function trophiesOf(events: PetEvent[]): Trophy[] {
  const by = new Map<string, Stars>();
  events.forEach((e) => {
    const r = played(e);
    if (!r || r.fun) return;
    const key = `${r.game} ${e.day} ${e.userId}`;
    by.set(key, addStars(by.get(key) ?? NO_STARS, starsFor(r.game, r.treats ?? 0, r.light, r.feat)));
  });
  const total = new Map<string, number>();
  by.forEach((s, key) => total.set(key.split(" ")[0], (total.get(key.split(" ")[0]) ?? 0) + countStars(s)));
  return GAMES.map(({ id }) => {
    const stars = total.get(id) ?? 0;
    const metal = TROPHY_STARS.filter((n) => stars >= n).length;
    return { game: id, stars, metal, next: TROPHY_STARS[metal] };
  });
}
/** The piece for the shelf. There is one of each: silver takes the place of bronze, wherever it stands. */
export const trophyId = (game: GameId, metal: number) => `tr-${game}-${metal}`;

/* ---------- the week's twist ---------- */

const TURN: Twist[] = ["wind", "gold", "night"];
/** Weeks are counted from here. */
const FIRST = "2026-11-02";
const twists = new Map<string, Twist>();
/** The first week of every month is plain; the others take turns. The same for everyone, from the date alone. */
export function twistOf(day: string): Twist {
  const monday = mondayOf(day);
  if (monday < FIRST) return "plain";
  const plain = (m: string) => Number(m.slice(8)) <= 7;
  if (!twists.has(monday)) {
    let n = 0;
    for (let m = FIRST; m < monday; m = iso(addDays(parseISO(m), 7))) if (!plain(m)) n++;
    twists.set(monday, plain(monday) ? "plain" : TURN[n % TURN.length]);
  }
  return twists.get(monday)!;
}

/* ---------- the Sunday duet ---------- */

export interface Duet {
  day: string;
  /** Everyone's treats together. It never says who won how many. */
  total: number;
  goal: number;
  /** Everyone who sings along, and whether they've played a round yet. Only that, never how many treats. */
  voices: { id: string; in: boolean }[];
  /** Enough treats, but someone hasn't played yet. */
  waits: boolean;
  full: boolean;
}
const isSunday = (day: string) => parseISO(day).getDay() === 0;
/** One Sunday's bar, or nothing on other days. */
export function duetOn({ home, events }: { home: Home; events: PetEvent[] }, day: string): Duet | undefined {
  if (!isSunday(day)) return;
  const members = home.members.filter((m) => m.joinedOn <= day);
  const goal = members.length > 1 ? DUET_TREATS.pair : DUET_TREATS.solo;
  const came = new Set<string>();
  const total = events.reduce((n, e) => {
    const r = e.day === day ? played(e) : undefined;
    if (!r || r.fun) return n;
    came.add(e.userId);
    return n + (r.treats ?? 0);
  }, 0);
  const voices = members.map((m) => ({ id: m.id, in: came.has(m.id) }));
  const waits = day >= BOTH_FROM && total >= goal && voices.some((v) => !v.in);
  return { day, total, goal, voices, waits, full: total >= goal && !waits };
}
/** Every Sunday someone played, oldest first. */
export const duets = (world: { home: Home; events: PetEvent[] }): Duet[] =>
  [...new Set(world.events.filter((e) => e.kind === "play" && isSunday(e.day)).map((e) => e.day))].sort().map((d) => duetOn(world, d)!);
/** The claim that collects the gift. It was the relay's prize, which nobody could play for; it pays the same. */
export const duetClaim = (day: string) => `relay:${day}`;
