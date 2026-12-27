import { EARLY, PLAIN, STEP, base, byLight, clean, cue, dice, ouch, ramp, win, type Base, type Dice, type Game, type Setup } from "./core";

/** Treat Dash. The pet runs by itself; a tap hops, holding jumps higher. */
export const DASH = {
  /** Pixels a second, at the start and from `full` seconds on. First with one light, then with five. */
  speed: [[84, 148], [94, 164]],
  full: [60, 36],
  /** Seconds between obstacles, at the start and from `full` on. */
  gap: [[1.6, 1.08], [1.45, 0.92]],
  /** Something new joins every this many seconds. */
  news: [8, 4],
  /** The stream comes from this many lights on. */
  stream: 3,
  /** Seconds in the air over a puddle, and between two hurdles close together. */
  wide: [0.64, 0.7],
  twin: [0.3, 0.37],
  /** How high a tall one is. */
  tall: [33, 40],
  /** From two lights on, a very long run gets tighter still: from when, over how long, and up to what. */
  late: { from: 32, over: 36, wide: 0.74, twin: 0.4, tall: 42 },
  /** How often two come close together, first and later on. */
  pairs: [[0.25, 0.5], [0.4, 0.75]],
  jump: 200,
  gravity: 620,
  /** While the finger stays down, for this long. */
  floaty: 260,
  hold: 0.18,
  /** Seconds a bump slows it down, and how much. */
  trip: 1,
  slow: 0.5,
  /** A windy week pulls the pet down sooner: this much more gravity. */
  wind: 1.07,
  /** Treats for a golden snack, how often one hangs between two obstacles, and how high. */
  gold: { worth: 3, often: 0.4, y: 44 },
  /** Clean obstacles in a row for the star. */
  feat: 10,
};
/** Ground line and where the pet's sides are, in field pixels. */
export const DASH_GROUND = 166;
export const DASH_X = 8;
const FEET = [14, 26];
const REACH = [4, 36];

export type Hurdle = "hurdle" | "tall" | "puddle" | "branch" | "ball" | "stream";
/** The numbers for this round. */
export interface Pace {
  speed: [number, number];
  full: number;
  gap: [number, number];
  news: number;
  gravity: number;
  wide: number;
  twin: number;
  tall: number;
  pairs: [number, number];
  /** Extra seconds after a long jump. */
  land: number;
  /** Gets tighter late in the run. */
  late: boolean;
}
export interface Obstacle {
  kind: Hurdle;
  /** Nominal second it reaches the pet's feet. */
  at: number;
  w: number;
  /** Height to clear. For a branch: how high you may be. */
  h: number;
  /** The first half of a stream: how far it is to the second, stone and all. */
  stone?: number;
  done?: boolean;
  hit?: boolean;
}
export interface DashTreat {
  x: number;
  y: number;
  gold?: boolean;
  got?: boolean;
}
export interface DashState extends Base {
  pace: Pace;
  /** Seconds run at full speed; falls behind `t` while tripping. */
  p: number;
  y: number;
  vy: number;
  held: number;
  want: number;
  things: Obstacle[];
  snacks: DashTreat[];
  next: number;
  seen: Hurdle[];
  dice: Dice;
}

