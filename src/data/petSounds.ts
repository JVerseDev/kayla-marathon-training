import type { StageId } from "../design-system/pixel/compose";
import { HATCH, hatchAt } from "../design-system/pixel/hatch";
import type { AnimId } from "../design-system/pixel/motion";
import type { SpeciesId } from "../design-system/pixel/species";
import type { GameId } from "./petGames";
import type { Air, Part, Tone, Voice } from "../lib/synth";

/**
 * Every sound the pet and its games make, written down as notes: too high, too long, too loud is a change in here.
 * lib/synth.ts turns them into sound, state/sound.ts plays them. `npm test` measures them all. See DESIGN.md §6 Pet.
 */

export type PetSound =
  // answers to something you do
  | "voice" | "hush" | "knock" | "eat" | "yum" | "nope" | "bath" | "gift" | "buy" | "wear" | "takeOff" | "bell" | "home" | "named" | "plate" | "meet" | "peel" | "quest" | "gate" | "gather" | "party" | "finish" | "firework" | "newyear"
  // Kayla and Jan say hello themselves
  | "p-kayla" | "p-jan"
  // a friend from the road says hello
  | FriendSound
  // scenes
  | "hatching" | "growing" | "tune" | "bye"
  // by itself
  | "yawn" | "stretch" | "hiccup" | "sigh" | "tummy" | "tap";
/** One small voice for each road friend and rare guest (ids in petFriends.ts). Neighbors have their animal's. */
export type FriendSound = `f-${"parrot" | "slug" | "elk" | "seal" | "raccoon" | "bear" | "hummingbird" | "quail" | "pelican" | "monarch" | "karl" | "duck" | "owl" | "tortoise" | "otter" | "mayor" | "horang" | "kkachi" | "hana" | "baek" | "nacho" | "pooh"}`;
/** What a mini-game's rules may ask for (`cue` in lib/games/core.ts). */
export type GameSound = "treat" | "roll" | "oops" | "end" | "best" | "hop" | "plop" | "perfect" | "wind" | "throw" | "catch" | "step" | "solved" | "move" | "count" | "star" | "light";
export type SoundId = PetSound | GameSound;
/** Who is making it. */
export interface Who {
  species: SpeciesId;
  stage: StageId;
}
export interface Sound {
  /** One of `LOUD`. */
  level: number;
  parts: (who: Who) => Part[];
  /** Pitch changes by up to this share each time, so it never gets old. Notes only by a hair, or they'd be out of tune. */
  vary?: number;
  /** Different versions of the same noise, taking turns. */
  takes?: number;
}

/** How loud, in decibels below the loudest a phone can do. Music sits around −14. */
export const LOUD = { answer: -21, scene: -22, game: -24, often: -28, own: -31 };

/* ---------- notes ---------- */

