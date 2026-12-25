import type { PetLook, StageId } from "./compose";
import type { Pose, Prop, SpeciesId } from "./species";

/**
 * Every movement a pet can make, as lists of poses. Nothing is drawn here (compose.ts does that), and which movement
 * comes next is decided in lib/petLife.ts.
 *
 * Each growth stage has its own resting loop, its own way of getting around and its own little moments; each animal has
 * one signature move. Every list starts and ends close to the resting pose, so one flows into the next, and its first
 * frame also works as a still picture (that's what shows with Reduce Motion).
 */
export type AnimId =
  // resting
  | "idle" | "sad" | "hungry" | "weak" | "sleep"
  // getting around (drawn facing right)
  | "walk" | "run" | "jump"
  // answers to something you do
  | "happy" | "cuddle" | "spin" | "eat" | "bath"
  // moments
  | "look" | "curious" | "yawn" | "hiccup" | "tumble" | "pounce" | "ball" | "chase" | "stretch" | "scratch" | "shake" | "window"
  | "warmup" | "sidebend" | "victory" | "proud" | "tailwag" | "laze" | "glance" | "sigh" | "tummy" | "twitch" | "signature"
  // eggs
  | "wiggle" | "hop" | "tap" | "hatching";

type Frame = Partial<Pose>;
export interface Move {
  /** How long each frame lasts. Holding a pose = repeating it. */
  ms: number;
  frames: Frame[];
  /** Runs to the right: drawn mirrored, so the tail is behind. */
  right?: boolean;
}

/* ---------- building blocks ---------- */

type Track = (t: number) => Frame;
/** `n` ticks, each the sum of its tracks (later tracks win). */
const mix = (n: number, ...tracks: Track[]): Frame[] => Array.from({ length: n }, (_, t) => Object.assign({}, ...tracks.map((k) => k(t))));
/** Always. */
const base = (pose: Frame): Track => () => pose;
/** `pose` for `len` ticks, starting at each of `starts`. Uneven starts are what keep a loop from looking like one. */
const at = (starts: number[], pose: Frame, len = 1): Track => (t) => (starts.some((s) => t >= s && t < s + len) ? pose : {});
/** `pose` for `len` of every `every` ticks. */
const beat = (every: number, len: number, pose: Frame, from = 0): Track => (t) => ((((t - from) % every) + every) % every < len ? pose : {});
/** The same pose for `n` ticks. */
const hold = (n: number, pose: Frame): Frame[] => Array.from({ length: n }, () => pose);
/** The list `n` times over. */
const times = (n: number, frames: Frame[]): Frame[] => Array.from({ length: n }, () => frames).flat();

const BLINK: Frame = { eyes: "blink" };
const HAPPY: Frame = { eyes: "happy", mouth: "open" };
const SAD: Frame = { eyes: "sad", mouth: "sad" };
/** Pieces of the moments below. */
const RUMBLE: Prop[] = [{ id: "rumble", x: 16, y: 35 }];
const SPLASH: Prop[] = [{ id: "drops", x: 2, y: 14 }, { id: "drops2", x: 37, y: 20 }, { id: "drops2", x: 5, y: 24 }, { id: "drops", x: 35, y: 9 }];
const SPLASH2: Prop[] = [{ id: "drops2", x: 0, y: 19 }, { id: "drops", x: 38, y: 15 }, { id: "drops2", x: 4, y: 9 }, { id: "drops2", x: 36, y: 26 }];
const HIC: Frame = { y: -2, squash: -1, eyes: "wow", mouth: "none", prop: { id: "hic", x: -4, y: -4, on: "head" } };
const HIC2: Frame = { y: -1, squash: -1, eyes: "wow", mouth: "none" };
/** Something moving past, one place per frame, while the pet keeps `pose`. */
const path = (id: "ball" | "fly", places: Array<[number, number]>, pose: Frame): Frame[] => places.map(([x, y], i) => ({ ...pose, prop: { id: id === "fly" && i % 2 ? "fly2" : id, x, y } }));
/** Perfect calm, with a bird at (x, y) from the top of the head. */
const calm = (x: number, y: number, pic: 1 | 2): Frame => ({ eyes: "sleep", prop: { id: pic === 1 ? "bird" : "bird2", x, y, on: "head" } });

