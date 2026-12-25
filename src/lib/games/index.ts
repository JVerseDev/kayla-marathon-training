import type { GameId } from "../../data/petGames";
import { balloon } from "./balloon";
import { copycat } from "./copycat";
import { dash } from "./dash";
import { drop } from "./drop";
import { fetch } from "./fetch";
import { stack } from "./stack";
import { trail } from "./trail";

/** The rules of all seven, by id. Picking today's game and reading old scores is in lib/petPlays.ts, so the app stays small until someone plays. */
export const RULES = { dash, stack, balloon, copycat, fetch, drop, trail };

/** Which layout to play. Playing again that day repeats it, except the Trail Map: a solved map is no fun twice. */
export const layoutOf = (game: GameId, day: string, playsToday: number) => (game === "trail" ? `${day}:${playsToday}` : day);
