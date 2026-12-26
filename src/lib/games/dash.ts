import { EARLY, STEP, base, clean, cue, dice, ouch, ramp, win, type Base, type Dice, type Game } from "./core";

/** Treat Dash. The pet runs by itself; a tap hops, holding jumps higher. */
export const DASH = {
  /** Pixels a second, at the start and from `full` seconds on. */
  speed: [84, 148],
  full: 60,
  /** Seconds between obstacles, at the start and from `full` on. */
  gap: [1.6, 1.08],
  /** Something new joins every this many seconds. */
  news: 8,
  jump: 200,
  gravity: 620,
  /** While the finger stays down, for this long. */
  floaty: 260,
  hold: 0.18,
  /** Seconds a bump slows it down, and how much. */
  trip: 1,
  slow: 0.5,
};
/** Ground line and where the pet's sides are, in field pixels. */
export const DASH_GROUND = 166;
export const DASH_X = 8;
const FEET = [14, 26];
const REACH = [4, 36];

export type Hurdle = "hurdle" | "tall" | "puddle" | "branch" | "ball";
export interface Obstacle {
  kind: Hurdle;
  /** Nominal second it reaches the pet's feet. */
  at: number;
  w: number;
  /** Height to clear. For a branch: how high you may be. */
  h: number;
  done?: boolean;
  hit?: boolean;
}
export interface DashTreat {
  x: number;
  y: number;
  got?: boolean;
}
export interface DashState extends Base {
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
export const dashDist = (p: number) => {
  const { speed, full } = DASH;
  const a = (speed[1] - speed[0]) / full;
  return p < full ? speed[0] * p + (a * p * p) / 2 : speed[0] * full + (a * full * full) / 2 + speed[1] * (p - full);
};
export const dashSpeed = (p: number) => ramp(DASH.speed[0], DASH.speed[1], p / DASH.full);
/** Where an obstacle's front is now. The ball rolls toward the pet, the rest stand still. */
export const obstacleX = (o: Obstacle, p: number) => dashDist(o.at) + FEET[1] + (o.kind === "ball" ? 45 * (o.at - p) : 0);

const NEW: Hurdle[] = ["hurdle", "tall", "puddle", "branch", "ball"];
const HINT: Record<Hurdle, string> = {
  hurdle: "Tap to hop!",
  tall: "Tall one: hold to jump higher!",
  puddle: "Wide puddle: hold for a long jump!",
  branch: "Low branch: don't jump!",
  ball: "Here comes a ball: hop!",
};
const H: Record<Hurdle, number> = { hurdle: 15, tall: 33, puddle: 1, branch: 8, ball: 12 };
const make = (kind: Hurdle, at: number): Obstacle => ({ kind, at, h: H[kind], w: kind === "puddle" ? 0.64 * dashSpeed(at) - (FEET[1] - FEET[0]) : kind === "branch" ? 16 : 10 });

/** Lays the next obstacle, or a pair, and its treats. */
function lay(s: DashState) {
  const { dice: d } = s;
  const level = Math.floor(s.next / DASH.news);
  const fresh = NEW.slice(0, level + 1).find((k) => !s.seen.includes(k));
  const at = s.next;
  const list: Obstacle[] = [];
  if (fresh) {
    s.seen.push(fresh);
    list.push(make(fresh, at));
  } else if (level >= NEW.length && d.roll() < ramp(0.25, 0.5, (at - 40) / 40)) {
    // Two close together: one long jump, or a hop and then stay down.
    const pair = d.pick<[Hurdle, Hurdle, number]>([["hurdle", "hurdle", 0.3], ["hurdle", "branch", 0.75], ["tall", "ball", 1.1], ["branch", "hurdle", 0.8]]);
    list.push(make(pair[0], at), make(pair[1], at + pair[2]));
  } else list.push(make(d.pick(NEW.slice(0, Math.min(level + 1, NEW.length))), at));
  s.things.push(...list);
  list.forEach((o, i) => {
    const mid = dashDist(o.at) + FEET[1] + o.w / 2;
    if (o.kind === "branch") s.snacks.push({ x: mid, y: 8 });
    else if (o.kind !== "ball" && !(i && list[0].at + 0.4 > o.at)) s.snacks.push({ x: mid, y: o.kind === "hurdle" ? 46 : 60 });
  });
  const end = list[list.length - 1].at;
  const gap = ramp(DASH.gap[0], DASH.gap[1], at / DASH.full) * d.between(0.92, 1.15);
  if (d.roll() < 0.3) s.snacks.push({ x: dashDist(end + gap / 2) + FEET[1], y: 8 });
  s.next = end + gap;
}

export const dash: Game<DashState> = {
  start(seed) {
    const s: DashState = { ...base(HINT.hurdle), p: 0, y: 0, vy: 0, held: 0, want: 0, things: [], snacks: [], next: 2, seen: [], dice: dice("dash" + seed) };
    while (s.next < 6) lay(s);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    const tripped = s.t < s.safeTill;
    s.p += STEP * (tripped ? DASH.slow : 1);
    const dist = dashDist(s.p);

    if (i.tap) s.want = EARLY;
    if (s.want > 0 && s.y <= 0) {
      s.vy = DASH.jump;
      s.held = DASH.hold;
      s.want = 0;
      cue(s, "hop");
    }
    s.want -= STEP;
    if (!i.held) s.held = 0;
    s.vy -= (s.held > 0 && s.vy > 0 ? DASH.floaty : DASH.gravity) * STEP;
    s.held -= STEP;
    s.y = Math.max(0, s.y + s.vy * STEP);
    if (s.y === 0 && s.vy < 0) s.vy = 0;

    while (s.next < s.p + 5) lay(s);
    const soon = s.things.find((o) => !o.done);
    if (soon && soon.at - s.p < 1.6) s.hint = HINT[soon.kind];
    for (const o of s.things) {
      if (o.done) continue;
      const x = obstacleX(o, s.p) - dist;
      if (x > FEET[1]) continue;
      if (x + o.w < FEET[0]) {
        o.done = true;
        if (!o.hit) clean(s, DASH_X + 20, DASH_GROUND - 58);
      } else if (!o.hit && !tripped && (o.kind === "branch" ? s.y > o.h : s.y < o.h)) {
        o.hit = true;
        if (ouch(s, DASH_X + 20, DASH_GROUND - 50 - s.y, DASH.trip)) return;
      } else if (tripped) o.hit = true;
    }
    for (const o of s.snacks) {
      const x = o.x - dist;
      if (o.got || x < REACH[0] || x > REACH[1] || o.y < s.y - 4 || o.y > s.y + 38) continue;
      o.got = true;
      win(s, 1, DASH_X + x, DASH_GROUND - o.y - 10);
    }
    s.things = s.things.filter((o) => obstacleX(o, s.p) + o.w > dist - 40);
    s.snacks = s.snacks.filter((o) => o.x > dist - 40);
  },
};
