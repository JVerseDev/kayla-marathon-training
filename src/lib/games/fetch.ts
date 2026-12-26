import { STEP, base, clamp, cue, dice, pop, ramp, type Base, type Dice, type Game } from "./core";

/** Fetch! Pull back and let go. The pet runs to where the ball comes down. */
export const FETCH = {
  throws: 6,
  gravity: 165,
  /** Throwing speed per pixel pulled, and the longest pull. */
  power: 2.5,
  pull: 62,
  /** Shorter than this and the throw is called off. */
  least: 8,
  /** How wide the target is on each side, first and last throw. */
  size: [18, 12],
  /** What a landing is worth, from the middle out: share of the target, treats. */
  prize: [[0.3, 10], [0.65, 6], [1, 3], [1.8, 1]],
  /** Seconds to enjoy it before the next throw. */
  rest: 1.5,
};
export const FETCH_GROUND = 176;
export const BALL_FROM = { x: 42, y: 152 };

/** Where the pet waits. */
const PET_HOME = 20;

export interface FetchState extends Base {
  phase: "aim" | "fly" | "land";
  since: number;
  n: number;
  /** Where the finger went down, while pulling. */
  from?: { x: number; y: number };
  /** Pull: right and up are positive. */
  pull: { x: number; y: number };
  ball: { x: number; y: number };
  thrownAt: number;
  goal: { x: number; size: number; roam: number; lap: number };
  /** Pixels per second, per second. Positive blows right. */
  wind: number;
  /** The pet's middle. */
  petX: number;
  /** Where the ball will come down, so the pet knows where to run. */
  landX: number;
  landAt: number;
  /** Treats for the last throw. */
  prize: number;
  /** Aiming with the arrow keys. */
  keys: boolean;
  dice: Dice;
}
export const goalX = (s: FetchState) => s.goal.x + s.goal.roam * Math.sin(((s.t - s.since) / s.goal.lap) * Math.PI * 2);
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
const long = (p: { x: number; y: number }) => Math.hypot(p.x, p.y);

function next(s: FetchState) {
  const { dice: d, n } = s;
  const hard = n / (FETCH.throws - 1);
  s.goal = { x: d.between(ramp(74, 84, hard), ramp(84, 104, hard)), size: ramp(FETCH.size[0], FETCH.size[1], hard), roam: n >= 3 ? d.between(7, 13) : 0, lap: d.between(3, 4.2) };
  s.wind = n >= 1 ? Math.round(d.between(8, ramp(14, 30, hard))) * (d.roll() < 0.5 ? -1 : 1) : 0;
  s.phase = "aim";
  s.since = s.t;
  s.from = undefined;
  s.pull = { x: 0, y: 0 };
  s.keys = false;
  const side = s.wind < 0 ? "left" : "right";
  s.hint = !n ? "Pull back anywhere, then let go" : `${Math.abs(s.wind) < 14 ? "A light" : Math.abs(s.wind) < 21 ? "Some" : "A strong"} wind to the ${side}`;
}

export const fetch: Game<FetchState> = {
  start(seed) {
    const s = { ...base(""), hearts: 0, n: 0, ball: { ...BALL_FROM }, thrownAt: 0, petX: PET_HOME, landX: 0, landAt: 0, prize: 0, dice: dice("fetch" + seed) } as unknown as FetchState;
    next(s);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    if (s.phase === "aim") {
      s.petX += clamp(PET_HOME - s.petX, -120 * STEP, 120 * STEP);
      if (i.ax || i.ay) {
        if (!s.keys) s.pull = { x: 28, y: 28 };
        s.keys = true;
        s.pull = { x: clamp(s.pull.x + i.ax * 22 * STEP, 4, 60), y: clamp(s.pull.y - i.ay * 22 * STEP, 4, 60) };
      }
      if (i.tap && !i.key) {
        s.from = { x: i.downX, y: i.downY };
        s.keys = false;
      }
      if (s.from) {
        const p = { x: Math.max(0, s.from.x - i.x), y: Math.max(0, i.y - s.from.y) };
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
      s.phase = "fly";
      s.landAt = airTime(s.pull);
      s.landX = pathAt(s.pull, s.landAt, s.wind).x;
      s.thrownAt = s.t;
      s.hint = "Go, go, go!";
      cue(s, "throw");
    } else if (s.phase === "fly") {
      const t = s.t - s.thrownAt;
      const at = pathAt(s.pull, Math.min(t, s.landAt), s.wind);
      s.ball.x = at.x;
      s.ball.y = at.y;
      const left = Math.max(STEP, s.landAt - t);
      s.petX += clamp(((clamp(s.landX, 14, 112) - s.petX) * STEP) / left, -260 * STEP, 260 * STEP);
      if (t < s.landAt) return;
      const off = Math.abs(s.landX - goalX(s)) / s.goal.size;
      s.prize = FETCH.prize.find(([share]) => off <= share)?.[1] ?? 0;
      s.treats += s.prize;
      s.streak = s.prize === 10 ? s.streak + 1 : 0;
      const words = s.prize === 10 ? "Bullseye! +10" : s.prize ? "+" + s.prize : s.landX < goalX(s) ? "Too short" : "Too far";
      pop(s, clamp(s.landX, 20, 100), FETCH_GROUND - 58, words, s.prize > 0);
      // The better the throw, the higher the note. In the grass it just lands.
      if (s.prize === 10) cue(s, "perfect", 3 + s.streak);
      else if (s.prize) cue(s, "catch", s.prize > 3 ? 2 : s.prize > 1 ? 1 : 0);
      else cue(s, "plop");
      s.goal = { ...s.goal, x: goalX(s), roam: 0 };
      s.phase = "land";
      s.since = s.t;
      s.hint = s.prize === 10 ? "What a throw!" : s.prize ? "Good catch!" : "It'll get the next one";
    } else if (s.t - s.since > FETCH.rest) {
      s.n++;
      if (s.n >= FETCH.throws) {
        s.over = true;
        return;
      }
      s.ball = { ...BALL_FROM };
      next(s);
    }
  },
};
