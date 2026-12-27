import type { GameId } from "../../../data/petGames";
import { RULES } from "../../../lib/games";
import type { Base } from "../../../lib/games/core";
import { balloonScreen } from "./balloon";
import { copycatScreen } from "./copycat";
import { dashScreen } from "./dash";
import { dropScreen } from "./drop";
import { fetchScreen } from "./fetch";
import type { Screen } from "./paint";
import { stackScreen } from "./stack";
import { trailScreen } from "./trail";

const SCREENS: { [K in GameId]: Screen<ReturnType<(typeof RULES)[K]["start"]>> } = {
  dash: dashScreen,
  stack: stackScreen,
  balloon: balloonScreen,
  copycat: copycatScreen,
  fetch: fetchScreen,
  drop: dropScreen,
  trail: trailScreen,
};
/** The painter of each game. */
export const screenOf = (game: GameId) => SCREENS[game] as unknown as Screen<Base>;
