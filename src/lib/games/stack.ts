import { base, clamp, cue, dice, pop, ramp, STEP, type Base, type Dice, type Game } from "./core";

/** Pancake Stack. Each pancake slides to and fro; a tap drops it. What hangs over falls off. */
export const STACK = {
  width: 54,
  /** Pixels a second for the first pancake and from the 30th on. */
  speed: [56, 128],
  full: 30,
  /** This close counts as perfect, in pixels. */
  perfect: 2,
  /** Perfect drops in a row before the stack grows back, and by how much. */
  again: 3,
  grow: 5,
  /** How far each side it slides. */
  swing: 50,
  /** Seconds a pancake takes to fall. */
  fall: 0.12,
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
  cakes: Cake[];
  crumbs: Crumb[];
  /** The one on its way: `falling` counts down once it's dropped. */
  now: Cake & { from: number; since: number; speed: number; falling: number };
  dice: Dice;
}

const send = (s: StackState) => {
  const n = s.cakes.length;
  s.now = { x: 0, w: s.cakes[n - 1]?.w ?? STACK.width, from: s.dice.roll() < 0.5 ? -1 : 1, since: s.t, falling: 0, speed: ramp(STACK.speed[0], STACK.speed[1], n / STACK.full) * s.dice.between(0.88, 1.12) };
  s.now.x = slide(s);
};
const slide = (s: StackState) => {
  const { from, since, speed } = s.now;
  const lap = STACK.swing * 4;
  const d = ((s.t - since) * speed) % lap;
  return STACK_MID + from * (d < lap / 2 ? STACK.swing - d : d - STACK.swing * 3);
};

export const stack: Game<StackState> = {
  start(seed) {
    const s = { ...base("Tap to drop it!"), hearts: 0, cakes: [{ x: STACK_MID, w: STACK.width }], crumbs: [], dice: dice("stack" + seed) } as unknown as StackState;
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
      const off = now.x - under.x;
      const row = s.cakes.length;
      if (Math.abs(off) >= under.w - 1) {
        s.crumbs.push({ x: now.x, w: now.w, row, at: s.t, side: Math.sign(off) });
        pop(s, now.x, topOf(s), "Oh no!", false);
        cue(s, "oops");
        s.over = true;
        return;
      }
      if (Math.abs(off) <= STACK.perfect) {
        s.streak++;
        const wide = s.streak >= STACK.again ? Math.min(STACK.width, under.w + STACK.grow) : under.w;
        s.cakes.push({ x: under.x, w: wide, perfect: true });
        s.treats += 2;
        pop(s, under.x, topOf(s), "Perfect! +2");
        cue(s, "perfect", s.streak - 1);
      } else {
        s.streak = 0;
        const w = under.w - Math.abs(off);
        s.cakes.push({ x: under.x + off / 2, w });
        s.crumbs.push({ x: now.x + (Math.sign(off) * w) / 2, w: Math.abs(off), row, at: s.t, side: Math.sign(off) });
        s.treats += 1;
        pop(s, under.x, topOf(s), "+1");
        cue(s, "plop");
      }
      s.crumbs = s.crumbs.filter((c) => s.t - c.at < 1.5);
      s.hint = s.streak >= STACK.again ? "On a roll: it's growing back!" : "Tap to drop it!";
      send(s);
      return;
    }
    now.x = clamp(slide(s), STACK_MID - STACK.swing, STACK_MID + STACK.swing);
    if (i.tap) now.falling = STACK.fall;
  },
};
