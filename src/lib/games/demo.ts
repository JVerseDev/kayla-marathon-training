import type { GameId } from "../../data/petGames";
import { ahead, gateMid, GATE_W, type BalloonState } from "./balloon";
import { wanted, type CopycatState } from "./copycat";
import { idle, type Base, type Input } from "./core";
import { dashSpeed, type DashState } from "./dash";
import { fallX, hidden, type DropState } from "./drop";
import type { FetchState } from "./fetch";
import { STACK, slide, topX, type StackState } from "./stack";
import { cellMid, type TrailState } from "./trail";

/** A machine plays itself while nobody's on it: good enough to look at, not to win. The careful players are in scripts/test-pet-games.mjs. */
type Hand<S> = () => (s: S) => Partial<Input>;

const HANDS: { [K in GameId]: Hand<never> } = {
  dash: (() => {
    let up = 0;
    let last = -1;
    return (s: DashState) => {
      const o = s.things.find((x) => !x.done && x.kind !== "branch" && x.at > last && x.at - s.p < 40 / dashSpeed(s.pace, x.at));
      if (o) (last = o.at), (up = s.t + 0.25);
      return { tap: !!o, held: s.t < up };
    };
  }) as Hand<never>,
  stack: (() => (s: StackState) => ({ tap: s.now.falling <= 0 && s.t > s.now.since + 0.4 && Math.abs(slide(s, s.t) - topX(s, s.t + STACK.fall)) < 1.5 })) as Hand<never>,
  balloon: (() => (s: BalloonState) => {
    const g = s.gates.find((x) => ahead(s.drift, x.at, s.t) > -GATE_W / 2 - 6);
    return { held: s.y + s.vy * 0.17 > (g ? gateMid(g, s.t) : 96) };
  }) as Hand<never>,
  copycat: (() => {
    let at = 0;
    return (s: CopycatState) => {
      if (s.phase !== "echo" || s.t < at) return {};
      at = s.t + 0.45;
      return { pick: wanted(s) };
    };
  }) as Hand<never>,
  fetch: (() => {
    let n = -1;
    let till = 0;
    return (s: FetchState) => {
      if (s.phase !== "aim") return {};
      const from = { x: 80, y: 80, downX: 80, downY: 80 };
      if (n !== s.n) {
        n = s.n;
        till = s.t + 1.1;
        return { ...from, tap: true, held: true };
      }
      const k = Math.min(1, 1 - (till - s.t) / 0.9);
      const pull = 20 + (s.goal.x - 74) * 0.22 - s.wind * 0.12;
      return { ...from, x: 80 - pull * k * (s.turned ? -1 : 1), y: 80 + pull * 1.25 * k, held: s.t < till, release: s.t >= till };
    };
  }) as Hand<never>,
  drop: (() => (s: DropState) => {
    const next = s.things.find((o) => !o.done && o.kind !== "soap" && !hidden(o, s.t) && o.at > s.t);
    return { held: true, x: next ? fallX(next, s.t) : 60 };
  }) as Hand<never>,
  trail: (() => {
    let at = 0;
    return (s: TrailState) => {
      if (s.phase !== "draw" || s.t < at) return {};
      at = s.t + 0.28;
      const { answers, n } = s.map;
      const who = answers.findIndex((a, w) => a.length !== s.paths[w].length);
      if (who < 0) return {};
      return { tap: true, held: true, ...cellMid(n, who === s.who ? answers[who][s.paths[who].length] : s.paths[who][s.paths[who].length - 1]) };
    };
  }) as Hand<never>,
};
export function handOf(game: GameId): (s: Base) => Input {
  const hand = (HANDS[game] as unknown as Hand<Base>)();
  return (s) => ({ ...idle(), ...hand(s) });
}
