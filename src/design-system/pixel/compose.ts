import { ACCESSORY_ART, type Slot, type Wear } from "./accessories";
import { Painter, type Mask } from "./painter";
import { moveOf, type AnimId } from "./motion";
import { PROPS } from "./props";
import { SPECIES_ART, SPRITE_H, SPRITE_PAD, SPRITE_TOP, SPRITE_W, anchorsOf, arm, frameOf, posed, type Anchors, type BodyId, type Pose, type Prop, type SpeciesId } from "./species";

/** Puts a pet together: pose + body + accessories → pixels. Also the egg. The movements themselves are in motion.ts. */

export type StageId = "egg" | "baby" | "junior" | "adult" | "champion";
export interface PetLook {
  species: SpeciesId;
  stage: StageId;
  wear?: Wear;
  radiant?: boolean;
  mud?: boolean;
}

const BASE: Pose = {
  eyes: "open", mouth: "smile", head: 0, wag: 0, ear: 0, y: 0, turn: 0, step: 0, puff: 0, squash: 0, low: 0, tilt: 0, lean: 0, hip: 0,
  left: 0, right: 0, nose: 0, jaw: 0, fringe: 0, flip: 1, roll: 0, crack: 0, lit: 0,
};

/** A blank sprite, with the drawing grid in the right place. */
export function sprite(): Painter {
  const p = new Painter(SPRITE_W, SPRITE_H);
  p.ox = SPRITE_PAD;
  p.oy = SPRITE_TOP;
  return p;
}
/** The party hat on anyone: on an egg, or on a friend from the road (friends.ts). */
export const partyHat = (p: Painter, cx: number, headTop: number) => ACCESSORY_ART.party.draw(p, { cx, headTop } as Anchors, 0);
const MIDDLE = SPRITE_PAD + 20;
const FLOOR = SPRITE_TOP + 42;

