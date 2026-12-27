import { GAMES, gameById, type GameId, type GameInfo } from "../data/petGames";
import { addDays, iso, parseISO } from "./dates";
import type { PetEvent } from "./pet";

/** Today's mini-game, what it pays, and reading saved rounds. The games' own rules are in lib/games, lights and stars in lib/arcade. */

/** How many lights a machine has: how hard it is. Everyone starts with one. */
export const LIGHTS = 5;
/** Treats for each of the first five coins, at every light. */
export const TREATS_PER_COIN = 5;
export const COINS_MAX = 10;
const EASY_COINS = 5;
/** Treats for each of the last five, by light. One light is what it always was. */
const HARD: Record<GameId, number[]> = {
  dash: [5, 9, 14, 19, 25],
  stack: [5, 7, 9, 11, 13],
  balloon: [5, 8, 11, 14, 17],
  copycat: [5, 6, 7, 8, 9],
  fetch: [5, 6, 7, 8, 8],
  drop: [5, 7, 9, 11, 13],
  trail: [5, 5, 5, 6, 6],
};
/** Treats needed for this many coins. */
export const treatsFor = (coins: number, game: GameId, light = 1) => Math.min(coins, EASY_COINS) * TREATS_PER_COIN + Math.max(0, coins - EASY_COINS) * HARD[game][light - 1];
export function coinsFor(treats: number, game: GameId = "dash", light = 1) {
  let n = 0;
  while (n < COINS_MAX && treats >= treatsFor(n + 1, game, light)) n++;
  return n;
}

/** The game of the day: the same one every week on that day. */
export const gameOn = (day: string): GameInfo => GAMES.find((g) => g.day === parseISO(day).getDay())!;
export const gameAfter = (day: string): GameInfo => gameOn(iso(addDays(parseISO(day), 1)));

export interface Round {
  game: GameId;
  /** Missing in rounds from before scores were saved. */
  treats?: number;
  /** Lights it was played at. */
  light: number;
  /** The game's own feat was done. */
  feat: boolean;
  /** Not the game of the day: no coins, stars or lights. */
  fun: boolean;
}
/** `balloon:44:3:1` → game, treats, lights, feat. Rounds from before the lights end after the treats; the oldest have nothing and were all Treat Dash. */
export function played(e: PetEvent): Round | undefined {
  if ((e.kind !== "play" && e.kind !== "arcade") || e.item?.startsWith("relay")) return;
  const [id, n, light, feat] = (e.item ?? "dash").split(":");
  const game = gameById(id)?.id;
  return game && { game, treats: n === undefined ? undefined : Number(n) || 0, light: Math.max(1, Math.min(LIGHTS, Math.floor(Number(light)) || 1)), feat: feat === "1", fun: e.kind === "arcade" };
}
export const roundItem = (game: GameId, treats: number, light: number, feat: boolean) => `${game}:${treats}:${light}${feat ? ":1" : ""}`;
/** Someone's own best at this many lights. */
export const bestOf = (events: PetEvent[], game: GameId, me: string, light = 1) =>
  events.reduce((best, e) => {
    const p = e.userId === me ? played(e) : undefined;
    return p?.game === game && p.light === light ? Math.max(best, p.treats ?? 0) : best;
  }, 0);
