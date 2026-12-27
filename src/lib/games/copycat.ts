import { PLAIN, STEP, base, byLight, cue, dice, ouch, pop, ramp, type Base, type Dice, type Game, type Setup } from "./core";

/** Copycat. The pet dances, you repeat it. One move longer each time, then faster, and now and then backwards. */
export const COPYCAT = {
  /** Moves in the first dance: with one light, and from `later` lights on. */
  first: [2, 3],
  later: 3,
  /** Seconds a move is shown: for the first dance, and from `full` moves on. First with one light, then with five. */
  beat: [[0.8, 0.42], [0.62, 0.34]],
  full: 11,
  /** From this many moves on, every third dance is backwards. */
  backwards: 6,
  /** Seconds between rounds. */
  rest: 1.1,
  /** A friend jumps in from this many lights on: how often between two moves. Never in a backwards dance. */
  friend: { from: 3, often: 0.3 },
  /** A windy week: this much faster. */
  wind: 0.8,
};
/** Hop, spin, bow, shake. The screen knows what they look like. */
export const DANCE = 4;

export interface Show {
  move: number;
  /** A friend does this one: don't copy it. */
  friend: boolean;
  /** Its place in the dance, for the pet's own. */
  k: number;
}
export interface CopycatState extends Base {
  phase: "ready" | "show" | "echo" | "right" | "wrong";
  /** When this phase began. */
  since: number;
  moves: number[];
  /** Moves in this dance. */
  n: number;
  /** What there is to see, friend and all. */
  show: Show[];
  backwards: boolean;
  /** A golden week: this move of the dance counts twice. −1 when there is none. */
  golden: number;
  /** Right taps so far. */
  done: number;
  /** The move being danced now, since when, and whether it's the friend's. */
  move?: number;
  moveAt: number;
  friend: boolean;
  /** Which one of `show` that is. */
  at: number;
  dice: Dice;
}
export const beatOf = (s: { light: number; twist: Setup["twist"] }, n: number) => {
  const [one, five] = COPYCAT.beat;
  return ramp(byLight(s, one[0], five[0]), byLight(s, one[1], five[1]), (n - 2) / (COPYCAT.full - 2)) * (s.twist === "wind" ? COPYCAT.wind : 1);
};
/** The button that comes next. */
export const wanted = (s: CopycatState) => s.moves[s.backwards ? s.n - 1 - s.done : s.done];

const go = (s: CopycatState, phase: CopycatState["phase"]) => {
  s.phase = phase;
  s.since = s.t;
  s.move = undefined;
  s.friend = false;
};
const learn = (s: CopycatState, n: number) => {
  const { dice: d } = s;
  while (s.moves.length < n) {
    const m = Math.floor(d.roll() * DANCE);
    const [a, b] = s.moves.slice(-2);
    if (s.moves.length > 1 && a === m && b === m) continue; // never three the same
    s.moves.push(m);
  }
  s.n = n;
  s.done = 0;
  s.backwards = n >= COPYCAT.backwards && n % 3 === 0;
  s.golden = s.twist === "gold" ? Math.floor(d.roll() * n) : -1;
  s.show = [];
  s.moves.slice(0, n).forEach((move, k) => {
    // Never first and never last, so it's clear who starts and when the dance is over.
    if (k && !s.backwards && s.light >= COPYCAT.friend.from && d.roll() < COPYCAT.friend.often) s.show.push({ move: (move + 1 + Math.floor(d.roll() * (DANCE - 1))) % DANCE, friend: true, k: -1 });
    s.show.push({ move, friend: false, k });
  });
};

export const copycat: Game<CopycatState> = {
  start(seed, setup = PLAIN) {
    const s: CopycatState = { ...base("Watch closely…", setup), phase: "ready", since: 0, moves: [], n: 0, show: [], backwards: false, golden: -1, done: 0, moveAt: 0, friend: false, at: 0, dice: dice("copycat" + seed) };
    learn(s, COPYCAT.first[setup.light >= COPYCAT.later ? 1 : 0]);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    const into = s.t - s.since;
    const beat = beatOf(s, s.n);
    if (s.phase === "ready") {
      const friend = s.show.some((x) => x.friend);
      s.hint = s.backwards ? "This one goes backwards!" : friend ? "A friend jumps in: copy only your pet" : "Watch closely…";
      if (into > (s.backwards || friend ? 1.4 : 0.7)) go(s, "show");
    } else if (s.phase === "show") {
      const k = Math.floor(into / beat);
      if (k >= s.show.length) {
        go(s, "echo");
        s.hint = s.backwards ? "Your turn: last move first!" : "Your turn!";
        return;
      }
      // A short pause between moves, so two the same don't melt together.
      const showing = into - k * beat < beat * 0.82;
      if (showing && s.move === undefined) {
        s.at = k;
        s.move = s.show[k].move;
        s.friend = s.show[k].friend;
        s.moveAt = s.t;
        // The friend dances without a note.
        if (!s.friend) cue(s, "move", s.move);
      } else if (!showing) {
        s.move = undefined;
        s.friend = false;
      }
    } else if (s.phase === "echo") {
      if (s.move !== undefined && s.t - s.moveAt > 0.45) s.move = undefined;
      if (i.pick === undefined) return;
      s.move = i.pick;
      s.moveAt = s.t;
      if (i.pick !== wanted(s)) {
        s.since = s.t;
        s.phase = "wrong";
        s.hint = "Not quite. Watch again!";
        ouch(s, 60, 70, 0);
        return;
      }
      cue(s, "move", i.pick);
      if (++s.done < s.n) return;
      s.streak++;
      if (s.backwards) s.feat = true;
      const got = s.n + (s.golden < 0 ? 0 : 2);
      s.treats += got;
      pop(s, 60, 70, "+" + got);
      s.since = s.t;
      s.phase = "right";
      s.hint = "You got it!";
    } else if (s.phase === "right" && into >= 0.3 && into < 0.3 + STEP) {
      // After the last note, not on top of it.
      cue(s, "roll");
    } else if (into > COPYCAT.rest) {
      learn(s, s.phase === "right" ? s.n + 1 : s.n);
      go(s, "ready");
    }
  },
};