/** How far the pet has run after `p` seconds. */
export const dashDist = ({ speed, full }: Pace, p: number) => {
  const a = (speed[1] - speed[0]) / full;
  return p < full ? speed[0] * p + (a * p * p) / 2 : speed[0] * full + (a * full * full) / 2 + speed[1] * (p - full);
};
export const dashSpeed = (a: Pace, p: number) => ramp(a.speed[0], a.speed[1], p / a.full);
const paceOf = (s: Setup): Pace => ({
  speed: [byLight(s, DASH.speed[0][0], DASH.speed[1][0]), byLight(s, DASH.speed[0][1], DASH.speed[1][1])],
  full: byLight(s, DASH.full[0], DASH.full[1]),
  gap: [byLight(s, DASH.gap[0][0], DASH.gap[1][0]), byLight(s, DASH.gap[0][1], DASH.gap[1][1])],
  news: byLight(s, DASH.news[0], DASH.news[1]),
  gravity: DASH.gravity * (s.twist === "wind" ? DASH.wind : 1),
  wide: byLight(s, DASH.wide[0], DASH.wide[1]),
  twin: byLight(s, DASH.twin[0], DASH.twin[1]),
  tall: byLight(s, DASH.tall[0], DASH.tall[1]),
  pairs: [byLight(s, DASH.pairs[0][0], DASH.pairs[1][0]), byLight(s, DASH.pairs[0][1], DASH.pairs[1][1])],
  land: s.light > 1 ? 0.25 : 0,
  late: s.light > 1,
});
/** Where an obstacle's front is now. The ball rolls toward the pet, the rest stand still. */
export const obstacleX = (a: Pace, o: Obstacle, p: number) => dashDist(a, o.at) + FEET[1] + (o.kind === "ball" ? 45 * (o.at - p) : 0);

const NEW: Hurdle[] = ["hurdle", "tall", "puddle", "branch", "ball"];
const LATER: Hurdle[] = ["hurdle", "tall", "stream", "puddle", "branch", "ball"];
const HINT: Record<Hurdle, string> = {
  hurdle: "Tap to hop!",
  tall: "Tall one: hold to jump higher!",
  puddle: "Wide puddle: hold for a long jump!",
  branch: "Low branch: don't jump!",
  ball: "Here comes a ball: hop!",
  stream: "A stone in the stream: hop, hop!",
};
const H: Record<Hurdle, number> = { hurdle: 15, tall: 33, puddle: 1, branch: 8, ball: 12, stream: 1 };
/** Seconds of water on each side of the stone, and from one side to the other. */
const STREAM = [0.3, 0.8];
/** How tight something is at this moment. */
const tight = (a: Pace, what: "wide" | "twin" | "tall", at: number) => (a.late ? ramp(a[what], DASH.late[what], (at - DASH.late.from) / DASH.late.over) : a[what]);
const make = (a: Pace, kind: Hurdle, at: number): Obstacle => {
  const v = dashSpeed(a, at);
  // Shorter hops, narrower water.
  const air = DASH.gravity / a.gravity;
  return { kind, at, h: kind === "tall" ? tight(a, "tall", at) : H[kind], w: kind === "puddle" ? tight(a, "wide", at) * v * air - (FEET[1] - FEET[0]) : kind === "stream" ? STREAM[0] * v * air : kind === "branch" ? 16 : 10 };
};