/** C D E G A: any two of them sound fine together, whatever plays at the same time. 0 is the C above the middle one. */
const SCALE = [0, 2, 4, 7, 9];
export const note = (n: number) => 523.25 * 2 ** ((SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
/** Treats and steps climb one note at a time. At the top they wander about instead of ringing the same bell. */
export const climb = (n: number) => note(n <= 5 ? Math.max(0, n) : [3, 5, 4, 6][(n - 6) % 4]);

/** Notes one after another, `gap` seconds apart; the last one rings longer. */
const run = (from: number, gap: number, notes: number[], len: number, more: Partial<Tone> = {}): Tone[] => notes.map((n, i) => ({ at: from + i * gap, len: i === notes.length - 1 ? len * 1.8 : len, hz: note(n), ...more }));

/* ---------- voices ---------- */

/** Little ones are higher and quicker. `mouth`: a smaller head. */
const GROWN: Record<StageId, { pitch: number; mouth: number; slow: number }> = {
  egg: { pitch: 1.5, mouth: 1.32, slow: 0.8 },
  baby: { pitch: 1.5, mouth: 1.32, slow: 0.8 },
  junior: { pitch: 1.22, mouth: 1.15, slow: 0.9 },
  adult: { pitch: 1, mouth: 1, slow: 1 },
  champion: { pitch: 0.86, mouth: 0.9, slow: 1.1 },
};
/** Grown-up voices, the way `sound` in petCatalog.ts spells them. */
export const VOICES: Record<SpeciesId, Array<Voice | Tone>> = {
  // Woof!
  golden: [{ say: [300, 480, 400, 230], len: 0.19, mouth: [[320, 760], [720, 1150], [600, 1000], [380, 800]], breath: 0.16 }],
  // Oink!
  pig: [
    { say: [330, 520, 480], len: 0.15, mouth: [[520, 950], [480, 1500], [320, 2100]] },
    { at: 0.13, say: [430, 300], len: 0.13, mouth: [[380, 1500], [300, 1100]], snort: 0.85, breath: 0.35, vol: 0.8 },
  ],
  // Nom nom!
  panda: [
    { say: [250, 330, 260], len: 0.15, mouth: [[260, 950], [620, 1000], [260, 900]] },
    { at: 0.19, say: [270, 360, 240], len: 0.18, mouth: [[260, 950], [640, 1000], [250, 850]] },
  ],
  // Moo!
  highland: [{ say: [190, 235, 230, 175], len: 0.58, mouth: [[260, 800], [380, 850], [420, 900], [300, 750]], breath: 0.05 }],
  // Bloop!
  capybara: [
    { hz: [330, 420, 860], len: 0.13, wave: "sine", hold: true },
    { at: 0.12, hz: [520, 980], len: 0.07, wave: "sine", hold: true, vol: 0.45 },
  ],
  // Hmmm!
  alpaca: [{ say: [330, 300, 320, 440], len: 0.46, mouth: [[300, 950], [330, 1000], [340, 1000]], wobble: [7, 0.022] }],
  // Squeak!
  redpanda: [
    { say: [760, 1080, 900], len: 0.1, mouth: [[800, 1700], [1050, 2000], [850, 1700]], breath: 0.06 },
    { at: 0.13, say: [820, 1220, 980], len: 0.12, mouth: [[850, 1700], [1150, 2100], [900, 1700]], breath: 0.06 },
  ],
  // Boing!
  bunny: [{ hz: [400, 640, 720], len: 0.4, wave: "chip", wobble: [17, 0.16], settle: true }],
};
const scaled = (p: Voice | Tone, { pitch, mouth, slow }: { pitch: number; mouth: number; slow: number }): Voice | Tone => {
  const when = { at: (p.at ?? 0) * slow, len: p.len * slow };
  if ("say" in p) return { ...p, ...when, say: p.say.map((hz) => hz * pitch), mouth: p.mouth.map(([a, b]) => [a * mouth, b * mouth]) };
  return { ...p, ...when, hz: typeof p.hz === "number" ? p.hz * pitch : p.hz.map((hz) => hz * pitch) };
};
/** Something this pet says: like the others its size, just higher or lower. */
const say = ({ stage }: Who, ...parts: Array<Voice | Tone>) => parts.map((p) => ({ ...scaled(p, { ...GROWN[stage], slow: 1 }) }));
const voiceOf = ({ species, stage }: Who, slow = 1) => VOICES[species].map((p) => scaled(p, { ...GROWN[stage], slow: GROWN[stage].slow * slow }));

/* ---------- pieces ---------- */

/** On a shell. */
const knock = (at: number, hz: number, vol = 1): Part[] => [
  { at, len: 0.075, hz: [hz, hz * 0.74], wave: "round", vol },
  { at, len: 0.03, air: [600, 1900], vol: vol * 0.8 },
];
/** A few crumbs breaking, one right after the other. */
const crunch = (at: number, bright: number, vol = 1): Air[] => [[0, 0.04, 1], [0.03, 0.03, 0.65], [0.055, 0.05, 0.5]].map(([wait, len, v]) => ({ at: at + wait, len, air: [650, 2400 * bright], vol: v * vol }));
const bubble = (at: number, hz: number, vol = 1): Tone => ({ at, len: 0.055, hz: [hz, hz * 1.9], wave: "sine", vol });
const crack = (at: number, vol: number): Part[] => [
  { at, len: 0.028, air: [800, 2900], vol: vol * 1.3 },
  { at, len: 0.03, hz: [880, 520], wave: "round", vol: vol * 0.5 },
];

/** Chewing: `eat` in pixel/motion.ts closes its mouth four times, then swallows. */
export const CHEWS = [0.6, 0.9, 1.2, 1.5];
const GULP = 1.8;
const eating = (): Part[] => [...CHEWS.flatMap((t, i) => crunch(t, [1, 0.85, 0.95, 0.8][i], 1 - i * 0.1)), { at: GULP, len: 0.13, hz: [430, 250, 560], wave: "sine", hold: true, vol: 0.3 }];
/** Bathing: scrubbing until 1.56 s, then six shakes. */
export const SHAKES = [1.69, 1.82, 1.95, 2.08, 2.21, 2.34];
const POPS: Array<[at: number, hz: number]> = [[0.05, 620], [0.2, 820], [0.31, 560], [0.47, 940], [0.6, 700], [0.72, 1020], [0.88, 640], [0.97, 860], [1.13, 580], [1.27, 900], [1.4, 740]];

/** The old shape flickers into the new one (`EvolveScene`): these are the moments it does, in seconds. */
export const FLICKER: number[] = [];
for (let t = 1200, gap = 340; t < 3300; gap = Math.max(60, gap * 0.82)) FLICKER.push(t / 1000), (t += gap);
export const FLASH = 3.3;
const sparkle: Tone[] = run(FLASH, 0.05, [7, 8, 10], 0.2, { vol: 0.6 });

/** Follows the pictures (`HATCH`): three knocks, a peek, a shy lid, pop, its very first word, and a hop out of the shell. */
const hatchSound = (who: Who): Part[] => {
  const { cracks, lid, shut, pop, word, out } = HATCH;
  const at = (frame: number, wait = 0) => hatchAt(frame) + wait;
  return [
    ...cracks.flatMap((c, i) => [...knock(at(c, 0.01), 620 - i * 40, 0.6 + i * 0.1), ...[0.05, 0.11, 0.16, 0.24, 0.29].slice(0, 2 + i).flatMap((wait) => crack(at(c, wait), 0.55 + i * 0.12))]),
    { at: at(lid), len: 0.22, hz: [300, 460], wave: "sine", hold: true, vol: 0.3 },
    ...run(at(lid, 0.32), 0.14, [5, 7], 0.2, { vol: 0.28 }),
    ...knock(at(shut), 520, 0.5),
    { at: at(pop), len: 0.12, hz: [280, 800], wave: "sine", vol: 0.9 },
    ...[0, 0.04, 0.09].flatMap((wait) => crack(at(pop, wait), 0.7)),
    ...run(at(pop, 0.1), 0.05, [5, 7, 8, 10], 0.2, { vol: 0.45 }),
    ...voiceOf(who).map((p) => ({ ...p, at: at(word) + p.at!, vol: (p.vol ?? 1) * 0.8 })),
    ...[0, 0.06, 0.11, 0.19].flatMap((wait) => crack(at(out, wait), 0.7)),
    { at: at(out, 0.05), len: 0.12, hz: [300, 590], wave: "sine", vol: 0.5 },
    { at: at(out + 3), len: 0.1, hz: [440, 300], wave: "chip", vol: 0.4 },
  ];
};

/** Mallets: one phrase to be proud of, two seconds long. */
const PHRASE: Array<[beat: number, n: number, len: number]> = [[0, 0, 0.3], [1, 2, 0.3], [2, 3, 0.3], [3, 5, 0.5], [5, 4, 0.3], [6, 5, 0.3], [7, 7, 0.9]];
const BEAT = 0.145;

/* ---------- the list ---------- */

const NOTES = 0.004;
export const SOUNDS: Record<SoundId, Sound> = {
  voice: { level: LOUD.answer, vary: 0.05, takes: 2, parts: (who) => voiceOf(who) },
  /** Enough cuddles for today. */
  hush: { level: LOUD.answer - 4, vary: 0.05, parts: (who) => voiceOf(who, 0.62) },
  knock: { level: LOUD.answer - 1, vary: 0.05, takes: 2, parts: () => [...knock(0.02, 700), ...knock(0.17, 780, 0.85)] },
  eat: { level: LOUD.answer - 1, vary: 0.03, takes: 2, parts: eating },
  yum: { level: LOUD.answer - 1, vary: 0.01, takes: 2, parts: () => [...eating(), ...run(1.96, 0.09, [3, 5], 0.26, { vol: 0.8 })] },
  /** Mm-mm. */
  nope: { level: LOUD.answer - 3, vary: 0.04, parts: (who) => say(who, { say: [370, 350], len: 0.12, mouth: [[380, 950]] }, { at: 0.17, say: [310, 275], len: 0.18, mouth: [[330, 900]] }) },
  bath: { level: LOUD.answer - 1, vary: 0.04, takes: 2, parts: () => [...POPS.map(([t, hz], i) => bubble(t, hz, 0.55 + (i % 3) * 0.15)), ...SHAKES.map((at, i): Air => ({ at, len: 0.14, air: [500, 2600], swell: true, vol: 1 - i * 0.11 })), bubble(2.5, 900, 0.3)] },
  gift: { level: LOUD.answer, vary: NOTES, parts: () => [{ len: 0.08, hz: [280, 640], wave: "sine" }, { len: 0.03, air: [500, 1700], vol: 0.6 }, ...run(0.2, 0.08, [3, 4, 5, 6, 7], 0.17, { wave: "chip", vol: 0.7 })] },
  buy: { level: LOUD.answer - 2, vary: NOTES, parts: () => [{ len: 0.09, hz: note(4), wave: "chip" }, { at: 0.075, len: 0.28, hz: note(6), wave: "chip" }] },
  // A little china, then the food.
  plate: { level: LOUD.answer - 3, vary: NOTES, parts: () => [{ hz: note(7), len: 0.12, wave: "sine" }, { at: 0.09, hz: note(5), len: 0.2, wave: "sine", vol: 0.6 }, { at: 0.2, len: 0.05, air: [350, 1100], vol: 0.5 }] },
  // Paper coming off its sheet, then a thumb pressing it flat.
  peel: { level: LOUD.answer - 3, vary: 0.04, parts: () => [{ len: 0.2, air: [900, 3600], swell: true, vol: 0.55 }, { at: 0.24, len: 0.09, hz: [420, 210], wave: "round" }, { at: 0.34, len: 0.22, hz: note(6), wave: "chip", vol: 0.5 }] },
  // Done, together: two notes and the one above them.
  quest: { level: LOUD.answer - 1, vary: NOTES, parts: () => [...run(0, 0.1, [2, 2, 5], 0.16, { wave: "chip", vol: 0.7 }), { at: 0.2, len: 0.34, hz: note(3), wave: "sine", vol: 0.5 }] },
  // Someone new: four notes that go up and stay there.
  meet: { level: LOUD.scene, vary: NOTES, parts: () => run(0, 0.13, [2, 4, 5, 7], 0.26, { wave: "chip", vol: 0.7 }) },
  wear: { level: LOUD.answer - 4, vary: 0.04, parts: () => [{ len: 0.09, hz: [380, 760], wave: "sine" }] },
  takeOff: { level: LOUD.answer - 4, vary: 0.04, parts: () => [{ len: 0.09, hz: [700, 390], wave: "sine" }] },
  bell: { level: LOUD.answer - 2, vary: NOTES, parts: () => [{ len: 0.7, hz: note(5) }, { len: 0.5, hz: note(8), vol: 0.35 }, { at: 0.16, len: 0.7, hz: note(5), vol: 0.7 }] },
  /** An egg came home. */
  home: { level: LOUD.answer - 1, vary: NOTES, parts: () => [...run(0, 0.1, [0, 2, 3, 5], 0.45), { len: 0.9, hz: note(-5), vol: 0.4 }] },
  named: {
    level: LOUD.answer,
    vary: NOTES,
    parts: (who) => {
      const own = voiceOf(who);
      const from = Math.max(...own.map((p) => p.at! + p.len)) + 0.06;
      return [...own, ...run(from, 0.12, [2, 3, 5], 0.3, { vol: 0.8 })];
    },
  },

  hatching: { level: LOUD.scene, parts: hatchSound },
  growing: { level: LOUD.scene, parts: () => [...FLICKER.map((at, i): Tone => ({ at, len: 0.24, hz: climb(i < 6 ? i : i % 2 ? 4 : 5), vol: 0.22 + i * 0.026 })), ...sparkle] },
  tune: { level: LOUD.scene + 1, parts: () => [...PHRASE.map(([b, n, len]): Tone => ({ at: b * BEAT, len, hz: note(n), wave: "chip" })), ...PHRASE.slice(3).map(([b, n, len]): Tone => ({ at: b * BEAT, len, hz: note(n - 2), vol: 0.35 })), { at: 3 * BEAT, len: 0.6, hz: note(-5), vol: 0.45 }, { at: 7 * BEAT, len: 1, hz: note(-5), vol: 0.45 }] },
  /** A music box, running down. */
  bye: { level: LOUD.scene - 3, parts: () => [[0, 2], [0.34, 3], [0.68, 5], [1.2, 4], [1.56, 3], [2.1, 2], [2.5, 1], [3.05, 0]].map(([at, n]): Tone => ({ at, len: 0.95, hz: note(n) })) },

  // Hel-lo!
  "f-parrot": { level: LOUD.answer, vary: 0.04, takes: 2, parts: () => [{ say: [620, 900, 760], len: 0.1, mouth: [[650, 1500], [900, 1700]], breath: 0.1 }, { at: 0.14, say: [700, 1120, 640], len: 0.16, mouth: [[800, 1700], [620, 1200]], breath: 0.1 }] },
  // Slowly, very slowly.
  "f-slug": { level: LOUD.answer - 2, vary: 0.05, parts: () => [{ hz: [300, 380, 350, 440], len: 0.7, wave: "sine", hold: true }, { at: 0.5, hz: [600, 760], len: 0.12, wave: "sine", vol: 0.3 }] },
  // A bugle, from far away.
  "f-elk": { level: LOUD.answer - 1, vary: 0.04, parts: () => [{ say: [330, 520, 700, 690, 420], len: 0.55, mouth: [[400, 1000], [600, 1300], [420, 1000]], breath: 0.06 }] },
  // Arf, arf!
  "f-seal": { level: LOUD.answer, vary: 0.05, takes: 2, parts: () => [{ say: [360, 460, 330], len: 0.12, mouth: [[520, 1100], [760, 1250], [520, 1000]], breath: 0.14 }, { at: 0.18, say: [380, 490, 320], len: 0.14, mouth: [[520, 1100], [780, 1250], [500, 1000]], breath: 0.14 }] },
  // Three quick chitters.
  "f-raccoon": { level: LOUD.answer - 1, vary: 0.05, takes: 2, parts: () => [0, 0.08, 0.16, 0.26].map((at, i): Voice => ({ at, say: [560 + i * 40, 700 + i * 40, 540], len: 0.065, mouth: [[600, 1500], [820, 1600]], breath: 0.1 })) },
  // A small bear, being big.
  "f-bear": { level: LOUD.answer, vary: 0.05, parts: () => [{ say: [240, 320, 290, 220], len: 0.38, mouth: [[380, 900], [640, 1100], [420, 900]], snort: 0.25, breath: 0.08 }] },
  // Everything at once.
  "f-hummingbird": { level: LOUD.answer - 3, vary: 0.05, parts: () => [0, 0.05, 0.1, 0.17, 0.22].map((at, i): Tone => ({ at, hz: [1150 + (i % 3) * 170, 1500 + (i % 2) * 160], len: 0.045, wave: "sine" })) },
  // Chi-CA-go.
  "f-quail": { level: LOUD.answer - 1, vary: 0.04, parts: () => [{ hz: [520, 600], len: 0.08, wave: "sine" }, { at: 0.12, hz: [760, 960, 820], len: 0.17, wave: "sine", hold: true }, { at: 0.33, hz: [600, 500], len: 0.12, wave: "sine", vol: 0.8 }] },
  // From the bottom of the beak.
  "f-pelican": { level: LOUD.answer, vary: 0.05, parts: () => [{ say: [260, 300, 230], len: 0.2, mouth: [[420, 800], [560, 950], [360, 760]], snort: 0.4 }, { at: 0.24, hz: [420, 800], len: 0.09, wave: "sine", vol: 0.4 }] },
  // Wings, and a tiny bell.
  "f-monarch": { level: LOUD.answer - 3, vary: NOTES, parts: () => [...run(0, 0.09, [7, 9, 8, 10], 0.22, { vol: 0.8 })] },
  // A foghorn, but a shy one.
  "f-karl": { level: LOUD.answer - 1, vary: 0.04, parts: () => [{ hz: [262, 294, 262], len: 0.7, wave: "sine", hold: true }, { at: 0.06, hz: [524, 588, 524], len: 0.6, wave: "sine", hold: true, vol: 0.35 }] },
  // Quack, quack!
  "f-duck": { level: LOUD.answer, vary: 0.05, takes: 2, parts: () => [{ say: [420, 520, 360], len: 0.11, mouth: [[600, 1300], [880, 1600], [560, 1200]], snort: 0.35, breath: 0.12 }, { at: 0.17, say: [440, 540, 350], len: 0.13, mouth: [[600, 1300], [900, 1600], [540, 1200]], snort: 0.35, breath: 0.12 }] },
  // Hoo, hoo-hoo.
  "f-owl": { level: LOUD.answer - 1, vary: 0.03, parts: () => [{ hz: [360, 400, 370], len: 0.2, wave: "sine", hold: true }, { at: 0.28, hz: [390, 410], len: 0.09, wave: "sine" }, { at: 0.4, hz: [400, 350], len: 0.27, wave: "sine", hold: true }] },
  // One slow note, then another. No hurry.
  "f-tortoise": { level: LOUD.answer - 2, vary: 0.04, parts: () => [{ hz: [330, 350], len: 0.26, wave: "sine" }, { at: 0.34, hz: [392, 370], len: 0.33, wave: "sine" }] },
  // A whistle through whiskers, and a clam.
  "f-otter": { level: LOUD.answer - 1, vary: 0.05, takes: 2, parts: () => [{ say: [620, 880, 700], len: 0.12, mouth: [[620, 1500], [820, 1700]], breath: 0.1 }, { at: 0.18, hz: [900, 760], len: 0.05, wave: "sine", vol: 0.6 }, { at: 0.26, hz: [900, 760], len: 0.05, wave: "sine", vol: 0.6 }] },
  // Ahem. ARF.
  "f-mayor": { level: LOUD.answer, vary: 0.04, takes: 2, parts: () => [{ say: [250, 280, 240], len: 0.12, mouth: [[420, 900], [520, 1000]], breath: 0.2, vol: 0.7 }, { at: 0.24, say: [300, 420, 270], len: 0.24, mouth: [[480, 950], [760, 1200], [460, 900]], breath: 0.12 }] },
  // A very small royal roar.
  "f-horang": { level: LOUD.answer - 1, vary: 0.03, takes: 2, parts: () => [{ say: [210, 330, 230], len: 0.32, mouth: [[420, 900], [740, 1150], [430, 850]], breath: 0.18 }] },
  // Two clicks of the beak, and a word about the soup.
  "f-kkachi": { level: LOUD.answer - 1, vary: 0.05, takes: 2, parts: () => [...knock(0, 1180, 0.7), ...knock(0.08, 1320, 0.7), { at: 0.18, say: [620, 860, 700], len: 0.13, mouth: [[620, 1500], [900, 1900]], breath: 0.1 }] },
  // A quick yip, and an innocent one after it.
  "f-hana": { level: LOUD.answer - 1, vary: 0.05, takes: 2, parts: () => [{ say: [620, 940, 700], len: 0.09, mouth: [[600, 1500], [880, 1800]], breath: 0.1 }, { at: 0.15, say: [560, 720], len: 0.14, mouth: [[460, 1300], [620, 1600]], breath: 0.1, vol: 0.7 }] },
  // Three polite notes, one for each language.
  "f-baek": { level: LOUD.answer - 1, vary: 0.03, parts: () => [{ say: [400, 440], len: 0.09, mouth: [[430, 1050], [520, 1200]], breath: 0.1 }, { at: 0.14, say: [450, 480], len: 0.09, mouth: [[450, 1150], [540, 1250]], breath: 0.1 }, { at: 0.28, say: [520, 420], len: 0.17, mouth: [[560, 1250], [420, 1000]], breath: 0.1 }] },
  // Wheek! The bell for round one.
  "f-nacho": { level: LOUD.answer - 1, vary: 0.05, takes: 2, parts: () => [{ say: [480, 820, 1050], len: 0.18, mouth: [[480, 1400], [800, 2000]], breath: 0.1 }, { at: 0.24, hz: note(6), len: 0.26, vol: 0.6 }, { at: 0.36, hz: note(6), len: 0.3, vol: 0.5 }] },
  // Hm. Hm-hmm.
  "f-pooh": { level: LOUD.answer - 1, vary: 0.03, parts: () => [{ say: [250, 265], len: 0.13, mouth: [[320, 800], [360, 850]], breath: 0.08 }, { at: 0.2, say: [265, 330, 290], len: 0.3, mouth: [[330, 800], [420, 950], [340, 820]], breath: 0.08 }] },
  // The latch, then the hinge.
  gate: { level: LOUD.answer - 2, vary: 0.04, parts: () => [...knock(0, 760), ...knock(0.07, 620, 0.8), { at: 0.16, hz: [420, 560, 500], len: 0.22, wave: "sine", vol: 0.5 }, { at: 0.34, hz: note(5), len: 0.3 }] },
  /** Everybody is here. */
  gather: { level: LOUD.scene, parts: () => [...run(0, 0.13, [0, 2, 3, 5, 4, 5, 7], 0.24, { wave: "chip" }), { at: 0.39, len: 0.5, hz: note(0), vol: 0.45 }, { at: 0.78, len: 0.8, hz: note(2), vol: 0.45 }] },

  /** One long breath, the candles go out one by one, then a small brass band that hasn't practiced. */
  party: {
    level: LOUD.scene + 1,
    parts: () => [
      { len: 0.42, air: [500, 2200], swell: true, vol: 0.7 },
      ...[0.3, 0.4, 0.5].map((at): Air => ({ at, len: 0.05, air: [900, 2600], vol: 0.5 })),
      ...run(0.72, 0.13, [0, 2, 3, 3, 5, 4, 5, 7], 0.24, { wave: "chip" }),
      ...run(0.98, 0.26, [-5, -2, 0], 0.4, { vol: 0.45 }),
      { at: 1.63, len: 0.9, hz: note(5), vol: 0.4 },
    ],
  },

  /** Through the ribbon: a snap, a crowd that roars and claps, and the fanfare over it. */
  finish: {
    level: LOUD.scene + 1,
    parts: () => [
      { len: 0.05, air: [1800, 5200], vol: 0.7 },
      { at: 0.04, len: 1.5, air: [520, 1900], swell: true, vol: 0.42 },
      ...Array.from({ length: 12 }, (_, i): Air => ({ at: 0.3 + i * 0.1 + (i % 3) * 0.02, len: 0.03, air: [1300, 3600], vol: 0.3 - i * 0.012 })),
      ...run(0.16, 0.12, [0, 2, 3, 5], 0.24, { wave: "chip" }),
      { at: 0.7, len: 0.16, hz: note(3), wave: "chip" },
      { at: 0.86, len: 0.7, hz: note(5), wave: "chip" },
      { at: 0.86, len: 0.8, hz: note(2), vol: 0.45 },
    ],
  },

  /** Far away: a soft thump, then a crackle that dies down. Many in a row, so it stays quiet. */
  firework: { level: LOUD.often + 1, vary: 0.12, takes: 3, parts: () => [{ hz: [430, 280], len: 0.14, wave: "sine" }, { len: 0.1, air: [500, 1800], vol: 0.8 }, ...[0.16, 0.23, 0.29, 0.38, 0.5].map((at, i): Air => ({ at, len: 0.03, air: [2200, 5200], vol: 0.34 - i * 0.05 }))] },
  /** Midnight: two bells, and the same small brass band as at the parties. */
  newyear: { level: LOUD.scene + 1, parts: () => [{ len: 1.1, hz: note(5), vol: 0.5 }, { at: 0.02, len: 1.1, hz: note(0), vol: 0.5 }, ...run(0.36, 0.14, [0, 2, 3, 5, 5, 7], 0.24, { wave: "chip" }), { at: 0.78, len: 0.6, hz: note(-2), vol: 0.4 }, { at: 1.06, len: 1, hz: note(0), vol: 0.45 }] },
  // Hi! Two notes, the second one up. No words, like everybody else here.
  "p-kayla": { level: LOUD.answer - 1, vary: 0.04, takes: 2, parts: () => [{ say: [420, 470], len: 0.1, mouth: [[420, 1300], [640, 1500]], breath: 0.1 }, { at: 0.13, say: [500, 640, 560], len: 0.2, mouth: [[600, 1500], [760, 1700], [480, 1900]], breath: 0.1 }] },
  // Hey! One low, one a little higher.
  "p-jan": { level: LOUD.answer - 1, vary: 0.04, takes: 2, parts: () => [{ say: [215, 240], len: 0.11, mouth: [[380, 950], [560, 1150]], breath: 0.1 }, { at: 0.15, say: [265, 300, 235], len: 0.22, mouth: [[520, 1150], [640, 1350], [420, 1600]], breath: 0.1 }] },

  yawn: { level: LOUD.own, vary: 0.05, parts: (who) => say(who, { at: 0.51, say: [290, 400, 330, 190], len: 1, mouth: [[330, 900], [720, 1150], [760, 1150], [380, 850]], breath: 0.3 }) },
  stretch: { level: LOUD.own, vary: 0.05, parts: (who) => say(who, { at: 0.4, say: [260, 370, 240], len: 0.62, mouth: [[300, 900], [420, 1000], [300, 900]], breath: 0.2 }) },
  hiccup: { level: LOUD.own, vary: 0.05, parts: (who) => say(who, { at: 0.22, say: [330, 720], len: 0.075, mouth: [[480, 1100], [700, 1300]] }, { at: 1.21, say: [320, 660], len: 0.07, mouth: [[480, 1100], [700, 1300]], vol: 0.8 }) },
  /** A soft "hmmm" that sinks: only round tones, because breath at this pitch sounds like static. */
  sigh: { level: LOUD.own - 1, vary: 0.05, parts: (who) => say(who, { at: 0.72, hz: [400, 430, 360, 290, 255], len: 0.66, wave: "sine", hold: true }, { at: 0.72, hz: [800, 860, 720, 580, 510], len: 0.5, wave: "sine", hold: true, vol: 0.14 }) },
  tummy: { level: LOUD.own, vary: 0.08, parts: () => [{ at: 0.4, say: [170, 230, 150, 215, 140], len: 0.6, mouth: [[420, 850], [520, 900], [400, 800]], snort: 0.55 }] },
  tap: { level: LOUD.own + 1, vary: 0.04, parts: () => [...knock(0.24, 860), ...knock(0.72, 860, 0.9), ...knock(1.32, 780, 0.8)] },

  /** Both of these climb (`climb`): the higher the step, the higher the note. */
  treat: { level: LOUD.game, vary: NOTES, parts: () => [{ len: 0.17, hz: note(0), wave: "chip" }] },
  step: { level: LOUD.often, vary: NOTES, parts: () => [{ len: 0.13, hz: note(0) }] },
  roll: { level: LOUD.game, vary: NOTES, parts: () => run(0, 0.06, [3, 5, 7], 0.16) },
  oops: { level: LOUD.game, vary: 0.03, parts: () => [{ len: 0.2, hz: [350, 230], wave: "chip" }, { len: 0.05, air: [350, 1000], vol: 0.8 }] },
  end: { level: LOUD.game + 1, vary: NOTES, parts: () => [...run(0, 0.13, [2, 3, 0], 0.26), { at: 0.26, len: 0.6, hz: note(-3), vol: 0.5 }] },
  best: { level: LOUD.game + 2, vary: NOTES, parts: () => [...run(0, 0.09, [0, 2, 3, 5, 3, 7], 0.24, { wave: "chip" }), { at: 0.45, len: 0.7, hz: note(3), vol: 0.4 }] },
  hop: { level: LOUD.often, vary: 0.04, parts: () => [{ len: 0.1, hz: [300, 590], wave: "sine" }] },
  plop: { level: LOUD.game - 1, vary: 0.05, takes: 2, parts: () => [{ len: 0.1, hz: [460, 300], wave: "chip" }, { len: 0.04, air: [400, 1200], vol: 0.7 }] },
  /** Climbs too. */
  perfect: { level: LOUD.game, vary: NOTES, parts: () => [{ len: 0.12, hz: note(0) }, { at: 0.06, len: 0.26, hz: note(3) }] },
  wind: { level: LOUD.often - 2, vary: 0.06, takes: 2, parts: () => [{ len: 0.95, air: [350, 1100], swell: true }] },
  throw: { level: LOUD.game - 3, vary: 0.05, takes: 2, parts: () => [{ len: 0.26, air: [500, 2000], swell: true }, { len: 0.2, hz: [380, 760], wave: "sine", vol: 0.12 }] },
  /** Climbs with how good the throw was. */
  catch: { level: LOUD.game, vary: NOTES, parts: () => [{ len: 0.05, hz: [420, 640], wave: "sine", vol: 0.8 }, { at: 0.05, len: 0.24, hz: note(0) }] },
  solved: { level: LOUD.game + 1, vary: NOTES, parts: () => run(0, 0.08, [2, 3, 5, 7], 0.24) },
  /** Ready, set, go: the last one is higher and rings longer. */
  count: { level: LOUD.game - 1, parts: () => [{ len: 0.16, hz: note(0), wave: "chip" }] },
  /** One note higher for each star. */
  star: { level: LOUD.game, vary: NOTES, parts: () => [{ len: 0.1, hz: note(3) }, { at: 0.06, len: 0.34, hz: note(5) }] },
  /** A lamp warms up, then rings. */
  light: { level: LOUD.game + 1, vary: NOTES, parts: () => [{ len: 0.05, air: [900, 2600], vol: 0.5 }, { at: 0.05, len: 0.05, air: [900, 2600], vol: 0.4 }, ...run(0.12, 0.07, [3, 5, 8], 0.22)] },
  /** Copycat: hop, spin, bow and shake are C, E, G and the next C (`move` plays at that pitch). */
  move: { level: LOUD.game + 1, parts: () => [{ len: 0.3, hz: note(0), wave: "chip" }] },
};

/** What each game sounds like, besides its end. */
export const GAME_SOUNDS: Record<GameId, GameSound[]> = {
  dash: ["hop", "treat", "roll", "oops"],
  stack: ["plop", "perfect", "oops"],
  balloon: ["wind", "treat", "roll", "oops"],
  copycat: ["move", "roll", "oops"],
  fetch: ["throw", "catch", "perfect", "plop"],
  drop: ["treat", "roll", "oops"],
  trail: ["step", "solved"],
};

/** How many times higher than written a sound plays at this step. */
export function stepUp(id: SoundId, step = 0): number {
  if (id === "move") return note([0, 2, 3, 5][step]) / note(0);
  if (id === "count") return note(step < 2 ? 0 : 5) / note(0);
  if (id === "star") return note(Math.max(0, step - 1)) / note(0);
  return id === "treat" || id === "step" || id === "perfect" || id === "catch" ? climb(step) / note(0) : 1;
}

/* ---------- by itself ---------- */

/** What the pet is heard doing when nobody is touching it. Everything else it does in silence. */
export const OWN: Partial<Record<AnimId, PetSound>> = { yawn: "yawn", stretch: "stretch", hiccup: "hiccup", sigh: "sigh", tummy: "tummy", tap: "tap" };
/** Seconds between two of those, at least and at most, and seconds of peace after any other sound. */
export const REST = { least: 60, most: 150, after: 10 };
/** When it may be heard again after a sound of its own at `now`. */
export const quietTill = (now: number, rnd: () => number = Math.random) => now + (REST.least + rnd() * (REST.most - REST.least)) * 1000;