/** A champion stands tall. */
const TALL: Frame = { puff: 1, squash: -1 };

/* ---------- resting: one loop per stage ---------- */

const REST: Record<StageId, Move> = {
  egg: { ms: 340, frames: [{}, {}, { turn: -1 }, {}, { turn: 1 }, {}, {}, {}] },
  // Quick breaths, and never quite steady.
  baby: {
    ms: 150,
    frames: mix(48, beat(6, 3, { puff: 1, head: 1 }), beat(12, 2, { wag: 1 }), at([20], { hip: 1 }, 2), at([22], { hip: -1 }, 2), at([39], { ear: 1 }, 2), at([10, 33, 35], BLINK)),
  },
  // Ears and tail always up to something.
  junior: {
    ms: 140,
    frames: mix(48, beat(8, 4, { head: 1 }), beat(8, 2, { puff: 1 }, 1), beat(4, 2, { wag: 1 }), at([28], { wag: 0, turn: 1 }, 6), at([13, 16, 41], { ear: 1 }, 2), at([7, 26, 44], BLINK)),
  },
  // Slow and steady.
  adult: {
    ms: 190,
    frames: mix(48, beat(16, 8, { puff: 1 }, 2), beat(16, 7, { head: 1 }, 4), at([5, 7, 9, 36, 38], { wag: 1 }), at([29], { ear: 1 }), at([12, 31, 33], BLINK)),
  },
  // Chest out, and the laurel catches the light.
  champion: {
    ms: 180,
    frames: mix(48, base(TALL), beat(16, 8, { puff: 2 }, 2), at([4, 6, 34, 36, 38], { wag: 1 }), at([10, 42], BLINK), at([20], glint(-7, 2)), at([21], glint(-4, 0, true)), at([22], glint(0, -2, true)), at([23], glint(4, 0, true)), at([24], glint(7, 2))),
  },
};
/** A sparkle on the head. */
function glint(x: number, y: number, big = false): Frame {
  return { prop: { id: big ? "glint2" : "glint", x: x - (big ? 2 : 1), y: y - (big ? 2 : 1), on: "head" } };
}

/** Breathing out while curled up. Little ones breathe faster. */
const SLEEP_MS: Record<StageId, number> = { egg: 0, baby: 330, junior: 430, adult: 540, champion: 560 };
const CURLED: Frame = { eyes: "sleep", mouth: "none", low: 5 };
const sleeping = (stage: StageId): Move => ({ ms: SLEEP_MS[stage], frames: [CURLED, CURLED, { ...CURLED, puff: 1 }, { ...CURLED, puff: 1, head: 1 }, { ...CURLED, puff: 2, head: 1 }, { ...CURLED, puff: 1, head: 1 }, { ...CURLED, puff: 1 }, CURLED] });

/* ---------- getting around ---------- */

const WALK: Record<StageId, Move> = {
  egg: REST.egg,
  // Small hops.
  baby: { ms: 90, right: true, frames: [{ turn: -1, squash: 1 }, { turn: -1, y: -2, squash: -1 }, { turn: -1, y: -3, ear: 1 }, { turn: -1, y: -2, ear: 1 }, { turn: -1 }, { turn: -1, squash: 1 }] },
  // A scamper.
  junior: { ms: 75, right: true, frames: [{ turn: -2, step: 1, y: -1, wag: 1, ear: 1 }, { turn: -2, step: 1 }, { turn: -2, squash: 1, wag: 1 }, { turn: -2, step: 2, y: -1, ear: 1 }, { turn: -2, step: 2, wag: 1 }, { turn: -2, squash: 1 }] },
  // A relaxed walk: feet do the work, the head hardly moves.
  adult: { ms: 150, right: true, frames: [{ turn: -2, step: 1, hip: 1 }, { turn: -2, step: 1 }, { turn: -2, head: 1, wag: 1 }, { turn: -2, step: 2, hip: -1, wag: 1 }, { turn: -2, step: 2 }, { turn: -2, head: 1 }] },
  // An easy stride, chest first.
  champion: { ms: 110, right: true, frames: [{ ...TALL, turn: -2, step: 1, y: -1, wag: 1 }, { ...TALL, turn: -2, step: 1 }, { puff: 1, turn: -2, wag: 1 }, { ...TALL, turn: -2, step: 2, y: -1 }, { ...TALL, turn: -2, step: 2, wag: 1 }, { puff: 1, turn: -2 }] },
};

