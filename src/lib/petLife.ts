import type { SpeciesId, StageId } from "../design-system";
import type { AnimId } from "../design-system/pixel/motion";
import { trickById, type TrickId } from "../data/petGoals";
import { TOYS } from "../data/petToys";
import type { Mood } from "./pet";

/**
 * What the pet does when nobody is touching it. Pure, so it can be tested: how each movement looks is in
 * design-system/pixel/motion.ts, and components/pet/usePetLife.ts plays them.
 */

/** Average seconds between two moments at half glow. The one number to turn if the pet is too busy, or too quiet. */
export const EVERY = 7;

export interface Life {
  stage: StageId;
  species: SpeciesId;
  mood: Mood;
  /** Hour of the day where the pet lives. */
  hour: number;
  glow: number;
  /** Eggs: how close it is to hatching (0–1), and whether it can hatch right now. */
  progress: number;
  ready: boolean;
  /** A gift or chest is standing in the room. */
  waiting: boolean;
  /** Somebody finished a workout today. */
  trained: boolean;
  /** A planned rest day. */
  resting: boolean;
  muddy: boolean;
  /** The toys standing in the room (ids of data/petToys.ts). */
  toys?: string[];
  /** Friends in the room, by how far they are to the right of the pet's own spot. `known`: it has met them before. */
  guests?: Array<{ x: number; known: boolean }>;
  /** The tricks it knows. */
  tricks?: TrickId[];
  /** Out on a calm page: fewer moments, and none of the wild ones. */
  quiet?: boolean;
}
/** A movement on the spot, a walk to somewhere else, a dash across the room, a dream, or a toy. */
export type MomentId = AnimId | "go" | "zoom" | "dream" | ToyMoment | GuestMoment | TrickMoment;
/** Over to a friend it knows, or a good look at a new one from where it's safe. */
export type GuestMoment = `${"greet" | "watch"}:${number}`;
export const guestOf = (m: MomentId | undefined) => {
  const [how, x] = (m ?? "").split(":");
  return how === "greet" || how === "watch" ? { how, x: Number(x) } : undefined;
};
export type ToyMoment = `toy:${string}`;
export const toyOf = (m: MomentId | undefined) => (m?.startsWith("toy:") ? m.slice(4) : undefined);
/** Something it learned, for anyone who's looking. */
export type TrickMoment = `trick:${TrickId}`;
export const trickOf = (m: MomentId | undefined) => (m?.startsWith("trick:") ? trickById(m.slice(6)) : undefined);
/** All its tricks together get this much of its time. */
const SHOW = 3;
/** One toy gets this much of its time, a room full of them this much together. */
const TOY = 3;
const ALL_TOYS = 10;

export function restingAnim({ stage, mood, ready }: Pick<Life, "stage" | "mood" | "ready">): AnimId {
  if (stage === "egg") return ready ? "hatching" : "idle";
  if (mood === "asleep") return "sleep";
  if (mood === "weak" || mood === "leaving") return "weak";
  if (mood === "hungry" || mood === "sad") return mood;
  return "idle";
}

/** What a happy pet likes to do, by stage: [moment, how often]. */
export const LIVELY: Record<Exclude<StageId, "egg">, Array<[MomentId, number]>> = {
  baby: [["go", 4], ["yawn", 3], ["tumble", 3], ["hiccup", 2], ["curious", 2], ["look", 2]],
  junior: [["go", 3], ["zoom", 3], ["pounce", 3], ["ball", 3], ["chase", 3], ["signature", 3], ["curious", 2]],
  adult: [["go", 4], ["window", 4], ["stretch", 3], ["scratch", 3], ["signature", 3], ["shake", 2], ["look", 2]],
  champion: [["go", 4], ["warmup", 3], ["sidebend", 3], ["signature", 3], ["proud", 3], ["victory", 2], ["window", 2]],
};
/** Too much for the hour before bed. */
const WILD: MomentId[] = ["zoom", "pounce", "victory", "warmup", "ball", "trick:spin", "trick:dance", "trick:moonwalk"];

/** Everything it might do now, with weights. */
export function momentsFor(l: Life): Array<[MomentId, number]> {
  if (l.stage === "egg") return l.ready ? [] : l.progress > 0.5 ? [["hop", 3], ["tap", 3], ["wiggle", 2]] : [["wiggle", 1]];
  switch (restingAnim(l)) {
    case "sleep":
      return [["twitch", 2], ["dream", 1]];
    case "weak":
      return [];
    case "hungry":
      return [["tummy", 1]];
    case "sad":
      return [["sigh", 2], ["look", 1]];
  }
  let list = [...LIVELY[l.stage]];
  // Showing off is for good days.
  const tricks = l.mood === "happy" && !l.quiet ? (l.tricks ?? []) : [];
  list.push(...tricks.map((id): [MomentId, number] => [`trick:${id}`, SHOW / tricks.length]));
  // It takes the rest day as seriously as the runs.
  if (l.resting) list = [...list.filter(([m]) => m !== "warmup" && m !== "zoom" && !trickOf(m)), ["laze", 6]];
  if (l.hour === 21) list = [...list.filter(([m]) => !WILD.includes(m)), ["yawn", 6]];
  if (l.hour >= 7 && l.hour < 9) list.push(["stretch", 5]);
  if (l.waiting) list.push(["glance", 4]);
  if (l.trained) list.push(["tailwag", 4]);
  if (l.muddy) list.push(["shake", 4], ["scratch", 3]);
  const toys = (l.toys ?? []).filter((id) => TOYS[id] && !(TOYS[id].wild && (l.hour === 21 || l.resting)));
  const each = Math.min(TOY, ALL_TOYS / Math.max(1, toys.length));
  list.push(...toys.map((id): [MomentId, number] => [`toy:${id}`, each]));
  // Company matters more than anything else in the room.
  list.push(...(l.guests ?? []).map(({ x, known }): [MomentId, number] => [`${known ? "greet" : "watch"}:${x}`, known ? 4 : 7]));
  if (l.quiet) list = list.filter(([m]) => !WILD.includes(m));
  return list;
}

