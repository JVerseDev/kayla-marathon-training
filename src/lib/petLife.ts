import type { SpeciesId, StageId } from "../design-system";
import type { AnimId } from "../design-system/pixel/motion";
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
}
/** A movement on the spot, a walk to somewhere else, a dash across the room, or a dream. */
export type MomentId = AnimId | "go" | "zoom" | "dream";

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
const WILD: MomentId[] = ["zoom", "pounce", "victory", "warmup", "ball"];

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
  // It takes the rest day as seriously as the runs.
  if (l.resting) list = [...list.filter(([m]) => m !== "warmup" && m !== "zoom"), ["laze", 6]];
  if (l.hour === 21) list = [...list.filter(([m]) => !WILD.includes(m)), ["yawn", 6]];
  if (l.hour >= 7 && l.hour < 9) list.push(["stretch", 5]);
  if (l.waiting) list.push(["glance", 4]);
  if (l.trained) list.push(["tailwag", 4]);
  if (l.muddy) list.push(["shake", 4], ["scratch", 3]);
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
  return Math.round(EVERY * 1000 * calm * (0.6 + rnd() * 0.7) * (1.3 - (l.glow / 100) * 0.6));
}

/** Art pixels per second. */
export const PACE: Record<StageId, number> = { egg: 1, baby: 14, junior: 32, adult: 15, champion: 24 };
export const ZOOM_PACE = 74;
