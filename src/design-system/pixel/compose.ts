import { ACCESSORY_ART, type Slot, type Wear } from "./accessories";
import { Painter } from "./painter";
import { SPECIES_ART, SPRITE_H, SPRITE_TOP, SPRITE_W, anchorsOf, frameOf, withHead, type BodyId, type Pose, type SpeciesId } from "./species";

/** Puts a pet together: pose + body + accessories → pixels. Also the egg and the animation frame lists. */

export type StageId = "egg" | "baby" | "junior" | "adult" | "champion";
export type AnimId = "idle" | "look" | "happy" | "sad" | "weak" | "sleep" | "eat" | "bath" | "run" | "jump";

export interface PetLook {
  species: SpeciesId;
  stage: StageId;
  wear?: Wear;
  radiant?: boolean;
  mud?: boolean;
}

const BASE: Pose = { eyes: "open", mouth: "smile", head: 0, wag: 0, y: 0, turn: 0, step: 0 };

/** Frame lists. Every frame in an animation lasts `ms`. */
export const ANIMS: Record<AnimId, { ms: number; frames: Array<Partial<Pose>> }> = {
  idle: { ms: 300, frames: [{}, { wag: 1 }, { head: 1 }, { head: 1, wag: 1 }, {}, { wag: 1 }, { head: 1, eyes: "blink" }, { wag: 1 }] },
  look: { ms: 420, frames: [{ turn: -2 }, { turn: -2, wag: 1 }, { turn: -2, eyes: "blink" }, {}, { turn: 2 }, { turn: 2, wag: 1 }, { turn: 2 }, { eyes: "blink" }] },
  happy: {
    ms: 130,
    frames: [
      { eyes: "happy", mouth: "open", head: 1 },
      { eyes: "happy", mouth: "open", y: -2, wag: 1 },
      { eyes: "happy", mouth: "open", y: -3, wag: 1 },
      { eyes: "happy", mouth: "open", y: -1 },
    ],
  },
  sad: { ms: 560, frames: [{ eyes: "sad", mouth: "sad", head: 1 }, { eyes: "sad", mouth: "sad", head: 1 }, { eyes: "sad", mouth: "sad", head: 2 }, { eyes: "blink", mouth: "sad", head: 2 }] },
  weak: { ms: 800, frames: [{ eyes: "sad", mouth: "sad", head: 3 }, { eyes: "blink", mouth: "sad", head: 4 }, { eyes: "sad", mouth: "sad", head: 4 }, { eyes: "blink", mouth: "sad", head: 3 }] },
  sleep: { ms: 760, frames: [{ eyes: "sleep", mouth: "none", head: 1 }, { eyes: "sleep", mouth: "none", head: 2 }, { eyes: "sleep", mouth: "none", head: 3 }, { eyes: "sleep", mouth: "none", head: 2 }] },
  eat: { ms: 170, frames: [{ eyes: "open", mouth: "open" }, { eyes: "happy", mouth: "chew", head: 1 }, { eyes: "happy", mouth: "open", wag: 1 }, { eyes: "happy", mouth: "chew", head: 1, wag: 1 }] },
  bath: { ms: 220, frames: [{ eyes: "happy", turn: -1, wag: 1 }, { eyes: "happy", head: 1 }, { eyes: "happy", turn: 1, wag: 1 }, { eyes: "happy", head: 1 }] },
  run: { ms: 95, frames: [{ turn: -2, step: 1, y: -1, wag: 1 }, { turn: -2, head: 1 }, { turn: -2, step: 2, y: -1, wag: 1 }, { turn: -2, head: 1 }] },
  jump: { ms: 400, frames: [{ turn: -2, step: 1, wag: 1, eyes: "wow", mouth: "open" }] },
};

function mirror(p: Painter) {
  for (let y = 0; y < p.h; y++) {
    const row = p.px.slice(y * p.w, (y + 1) * p.w).reverse();
    row.forEach((k, x) => (p.px[y * p.w + x] = k));
  }
}

/** Coats that change for a radiant pet: "gold" → "gold-r", "gold-1" → "gold-r1", "gold-2" → "gold-r2". */
const RADIANT: Record<SpeciesId, string[]> = {
  golden: ["gold", "ear"],
  pig: ["pig"],
  panda: ["snow", "coal"],
  highland: ["ginger"],
  capybara: ["capy"],
  alpaca: ["wool"],
  redpanda: ["rust"],
  bunny: ["bun"],
};

const bodyOf = (stage: StageId): BodyId => (stage === "champion" ? "adult" : stage === "egg" ? "baby" : stage);