/** Picks the next moment, never the same one twice in a row when there's a choice. */
export function nextMoment(l: Life, last: MomentId | undefined, rnd: () => number = Math.random): MomentId | undefined {
  const all = momentsFor(l);
  const other = all.filter(([m]) => m !== last);
  const list = other.length ? other : all;
  let n = rnd() * list.reduce((s, [, w]) => s + w, 0);
  for (const [m, w] of list) if ((n -= w) < 0) return m;
  return list[list.length - 1]?.[0];
}

/** Milliseconds until then. More glow, more life; eggs and sleepers take their time. */
export function gapMs(l: Life, rnd: () => number = Math.random): number {
  const calm = restingAnim(l) !== "idle" || (l.stage === "egg" && l.progress <= 0.5) ? 1.8 : 1;
  const quiet = l.quiet ? 2 : 1;
  return Math.round(EVERY * 1000 * calm * quiet * (0.6 + rnd() * 0.7) * (1.3 - (l.glow / 100) * 0.6));
}

/** Art pixels per second. */
export const PACE: Record<StageId, number> = { egg: 1, baby: 14, junior: 32, adult: 15, champion: 24 };
export const ZOOM_PACE = 74;

/** Where the pet goes to greet a friend at `x`, or to look at a new one: near enough to touch noses, or the far end of its walk. */
export const GREET = 32;
export function spotFor(how: "greet" | "watch", x: number, from: number, [lo, hi]: [number, number]): number {
  const keep = (n: number) => Math.max(lo, Math.min(hi, n));
  if (how === "watch") return x > 0 ? lo : hi;
  return keep(from <= x ? x - GREET : x + GREET);
}

/* ---------- tricks ---------- */

export interface TrickStep {
  move: AnimId;
  /** Where it goes meanwhile. Without it, it stays. */
  to?: number;
}
/** How far a moonwalk slides, in art pixels, and how fast. */
const SLIDE = 34;
export const SLIDE_PACE = 13;
/** What it does for a trick, from where it stands. A moonwalk needs room behind it, so it walks up first. */
export function trickSteps(id: TrickId, from: number, [lo, hi]: [number, number]): TrickStep[] {
  if (id !== "moonwalk") return [{ move: trickById(id)!.anim }];
  const start = Math.min(hi, Math.max(from, lo + SLIDE));
  return [...(start === from ? [] : [{ move: "walk" as const, to: start }]), { move: "moonwalk", to: Math.max(lo, start - SLIDE) }, { move: "happy" }];
}

/* ---------- playing with a toy ---------- */

/** Where a toy stands, seen from the pet's own spot: its middle, its lowest line, and its width, in art pixels. */
export interface ToySpot {
  x: number;
  y: number;
  w: number;
  /** How far left and right the pet can stand without leaving the room. */
  room: [left: number, right: number];
}
export interface ToyStep {
  move: AnimId;
  /** Where it goes meanwhile. Without it, it stays. */
  to?: { x: number; y: number };
  /** Drawn mirrored. */
  left?: boolean;
  /** Its legs are behind the front of the toy, or the toy is in its paws. */
  inside?: boolean;
  hidden?: boolean;
}
/** There, the toy's own moves, and back to its own line. */
export function toySteps(id: string, spot: ToySpot, from: { x: number; y: number }): ToyStep[] {
  const toy = TOYS[id];
  const [lo, hi] = spot.room;
  const gap = toy.away ?? Math.round(spot.w / 2) + (toy.how === "in" ? 9 : 12);
  const near = from.x <= spot.x ? -1 : 1;
  // From the side it's on, unless there's a wall.
  const at = (s: number) => spot.x + s * gap;
  const side = [near, -near].find((s) => at(s) >= lo && at(s) <= hi) ?? near;
  // Mirrored, the toy in its picture lies one pixel further out.
  const stand = { x: Math.max(lo, Math.min(hi, at(side) - (toy.how === "with" && side > 0 ? 1 : 0))), y: spot.y };
  if (toy.how === "on") {
    const to = { x: spot.x + (toy.dx ?? 0), y: spot.y - (toy.up ?? 0) };
    return [{ move: "walk", to }, ...toy.moves.map((move) => ({ move }))];
  }
  if (toy.how === "in") {
    const to = { x: spot.x, y: spot.y - (toy.up ?? 0) };
    return [{ move: "walk", to: stand }, { move: "leap", to }, ...toy.moves.map((move) => ({ move, inside: true })), { move: "leap", to: stand }];
  }
  // Its moves look to the right, except the one at the window.
  return [{ move: "walk", to: stand }, ...toy.moves.map((move) => ({ move, left: side > 0 !== (move === "window"), hidden: toy.how === "with" }))];
}