/* ---------- moments every stage shares ---------- */

const shaking: Frame[] = [
  { lean: -2, hip: 1, ear: 1, ...BLINK },
  { lean: 2, hip: -1, wag: 2, ...BLINK },
];

const MOVES: Record<Exclude<AnimId, "idle" | "sleep" | "walk" | "signature">, Move> = {
  sad: { ms: 300, frames: mix(24, base({ ...SAD, head: 1 }), at([6], { head: 2 }, 11), at([9, 19], { ...BLINK, mouth: "sad" })) },
  // Can't stop thinking about its tummy.
  hungry: { ms: 260, frames: mix(28, base({ ...SAD, head: 1 }), at([7], { head: 2, turn: 1 }, 7), at([10], { hip: 1, prop: RUMBLE }), at([11], { hip: -1, prop: RUMBLE }), at([12], { hip: 1, prop: RUMBLE }), at([4, 18, 20], { ...BLINK, mouth: "sad" })) },
  weak: { ms: 700, frames: mix(10, base({ ...SAD, low: 3, head: 1 }), at([3], { head: 2 }, 5), at([2, 6, 7], { ...BLINK, mouth: "sad" })) },

  run: {
    ms: 80,
    right: true,
    frames: [{ turn: -2, step: 1, y: -2, squash: -1, wag: 1, ear: 1 }, { turn: -2, step: 1, y: -1, wag: 1 }, { turn: -2, squash: 1 }, { turn: -2, step: 2, y: -2, squash: -1, wag: 1, ear: 1 }, { turn: -2, step: 2, y: -1, wag: 1 }, { turn: -2, squash: 1 }],
  },
  /** Two pictures, not a loop: on the way up, on the way down. */
  jump: { ms: 400, right: true, frames: [{ turn: -2, step: 1, wag: 2, squash: -2, eyes: "wow", mouth: "open" }, { turn: -2, step: 2, wag: 1, ear: 1, eyes: "happy", mouth: "open" }] },

  happy: { ms: 105, frames: [{ ...HAPPY, squash: 1 }, { ...HAPPY, y: -2, squash: -1, wag: 1, ear: 1 }, { ...HAPPY, y: -4, squash: -1, wag: 2, ear: 1 }, { ...HAPPY, y: -2, wag: 1 }, { ...HAPPY, squash: 2 }, { ...HAPPY }] },
  // Leans into your hand.
  cuddle: { ms: 150, frames: [{ eyes: "happy", low: 1 }, { eyes: "happy", low: 1, tilt: 1, lean: 1 }, { eyes: "happy", low: 1, tilt: 1, lean: 2, wag: 1 }, { eyes: "happy", low: 1, tilt: 1, lean: 2 }, { eyes: "happy", low: 1, tilt: 1, lean: 1, wag: 1 }, { eyes: "happy", low: 1 }, { eyes: "happy", low: 1, wag: 1 }, { eyes: "happy", low: 1, tilt: -1, lean: -1 }, { eyes: "happy", low: 1, tilt: -1, lean: -1, wag: 1 }] },
  spin: { ms: 85, frames: [{ squash: 1, ...HAPPY }, ...times(2, [{ ...HAPPY, y: -2, flip: 1 }, { ...HAPPY, y: -3, flip: 0.6 }, { ...HAPPY, y: -3, flip: 0.3 }, { ...HAPPY, y: -3, flip: -0.6 }, { ...HAPPY, y: -2, flip: -1 }, { ...HAPPY, y: -2, flip: -0.6 }, { ...HAPPY, y: -2, flip: 0.3 }, { ...HAPPY, y: -1, flip: 0.6 }]), { ...HAPPY, squash: 2 }, HAPPY] },
  // 14 ticks = 2.1 s, in time with the falling food (`pet-eat`).
  eat: {
    ms: 150,
    frames: [
      { eyes: "wow", turn: 1, head: -1 }, { eyes: "wow", mouth: "open", turn: 1, head: -1, ear: 1 }, { eyes: "wow", mouth: "open", turn: 1, wag: 1 },
      { eyes: "happy", mouth: "open", turn: 2, lean: 2, head: 3, squash: 1 },
      ...times(4, [{ eyes: "happy", mouth: "chew", turn: 2, lean: 2, head: 3, wag: 1 } as Frame, { eyes: "happy", mouth: "none", turn: 2, lean: 2, head: 2 } as Frame]),
      { eyes: "blink", mouth: "none", squash: -1 }, { ...HAPPY, squash: 1, wag: 1 },
    ],
  },
  // 20 ticks = 2.6 s: scrub, then shake it all off.
  bath: {
    ms: 130,
    frames: [
      ...times(3, [{ eyes: "happy", turn: -1, wag: 1 }, { eyes: "happy", head: 1, puff: 1 }, { eyes: "happy", turn: 1, wag: 1 }, { eyes: "happy", head: 1, puff: 1 }] as Frame[]),
      { ...BLINK, squash: 1 },
      ...times(3, [{ ...shaking[0], prop: SPLASH }, { ...shaking[1], prop: SPLASH2 }]),
      { ...HAPPY, squash: -1 },
    ],
  },

  look: { ms: 210, frames: mix(18, at([1], { turn: -2 }, 7), at([10], { turn: 2 }, 7), at([4], BLINK), at([2, 12], { ear: 1 }, 2), at([13, 15], { wag: 1 })) },
  curious: { ms: 160, frames: mix(20, at([1], { tilt: 1, eyes: "wow" }, 7), at([11], { tilt: -1 }, 7), at([4, 14], { ear: 1 }, 2), at([9], BLINK), at([15, 17], { wag: 1 })) },
  yawn: {
    ms: 170,
    frames: [BLINK, {}, { ...BLINK, head: -1 }, { eyes: "sleep", mouth: "open", squash: -1, head: -1, ear: 1 }, ...hold(5, { eyes: "sleep", mouth: "open", squash: -2, head: -1, ear: 1 }), { eyes: "sleep", mouth: "none", squash: 1 }, { eyes: "blink", mouth: "chew" }, { eyes: "blink", mouth: "none" }, { eyes: "blink", mouth: "chew" }, {}, BLINK, {}],
  },
  hiccup: { ms: 110, frames: [{}, {}, HIC, HIC2, { squash: 1, eyes: "wow", mouth: "none" }, ...hold(3, { eyes: "wow", mouth: "none" }), BLINK, {}, {}, HIC, HIC2, { squash: 1, ...BLINK }, {}, {}, { turn: 1 }, { turn: 1 }] },
  // Leans too far, lands on its side, kicks, and pops back up.
  tumble: {
    ms: 120,
    frames: [{ hip: 1 }, { hip: -1 }, { tilt: 1, lean: 1 }, { tilt: 1, lean: 2, hip: 1, eyes: "wow", mouth: "none" }, { tilt: 1, lean: 3, hip: 2, eyes: "wow", mouth: "none", step: 1 }, ...hold(3, { roll: 1, eyes: "wow", mouth: "none" }), { roll: 1, step: 1, ...BLINK }, { roll: 1, step: 2, eyes: "happy" }, { roll: 1, step: 1, eyes: "happy" }, { roll: 1, step: 2, eyes: "happy" }, { tilt: 1, lean: 2, eyes: "happy" }, { ...HAPPY, y: -2, squash: -1 }, { ...HAPPY, squash: 2 }, HAPPY, {}],
  },
  // Down low, wiggle, wiggle… and leap.
  pounce: {
    ms: 100,
    frames: [{ low: 2, eyes: "wow" }, ...times(4, [{ low: 4, hip: 1, wag: 2, eyes: "wow", mouth: "none" }, { low: 4, hip: -1, wag: 1, eyes: "wow", mouth: "none" }] as Frame[]), { low: 4, eyes: "wow", mouth: "none", ear: 1 }, { ...HAPPY, y: -3, squash: -2, left: 1, right: 1 }, { ...HAPPY, y: -6, squash: -2, left: 3, right: 3, ear: 1 }, { ...HAPPY, y: -5, squash: -1, left: 3, right: 3, ear: 1 }, { ...HAPPY, y: -2, left: 1, right: 1 }, { ...HAPPY, squash: 2 }, { ...HAPPY, squash: 1 }, { wag: 1 }, { wag: 2 }, { wag: 1 }, {}],
  },
  // Bats a ball that drops in: up and over its head, then back out of sight.
  ball: {
    ms: 100,
    frames: [
      ...path("ball", [[36, -16], [36, -8], [36, 4], [36, 18]], { turn: 2, eyes: "wow" }),
      ...path("ball", [[36, 34], [36, 28], [36, 27], [36, 31], [36, 34]], { turn: 2 }),
      ...path("ball", [[36, 31], [35, 18]], { turn: 2, right: 1, wag: 1, squash: 1 }),
      ...path("ball", [[32, 3], [26, -8]], { turn: 1, head: -1, eyes: "wow" }),
      ...path("ball", [[17, -11], [9, -7]], { turn: -1, head: -1, eyes: "wow", wag: 1 }),
      ...path("ball", [[3, 4], [0, 18], [-2, 33], [-2, 28], [-2, 33]], { turn: -2 }),
      ...path("ball", [[-2, 28], [0, 14]], { turn: -2, left: 1, wag: 1, squash: 1 }),
      ...path("ball", [[3, 0], [7, -14]], { turn: -2, head: -1, eyes: "wow" }),
      { ...HAPPY, squash: 1 }, { ...HAPPY, y: -2, squash: -1, wag: 2 }, { ...HAPPY, wag: 1 }, HAPPY,
    ],
  },
  // A butterfly comes by.
  chase: {
    ms: 130,
    frames: [
      ...path("fly", [[31, -13], [34, -9], [36, -4], [38, 1], [37, 6], [38, 11]], { turn: 2, eyes: "wow" }),
      ...path("fly", [[36, 7], [33, 3], [29, 0]], { turn: 2, eyes: "wow", ear: 1 }),
      ...path("fly", [[24, -2], [19, 0], [14, -2]], { eyes: "wow", head: -1 }),
      ...path("fly", [[9, 1], [5, 0]], { turn: -2, low: 3, hip: 1, eyes: "wow" }),
      ...path("fly", [[3, 3]], { turn: -2, low: 4, hip: -1, eyes: "wow" }),
      ...path("fly", [[2, 1]], { turn: -2, low: 1, left: 1, eyes: "wow" }),
      ...path("fly", [[1, -1], [0, -6]], { turn: -2, y: -4, squash: -2, left: 3, mouth: "open", eyes: "wow" }),
      ...path("fly", [[2, -10], [1, -15]], { turn: -2, squash: 2, eyes: "wow" }),
      { turn: -2, eyes: "wow" }, { tilt: -1, turn: -2 }, { tilt: -1, turn: -2 }, { wag: 1 }, {},
    ],
  },

  // Down and forward, then up tall.
  stretch: { ms: 180, frames: [{ low: 1 }, { low: 3, ...BLINK }, ...hold(4, { low: 5, eyes: "sleep", mouth: "open", wag: 2 }), { low: 3, ...BLINK }, { squash: -1, ...BLINK }, ...hold(4, { squash: -3, eyes: "sleep", mouth: "none", ear: 1 }), { squash: 1, ...BLINK }, { wag: 1 }, {}] },
  scratch: { ms: 90, frames: [{ low: 1 }, { low: 2, tilt: -1, ...BLINK }, ...times(6, [{ low: 2, tilt: -1, eyes: "happy", left: 2 }, { low: 2, tilt: -1, eyes: "happy", left: 1, ear: 1 }] as Frame[]), { low: 1, eyes: "happy" }, {}, BLINK, { wag: 1 }] },
  shake: { ms: 85, frames: [{ squash: 1, ...BLINK }, { squash: 1, ...BLINK }, ...times(4, shaking), { squash: -1, ...BLINK }, {}, { wag: 1 }, {}] },
  // Watches the world go by. The window is on its left (our left too).
  window: { ms: 240, frames: mix(18, at([1], { turn: -2, lean: -1 }, 15), at([5], { head: -1, ear: 1 }, 3), at([10], { tilt: -1 }, 5), at([4, 13], BLINK), at([7, 9, 12], { wag: 1 })) },

  // On-the-spot jog before the big one.
  warmup: { ms: 110, frames: [{ ...TALL }, ...times(5, [{ ...TALL, step: 1, y: -2, left: 1, wag: 1 }, { puff: 1 }, { ...TALL, step: 2, y: -2, right: 1, ear: 1 }, { puff: 1, wag: 1 }] as Frame[]), { ...TALL, ...HAPPY }, { ...TALL, ...HAPPY }, TALL] },
  // A runner's side stretch, both ways.
  sidebend: { ms: 170, frames: [TALL, { ...TALL, right: 1 }, ...hold(5, { squash: -2, right: 3, tilt: -1, lean: -2, eyes: "happy" }), { ...TALL, right: 1 }, TALL, { ...TALL, left: 1 }, ...hold(5, { squash: -2, left: 3, tilt: 1, lean: 2, eyes: "happy" }), { ...TALL, left: 1 }, TALL] },
  victory: { ms: 100, frames: [{ squash: 1 }, { squash: 3, ...BLINK }, { ...HAPPY, y: -3, squash: -2, left: 1, right: 1 }, { ...HAPPY, y: -6, squash: -2, left: 3, right: 3, ear: 1, ...glint(-9, -1, true) }, { ...HAPPY, y: -7, squash: -2, left: 3, right: 3, ear: 1, ...glint(9, 0, true) }, { ...HAPPY, y: -6, squash: -1, left: 3, right: 3, ear: 1 }, { ...HAPPY, y: -3, left: 3, right: 3 }, { ...HAPPY, squash: 3 }, { ...HAPPY, left: 3, right: 3, squash: -1 }, ...hold(5, { ...HAPPY, left: 3, right: 3, squash: -1, wag: 1 }), { ...HAPPY }, TALL] },
  proud: { ms: 170, frames: [TALL, { puff: 2, squash: -1, ...BLINK }, ...hold(4, { puff: 3, squash: -2, eyes: "happy" }), { puff: 3, squash: -2, eyes: "happy", wag: 1, ...glint(6, 0) }, { puff: 3, squash: -2, eyes: "happy", ...glint(6, 0, true) }, { puff: 2, squash: -2, eyes: "happy", wag: 1, ...glint(6, 0) }, { puff: 2, squash: -1, eyes: "happy" }, TALL] },
  // Somebody logged a workout.
  tailwag: { ms: 100, frames: mix(20, beat(2, 1, { wag: 2 }), beat(4, 2, { head: 1 }), base({ eyes: "happy" }), at([0, 19], { eyes: "open" }), at([6, 14], { ear: 1 }, 2)) },
  // Rest day: flat on the rug, awake, in no hurry at all.
  laze: { ms: 320, frames: mix(20, base({ low: 5, eyes: "happy" }), beat(6, 3, { puff: 1 }), at([0, 19], { low: 2, eyes: "open" }), at([5, 6, 13], { wag: 1 }), at([9], { ear: 1 })) },
  // Something is waiting over there, on the right.
  glance: { ms: 170, frames: mix(16, at([1], { turn: 2 }, 6), at([8], { tilt: 1, turn: 2, eyes: "wow" }, 6), at([5], BLINK), at([9, 11, 13], { wag: 1 }), at([3], { ear: 1 }, 2)) },

  sigh: { ms: 260, frames: [{ ...SAD, head: 1 }, { ...SAD, puff: 2, squash: -1 }, { ...SAD, puff: 2, squash: -1 }, { eyes: "sleep", mouth: "none", squash: 1, prop: { id: "puff", x: 31, y: 32 } }, { eyes: "sleep", mouth: "none", squash: 2, prop: { id: "puff2", x: 34, y: 29 } }, { ...SAD, head: 2 }, { ...SAD, head: 2 }, { ...SAD, head: 1 }] },
  tummy: { ms: 200, frames: [{ ...SAD, head: 1 }, { ...SAD, head: 2 }, { ...SAD, head: 2, hip: 1, prop: RUMBLE }, { ...SAD, head: 2, hip: -1, prop: RUMBLE }, { ...SAD, head: 2, hip: 1, prop: RUMBLE }, { ...SAD, head: 2 }, { eyes: "wow", mouth: "none", turn: 2 }, { eyes: "wow", mouth: "none", turn: 2 }, { eyes: "sad", mouth: "open", turn: 2 }, { eyes: "sad", mouth: "open", turn: 2 }, { ...SAD, head: 1 }] },
  // In its sleep.
  twitch: { ms: 240, frames: [CURLED, { ...CURLED, ear: 1 }, CURLED, { ...CURLED, ear: 1 }, { ...CURLED, puff: 1 }, { ...CURLED, puff: 1, wag: 1 }, { ...CURLED, puff: 1 }, CURLED] },

  wiggle: { ms: 95, frames: [{}, { turn: -1 }, { turn: 1 }, { turn: -2 }, { turn: 2 }, { turn: -1 }, { turn: 1 }, {}, {}, {}] },
  hop: { ms: 100, frames: [{}, { squash: 1 }, { squash: 2 }, { y: -2, squash: -1 }, { y: -3, squash: -1, turn: 1 }, { y: -2, turn: 1 }, { squash: 2 }, { squash: 1 }, { turn: -1 }, {}, { squash: 2 }, { y: -2, squash: -1, turn: -1 }, { y: -1, turn: -1 }, { squash: 1 }, {}] },
  // Tock, tock. Somebody's in there.
  tap: { ms: 120, frames: [{}, {}, { turn: 1, prop: [{ id: "tap", x: 31, y: 24, flip: true }] }, { turn: 1, prop: [{ id: "tap", x: 31, y: 24, flip: true }] }, {}, {}, { turn: 1, prop: [{ id: "tap", x: 31, y: 24, flip: true }] }, { turn: 1, prop: [{ id: "tap", x: 31, y: 24, flip: true }] }, {}, {}, {}, { turn: -1, prop: [{ id: "tap", x: 6, y: 27 }] }, { turn: -1, prop: [{ id: "tap", x: 6, y: 27 }] }, {}, {}, {}] },
  // Ready: cracked, glowing and hardly able to wait.
  hatching: { ms: 110, frames: mix(28, base({ crack: 2 }), at([4, 6, 8, 18, 20], { turn: -1 }), at([5, 7, 9, 19, 21], { turn: 1 }), at([10], { squash: 2 }), at([11], { y: -2, squash: -1 }), at([12], { y: -3, squash: -1 }), at([13], { squash: 2 }), at([2, 3, 4, 5, 6, 16, 17, 18, 19, 20, 21, 22], { lit: 1 })) },
};