/** Move every pixel at once: `from(x, y)` says where the pixel now at (x, y) comes from. */
function warp(p: Painter, from: (x: number, y: number) => [number, number]) {
  const old = p.px.slice();
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const [a, b] = from(x, y);
      p.px[y * p.w + x] = a >= 0 && b >= 0 && a < p.w && b < p.h ? old[b * p.w + a] : null;
    }
}
/** Tilts the head layer like a real tilt would, in whole pixels, without cutting through eyes or mouth. */
function tiltHead(p: Painter, tilt: number, cx: number, eye: number) {
  warp(p, (x, y) => {
    const rise = y > eye + 5 ? 0 : y > eye - 3 ? 1 : y > eye - 11 ? 2 : 3;
    const side = x - tilt * rise;
    return [side, y - tilt * (side >= cx + 4 ? 1 : side < cx - 4 ? -1 : 0)];
  });
}
/** Turning around: the picture narrows, then comes back mirrored. */
function flipAround(p: Painter, flip: number) {
  const w = Math.max(0.12, Math.abs(flip)) * Math.sign(flip || 1);
  warp(p, (x, y) => [Math.round((x + 0.5 - MIDDLE) / w + MIDDLE - 0.5), y]);
}
/** Tips the whole pet onto its side and puts it back on the floor. */
function rollOver(p: Painter, side: number) {
  let [x0, x1, y0, y1] = [p.w, 0, p.h, 0];
  p.px.forEach((k, i) => {
    if (!k) return;
    const x = i % p.w;
    const y = Math.floor(i / p.w);
    [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
  });
  // What was its side is now underneath; what was up points left or right.
  const left = MIDDLE - Math.round((y1 - y0) / 2);
  warp(p, (x, y) => (side > 0 ? [x1 - (FLOOR - 1 - y), y1 - (x - left)] : [x0 + (FLOOR - 1 - y), y0 + (x - left)]));
}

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

const brighten = (p: Painter, species: SpeciesId) =>
  p.px.forEach((k, i) => {
    const [coat, tone = ""] = k?.split("-") ?? [];
    if (coat && RADIANT[species].includes(coat)) p.px[i] = `${coat}-r${tone}`;
  });

const bodyOf = (stage: StageId): BodyId => (stage === "champion" ? "adult" : stage === "egg" ? "baby" : stage);

export function drawPet(look: PetLook, pose: Partial<Pose> = {}): Painter {
  const p = sprite();
  const q: Pose = { ...BASE, ...pose };
  if (look.stage === "egg") {
    p.oy += q.y;
    drawEgg(p, look.species, q.turn, q.crack, q);
    // An egg wears nothing, except on a birthday.
    if (look.wear?.head === "party") partyHat(p, 20 + q.turn, 19 + Math.round((q.squash ?? 0) * 0.5));
    p.oy = SPRITE_TOP;
    drawProps(p, q);
    return p;
  }
  const body = bodyOf(look.stage);
  // A baby is nearly all head: a deep nod would hide the rest of it.
  if (body === "baby") q.head = q.eyes === "sleep" || q.mouth === "sad" ? q.head >> 1 : Math.min(q.head, 1);
  const f = posed(frameOf(look.species, body), q);
  const art = SPECIES_ART[look.species];
  const a = anchorsOf(look.species, body, f, q);
  // A champion always has the laurel, unless another hat is chosen.
  const wear: Wear = { ...look.wear };
  if (look.stage === "champion" && !wear.head) wear.head = "laurel";
  const put = (on: Painter, slot: Slot) => {
    const id = wear[slot];
    const acc = id ? ACCESSORY_ART[id] : undefined;
    if (acc && acc.slot === slot) acc.draw(on, a, q.wag ? 1 : 0, shape);
  };
  let shape: Mask | undefined;
  p.oy = SPRITE_TOP + q.y;
  p.ox = SPRITE_PAD + q.hip;
  put(p, "back");
  p.outline = art.outline ?? "ink";
  art.tail(p, f, q);
  shape = art.body(p, f, q);
  p.outline = "ink";
  put(p, "body");
  // Shoes on the floor belong to the body, one on a raised paw goes over the head with it.
  const paws = a.paws;
  a.paws = paws.filter((x) => !x.up);
  put(p, "feet");
  put(p, "neck");
  p.erase(p.rect(-SPRITE_PAD * 2, 42, SPRITE_W * 2, SPRITE_H));
  // The head is its own layer, so it can tilt with everything it wears.
  const h = sprite();
  h.oy = SPRITE_TOP + q.y + q.head;
  h.ox = SPRITE_PAD + q.lean;
  h.outline = art.outline ?? "ink";
  art.head(h, f, q, !wear.neck);
  h.outline = "ink";
  h.ox += q.turn;
  put(h, "face");
  h.ox -= q.turn;
  put(h, "head");
  if (q.tilt) tiltHead(h, q.tilt, h.ox + f.cx, h.oy + f.eye);
  // A chin rests on the floor, never in it.
  const sunk = Math.max(0, bottomOf(h) - (FLOOR - 1 + q.y));
  h.px.forEach((k, i) => k && (p.px[i - sunk * p.w] = k));
  p.outline = art.outline ?? "ink";
  arm(p, f, -1, q.left, art.limb);
  arm(p, f, 1, q.right, art.limb);
  p.outline = "ink";
  a.paws = paws.filter((x) => x.up);
  if (a.paws.length) put(p, "feet");
  p.ox = SPRITE_PAD;
  if (look.radiant) brighten(p, look.species);
  p.oy = SPRITE_TOP + q.y;
  if (look.mud) splatter(p);
  if (q.flip !== 1) flipAround(p, q.flip);
  if (q.roll) rollOver(p, q.roll);
  p.oy = SPRITE_TOP;
  // Things that belong on the head land on top of a hat, if there is one.
  drawProps(p, q, f.cx + q.lean, wear.head ? topOf(h) - SPRITE_TOP : a.headTop + q.y + q.head, f.eye + 6 + q.y + q.head);
  return p;
}

/** Just the head, closed at the neck, and where its top is: for a pet that's still in its shell. */
export function drawHead(look: PetLook, pose: Partial<Pose> = {}): { head: Painter; top: number } {
  const q: Pose = { ...BASE, ...pose };
  const body = bodyOf(look.stage);
  const f = posed(frameOf(look.species, body), q);
  const art = SPECIES_ART[look.species];
  const head = sprite();
  head.oy = SPRITE_TOP + q.y;
  head.outline = art.outline ?? "ink";
  art.head(head, f, q, false);
  if (look.radiant) brighten(head, look.species);
  return { head, top: anchorsOf(look.species, body, f).headTop + q.y };
}

/** First row with a pixel near the middle. */
function topOf(p: Painter) {
  for (let y = 0; y < p.h; y++) for (let x = MIDDLE - 3; x < MIDDLE + 3; x++) if (p.px[y * p.w + x]) return y;
  return 0;
}
function bottomOf(p: Painter) {
  let i = p.px.length - 1;
  while (i > 0 && !p.px[i]) i--;
  return Math.floor(i / p.w);
}
function drawProps(p: Painter, q: Pose, cx = 20, headTop = 18, mouth = 30) {
  ([] as Prop[]).concat(q.prop ?? []).forEach((o) => {
    const { rows, map } = PROPS[o.id];
    const [x, y] = o.on === "head" ? [cx, headTop] : o.on === "mouth" ? [cx + q.turn, mouth] : [0, 0];
    p.stamp(x + o.x, y + o.y, rows, map, o.flip);
  });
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
export function drawEgg(p: Painter, species: SpeciesId, tilt: number, crack: number, o: { squash?: number; lit?: number } = {}) {
  const sq = (o.squash ?? 0) * 0.5;
  const m = p.part(p.or(p.ell(20 + tilt * 0.6, 31 + sq * 0.6, 8.6 + sq, 9.6 - sq * 0.6, 2, tilt * 5), p.ell(20 + tilt, 28 + sq * 1.4, 6.6 + sq, 9.6 - sq * 0.6, 2, tilt * 5)), "cream", { depth: 2 });
  const spot = EGG_SPOT[species];
  ([[15, 27, 2.2, 1.9], [24, 32, 2.8, 2.3], [16, 36, 2.4, 1.8], [22, 22, 1.7, 1.5]] as const).forEach(([x, y, rx, ry]) => p.patch(p.ell(x + tilt, y, rx, ry), spot, m));
  p.dots([[16 + tilt, 22], [15 + tilt, 23], [15 + tilt, 24]], "white");
  if (crack > 0) {
    const line: Array<[number, number]> = [[19, 26], [20, 27], [19, 28], [20, 29], [21, 28], [22, 29], [18, 29], [17, 28], [16, 29], [23, 28], [24, 27], [15, 28], [14, 29], [25, 28], [26, 29]].map(([x, y]) => [x + tilt, y]);
    const open = line.slice(0, crack * 5);
    if (o.lit) p.dots(open.flatMap(([x, y]) => [[x, y - 1], [x, y + 1]] as Array<[number, number]>), "yellow");
    p.dots(open, o.lit ? "white" : "ink");
  }
}

/** All frames for one animation of one look. Repeated frames are the same object, so nothing is drawn twice. */
export function petFrames(look: PetLook, anim: AnimId): { ms: number; frames: Painter[] } {
  const { ms, frames, right } = moveOf(look, anim);
  const drawn = new Map<string, Painter>();
  return {
    ms,
    frames: frames.map((f) => {
      const key = JSON.stringify(f);
      let p = drawn.get(key);
      if (!p) {
        p = drawPet(look, f);
        // Tails are drawn on the right, so running poses are mirrored: the pet runs to the right, tail behind.
        if (right) mirror(p);
        drawn.set(key, p);
      }
      return p;
    }),
  };
}

/** What's drawn, over all frames, in drawing-grid coordinates. */
export function boundsOf(frames: Painter[]) {
  let [x0, y0, x1, y1] = [SPRITE_W, SPRITE_H, 0, 0];
  for (const p of new Set(frames))
    p.px.forEach((v, i) => {
      if (!v) return;
      const [x, y] = [i % p.w, Math.floor(i / p.w)];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    });
  return { x: x0 - SPRITE_PAD, y: y0 - SPRITE_TOP, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** The three sizes of a small picture: 56 px over any of them is a whole number of an iPhone's own pixels. */
const PORTRAITS = [28, 34, 42];
/** A square that shows all of the egg or the pet, for a small picture. With a very tall hat on, the hat and the face go first. */
export function portraitOf(look: PetLook, anim: AnimId) {
  // Standing still decides the size, so it doesn't grow or shrink when it lies down.
  const still = boundsOf(petFrames(look, "idle").frames);
  const b = boundsOf(petFrames(look, anim).frames);
  const n = PORTRAITS.find((s) => s >= Math.max(still.w, still.h, b.w, b.h)) ?? PORTRAITS[2];
  const x = Math.round(b.x + (b.w - n) / 2);
  const y = b.h > n ? b.y : Math.floor(b.y + (b.h - n) / 2);
  return { x: Math.max(-SPRITE_PAD, Math.min(SPRITE_W - SPRITE_PAD - n, x)), y: Math.max(-SPRITE_TOP, y), n };
}
