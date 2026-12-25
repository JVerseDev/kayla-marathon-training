import { HEARTS, STEP, base, clamp, clean, cue, dice, ouch, ramp, win, type Base, type Dice, type Game } from "./core";

/** Balloon Ride. Hold to rise, let go to sink, and float through the gaps. */
export const BALLOON = {
  /** Pixels a second, at the start and from `full` seconds on. */
  speed: [48, 82],
  full: 50,
  /** Height of the gaps. */
  gap: [94, 63],
  /** Seconds between them. */
  every: [2.3, 1.55],
  lift: 270,
  sink: 230,
  max: 92,
  /** Gulls cross from here on, and wind blows from here on, in seconds. */
  gulls: 14,
  wind: 28,
  gust: 85,
  safe: 1.3,
};
export const BALLOON_X = 26;
export const GATE_W = 18;
/** The part of the pet and basket that can bump: half its width and height. */
export const BODY = { w: 10, h: 15 };
/** As high and as low as it goes. */
export const TOP = 16;
export const LOW = 176;

export interface Gate {
  /** Nominal second it reaches the pet. */
  at: number;
  mid: number;
  gap: number;
  hit?: boolean;
  done?: boolean;
}
export interface Gull {
  at: number;
  y: number;
  hit?: boolean;
}
export interface BalloonState extends Base {
  y: number;
  vy: number;
  gates: Gate[];
  gulls: Gull[];
  snacks: Array<{ at: number; y: number; got?: boolean }>;
  /** Up (−1) or down (1), from and until when. */
  gusts: Array<{ at: number; till: number; dir: number }>;
  next: number;
  mid: number;
  dice: Dice;
}

export const balloonDist = (t: number) => {
  const { speed, full } = BALLOON;
  const a = (speed[1] - speed[0]) / full;
  return t < full ? speed[0] * t + (a * t * t) / 2 : speed[0] * full + (a * full * full) / 2 + speed[1] * (t - full);
};
/** How far right of the pet something is that arrives at `at`. Gulls come faster than the scenery. */
export const ahead = (at: number, t: number, extra = 0) => balloonDist(at) - balloonDist(t) + extra * (at - t);
export const GULL_SPEED = 30;

function lay(s: BalloonState) {
  const { dice: d } = s;
  const at = s.next;
  const hard = at / BALLOON.full;
  const every = ramp(BALLOON.every[0], BALLOON.every[1], hard) * d.between(0.92, 1.1);
  const gap = ramp(BALLOON.gap[0], BALLOON.gap[1], hard);
  // Never farther than the balloon can float in time.
  const far = 34 * every;
  const mid = clamp(d.between(s.mid - far, s.mid + far), TOP + 12 + gap / 2, LOW - 14 - gap / 2);
  s.gates.push({ at, mid, gap });
  s.snacks.push({ at, y: mid });
  const half = at - every / 2;
  const line = (s.mid + mid) / 2;
  if (at > 4 && d.roll() < 0.6) s.snacks.push({ at: half, y: line });
  if (half > BALLOON.gulls && d.roll() < ramp(0.35, 0.7, (half - 14) / 40)) {
    const side = line > (TOP + LOW) / 2 ? -1 : 1;
    s.gulls.push({ at: half, y: clamp(line + side * d.between(34, 48), TOP + 8, LOW - 6) });
  }
  if (at > BALLOON.wind && d.roll() < 0.35) s.gusts.push({ at: at + 0.35, till: at + 1.35, dir: d.roll() < 0.5 ? -1 : 1 });
  s.mid = mid;
  s.next = at + every;
}

export const balloon: Game<BalloonState> = {
  start(seed) {
    const s: BalloonState = { ...base("Hold to rise, let go to sink"), hearts: HEARTS, y: 96, vy: 0, gates: [], gulls: [], snacks: [], gusts: [], next: 3, mid: 96, dice: dice("balloon" + seed) };
    while (s.next < 10) lay(s);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    const gust = s.gusts.find((g) => s.t >= g.at && s.t < g.till);
    if (gust && s.t - gust.at < STEP) cue(s, "wind");
    // It floats in place until the first press, so nobody sinks while reading.
    if (s.t > 0.6 || i.held) s.vy = clamp(s.vy + ((i.held ? -BALLOON.lift : BALLOON.sink) + (gust ? gust.dir * BALLOON.gust : 0)) * STEP, -BALLOON.max, BALLOON.max);
    s.y += s.vy * STEP;
    if (s.y < TOP || s.y > LOW) {
      s.y = clamp(s.y, TOP, LOW);
      s.vy = 0;
    }
    s.hint = gust ? (gust.dir < 0 ? "The wind lifts you up!" : "The wind pushes you down!") : "Hold to rise, let go to sink";
    while (s.next < s.t + 6) lay(s);
    const safe = s.t < s.safeTill;
    for (const g of s.gates) {
      if (g.done) continue;
      const x = ahead(g.at, s.t);
      if (x < -GATE_W / 2 - BODY.w) {
        g.done = true;
        if (!g.hit) clean(s, BALLOON_X + 14, s.y - 34);
      } else if (x < GATE_W / 2 + BODY.w && !g.hit && Math.abs(s.y - g.mid) > g.gap / 2 - BODY.h) {
        g.hit = true;
        if (!safe && ouch(s, BALLOON_X + 14, s.y - 34, BALLOON.safe)) return;
      }
    }
    for (const g of s.gulls) {
      if (g.hit || Math.abs(ahead(g.at, s.t, GULL_SPEED)) > BODY.w + 5 || Math.abs(s.y - g.y) > BODY.h + 3) continue;
      g.hit = true;
      if (!(s.t < s.safeTill) && ouch(s, BALLOON_X + 14, s.y - 34, BALLOON.safe)) return;
    }
    for (const n of s.snacks) {
      if (n.got || Math.abs(ahead(n.at, s.t)) > BODY.w + 7 || Math.abs(s.y - n.y) > BODY.h + 7) continue;
      n.got = true;
      win(s, 1, BALLOON_X, n.y - 12);
    }
    s.gates = s.gates.filter((g) => ahead(g.at, s.t) > -80);
    s.gulls = s.gulls.filter((g) => ahead(g.at, s.t, GULL_SPEED) > -80);
    s.snacks = s.snacks.filter((g) => ahead(g.at, s.t) > -80);
    s.gusts = s.gusts.filter((g) => g.till > s.t);
  },
};
