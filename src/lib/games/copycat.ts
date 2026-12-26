import { STEP, base, cue, dice, ouch, pop, ramp, type Base, type Dice, type Game } from "./core";

/** Copycat. The pet dances, you repeat it. One move longer each time, then faster, and now and then backwards. */
export const COPYCAT = {
  first: 2,
  /** Seconds a move is shown: for the first dance, and from `full` moves on. */
  beat: [0.8, 0.42],
  full: 11,
  /** From this many moves on, every third dance is backwards. */
  backwards: 6,
  /** Seconds between rounds. */
  rest: 1.1,
};
/** Hop, spin, bow, shake. The screen knows what they look like. */
export const DANCE = 4;

export interface CopycatState extends Base {
  phase: "ready" | "show" | "echo" | "right" | "wrong";
  /** When this phase began. */
  since: number;
  moves: number[];
  /** Moves in this dance. */
  n: number;
  backwards: boolean;
  /** Right taps so far. */
  done: number;
  /** The move the pet is doing now, and since when. */
  move?: number;
  moveAt: number;
  dice: Dice;
}
export const beatOf = (n: number) => ramp(COPYCAT.beat[0], COPYCAT.beat[1], (n - COPYCAT.first) / (COPYCAT.full - COPYCAT.first));
/** The button that comes next. */
export const wanted = (s: CopycatState) => s.moves[s.backwards ? s.n - 1 - s.done : s.done];

const go = (s: CopycatState, phase: CopycatState["phase"]) => {
  s.phase = phase;
  s.since = s.t;
  s.move = undefined;
};
const learn = (s: CopycatState, n: number) => {
  while (s.moves.length < n) {
    const m = Math.floor(s.dice.roll() * DANCE);
    const [a, b] = s.moves.slice(-2);
    if (s.moves.length > 1 && a === m && b === m) continue; // never three the same
    s.moves.push(m);
  }
  s.n = n;
  s.done = 0;
  s.backwards = n >= COPYCAT.backwards && n % 3 === 0;
};

export const copycat: Game<CopycatState> = {
  start(seed) {
    const s: CopycatState = { ...base("Watch closely…"), phase: "ready", since: 0, moves: [], n: 0, backwards: false, done: 0, moveAt: 0, dice: dice("copycat" + seed) };
    learn(s, COPYCAT.first);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    const into = s.t - s.since;
    const beat = beatOf(s.n);
    if (s.phase === "ready") {
      s.hint = s.backwards ? "This one goes backwards!" : "Watch closely…";
      if (into > (s.backwards ? 1.4 : 0.7)) go(s, "show");
    } else if (s.phase === "show") {
      const k = Math.floor(into / beat);
      if (k >= s.n) {
        go(s, "echo");
        s.hint = s.backwards ? "Your turn: last move first!" : "Your turn!";
        return;
      }
      // A short pause between moves, so two the same don't melt together.
      const showing = into - k * beat < beat * 0.82;
      if (showing && s.move === undefined) {
        s.move = s.moves[k];
        s.moveAt = s.t;
        cue(s, "move", s.move);
      } else if (!showing) s.move = undefined;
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
      s.treats += s.n;
      pop(s, 60, 70, "+" + s.n);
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
