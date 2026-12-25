import { GAMES, gameById, type GameId, type GameInfo } from "../data/petGames";
import { addDays, iso, parseISO } from "./dates";
import type { PetEvent } from "./pet";

/** Today's mini-game, what it pays, and reading saved games. The games' own rules are in lib/games. */

/** Treats for one coin, and the most coins one game can win. */
export const TREATS_PER_COIN = 5;
export const COINS_MAX = 10;
export const coinsFor = (treats: number) => Math.min(COINS_MAX, Math.floor(treats / TREATS_PER_COIN));

/** The game of the day: the same one every week on that day. */
export const gameOn = (day: string): GameInfo => GAMES.find((g) => g.day === parseISO(day).getDay())!;
export const gameAfter = (day: string): GameInfo => gameOn(iso(addDays(parseISO(day), 1)));

/** `balloon:44` → its game and treats. Games from before scores were saved were all Treat Dash. */
export function played(e: PetEvent): { game: GameId; treats?: number } | undefined {
  if (e.kind !== "play" || e.item?.startsWith("relay")) return;
  const [id, n] = (e.item ?? "dash").split(":");
  const game = gameById(id)?.id;
  return game && { game, treats: n === undefined ? undefined : Number(n) || 0 };
}
/** Someone's own best. */
export const bestOf = (events: PetEvent[], game: GameId, me: string) =>
  events.reduce((best, e) => {
    const p = e.userId === me ? played(e) : undefined;
    return p?.game === game ? Math.max(best, p.treats ?? 0) : best;
  }, 0);