/* ---------- one signature move per animal ---------- */

const SIGNATURE: Record<SpeciesId, Move> = {
  // Wags so hard the whole back end goes with it.
  golden: { ms: 80, frames: [{}, ...times(9, [{ ...HAPPY, wag: 2, hip: 2, lean: -1, ear: 1 }, { ...HAPPY, wag: 0, hip: -2, lean: 1 }] as Frame[]), HAPPY, {}] },
  // Sniffs its way across the floor.
  pig: { ms: 130, frames: [{ low: 1 }, ...[-2, -2, -1, 0, 1, 2, 2, 2].flatMap((x): Frame[] => [{ low: 3, head: 1, lean: x, turn: Math.sign(x), nose: 1, mouth: "none" }, { low: 3, head: 1, lean: x, turn: Math.sign(x), mouth: "none" }]), { low: 1, eyes: "wow", nose: 1 }, { ...HAPPY, wag: 1 }, { wag: 0 }] },
  // Lunch.
  panda: {
    ms: 170,
    frames: [{ low: 1 }, ...(["bamboo", "bamboo2", "bamboo3"] as const).flatMap((id): Frame[] => times(3, [{ low: 1, eyes: "happy", mouth: "open", right: 2, prop: { id, x: 1, y: -2, on: "mouth" } }, { low: 1, eyes: "happy", mouth: "chew", right: 2, head: 1, prop: { id, x: 1, y: -2, on: "mouth" } }])), { low: 1, eyes: "happy", mouth: "chew" }, { low: 1, eyes: "happy", mouth: "none" }, { low: 1, eyes: "happy", mouth: "chew" }, {}],
  },
  // Pfff. There: eyes.
  highland: { ms: 150, frames: [{}, { ...BLINK, puff: 1, head: -1 }, { ...BLINK, puff: 2, squash: -1 }, ...hold(2, { eyes: "wow", mouth: "open", fringe: 1, squash: 1, prop: { id: "puff", x: 17, y: -6, on: "head" } } as Frame), { eyes: "wow", mouth: "open", fringe: 1, prop: { id: "puff2", x: 18, y: -9, on: "head" } }, ...hold(4, { eyes: "wow", fringe: 1, ear: 1 } as Frame), {}, BLINK, { ear: 1 }, {}] },
  // A bird drops in. The capybara does not mind. The capybara minds nothing.
  capybara: { ms: 170, frames: [{ eyes: "blink" }, calm(17, -31, 2), calm(16, -25, 1), calm(13, -19, 2), calm(9, -13, 1), calm(3, -9, 2), calm(-4, -6, 1), calm(-4, -6, 1), calm(-4, -7, 2), calm(-4, -6, 1), calm(-4, -6, 1), { ...calm(-4, -6, 1), ear: 1 }, { ...calm(-4, -6, 1), ear: 1 }, calm(-4, -6, 1), calm(-3, -7, 2), calm(-3, -6, 1), calm(-3, -6, 1), calm(-3, -6, 1), calm(-7, -10, 2), calm(-11, -16, 1), calm(-14, -22, 2), calm(-15, -29, 1), { eyes: "blink" }, {}] },
  // Round and round.
  alpaca: { ms: 150, frames: [{}, ...times(6, [{ jaw: -1, eyes: "blink" }, { mouth: "none", eyes: "blink", head: 1 }, { jaw: 1, eyes: "blink" }, { mouth: "none", eyes: "blink" }] as Frame[]).map((f, i): Frame => (i > 9 && i < 15 ? { ...f, eyes: "open", ear: 1 } : f)), { eyes: "blink" }, {}] },
  // Up on its hind legs, arms in the air. Terrifying (it hopes).
  redpanda: { ms: 150, frames: [{ low: 2 }, { squash: -2, left: 1, right: 1, eyes: "wow" }, ...hold(4, { squash: -4, left: 3, right: 3, eyes: "wow", mouth: "open" }), ...times(2, [{ squash: -4, left: 3, right: 3, eyes: "wow", mouth: "open", tilt: 1, hip: 1 }, { squash: -4, left: 3, right: 3, eyes: "wow", mouth: "open" }, { squash: -4, left: 3, right: 3, eyes: "wow", mouth: "open", tilt: -1, hip: -1 }, { squash: -4, left: 3, right: 3, eyes: "wow", mouth: "open" }] as Frame[]), { squash: -2, left: 1, right: 1, eyes: "happy" }, { squash: 1, eyes: "happy" }, {}] },
  // Twitch, twitch… then a jump with a twist.
  bunny: { ms: 90, frames: [{}, ...times(4, [{ nose: 1 }, {}, { nose: 1, ear: 1 }, { ear: 1 }] as Frame[]), { low: 2, eyes: "wow" }, { low: 4, eyes: "wow" }, { ...HAPPY, y: -3, squash: -2 }, { ...HAPPY, y: -5, squash: -2, flip: 0.6, ear: 1 }, { ...HAPPY, y: -7, squash: -2, flip: 0.3, ear: 1 }, { ...HAPPY, y: -7, squash: -2, flip: -0.6, ear: 1 }, { ...HAPPY, y: -7, squash: -2, flip: -1, ear: 1 }, { ...HAPPY, y: -6, squash: -2, flip: -0.6, ear: 1 }, { ...HAPPY, y: -5, squash: -1, flip: 0.3 }, { ...HAPPY, y: -3, flip: 0.6 }, { ...HAPPY, squash: 2 }, { ...HAPPY, squash: 1 }, { wag: 1 }, {}] },
};

/** The movement a look makes for `anim`. */
export function moveOf({ species, stage }: Pick<PetLook, "species" | "stage">, anim: AnimId): Move {
  if (stage === "egg") return anim === "wiggle" || anim === "hop" || anim === "tap" || anim === "hatching" ? MOVES[anim] : anim === "happy" || anim === "cuddle" || anim === "spin" ? MOVES.hop : REST.egg;
  if (anim === "idle") return REST[stage];
  if (anim === "sleep") return sleeping(stage);
  if (anim === "walk") return WALK[stage];
  if (anim === "signature") return SIGNATURE[species];
  return MOVES[anim];
}
/** How long it takes to play once. */
export const lengthOf = (look: Pick<PetLook, "species" | "stage">, anim: AnimId) => {
  const m = moveOf(look, anim);
  return m.ms * m.frames.length;
};
