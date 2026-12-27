import { FIELD, PLAIN, STEP, base, byLight, clamp, cue, dice, pop, ramp, type Base, type Dice, type Game } from "./core";

/** Fetch! Pull back and let go. The pet runs to where the ball comes down; after six throws it's your turn from over there. */
export const FETCH = {
  /** Throws one way, and then back the other way. */
  throws: [6, 4],
  gravity: 165,
  /** Throwing speed per pixel pulled, and the longest pull. */
  power: 2.5,
  pull: 62,
  /** Shorter than this and the throw is called off. */
  least: 8,
  /** How wide the target is on each side, first and last throw. First with one light, then with five. */
  size: [[18, 12], [15, 9]],
  /** What a landing is worth, from the middle out: share of the target, treats. */
  prize: [[0.3, 6], [0.65, 4], [1, 2], [1.7, 1]],
  /** Pixels per second, per second: the weakest and strongest wind of the last throw. */
  wind: [[8, 30], [12, 42]],
  /** The target slides from the fourth throw on: how far, and seconds there and back. */
  roam: [[7, 13], [10, 16]],
  lap: [[3, 4.2], [2.3, 3.2]],
  /** Seconds to enjoy it before the next throw, and to run to the other side. */
  rest: 1.5,
  over: 1.6,
  /** A tree stands in the way from this many lights on, every other throw: how tall, how thick, and how far away. */
  tree: { from: 3, h: [30, 34, 38, 42], w: 5, x: [62, 68] },
  /** A windy week: the wind turns to and fro while you aim, there and back in this many seconds. */
  turn: 5,
  /** A golden week: this throw counts double. */
  golden: [8],
  /** Bullseyes in a round for the star. */
  feat: 3,
};
export const FETCH_GROUND = 176;
export const BALL_FROM = { x: 42, y: 152 };
export const THROWS = FETCH.throws[0] + FETCH.throws[1];
const BULLSEYE = FETCH.prize[0][1];

/** Where the pet waits. */
const PET_HOME = 20;

export interface FetchState extends Base {
  phase: "aim" | "fly" | "land" | "cross";
  since: number;
  n: number;
  /** Throwing back from the other side. The rules never notice: everything is turned around on its way in and out. */
  turned: boolean;
  /** Where the finger went down, while pulling. */
  from?: { x: number; y: number };
  /** Pull: right and up are positive. */
  pull: { x: number; y: number };
  ball: { x: number; y: number };
  thrownAt: number;
  goal: { x: number; size: number; roam: number; lap: number };
  /** Pixels per second, per second. Positive blows away from the pet. */
  wind: number;
  /** The wind this throw got. */
  blown: number;
  tree?: { x: number; h: number };
  /** The ball hit the tree. */
  bonk: boolean;
  /** The pet's middle. */
  petX: number;
  /** Where it was when it set off for the other side. */
  crossX: number;
  /** Where the ball will come down, so the pet knows where to run. */
  landX: number;
  landAt: number;
  /** Treats for the last throw. */
  prize: number;
  bullseyes: number;
  /** Aiming with the arrow keys. */
  keys: boolean;
  dice: Dice;
}
export const goalX = (s: FetchState, t = s.t) => s.goal.x + s.goal.roam * Math.sin(((t - s.since) / s.goal.lap) * Math.PI * 2);
/** The wind at this moment. In a windy week it turns while you aim, and stays as it was when you let go. */
export const windAt = (s: FetchState, t = s.t) => (s.phase !== "aim" ? s.blown : s.twist === "wind" && s.wind ? s.wind * Math.cos(((t - s.since) / FETCH.turn) * Math.PI * 2) : s.wind);
export const isGolden = (s: FetchState) => s.twist === "gold" && FETCH.golden.includes(s.n);
/** From the rules' side of the field to what's on the screen, and back. */
export const sideX = (s: { turned: boolean }, x: number) => (s.turned ? FIELD.w - x : x);
/** Where a ball thrown with this pull is after `t` seconds, without wind. */
export const pathAt = (pull: { x: number; y: number }, t: number, wind = 0) => ({
  x: BALL_FROM.x + pull.x * FETCH.power * t + (wind * t * t) / 2,
  y: BALL_FROM.y - pull.y * FETCH.power * t + (FETCH.gravity * t * t) / 2,
});
/** Seconds until a ball thrown with this pull comes down. */
export const airTime = (pull: { x: number; y: number }) => {
  const v = pull.y * FETCH.power;
  return (v + Math.sqrt(v * v + 2 * FETCH.gravity * (FETCH_GROUND - BALL_FROM.y))) / FETCH.gravity;
};
/** Seconds until it hits the tree, if it does. */
export function treeTime(pull: { x: number; y: number }, wind: number, tree?: FetchState["tree"]): number | undefined {
  if (!tree) return;
  const end = airTime(pull);
  for (let t = 0; t < end; t += 1 / 120) {
    const p = pathAt(pull, t, wind);
    if (Math.abs(p.x - tree.x) < FETCH.tree.w + 4 && p.y > FETCH_GROUND - tree.h) return t;
  }
}
const long = (p: { x: number; y: number }) => Math.hypot(p.x, p.y);
const two = (s: { light: number }, [a, b]: number[][]) => [byLight(s, a[0], b[0]), byLight(s, a[1], b[1])];

