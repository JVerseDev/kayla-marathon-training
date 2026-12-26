import { drawEgg, drawHead, drawPet, sprite } from "./compose";
import type { Painter } from "./painter";
import { PROPS } from "./props";
import { SPRITE_PAD, SPRITE_TOP, type Pose, type SpeciesId } from "./species";

/**
 * The egg breaks open, once in a pet's life: three knocks from inside, each with a longer crack · the lid lifts and two eyes
 * look out · shy, it closes again · out it pops, wearing the lid · it looks around · the shell falls apart and it hops down.
 */

/** When things happen, counted in pictures. The sound (data/petSounds.ts) follows these too. */
export const HATCH = { ms: 100, cracks: [0, 8, 15], lid: 21, shut: 33, pop: 37, word: 42, out: 54, end: 59 };
/** In seconds. */
export const hatchAt = (frame: number) => (frame * HATCH.ms) / 1000;

/** The row where the shell breaks, for each column: the crack `drawEgg` draws, all the way round. */
const EDGE = [28, 29, 28, 29, 29, 28, 29, 28, 29, 27, 28, 28, 29, 28, 27, 28, 29, 28, 29, 28, 29];
const edgeAt = (x: number) => EDGE[Math.max(0, Math.min(EDGE.length - 1, x - 10))];

type Test = (x: number, y: number) => boolean;
/** Copies the pixels of `from` that pass, moved by (dx, dy). Places are on the drawing grid. */
function put(to: Painter, from: Painter, dx = 0, dy = 0, keep: Test = () => true) {
  from.px.forEach((k, i) => {
    const x = (i % from.w) - SPRITE_PAD;
    const y = Math.floor(i / from.w) - SPRITE_TOP;
    if (k && keep(x, y)) to.dot(x + dx, y + dy, k);
  });
}

/** The upper and the lower half, each with a dark jagged edge. */
function halves(species: SpeciesId) {
  const egg = sprite();
  drawEgg(egg, species, 0, 0);
  const lid = sprite();
  const cup = sprite();
  put(lid, egg, 0, 0, (x, y) => y <= edgeAt(x));
  put(cup, egg, 0, 0, (x, y) => y > edgeAt(x));
  for (let x = 11; x <= 28; x++) {
    lid.dot(x, edgeAt(x), "ink");
    cup.dot(x, edgeAt(x) + 1, "ink");
  }
  return { lid, cup };
}
/** The lower half in two: left or right of a crooked line. */
const side = (s: -1 | 1): Test => (x, y) => (s < 0 ? x < 20 + (y % 2) : x >= 20 + (y % 2));
const APART = 15;

/** What's left on the floor, behind the little one. */
export function brokenShell(species: SpeciesId, far = APART): Painter {
  const p = sprite();
  const { cup } = halves(species);
  for (const s of [-1, 1] as const) {
    put(p, cup, s * far, 0, side(s));
    // The broken side gets its own edge.
    for (let y = 30; y <= 40; y++) p.dot(20 + (y % 2) + (s < 0 ? -1 : 0) + s * far, y, "ink");
  }
  return p;
}

/** Crumbs of shell flying off, `t` pictures after a knock. */
const CHIPS: Array<[x: number, y: number, dx: number, up: number]> = [[14, 27, -2, 2], [17, 26, -1, 3], [23, 26, 1, 3], [26, 27, 2, 2], [20, 25, 0, 4]];
function chips(p: Painter, t: number, many: number) {
  if (t < 0 || t > 4) return;
  CHIPS.slice(0, many).forEach(([x, y, dx, up], i) => {
    const at: [number, number] = [x + dx * (t + 1), Math.round(y - up * (t + 1) + 0.9 * (t + 1) ** 2)];
    if (at[1] < 41) p.dots(i % 2 ? [at] : [at, [at[0] + 1, at[1]]], i % 2 ? "cream-2" : "white");
  });
}
function glints(p: Painter, t: number) {
  if (t < 0 || t > 4) return;
  const g = PROPS[t % 2 ? "glint" : "glint2"];
  ([[3, 14], [32, 12], [8, 3], [28, 1], [-3, 24], [38, 23]] as const).forEach(([x, y], i) => (i + t) % 2 === 0 && p.stamp(x + (x < 20 ? -t : t), y - t, g.rows, g.map));
}

