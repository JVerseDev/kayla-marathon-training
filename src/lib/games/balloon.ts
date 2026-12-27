import { HEARTS, PLAIN, STEP, base, byLight, clamp, clean, cue, dice, ouch, ramp, win, type Base, type Dice, type Game, type Setup } from "./core";

/** Balloon Ride. Hold to rise, let go to sink, and float through the gaps. */
export const BALLOON = {
  /** Pixels a second, at the start and from `full` seconds on. First with one light, then with five. */
  speed: [[48, 82], [48, 98]],
  full: [50, 34],
  /** Height of the gaps. */
  gap: [[94, 63], [94, 56]],
  /** Seconds between them. */
  every: [[2.3, 1.55], [2.25, 1.36]],
  lift: 270,
  sink: 230,
  max: 92,
  /** Gulls cross from here on, and wind blows from here on, in seconds. */
  gulls: [14, 10],
  wind: [28, 14],
  gust: 85,
  safe: 1.3,
  /** Gaps that slide up and down come from this many lights on: how often, how far each way, and seconds there and back. */
  slide: { from: 3, often: 0.35, far: 13, lap: 3.2 },
  /** A windy week: from when, how often after a gap. */
  windy: { from: 10, often: 0.7 },
  /** Treats for a golden snack, and how far from the edge of the gap it hangs. */
  gold: { worth: 3, often: 0.25, edge: 17 },
  /** Gaps in a row for the star. */
  feat: 10,
};
export const BALLOON_X = 26;
export const GATE_W = 18;
/** The part of the pet and basket that can bump: half its width and height. */
export const BODY = { w: 10, h: 15 };
/** As high and as low as it goes. */
export const TOP = 16;
export const LOW = 176;

/** The numbers for this round. */
export interface Drift {
  speed: [number, number];
  full: number;
  gap: [number, number];
  every: [number, number];
  gulls: number;
  wind: number;
}
const driftOf = (s: Setup): Drift => {
  const two = ([a, b]: number[][]): [number, number] => [byLight(s, a[0], b[0]), byLight(s, a[1], b[1])];
  const one = ([a, b]: number[]) => byLight(s, a, b);
  return { speed: two(BALLOON.speed), full: one(BALLOON.full), gap: two(BALLOON.gap), every: two(BALLOON.every), gulls: one(BALLOON.gulls), wind: s.twist === "wind" ? BALLOON.windy.from : one(BALLOON.wind) };
};

export interface Gate {
  /** Nominal second it reaches the pet. */
  at: number;
  mid: number;
  gap: number;
  /** Slides this far up and down. */
  slide?: number;
  hit?: boolean;
  done?: boolean;
}
export interface Gull {
  at: number;
  y: number;
  hit?: boolean;
}
/** Where the middle of a gap is at this moment. */
export const gateMid = (g: Gate, t: number) => g.mid + (g.slide ?? 0) * Math.sin(((t - g.at) / BALLOON.slide.lap) * Math.PI * 2 + g.at);
export interface BalloonState extends Base {
  drift: Drift;
  y: number;
  vy: number;
  gates: Gate[];
  gulls: Gull[];
  snacks: Array<{ at: number; y: number; gold?: boolean; got?: boolean; gate?: Gate }>;
  /** Up (−1) or down (1), from and until when. */
  gusts: Array<{ at: number; till: number; dir: number }>;
  next: number;
  mid: number;
  dice: Dice;
}

export const balloonDist = ({ speed, full }: Drift, t: number) => {
  const a = (speed[1] - speed[0]) / full;
  return t < full ? speed[0] * t + (a * t * t) / 2 : speed[0] * full + (a * full * full) / 2 + speed[1] * (t - full);
};
/** How far right of the pet something is that arrives at `at`. Gulls come faster than the scenery. */
export const ahead = (d: Drift, at: number, t: number, extra = 0) => balloonDist(d, at) - balloonDist(d, t) + extra * (at - t);
export const GULL_SPEED = 30;
/** A snack in a sliding gap slides along. */
export const snackY = (n: BalloonState["snacks"][number], t: number) => n.y + (n.gate ? gateMid(n.gate, t) - n.gate.mid : 0);