function next(s: FetchState) {
  const { dice: d, n } = s;
  // Each half gets harder on its own; the way back starts halfway up.
  const [out] = FETCH.throws;
  const hard = s.turned ? ramp(0.5, 1, (n - out) / (FETCH.throws[1] - 1)) : n / (out - 1);
  const size = two(s, FETCH.size);
  const roam = two(s, FETCH.roam);
  const lap = two(s, FETCH.lap);
  const wind = two(s, FETCH.wind);
  s.goal = { x: d.between(ramp(74, 84, hard), ramp(84, 104, hard)), size: ramp(size[0], size[1], hard), roam: n >= 3 ? d.between(roam[0], roam[1]) : 0, lap: d.between(lap[0], lap[1]) };
  s.wind = n >= 1 ? Math.round(d.between(wind[0], ramp(wind[0] + 6, wind[1], hard))) * (d.roll() < 0.5 ? -1 : 1) : 0;
  s.blown = s.wind;
  const { tree } = FETCH;
  s.tree = s.light >= tree.from && n % 2 === 1 ? { x: d.between(tree.x[0], tree.x[1]), h: d.pick(tree.h) } : undefined;
  if (s.tree) s.goal.x = Math.max(s.goal.x, s.tree.x + 22 + s.goal.roam);
  s.bonk = false;
  s.phase = "aim";
  s.since = s.t;
  s.from = undefined;
  s.pull = { x: 0, y: 0 };
  s.keys = false;
  s.hint = isGolden(s) ? "A golden ball: this one counts double!" : s.tree ? "Throw it high, over the tree" : !n ? "Pull back anywhere, then let go" : windy(s);
}
const windy = (s: FetchState) => {
  const now = windAt(s);
  const strong = Math.abs(now);
  return `${strong < 14 ? "A light" : strong < 21 ? "Some" : "A strong"} wind to the ${now < 0 !== s.turned ? "left" : "right"}`;
};