/** Every picture of the hatching. */
export function hatchFrames(species: SpeciesId, radiant = false): Painter[] {
  const egg = { species, stage: "egg" } as const;
  const baby = { species, stage: "baby", radiant } as const;
  const { lid, cup } = halves(species);
  const { cracks } = HATCH;

  /** Still whole. */
  const whole = (i: number) => {
    const nr = cracks.filter((c) => c <= i).length;
    const t = i - cracks[nr - 1];
    const next = (cracks[nr] ?? HATCH.lid) - i;
    // A knock lands with a jolt; right before the next one it trembles.
    const jolt: Array<Partial<Pose>> = [{ squash: 2 }, { y: -1 - nr, squash: -1 }, { squash: 1 }];
    const pose = jolt[t] ?? (next <= nr ? { turn: next % 2 ? 1 : -1 } : {});
    const p = drawPet(egg, { ...pose, crack: nr, lit: nr > 1 && t > 2 ? 1 : 0 });
    chips(p, t, nr + 2);
    return p;
  };
  /** The lid is `up` rows higher. In the dark between: two eyes, looking `look`. */
  const ajar = (up: number, eyes?: "open" | "shut", look = 0) => {
    const p = sprite();
    for (let x = 12; x <= 28; x++) for (let y = edgeAt(x) - up; y <= edgeAt(x) + 1; y++) p.dot(x, y, eyes ? "ink" : "yellow");
    put(p, cup);
    put(p, lid, 0, -up);
    if (eyes)
      for (const x of [16, 23]) {
        if (eyes === "shut") p.hline(x + look, 26, 2, "cream-2");
        else p.box(x + look, 25, 2, 2, "white");
      }
    return p;
  };
  /** In the lower half, the lid on its head. `rise` 0 is where it sits; `hat` rows above its head. */
  const popped = (rise: number, hat: number, pose: Partial<Pose> = {}, behind = false) => {
    const p = sprite();
    for (let x = 12; x <= 28; x++) p.vline(x, 27, 4, "ink");
    const { head, top } = drawHead(baby, { ...pose, y: SIT - rise });
    // Coming up it's still behind the rim; once it's out, its chin rests on it.
    if (behind) put(p, head, 0, 0, (x, y) => y <= edgeAt(x));
    put(p, cup);
    if (!behind) put(p, head);
    put(p, lid, pose.turn ?? 0, top + 3 - 28 - hat);
    return p;
  };
  /** Free: the shell is `far` apart, the little one `up` in the air, and its hat flies off. */
  const free = (far: number, up: number, pose: Partial<Pose> = {}, hat = 99) => {
    const p = brokenShell(species, far);
    put(p, drawPet(baby, { ...pose, y: -up }));
    put(p, lid, 0, drawHead(baby).top + 3 - 28 - up - hat);
    return p;
  };

  return Array.from({ length: HATCH.end + 3 }, (_, i) => {
    if (i < HATCH.lid) return whole(i);
    if (i < HATCH.pop) {
      const t = i - HATCH.lid;
      if (t < 2) return ajar(1 + t);
      if (i >= HATCH.shut) return i === HATCH.shut ? ajar(1) : drawPet(egg, { crack: 3, squash: i === HATCH.pop - 1 ? 2 : 0, turn: i === HATCH.pop - 2 ? 1 : 0 });
      return ajar(t < 3 ? 4 : 5, t === 3 || t === 7 ? "shut" : "open", t < 5 ? 0 : t < 7 ? -2 : t < 11 ? 2 : 0);
    }
    if (i < HATCH.out) {
      const t = i - HATCH.pop;
      const p =
        t === 0 ? popped(-5, 3, { eyes: "happy" }, true)
        : t < 3 ? popped(t === 1 ? 2 : 3, t * 4, { eyes: "happy", mouth: "open" })
        : t === 3 ? popped(1, 4, { eyes: "happy", mouth: "open" })
        : t === 4 ? popped(-1, 0, { eyes: "blink" })
        : t < 8 ? popped(0, 0, { mouth: "open" })
        : t < 11 ? popped(0, 0, { turn: -1 })
        : t < 14 ? popped(0, 0, { turn: 1 })
        : popped(t === 16 ? -1 : 0, 0, { eyes: "blink" });
      glints(p, t);
      return p;
    }
    const t = i - HATCH.out;
    if (t === 0) return free(3, 7, { eyes: "happy", mouth: "open" }, 2);
    if (t === 1) return free(8, 8, { eyes: "happy", mouth: "open" }, 8);
    if (t === 2) return free(12, 3, { eyes: "happy", mouth: "open" }, 22);
    return free(APART, 0, { squash: t === 3 ? 2 : 0, eyes: "happy" });
  });
}
/** How far a baby is lifted to look over the rim. */
const SIT = -6;
