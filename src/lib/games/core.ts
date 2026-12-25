import { seeded } from "../seeded";

/**
 * What every mini-game shares. A game is plain rules: a state, what the player's finger does, and a tiny step of time.
 * No drawing and no clock in here, so both phones play the same thing and `npm test` can play thousands of rounds.
 */

/** The playing field, in art pixels. Screens may show more around it, never less. y runs down. */
export const FIELD = { w: 120, h: 200 };
/** Seconds per step. Always the same, so a slow phone gets the same game. */
export const STEP = 1 / 120;
export const HEARTS = 3;
/** Clean moves in a row before treats count double. */
export const ROLL = 5;
/** A tap this long before landing still counts, in seconds. */
export const EARLY = 0.13;

export interface Input {
  /** Pressed since the last step. */
  tap: boolean;
  /** Finger or key is down. */
  held: boolean;
  /** Let go since the last step. */
  release: boolean;
  /** The press came from the keyboard, so `x` and `y` mean nothing. */
  key: boolean;
  /** Where the finger is, in field pixels. */
  x: number;
  y: number;
  /** Where it went down. A quick finger is already somewhere else by the next step. */
  downX: number;
  downY: number;
  /** Arrow keys: −1, 0 or 1. */
  ax: number;
  ay: number;
  /** Copycat: the button pressed since the last step. */
  pick?: number;
}
export const idle = (): Input => ({ tap: false, held: false, release: false, key: false, x: FIELD.w / 2, y: FIELD.h / 2, downX: FIELD.w / 2, downY: FIELD.h / 2, ax: 0, ay: 0 });

/** A little word that floats up where something happened. */
export interface Pop {
  x: number;
  y: number;
  text: string;
  /** When it appeared, in game seconds. */
  at: number;
  good: boolean;
}

export interface Base {
  /** Seconds played. */
  t: number;
  treats: number;
  hearts: number;
  over: boolean;
  /** Clean moves in a row. */
  streak: number;
  /** Until when a bump can't hurt again. */
  safeTill: number;
  pops: Pop[];
  /** The line under the game. */
  hint: string;
}
export const base = (hint: string): Base => ({ t: 0, treats: 0, hearts: HEARTS, over: false, streak: 0, safeTill: 0, pops: [], hint });

export interface Game<S extends Base> {
  start: (seed: string) => S;
  step: (s: S, input: Input) => void;
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** From `a` to `b` as `t` goes 0 → 1, and no further. */
export const ramp = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);

/** Dice that roll the same on every phone. */
export function dice(seed: string) {
  let n = 0;
  const roll = () => seeded(seed + "#" + n++);
  return {
    roll,
    between: (a: number, b: number) => a + roll() * (b - a),
    pick: <T>(list: T[]): T => list[Math.floor(roll() * list.length)],
  };
}
export type Dice = ReturnType<typeof dice>;

export const pop = (s: Base, x: number, y: number, text: string, good = true) => {
  // Two words at the same moment go one above the other.
  const up = s.pops.filter((p) => p.at === s.t).length;
  s.pops = s.pops.filter((p) => s.t - p.at < 1).concat({ x, y: y - up * 14, text, at: s.t, good });
};
export const rolling = (s: Base) => s.streak >= ROLL;
/** Caught `n` treats: twice as many while on a roll. */
export const win = (s: Base, n: number, x: number, y: number) => {
  const got = rolling(s) ? n * 2 : n;
  s.treats += got;
  pop(s, x, y, "+" + got);
};
/** One clean move more. */
export const clean = (s: Base, x: number, y: number) => {
  if (++s.streak === ROLL) pop(s, x, y, "On a roll!");
};
/** Loses a heart, and the roll. True when that was the last one. */
export const ouch = (s: Base, x: number, y: number, safe: number) => {
  s.hearts--;
  s.streak = 0;
  s.safeTill = s.t + safe;
  pop(s, x, y, "Oops!", false);
  if (s.hearts <= 0) s.over = true;
  return s.over;
};