function lay(s: BalloonState) {
  const { dice: d, drift } = s;
  const at = s.next;
  const hard = at / drift.full;
  const every = ramp(drift.every[0], drift.every[1], hard) * d.between(0.92, 1.1);
  const gap = ramp(drift.gap[0], drift.gap[1], hard);
  // Never farther than the balloon can float in time.
  const far = 34 * every;
  const mid = clamp(d.between(s.mid - far, s.mid + far), TOP + 12 + gap / 2, LOW - 14 - gap / 2);
  const gate: Gate = { at, mid, gap };
  const { slide, gold, windy } = BALLOON;
  if (s.light >= slide.from && at > 10 && d.roll() < slide.often) gate.slide = Math.min(slide.far, mid - TOP - 8 - gap / 2, LOW - 10 - gap / 2 - mid);
  s.gates.push(gate);
  // Golden ones hang where it's tight.
  if (s.twist === "gold" && at > 6 && d.roll() < gold.often) s.snacks.push({ at, y: mid + (d.roll() < 0.5 ? -1 : 1) * (gap / 2 - gold.edge), gold: true, gate });
  else s.snacks.push({ at, y: mid, gate });
  const half = at - every / 2;
  const line = (s.mid + mid) / 2;
  if (at > 4 && d.roll() < 0.6) s.snacks.push({ at: half, y: line });
  if (half > drift.gulls && d.roll() < ramp(0.35, 0.7, (half - drift.gulls) / 40)) {
    const side = line > (TOP + LOW) / 2 ? -1 : 1;
    s.gulls.push({ at: half, y: clamp(line + side * d.between(34, 48), TOP + 8, LOW - 6) });
  }
  if (at > drift.wind && d.roll() < (s.twist === "wind" ? windy.often : 0.35)) s.gusts.push({ at: at + 0.35, till: at + 1.35, dir: d.roll() < 0.5 ? -1 : 1 });
  s.mid = mid;
  s.next = at + every;
}

export const balloon: Game<BalloonState> = {
  start(seed, setup = PLAIN) {
    const s: BalloonState = { ...base("Hold to rise, let go to sink", setup), drift: driftOf(setup), hearts: HEARTS, y: 96, vy: 0, gates: [], gulls: [], snacks: [], gusts: [], next: 3, mid: 96, dice: dice("balloon" + seed) };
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
      const x = ahead(s.drift, g.at, s.t);
      if (x < -GATE_W / 2 - BODY.w) {
        g.done = true;
        if (!g.hit) clean(s, BALLOON_X + 14, s.y - 34);
        if (s.streak >= BALLOON.feat) s.feat = true;
      } else if (x < GATE_W / 2 + BODY.w && !g.hit && Math.abs(s.y - gateMid(g, s.t)) > g.gap / 2 - BODY.h) {
        g.hit = true;
        if (!safe && ouch(s, BALLOON_X + 14, s.y - 34, BALLOON.safe)) return;
      }
    }
    for (const g of s.gulls) {
      if (g.hit || Math.abs(ahead(s.drift, g.at, s.t, GULL_SPEED)) > BODY.w + 5 || Math.abs(s.y - g.y) > BODY.h + 3) continue;
      g.hit = true;
      if (!(s.t < s.safeTill) && ouch(s, BALLOON_X + 14, s.y - 34, BALLOON.safe)) return;
    }
    for (const n of s.snacks) {
      if (n.got || Math.abs(ahead(s.drift, n.at, s.t)) > BODY.w + 7 || Math.abs(s.y - snackY(n, s.t)) > BODY.h + 7) continue;
      n.got = true;
      win(s, n.gold ? BALLOON.gold.worth : 1, BALLOON_X, n.y - 12);
    }
    s.gates = s.gates.filter((g) => ahead(s.drift, g.at, s.t) > -80);
    s.gulls = s.gulls.filter((g) => ahead(s.drift, g.at, s.t, GULL_SPEED) > -80);
    s.snacks = s.snacks.filter((g) => ahead(s.drift, g.at, s.t) > -80);
    s.gusts = s.gusts.filter((g) => g.till > s.t);
  },
};
