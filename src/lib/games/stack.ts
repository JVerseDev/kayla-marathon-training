import { HEARTS, PLAIN, base, byLight, clamp, cue, dice, ouch, pop, ramp, STEP, type Base, type Dice, type Game } from "./core";

/** Pancake Stack. Each pancake slides to and fro; a tap drops it. What hangs over falls off. */
export const STACK = {
  width: 54,
  /** Pixels a second for the first pancake and from `full` on. First with one light, then with five. */
  speed: [[56, 128], [62, 132]],
  full: [34, 24],
  /** This close counts as perfect, in pixels. */
  perfect: 2,
  /** Perfect drops in a row before the stack grows back, and by how much. */
  again: 3,
  grow: 5,
  /** How far each side it slides. */
  swing: 50,
  /** Seconds a pancake takes to fall. */
  fall: 0.12,
  /** Seconds before the next one sets off. */
  rest: 0.3,
  /** Missing the stack costs a heart; the next pancake is at least this wide again. */
  least: 14,
  /** After this many pancakes the plate moves, too: how far each way, and seconds there and back. */
  plate: { after: 12, far: [5, 11], lap: [5.2, 3.8] },
  /** A windy week sways the stack from the start: how far each way at the top, once it's this tall, and how fast. */
  wind: { far: 7, tall: 14, lap: 3.1 },
  /** Small pancakes come from this many lights on: one in how many, how wide, and what they're worth. */
  small: { from: 3, every: 6, w: 0.5, worth: 3 },
  /** A golden week: one in how many, and what it's worth dead center. */
  gold: { every: 7, worth: 4 },
  /** Perfect drops in a row for the star. */
  feat: 3,
};
export const STACK_MID = 60;
/** Where the plate is, and how thick a pancake is. */
export const PLATE = 146;
export const THICK = 6;
/** How far the view has moved up to keep the top in sight. */
export const climbed = (rows: number) => Math.max(0, rows * THICK - 78);
const topOf = (s: StackState) => PLATE - s.cakes.length * THICK + climbed(s.cakes.length) - 16;

export interface Cake {
  x: number;
  w: number;
  perfect?: boolean;
  gold?: boolean;
  /** A small one lying on top of a full one: where its middle is. */
  small?: { x: number; w: number };
}
/** A trimmed-off end, falling. */
export interface Crumb {
  x: number;
  w: number;
  row: number;
  at: number;
  side: number;
}
export interface StackState extends Base {
  /** Where each one lies on the plate. The plate itself may be somewhere else: see `lean`. */
  cakes: Cake[];
  crumbs: Crumb[];
  /** The one on its way: `falling` counts down once it's dropped. */
  now: { x: number; w: number; kind: "cake" | "small" | "gold"; from: number; since: number; speed: number; falling: number };
  /** Pancakes sent so far, missed ones too. */
  sent: number;
  /** When the plate began to move. */
  movedAt?: number;
  dice: Dice;
}

/** How far a row is from where it lies on the plate at this moment: the plate moves as a whole, wind bends the top. */
export function lean(s: StackState, row: number, t = s.t): number {
  const { plate, wind } = STACK;
  const moving = s.movedAt === undefined ? 0 : byLight(s, plate.far[0], plate.far[1]) * ramp(0, 1, (t - s.movedAt) / 3) * Math.sin(((t - s.movedAt) / byLight(s, plate.lap[0], plate.lap[1])) * Math.PI * 2);
  const bent = s.twist === "wind" ? wind.far * Math.min(1, row / wind.tall) * Math.sin((t / wind.lap) * Math.PI * 2) : 0;
  return moving + bent;
}
/** Where the middle of the top is. */
export const topX = (s: StackState, t = s.t) => s.cakes[s.cakes.length - 1].x + lean(s, s.cakes.length, t);