export const fetch: Game<FetchState> = {
  start(seed, setup = PLAIN) {
    const s = { ...base("", setup), hearts: 0, n: 0, turned: false, ball: { ...BALL_FROM }, thrownAt: 0, petX: PET_HOME, crossX: PET_HOME, landX: 0, landAt: 0, prize: 0, bullseyes: 0, bonk: false, dice: dice("fetch" + seed) } as unknown as FetchState;
    next(s);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    if (s.phase === "cross") {
      // The pet runs home, only now home is on this side.
      s.petX = ramp(s.crossX, PET_HOME, (s.t - s.since) / FETCH.over);
      if (s.t - s.since > FETCH.over) next(s);
    } else if (s.phase === "aim") {
      s.petX += clamp(PET_HOME - s.petX, -120 * STEP, 120 * STEP);
      if (s.twist === "wind" && s.n && !s.tree && !isGolden(s)) s.hint = windy(s);
      const way = s.turned ? -1 : 1;
      if (i.ax || i.ay) {
        if (!s.keys) s.pull = { x: 28, y: 28 };
        s.keys = true;
        s.pull = { x: clamp(s.pull.x + way * i.ax * 22 * STEP, 4, 60), y: clamp(s.pull.y - i.ay * 22 * STEP, 4, 60) };
      }
      if (i.tap && !i.key) {
        s.from = { x: i.downX, y: i.downY };
        s.keys = false;
      }
      if (s.from) {
        const p = { x: Math.max(0, way * (s.from.x - i.x)), y: Math.max(0, i.y - s.from.y) };
        const k = Math.min(1, FETCH.pull / (long(p) || 1));
        s.pull = { x: p.x * k, y: p.y * k };
      }
      const thrown = s.keys ? i.tap && i.key : s.from && i.release;
      if (!thrown) return;
      s.from = undefined;
      if (long(s.pull) < FETCH.least) {
        s.pull = { x: 0, y: 0 };
        s.hint = "Pull back a bit farther";
        return;
      }
      // The target keeps roaming to the same beat while the ball flies.
      s.blown = windAt(s);
      s.phase = "fly";
      s.landAt = airTime(s.pull);
      s.landX = pathAt(s.pull, s.landAt, s.blown).x;
      const hit = treeTime(s.pull, s.blown, s.tree);
      if (hit !== undefined) (s.bonk = true), (s.landAt = hit), (s.landX = s.tree!.x - 14);
      s.thrownAt = s.t;
      s.hint = "Go, go, go!";
      cue(s, "throw");
    } else if (s.phase === "fly") {
      const t = s.t - s.thrownAt;
      const at = pathAt(s.pull, Math.min(t, s.landAt), s.blown);
      s.ball.x = at.x;
      s.ball.y = at.y;
      const left = Math.max(STEP, s.landAt - t);
      s.petX += clamp(((clamp(s.landX, 14, 112) - s.petX) * STEP) / left, -260 * STEP, 260 * STEP);
      if (t < s.landAt) return;
      const off = Math.abs(s.landX - goalX(s)) / s.goal.size;
      const won = s.bonk ? 0 : (FETCH.prize.find(([share]) => off <= share)?.[1] ?? 0);
      const best = won === BULLSEYE;
      s.prize = won * (isGolden(s) ? 2 : 1);
      s.treats += s.prize;
      s.streak = best ? s.streak + 1 : 0;
      if (best && ++s.bullseyes >= FETCH.feat) s.feat = true;
      const words = best ? `Bullseye! +${s.prize}` : s.prize ? "+" + s.prize : s.bonk ? "Bonk!" : s.landX < goalX(s) ? "Too short" : "Too far";
      pop(s, sideX(s, clamp(s.landX, 20, 100)), FETCH_GROUND - 58, words, s.prize > 0);
      // The better the throw, the higher the note. In the grass it just lands.
      if (best) cue(s, "perfect", 3 + Math.min(3, s.streak));
      else if (won) cue(s, "catch", won > 2 ? 2 : won > 1 ? 1 : 0);
      else cue(s, "plop");
      s.goal = { ...s.goal, x: goalX(s), roam: 0 };
      s.phase = "land";
      s.since = s.t;
      s.hint = best ? "What a throw!" : s.prize ? "Good catch!" : s.bonk ? "That tree is bigger than it looks" : "It'll get the next one";
    } else if (s.t - s.since > FETCH.rest) {
      s.n++;
      if (s.n >= THROWS) {
        s.over = true;
        return;
      }
      s.ball = { ...BALL_FROM };
      if (s.n === FETCH.throws[0]) {
        s.turned = true;
        s.petX = s.crossX = FIELD.w - s.petX;
        s.phase = "cross";
        s.since = s.t;
        s.tree = undefined;
        s.pull = { x: 0, y: 0 };
        s.blown = s.wind = 0;
        s.hint = "Now throw it back!";
        return;
      }
      next(s);
    }
  },
};