/** One thing to get past. A stream is two halves with a stone between them. */
function one(a: Pace, kind: Hurdle, at: number): Obstacle[] {
  if (kind !== "stream") return [make(a, kind, at)];
  const second = make(a, kind, at + (STREAM[1] * DASH.gravity) / a.gravity);
  return [{ ...make(a, kind, at), stone: second.at - at }, second];
}
/** Lays the next obstacle, or a pair, and its treats. */
function lay(s: DashState) {
  const { dice: d, pace } = s;
  const kinds = s.light >= DASH.stream ? LATER : NEW;
  const level = Math.floor(s.next / pace.news);
  const fresh = kinds.slice(0, level + 1).find((k) => !s.seen.includes(k));
  const at = s.next;
  const list: Obstacle[] = [];
  if (fresh) {
    s.seen.push(fresh);
    list.push(...one(pace, fresh, at));
  } else if (level >= kinds.length && d.roll() < ramp(pace.pairs[0], pace.pairs[1], (at - 40) / 40)) {
    // Two close together: one long jump, or a hop and then stay down.
    const pair = d.pick<[Hurdle, Hurdle, number]>([["hurdle", "hurdle", tight(pace, "twin", at)], ["hurdle", "branch", 0.75], ["tall", "ball", 1.1], ["branch", "hurdle", 0.8]]);
    list.push(make(pace, pair[0], at), make(pace, pair[1], at + pair[2]));
  } else list.push(...one(pace, d.pick(kinds.slice(0, Math.min(level + 1, kinds.length))), at));
  s.things.push(...list);
  list.forEach((o, i) => {
    const mid = dashDist(pace, o.at) + FEET[1] + o.w / 2;
    if (o.kind === "branch") s.snacks.push({ x: mid, y: 8 });
    else if (o.kind !== "ball" && !(i && list[0].at + 0.4 > o.at)) s.snacks.push({ x: mid, y: o.kind === "hurdle" || o.kind === "stream" ? 46 : 60 });
  });
  const last = list[list.length - 1];
  const end = last.at + (last.kind === "puddle" ? pace.land : 0);
  const gap = ramp(pace.gap[0], pace.gap[1], at / pace.full) * d.between(0.92, 1.15);
  if (d.roll() < 0.3) s.snacks.push({ x: dashDist(pace, end + gap / 2) + FEET[1], y: 8 });
  else if (s.twist === "gold" && d.roll() < DASH.gold.often) s.snacks.push({ x: dashDist(pace, end + gap / 2) + FEET[1], y: DASH.gold.y, gold: true });
  s.next = end + gap;
}

export const dash: Game<DashState> = {
  start(seed, setup = PLAIN) {
    const s: DashState = { ...base(HINT.hurdle, setup), pace: paceOf(setup), p: 0, y: 0, vy: 0, held: 0, want: 0, things: [], snacks: [], next: 2, seen: [], dice: dice("dash" + seed) };
    while (s.next < 6) lay(s);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    const tripped = s.t < s.safeTill;
    s.p += STEP * (tripped ? DASH.slow : 1);
    const { pace } = s;
    const dist = dashDist(pace, s.p);

    if (i.tap) s.want = EARLY;
    if (s.want > 0 && s.y <= 0) {
      s.vy = DASH.jump;
      s.held = DASH.hold;
      s.want = 0;
      cue(s, "hop");
    }
    s.want -= STEP;
    if (!i.held) s.held = 0;
    s.vy -= (s.held > 0 && s.vy > 0 ? DASH.floaty : pace.gravity) * STEP;
    s.held -= STEP;
    s.y = Math.max(0, s.y + s.vy * STEP);
    if (s.y === 0 && s.vy < 0) s.vy = 0;

    while (s.next < s.p + 5) lay(s);
    const soon = s.things.find((o) => !o.done);
    if (soon && soon.at - s.p < 1.6) s.hint = HINT[soon.kind];
    for (const o of s.things) {
      if (o.done) continue;
      const x = obstacleX(pace, o, s.p) - dist;
      if (x > FEET[1]) continue;
      if (x + o.w < FEET[0]) {
        o.done = true;
        if (!o.hit) clean(s, DASH_X + 20, DASH_GROUND - 58);
        if (s.streak >= DASH.feat) s.feat = true;
      } else if (!o.hit && !tripped && (o.kind === "branch" ? s.y > o.h : s.y < o.h)) {
        o.hit = true;
        if (ouch(s, DASH_X + 20, DASH_GROUND - 50 - s.y, DASH.trip)) return;
      } else if (tripped) o.hit = true;
    }
    for (const o of s.snacks) {
      const x = o.x - dist;
      if (o.got || x < REACH[0] || x > REACH[1] || o.y < s.y - 4 || o.y > s.y + 38) continue;
      o.got = true;
      win(s, o.gold ? DASH.gold.worth : 1, DASH_X + x, DASH_GROUND - o.y - 10);
    }
    s.things = s.things.filter((o) => obstacleX(pace, o, s.p) + o.w > dist - 90);
    s.snacks = s.snacks.filter((o) => o.x > dist - 40);
  },
};