const send = (s: StackState) => {
  const n = s.sent++;
  const under = s.cakes[s.cakes.length - 1].w;
  const { small, gold, speed, full } = STACK;
  const kind = s.light >= small.from && n > 4 && n % small.every === 0 ? "small" : s.twist === "gold" && n > 1 && n % gold.every === 3 ? "gold" : "cake";
  const pace = ramp(byLight(s, speed[0][0], speed[1][0]), byLight(s, speed[0][1], speed[1][1]), n / byLight(s, full[0], full[1]));
  s.now = { x: 0, w: kind === "small" ? Math.max(8, Math.round(under * small.w)) : under, kind, from: s.dice.roll() < 0.5 ? -1 : 1, since: s.t + STACK.rest, falling: 0, speed: pace * s.dice.between(0.88, 1.12) };
  s.now.x = slide(s);
  s.hint = kind === "small" ? "A small one: anywhere on top!" : kind === "gold" ? "Golden! Dead center, please" : s.streak >= STACK.again ? "On a roll: it's growing back!" : "Tap to drop it!";
};
/** Where the one on its way is. */
export const slide = (s: StackState, t = s.t) => {
  const { from, since, speed } = s.now;
  const lap = STACK.swing * 4;
  const d = (Math.max(0, t - since) * speed) % lap;
  return STACK_MID + from * (d < lap / 2 ? STACK.swing - d : d - STACK.swing * 3);
};

export const stack: Game<StackState> = {
  start(seed, setup = PLAIN) {
    const s = { ...base("Tap to drop it!", setup), hearts: HEARTS, cakes: [{ x: STACK_MID, w: STACK.width }], crumbs: [], sent: 0, dice: dice("stack" + seed) } as unknown as StackState;
    send(s);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    const { now } = s;
    if (now.falling > 0) {
      now.falling -= STEP;
      if (now.falling > 0) return;
      const under = s.cakes[s.cakes.length - 1];
      const row = s.cakes.length;
      // Where it comes down on a stack that may be moving.
      const at = now.x - lean(s, row);
      const off = at - under.x;
      const on = now.kind === "small" ? Math.abs(off) <= (under.w - now.w) / 2 + 1 : Math.abs(off) < under.w - 1;
      if (!on) {
        s.crumbs.push({ x: at, w: now.w, row, at: s.t, side: Math.sign(off) || 1 });
        if (now.kind !== "small") under.w = Math.max(under.w, STACK.least);
        if (ouch(s, now.x, topOf(s), 0)) return;
      } else if (now.kind === "small") {
        s.cakes.push({ x: under.x, w: under.w, small: { x: at, w: now.w } });
        s.treats += STACK.small.worth;
        pop(s, now.x, topOf(s), "+" + STACK.small.worth);
        cue(s, "plop");
      } else if (Math.abs(off) <= STACK.perfect) {
        s.streak++;
        if (s.streak >= STACK.feat) s.feat = true;
        const wide = s.streak >= STACK.again ? Math.min(STACK.width, under.w + STACK.grow) : under.w;
        const got = now.kind === "gold" ? STACK.gold.worth : 2;
        s.cakes.push({ x: under.x, w: wide, perfect: true, gold: now.kind === "gold" });
        s.treats += got;
        pop(s, now.x, topOf(s), "Perfect! +" + got);
        cue(s, "perfect", s.streak - 1);
      } else {
        s.streak = 0;
        const w = under.w - Math.abs(off);
        s.cakes.push({ x: under.x + off / 2, w, gold: now.kind === "gold" });
        s.crumbs.push({ x: at + (Math.sign(off) * w) / 2, w: Math.abs(off), row, at: s.t, side: Math.sign(off) });
        s.treats += 1;
        pop(s, now.x, topOf(s), "+1");
        cue(s, "plop");
      }
      if (s.movedAt === undefined && s.cakes.length > STACK.plate.after) s.movedAt = s.t;
      s.crumbs = s.crumbs.filter((c) => s.t - c.at < 1.5);
      send(s);
      return;
    }
    now.x = clamp(slide(s), STACK_MID - STACK.swing, STACK_MID + STACK.swing);
    if (i.tap && s.t >= now.since) now.falling = STACK.fall;
  },
};