export function drawPet(look: PetLook, pose: Partial<Pose> = {}): Painter {
  const p = new Painter(SPRITE_W, SPRITE_H);
  p.oy = SPRITE_TOP;
  if (look.stage === "egg") {
    drawEgg(p, look.species, pose.turn ?? 0, 0);
    return p;
  }
  const q: Pose = { ...BASE, ...pose };
  const body = bodyOf(look.stage);
  // A baby is nearly all head: a deep nod would hide the rest of it.
  if (body === "baby") q.head = q.eyes === "sleep" || q.mouth === "sad" ? q.head >> 1 : Math.min(q.head, 1);
  const f = frameOf(look.species, body);
  const art = SPECIES_ART[look.species];
  const a = anchorsOf(look.species, body);
  // A champion always has the laurel, unless another hat is chosen.
  const wear: Wear = { ...look.wear };
  if (look.stage === "champion" && !wear.head) wear.head = "laurel";
  const put = (slot: Slot) => {
    const id = wear[slot];
    const acc = id ? ACCESSORY_ART[id] : undefined;
    if (acc && acc.slot === slot) acc.draw(p, a, q.wag);
  };
  p.oy = SPRITE_TOP + q.y;
  put("back");
  p.outline = art.outline ?? "ink";
  art.tail(p, f, q);
  art.body(p, f, q);
  p.outline = "ink";
  put("neck");
  p.erase(p.rect(0, 42, SPRITE_W, SPRITE_H));
  p.outline = art.outline ?? "ink";
  withHead(p, q, () => {
    art.head(p, f, q, !wear.neck);
    p.outline = "ink";
    p.ox = q.turn;
    put("face");
    p.ox = 0;
    put("head");
  });
  p.oy = SPRITE_TOP;
  if (look.radiant) {
    const coats = RADIANT[look.species];
    p.px.forEach((k, i) => {
      const [coat, tone = ""] = k?.split("-") ?? [];
      if (coat && coats.includes(coat)) p.px[i] = `${coat}-r${tone}`;
    });
  }
  if (look.mud) splatter(p);
  return p;
}

/** Mud splats: fixed spots, only on the pet itself. */
function splatter(p: Painter) {
  const spots: Array<[number, number, number, number]> = [[13, 38, 3, 2], [25, 36, 2.6, 2], [18, 34, 1.6, 1.4], [28, 40, 2.4, 1.4], [12, 30, 1.6, 1.3], [27, 28, 1.7, 1.4]];
  spots.forEach(([x, y, rx, ry]) =>
    p.ell(x, y, rx, ry).forEach((v, i) => {
      if (v && p.px[i] && p.px[i] !== "ink" && p.px[i] !== "line") p.px[i] = "mud";
    }),
  );
}

const EGG_SPOT: Record<SpeciesId, string> = { golden: "gold", pig: "pig-2", panda: "coal", highland: "ginger", capybara: "capy", alpaca: "face", redpanda: "rust", bunny: "lilac" };

/** The egg hints at who's inside: its spots use the species' coat color. `crack` 0–3. */
export function drawEgg(p: Painter, species: SpeciesId, tilt: number, crack: number) {
  const m = p.part(p.or(p.ell(20 + tilt * 0.6, 31, 8.6, 9.6, 2, tilt * 5), p.ell(20 + tilt, 28, 6.6, 9.6, 2, tilt * 5)), "cream", { depth: 2 });
  const spot = EGG_SPOT[species];
  ([[15, 27, 2.2, 1.9], [24, 32, 2.8, 2.3], [16, 36, 2.4, 1.8], [22, 22, 1.7, 1.5]] as const).forEach(([x, y, rx, ry]) => p.patch(p.ell(x + tilt, y, rx, ry), spot, m));
  p.dots([[16 + tilt, 22], [15 + tilt, 23], [15 + tilt, 24]], "white");
  if (crack > 0) {
    const line: Array<[number, number]> = [[19, 26], [20, 27], [19, 28], [20, 29], [21, 28], [22, 29], [18, 29], [17, 28], [16, 29], [23, 28], [24, 27], [15, 28], [14, 29], [25, 28], [26, 29]];
    p.dots(line.slice(0, crack * 5).map(([x, y]) => [x + tilt, y]), "ink");
  }
}

export const EGG_FRAMES = [0, 0, -1, 0, 1, 0, 0, 0];

/** All frames for one animation of one look. */
export function petFrames(look: PetLook, anim: AnimId): { ms: number; frames: Painter[] } {
  if (look.stage === "egg") return { ms: anim === "happy" ? 110 : 340, frames: EGG_FRAMES.map((t) => drawPet(look, { turn: anim === "happy" ? t * 2 : t })) };
  const a = ANIMS[anim];
  const frames = a.frames.map((f) => drawPet(look, f));
  // Tails are drawn on the right, so running poses are mirrored: the pet runs to the right, tail behind.
  if (anim === "run" || anim === "jump") frames.forEach(mirror);
  return { ms: a.ms, frames };
}
