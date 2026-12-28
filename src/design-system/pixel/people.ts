import { partyHat } from "./compose";
import { HATCH } from "./hatch";
import { Painter, type Mask } from "./painter";

/**
 * Kayla and Jan, drawn in code like everyone else: same outline, same light, same block eyes, feet on the pets' line and the
 * middle at 20. They're people, so they stand a good head taller than a grown pet and need a taller picture.
 *
 * One drawing for each direction (front, side, back; left is the side mirrored), posed by the loops below. What they wear is
 * a separate choice. When and where they show up is decided in lib/people.ts, never here.
 */
export type PersonId = "kayla" | "jan";
export const PEOPLE: PersonId[] = ["jan", "kayla"];
/** `photo`: what they wear on good days. `race`: running clothes. `winter`: a coat and a scarf. */
export type Outfit = "photo" | "race" | "winter";
export const OUTFITS: Outfit[] = ["photo", "race", "winter"];
export interface PersonLook {
  who: PersonId;
  outfit?: Outfit;
  /** On the race kit, from the start line on. */
  bib?: boolean;
  medal?: boolean;
  /** At a party. */
  hat?: boolean;
}

export const PERSON_PAD = 12;
export const PERSON_TOP = 40;
export const PERSON_W = 64;
export const PERSON_H = 84;
/** The line their feet stand on, and their middle, in the picture. */
export const PERSON_FEET = PERSON_TOP + 42;
export const PERSON_MID = PERSON_PAD + 20;

/** Where a hand is: sideways from the middle (out is +, in front view), and the row. */
type Hand = [x: number, y: number];
export interface PersonPose {
  view: "front" | "side" | "back";
  /** Everything, down (+) or up (−). */
  y: number;
  /** The head: down, and sideways. */
  nod: number;
  tilt: number;
  /** Body lower than standing: bent knees. */
  low: number;
  eyes: "open" | "blink" | "happy";
  mouth: "smile" | "open" | "blow";
  /** The hands on the left and the right of the picture; from the side: the far one and the near one. */
  l: Hand;
  r: Hand;
  /** Front and back: which foot is up. */
  step: 0 | 1 | 2;
  /** From the side: how far each foot is in front, and off the floor. Far one first. */
  feet: [far: [number, number], near: [number, number]];
  /** On one knee, from the side. */
  kneel: boolean;
  hold?: "sign" | "sparkler";
  /** Counts up through the loop. */
  t: number;
}
type P = Painter;
const C = 20;
/** A hand higher than this is over the head. */
const OVERHEAD = -2;
const DOWN: Hand = [9.8, 28];
const BASE: PersonPose = { view: "front", y: 0, nod: 0, tilt: 0, low: 0, eyes: "open", mouth: "smile", l: DOWN, r: DOWN, step: 0, feet: [[-1, 0], [1, 0]], kneel: false, t: 0 };
const SIDE: Partial<PersonPose> = { view: "side", l: [3, 27], r: [-1, 28] };

/* ---------- who they are ---------- */

interface Body {
  skin: "tan" | "skin";
  /** Rows: the middle of the head, the shoulders, the hips. */
  head: number;
  shoulder: number;
  hip: number;
  /** Half the width of the shoulders. */
  wide: number;
}
const BODY: Record<PersonId, Body> = {
  jan: { skin: "tan", head: 2, shoulder: 16, hip: 29, wide: 8.2 },
  kayla: { skin: "skin", head: 4.6, shoulder: 17.6, hip: 29.6, wide: 6.8 },
};
interface Clothes {
  top: string;
  /** Bare arms from here on. */
  sleeve?: string;
  legs: string;
  bare?: boolean;
  shoe: string;
}
const WEAR: Record<PersonId, Record<Outfit, Clothes>> = {
  jan: {
    photo: { top: "wove", sleeve: "wove", legs: "coal", shoe: "white" },
    race: { top: "teal", legs: "space", bare: true, shoe: "orange" },
    winter: { top: "suit", sleeve: "suit", legs: "coal", shoe: "bark" },
  },
  kayla: {
    photo: { top: "coal-2", sleeve: "coal-2", legs: "denim", shoe: "white" },
    race: { top: "lilac", legs: "coal", bare: true, shoe: "pink" },
    winter: { top: "cream", sleeve: "cream", legs: "denim", shoe: "bark" },
  },
};
const shadeOf = (key: string) => (key === "coal-2" ? "line" : key + "-2");

/* ---------- pieces ---------- */

const both = (draw: (s: -1 | 1) => void) => ([-1, 1] as const).forEach(draw);
/** Shoulder, elbow, hand: the elbow falls where an arm of this length bends. */
function bend(x0: number, y0: number, x1: number, y1: number, len: number, side: number): [number, number] {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const d = Math.max(0.1, Math.hypot(dx, dy));
  const out = Math.sqrt(Math.max(0, (len * len - d * d) / 4));
  return [(x0 + x1) / 2 + (side * out * Math.abs(dy)) / d, (y0 + y1) / 2 + (out * Math.abs(dx)) / d];
}
function drawArm(p: P, b: Body, w: Clothes, x0: number, y0: number, x1: number, y1: number, side: number, far = false) {
  const [ex, ey] = bend(x0, y0, x1, y1, 11.4, side);
  const skin = p.or(p.limb(x0, y0, ex, ey, 1.9), p.limb(ex, ey, x1, y1, 1.8));
  const hand = p.ell(x1, y1, 2.1, 2.1);
  if (!w.sleeve) p.part(p.or(skin, hand), far ? b.skin + "-2" : b.skin, { shade: far ? false : b.skin + "-2" });
  else {
    p.part(hand, b.skin, { shade: b.skin + "-2" });
    const [cx, cy] = [x1 + (ex - x1) * 0.28, y1 + (ey - y1) * 0.28];
    const m = p.part(p.or(p.limb(x0, y0, ex, ey, 2.4), p.limb(ex, ey, cx, cy, 2.2)), w.sleeve, { shade: shadeOf(w.sleeve) });
    if (w.sleeve === "wove") weave(p, m, Math.round(y0) - 4);
  }
}
/** The weave of the jacket: light and dark rows with small points, only on the cloth that's there. */
function weave(p: P, m: Mask, y0: number) {
  const on = (x: number, y: number) => m[(y + p.oy) * p.w + x + p.ox];
  for (let y = y0 - 21; y < y0 + 21; y++)
    for (let x = C - 18; x < C + 18; x++) {
      if (!on(x, y)) continue;
      const row = (y - y0 + 21) % 7;
      const k = Math.abs(((x - C + 40) % 6) - 3);
      const key = row === 0 ? "wove-1" : row === 1 ? (k < 1 ? "wove-1" : undefined) : row === 3 ? (k < 2 ? "wove-2" : undefined) : row === 4 ? (k < 1 ? "wove-1" : "wove-2") : undefined;
      if (key) p.dot(x, y, key);
    }
}
/** White lace: two scalloped loops with little holes, a knot and two tails. `s` seen from the side. */
function bow(p: P, x: number, y: number, side = false) {
  if (side) p.stamp(x - 6, y - 4, [".iii..ii.", "iwwwiiwwi", "iwowwiwwi", "iwwowwiwi", "iwowwiwwi", "iwwwiiwi.", ".iiiiwi..", "...iwwi..", "...iwi...", "....i...."], { i: "ink", w: "white", o: "white-2" });
  else
    p.stamp(x - 8, y - 4, [
      ".iii.......iii..",
      "iwwwii...iiwwwi.",
      "iwowwwiiiwwwowi.",
      "iwwwowiwiwowwwi.",
      "iwowwwiiiwwwowi.",
      "iwwwiiwiwiiwwwi.",
      ".iiiiwi.iwiiii..",
      "....iwi.iwi.....",
      ".....i...i......",
    ], { i: "ink", w: "white", o: "white-2" });
}
const medal = (p: P, y: number, x = C) => {
  both((s) => p.dots([[x + (s < 0 ? -4 : 3), y - 5], [x + (s < 0 ? -3 : 2), y - 4], [x + (s < 0 ? -3 : 2), y - 3], [x + (s < 0 ? -2 : 1), y - 2], [x + (s < 0 ? -1 : 0), y - 1]], "red"));
  p.part(p.ell(x, y + 2, 2.6, 2.6), "yellow");
  p.dot(x - 1, y + 1, "white");
};
const bibOn = (p: P, x: number, y: number, w = 9) => {
  p.box(x - Math.floor(w / 2) - 1, y, w, 6, "white");
  p.hline(x - Math.floor(w / 2) - 1, y, w, "red");
  if (w > 6) p.stamp(x - 4, y + 2, ["kkk.kkk", "..k...k", "kk...k.", "kkk..k."].map((r) => r), { k: "ink" });
  else p.box(x - 2, y + 2, 2, 3, "ink");
};

/* ---------- legs ---------- */

function frontLegs(p: P, b: Body, w: Clothes, q: PersonPose) {
  const top = b.hip + q.low - 1;
  both((s) => {
    const up = q.step === (s < 0 ? 1 : 2) ? 2.4 : 0;
    const x = C + s * 3.7;
    if (w.bare) {
      p.part(p.rect(x - 2, top + 3, 4, 38 - up - top - 3), b.skin);
      p.box(x - 2, 37 - up, 4, 2, "white");
    } else p.part(p.rect(x - 2.6, top, 5.2, 39 - up - top), w.legs, { shade: false });
    if (!w.bare) p.vline(s < 0 ? x + 1.6 : x - 1.6, Math.ceil(top + 2), 36 - up - top, w.legs + "-2");
    p.part(p.or(p.ell(x + s * 0.6, 40 - up, 3.6, 2.1, 2.6), p.rect(x - 2.4, 38.4 - up, 5, 2)), w.shoe, { shade: w.shoe === "white" ? "white-2" : undefined });
    p.hline(Math.round(x + s * 0.6 - 3), 41 - up, 6, w.shoe === "white" ? "metal" : "white");
  });
  // Shorts, or the seat of the trousers.
  p.part(p.rect(C - 6.4, top, 12.8, w.bare ? 6 : 3), w.legs, { shade: false, outline: w.bare ? undefined : false });
  if (w.bare) p.vline(C, top + 4, 2, "ink");
}
function sideLeg(p: P, b: Body, w: Clothes, hip: number, [dx, up]: [number, number], far: boolean) {
  const fy = 39 - up;
  const len = 39.6 - b.hip;
  const [kx, ky] = bend(C, hip, C + dx, fy, len, 1);
  const shin = p.limb(kx, ky, C + dx, fy - 1, 2);
  const thigh = p.limb(C, hip, kx, ky, 2.4);
  if (w.bare) {
    p.part(p.or(shin, thigh), far ? b.skin + "-2" : b.skin, { shade: far ? false : undefined });
    const cut = 0.62;
    p.part(p.limb(C, hip, C + (kx - C) * cut, hip + (ky - hip) * cut, 3), w.legs, { shade: far ? false : undefined });
  } else p.part(p.or(p.limb(C, hip, kx, ky, 2.9), p.limb(kx, ky, C + dx, fy - 1, 2.6)), far ? w.legs + "-2" : w.legs, { shade: far ? false : undefined });
  // Off the floor behind you, the toes point down.
  const toe = up > 2 && dx < 0 ? 24 : up > 0 && dx > 0 ? -16 : 0;
  p.part(p.ell(C + dx + 1.4, fy + 1, 4, 2, 2.6, toe), w.shoe, { shade: w.shoe === "white" ? "white-2" : undefined });
}

/* ---------- what they wear on top ---------- */

function torso(p: P, look: PersonLook, b: Body, w: Clothes, q: PersonPose) {
  const { who, outfit = "photo" } = look;
  const y = b.shoulder + q.low;
  const hip = b.hip + q.low;
  const side = q.view === "side";
  const half = side ? b.wide * 0.68 : b.wide;
  const kay = who === "kayla";
  const long = outfit === "winter" ? 4 : 0;
  const waist = kay && !side ? half - 1.2 : half - 0.4;
  const m = p.or(p.ell(C, y + 1.4, half, 4.6, 2.8), p.poly([[C - half, y + 1], [C + half, y + 1], [C + waist + long * 0.4, hip + 1.4 + long], [C - waist - long * 0.4, hip + 1.4 + long]]));
  p.part(m, w.top, { depth: 1, shade: shadeOf(w.top) });
  if (outfit === "race") {
    // A stripe down the side, or the bib.
    if (!side) both((s) => p.vline(s < 0 ? C - Math.floor(waist) : C + Math.floor(waist) - 1, y + 3, hip - y - 2, "white"));
    if (q.view === "front") {
      p.patch(p.ell(C, y - 3, 3.6, 2.4), b.skin, m);
      if (look.bib) bibOn(p, C, y + 4);
    }
    return m;
  }
  if (outfit === "winter") {
    const dark = shadeOf(w.top);
    if (q.view === "front") {
      p.vline(C, y, hip - y + long, dark);
      p.dots([[C - 2, y + 4], [C - 2, y + 8], [C - 2, y + 12]], kay ? "bark" : "yellow");
      both((s) => p.hline(s < 0 ? C - 6 : C + 3, hip - 1, 3, dark));
    } else if (q.view === "back") p.vline(C, hip - 2, 4 + long, dark);
    return m;
  }
  if (!kay) {
    weave(p, m, y - 3);
    if (q.view === "front") {
      // Open over a white tee, with a green flower on a gold chain.
      p.patch(p.poly([[C - 3.4, y - 5], [C + 3.4, y - 5], [C + 2.2, hip + 3], [C - 2.2, hip + 3]]), "white", m);
      both((s) => p.vline(s < 0 ? C - 3 : C + 2, y - 2, hip - y + 3, "wove-2"));
      both((s) => p.dots([[s < 0 ? C - 4 : C + 3, y - 2], [s < 0 ? C - 5 : C + 4, y - 3], [s < 0 ? C - 5 : C + 4, y - 2]], "hair-1"));
      p.dots([[C - 2, y - 2], [C - 2, y - 1], [C - 1, y], [C + 1, y - 2], [C + 1, y - 1], [C, y]], "yellow-2");
      p.stamp(C - 2, y + 1, [".gg.", "gyyg", ".gg."], { g: "green-2", y: "green" });
      p.hline(C + 4, y + 3, 3, "wove-2");
      p.dot(C + 5, y + 4, "ink");
    }
    return m;
  }
  // Black, with a soft light along the shoulders so it doesn't turn into a hole.
  p.hline(C - Math.floor(half) + 2, y - 2, Math.floor(half) * 2 - 4, "coal");
  if (q.view === "front") {
    p.dots([[C, y + 2], [C, y + 5], [C, y + 8]], "coal-1");
    p.dots([[C - 2, y + 3], [C + 3, y + 5], [C - 3, y + 7]], "coal");
  }
  p.box(C - Math.floor(waist), hip, Math.floor(waist) * 2, 2, "ink");
  if (q.view === "front") p.box(C - 1, hip, 2, 2, "metal");
  return m;
}
/** The bag hangs at the side, on a strap from the shoulder. */
function bag(p: P, b: Body, q: PersonPose) {
  const y = b.shoulder + q.low;
  const s = q.view === "back" ? -1 : 1;
  if (q.view === "side") {
    p.patch(p.limb(C, y - 2, C - 2, b.hip + q.low - 1, 0.7), "bark");
    p.part(p.ell(C - 2, b.hip + q.low + 2, 4, 3.2, 3), "bark");
    return p.dot(C - 2, b.hip + q.low + 2, "yellow");
  }
  p.patch(p.limb(C + s * 4.4, y - 3, C + s * 7, b.hip + q.low, 0.8), "bark");
  p.part(p.ell(C + s * 9, b.hip + q.low + 2.4, 3.8, 3.4, 3), "bark");
  p.hline(C + s * 9 - 2, b.hip + q.low + 2, 4, "bark-2");
  p.dot(C + s * 9 - (s < 0 ? 1 : 0), b.hip + q.low + 3, "yellow");
}
const SCARF: Record<PersonId, string> = { jan: "yellow", kayla: "wine" };
function scarf(p: P, who: PersonId, b: Body, q: PersonPose) {
  const y = b.shoulder + q.low - 2.6;
  const key = SCARF[who];
  const wide = q.view === "side" ? 5 : 6.4;
  if (q.view !== "back") p.part(p.rect(C + (q.view === "side" ? 0 : 2), y + 1, 3.6, 9), key);
  p.part(p.ell(C, y, wide, 2.5, 2.6), key);
}

/* ---------- heads ---------- */

function face(p: P, b: Body, q: PersonPose, y: number, brow: string) {
  both((s) => {
    const x = s < 0 ? C - 6 : C + 4;
    if (q.eyes === "open") {
      p.box(x, y, 2, 3, "ink");
      p.dot(x, y, "hair-2");
    } else if (q.eyes === "blink") p.hline(x, y + 2, 2, "ink");
    else {
      p.hline(x, y, 2, "ink");
      p.dots([[x - 1, y + 1], [x + 2, y + 1]], "ink");
    }
    if (brow === "hair") {
      // Jan's: thick, straight and dark, a touch higher in the middle so they stay friendly.
      p.hline(s < 0 ? x : x - 2, y - 4, 4, brow);
      p.hline(s < 0 ? x - 1 : x - 1, y - 3, 4, brow);
    } else p.hline(s < 0 ? x - 1 : x, y - 3, 3, brow);
    p.box(s < 0 ? C - 9 : C + 6, y + 4, 3, 2, "blush");
  });
  p.hline(C - 1, y + 3, 2, b.skin + "-2");
  if (q.mouth === "blow") p.stamp(C - 1, y + 5, ["kk", "kk"], { k: "ink" });
  else if (q.mouth === "open" || q.eyes === "happy") p.stamp(C - 3, y + 5, ["kkkkkk", "kwwwwk", ".krrk.", "..kk.."], { k: "ink", w: "white", r: "tongue" });
  else p.stamp(C - 3, y + 5, ["k....k", ".kkkk."], { k: "ink" });
}
function sideFace(p: P, q: PersonPose, y: number, brow: string) {
  const x = C + 4;
  if (q.eyes === "open") p.box(x, y, 2, 3, "ink");
  else if (q.eyes === "blink") p.hline(x, y + 2, 2, "ink");
  else {
    p.hline(x, y, 2, "ink");
    p.dots([[x - 1, y + 1], [x + 2, y + 1]], "ink");
  }
  if (brow === "hair") {
    p.hline(x - 1, y - 4, 5, brow);
    p.hline(x, y - 3, 4, brow);
  } else p.hline(x, y - 3, 3, brow);
  p.box(C + 1, y + 4, 3, 2, "blush");
  if (q.mouth === "blow") p.box(C + 6, y + 5, 2, 2, "ink");
  else if (q.mouth === "open" || q.eyes === "happy") p.stamp(C + 4, y + 5, ["kkkk", "kwwk", ".kk."], { k: "ink", w: "white" });
  else p.stamp(C + 4, y + 5, ["k..k", ".kk."], { k: "ink" });
}

/** Swept up and over in loose strands, faded at the sides. Behind the head first, so the hairline has no dark edge. */
function headJan(p: P, b: Body, q: PersonPose) {
  const y = b.head;
  const eye = y - 1;
  const skin2 = { shade: b.skin + "-2" };
  if (q.view === "side") {
    const top = p.or(p.ell(C - 0.4, y - 5.6, 9.2, 5, 2.2, -8), p.poly([[C - 2, y - 9], [C + 3, y - 13.4], [C + 5, y - 11], [C + 9.4, y - 12.4], [C + 10.6, y - 8], [C + 9, y - 4], [C, y - 4]]), p.ell(C - 5.4, y - 2, 4.2, 6));
    p.part(top, "hair", { shade: false });
    const h = p.part(p.minus(p.or(p.ell(C + 0.6, y + 0.4, 9, 8.7, 2.3), p.ell(C + 9.4, y + 2.4, 1.6, 1.4)), p.and(top, p.rect(C - 14, y - 16, 30, 10))), b.skin, { depth: 1 });
    p.patch(top, "hair");
    // The fade, down to the neck.
    p.patch(p.and(h, p.poly([[C - 12, y - 6], [C + 1, y - 6], [C, y - 1], [C - 3, y + 2], [C - 4, y + 6], [C - 12, y + 6]])), "hair");
    p.dots([[C - 7, y + 5], [C - 6, y + 6], [C - 5, y + 5], [C - 4, y + 4]], "tan-2");
    p.dots([[C - 5, y - 8], [C - 4, y - 9], [C - 3, y - 9], [C + 1, y - 10], [C + 2, y - 11], [C + 3, y - 12], [C + 6, y - 10], [C + 7, y - 11], [C + 8, y - 11], [C + 1, y - 7], [C + 2, y - 8]], "hair-1");
    p.part(p.ell(C - 1.6, y + 1.8, 1.7, 2.3), b.skin, skin2);
    return sideFace(p, q, eye, "hair");
  }
  const back = q.view === "back";
  // Up from the forehead and over to one side, with a strand that does what it wants.
  const top = p.or(
    p.ell(C, y - 4, 10.2, 5.6, 2.3),
    p.poly([[C - 9, y - 6], [C - 7.4, y - 11], [C - 3, y - 10.4], [C - 1, y - 13.2], [C + 2.4, y - 11.6], [C + 6, y - 12.6], [C + 9.4, y - 9], [C + 10, y - 5]]),
  );
  p.part(top, "hair", { shade: false });
  if (!back) p.dots([[C - 1, y - 14], [C - 2, y - 15], [C - 2, y - 16], [C - 1, y - 17]], "hair");
  both((s) => p.part(p.ell(C + s * 9.7, y + 1.6, 1.8, 2.5), b.skin, skin2));
  const h = p.part(p.minus(p.ell(C, y + 0.6, 9.4, 8.8, 2.35), p.and(top, p.rect(C - 14, y - 16, 28, 10))), b.skin, { depth: 1 });
  if (back) {
    p.patch(p.and(h, p.rect(C - 10, y - 10, 20, 14)), "hair");
    p.patch(p.and(h, p.rect(C - 7, y + 4, 14, 2)), "hair");
    p.dots([[C - 8, y + 4], [C - 6, y + 6], [C - 3, y + 6], [C, y + 6], [C + 3, y + 6], [C + 6, y + 6], [C + 7, y + 4]], "tan-2");
    p.patch(top, "hair");
    p.dots([[C - 6, y - 8], [C - 5, y - 9], [C - 4, y - 9], [C, y - 11], [C + 1, y - 10], [C + 2, y - 9], [C + 6, y - 10], [C + 7, y - 9], [C - 3, y - 4], [C - 2, y - 3], [C + 3, y - 4]], "hair-1");
    return;
  }
  // The hairline: a high, rounded forehead.
  p.patch(p.minus(p.or(top, p.and(h, p.rect(C - 10, y - 8, 20, 3))), p.or(p.ell(C + 0.4, y + 0.6, 8, 9.2, 2.8), p.rect(C - 10, y - 1, 20, 12))), "hair");
  both((s) => p.patch(p.and(h, p.rect(s < 0 ? C - 10 : C + 8, y - 6, 2, 5)), "hair"));
  p.dots([[C - 7, y - 8], [C - 6, y - 9], [C - 5, y - 10], [C - 2, y - 9], [C - 1, y - 10], [C, y - 11], [C + 1, y - 12], [C + 3, y - 8], [C + 4, y - 9], [C + 5, y - 10], [C + 6, y - 11], [C + 8, y - 7]], "hair-1");
  face(p, b, q, eye, "hair");
}

/** Long and wavy, with burgundy running through it. */
function mane(p: P, y: number, q: PersonPose) {
  const wob = q.view === "side" ? (q.feet[1][0] > 3 || q.feet[1][0] < -3 ? 1.6 : 0) : 0;
  if (q.view === "side") {
    p.part(p.or(p.ell(C - 4.6, y - 1, 8, 9), p.ell(C - 7.4 - wob, y + 8, 4.6, 7.6, 2, 10), p.ell(C - 8.6 - wob * 1.6, y + 14.4, 3.4, 4.4, 2, 22)), "hair", { depth: 2 });
    p.dots([[C - 9 - wob, y + 5], [C - 10 - wob, y + 6], [C - 10 - wob, y + 7], [C - 9 - wob, y + 9], [C - 8 - wob, y + 10], [C - 8 - wob, y + 11], [C - 10 - wob, y + 14], [C - 9 - wob, y + 15], [C - 6 - wob, y + 7], [C - 5 - wob, y + 8], [C - 5 - wob, y + 9], [C - 6 - wob, y + 11]].map(([x, z]) => [Math.round(x), Math.round(z)]), "berry");
    return;
  }
  const m = p.part(p.or(p.ell(C, y, 11.4, 10, 2.2), ...([-1, 1] as const).flatMap((s) => [p.ell(C + s * 9, y + 7, 4, 7, 2, s * -10), p.ell(C + s * 9.6, y + 13.4, 3.6, 4.4, 2, s * 14)])), "hair", { depth: 2 });
  streaks(p, m, y);
}
/** Strands, not stripes: broken lines that follow the waves. */
function streaks(p: P, m: Mask, y: number) {
  const on = (x: number, z: number) => m[Math.round(z + p.oy) * p.w + x + p.ox];
  both((s) =>
    ([[8, 5, "berry"], [9, 6, "berry"], [9, 7, "berry-1"], [10, 8, "berry"], [10, 9, "berry"], [9, 11, "berry"], [9, 12, "berry-1"], [10, 13, "berry"], [11, 14, "berry"], [11, 10, "berry"], [12, 12, "berry"], [8, 14, "berry"], [8, 15, "berry"], [10, 2, "berry"], [10, 3, "berry-1"]] as Array<[number, number, string]>).forEach(([dx, dy, key]) => {
      const x = s < 0 ? C - dx - 1 : C + dx;
      if (on(x, y + dy)) p.dot(x, Math.round(y + dy), key);
    }),
  );
}
function headKayla(p: P, b: Body, q: PersonPose) {
  const y = b.head;
  const eye = Math.round(y - 1);
  if (q.view === "back") {
    // The mane covers it all: the drawing order puts it on last.
    mane(p, b.head, q);
    p.part(p.or(p.ell(C, y + 0.6, 10.6, 9.4, 2.3), p.ell(C, y + 10, 9.4, 8.4, 2.6)), "hair", { depth: 2, outline: false });
    p.dots([[C - 5, y - 6], [C - 4, y - 7], [C - 3, y - 7], [C + 3, y - 7], [C + 4, y - 6]].map(([x, z]) => [x, Math.round(z)]), "hair-1");
    ([[-7, 4], [-7, 5], [-6, 6], [-6, 7], [-7, 9], [-7, 10], [-6, 12], [-2, 6], [-2, 7], [-3, 9], [-3, 10], [-2, 12], [-2, 13], [2, 5], [2, 6], [3, 8], [3, 9], [2, 11], [2, 12], [6, 4], [6, 5], [7, 7], [7, 8], [6, 10], [6, 11], [7, 13]] as const).forEach(([x, d], i) => p.dot(C + x, Math.round(y + d), i % 4 === 1 ? "berry-1" : "berry"));
    return bow(p, C + 1, Math.round(y - 5));
  }
  if (q.view === "side") {
    p.part(p.or(p.ell(C + 0.6, y + 0.6, 8.8, 8.5, 2.3), p.ell(C + 9.2, y + 2.4, 1.5, 1.3)), b.skin, { depth: 1 });
    p.part(p.or(p.ell(C - 1, y - 5.6, 9.4, 4.8, 2.2, -8), p.ell(C - 6, y + 0.6, 4.6, 7), p.ell(C - 5, y + 7.6, 3, 4.4)), "hair", { depth: 2 });
    p.patch(p.poly([[C + 2, y - 8], [C + 9, y - 6], [C + 9, y - 2], [C + 5, y - 5]]), "hair");
    p.dots([[C - 3, y - 9], [C - 2, y - 9], [C - 1, y - 9], [C + 3, y - 8]].map(([x, z]) => [x, Math.round(z)]), "hair-1");
    p.dots([[C - 6, y + 1], [C - 6, y + 2], [C - 7, y + 4], [C - 7, y + 5], [C - 6, y + 7], [C - 5, y + 8], [C - 4, y + 4], [C - 8, y - 1]].map(([x, z]) => [x, Math.round(z)]), "berry");
    sideFace(p, q, eye, "hair-1");
    return bow(p, C - 5, Math.round(y - 8), true);
  }
  p.part(p.ell(C, y + 0.8, 9, 8.6, 2.3), b.skin, { depth: 1 });
  // Parted a little to one side, falling along both cheeks.
  const fringe = p.minus(p.or(p.ell(C, y - 1.4, 10.8, 8.6, 2.2)), p.or(p.ell(C - 4.4, y + 2.6, 5.4, 8.2, 2, 24), p.ell(C + 3.2, y + 2.6, 6.8, 8.6, 2, -20), p.rect(C - 7, y + 3, 14, 12)));
  p.part(fringe, "hair", { outline: false, shade: false });
  p.dots([[C - 6, y - 7], [C - 5, y - 8], [C + 5, y - 8], [C + 6, y - 7]].map(([x, z]) => [x, Math.round(z)]), "hair-1");
  both((s) => p.dots([[s < 0 ? C - 10 : C + 9, y + 1], [s < 0 ? C - 10 : C + 9, y + 2], [s < 0 ? C - 9 : C + 8, y - 3]].map(([x, z]) => [x, Math.round(z)]), "berry"));
  face(p, b, q, eye, "hair-1");
  bow(p, C + 1, Math.round(y - 9));
}

/* ---------- in their hands ---------- */

function held(p: P, q: PersonPose, x: number, y: number) {
  if (q.hold === "sparkler") {
    p.patch(p.limb(x, y, x + 2, y - 7, 0.6), "metal-2");
    const at: Hand = [Math.round(x + 2), Math.round(y - 9)];
    const far = q.t % 2 ? 3 : 4;
    const cross = q.t % 4 < 2;
    ([[0, -1], [0, 1], [1, 0], [-1, 0]] as const).forEach(([a, b]) => {
      const [dx, dy] = cross ? [a, b] : [a + b, b - a];
      for (let i = 1; i <= far - (cross ? 0 : 1); i++) p.dot(at[0] + dx * i, at[1] + dy * i, i === far ? "orange" : "yellow");
    });
    p.box(at[0] - 1, at[1] - 1, 2, 2, "white");
  }
}
/** Held up with both hands, over the head. */
function sign(p: P, y: number) {
  p.part(p.rect(C - 15, y - 13, 30, 13), "white", { shade: "white-2" });
  p.stamp(C - 11, y - 10, ["ggg.ggg.g", "g...g.g.g", "g.g.g.g.g", "g.g.g.g..", "ggg.ggg.g"], { g: "teal-2" });
  p.stamp(C + 2, y - 10, [".rr.rr.", "rrrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."], { r: "red" });
}

/* ---------- putting one together ---------- */

export function drawPerson(look: PersonLook, pose: Partial<PersonPose> = {}): Painter {
  const p = new Painter(PERSON_W, PERSON_H);
  const q: PersonPose = { ...BASE, ...(pose.view === "side" ? SIDE : {}), ...pose };
  const b = BODY[look.who];
  const { outfit = "photo" } = look;
  const w = WEAR[look.who][outfit];
  const kay = look.who === "kayla";
  p.ox = PERSON_PAD;
  p.oy = PERSON_TOP + q.y;
  if (q.kneel) q.low += 7;
  const hip = b.hip + q.low;
  const sh = b.shoulder + q.low;
  /** Hands are given for Jan's shoulders. */
  const drop = q.low + b.shoulder - BODY.jan.shoulder;
  const inHead = (draw: () => void) => {
    p.oy += q.nod + q.low;
    p.ox += q.tilt;
    draw();
    p.oy -= q.nod + q.low;
    p.ox -= q.tilt;
  };
  const neck = () => p.part(p.rect(C - 2.6 + (q.view === "side" ? 0.4 : 0), sh - 7, 5.2, 6), b.skin, { shade: b.skin + "-2" });

  if (q.view === "side") {
    if (kay) inHead(() => mane(p, b.head, q));
    drawArm(p, b, w, C + 0.5, sh + 0.6, C + q.l[0], q.l[1] + drop, -1, true);
    if (q.kneel) {
      // One knee down, the other foot in front.
      const leg = w.bare ? b.skin : w.legs;
      p.part(p.or(p.limb(C, hip, C - 1, 39, 2.6), p.limb(C - 1, 39.4, C - 8, 39.4, 2)), leg);
      p.part(p.ell(C - 9, 39.4, 2.2, 2.4, 2.4), w.shoe, { shade: w.shoe === "white" ? "white-2" : undefined });
      p.part(p.or(p.limb(C, hip, C + 7, hip - 0.6, 2.6), p.limb(C + 7, hip - 0.6, C + 7, 38, 2.3)), leg);
      p.part(p.ell(C + 8.4, 40, 4, 2, 2.6), w.shoe, { shade: w.shoe === "white" ? "white-2" : undefined });
    } else {
      sideLeg(p, b, w, hip, q.feet[0], true);
      sideLeg(p, b, w, hip, q.feet[1], false);
    }
    neck();
    torso(p, look, b, w, q);
    if (look.medal) medal(p, sh + 5, C + 3);
    if (kay && outfit === "photo") bag(p, b, q);
    if (outfit === "winter") scarf(p, look.who, b, q);
    inHead(() => (kay ? headKayla(p, b, q) : headJan(p, b, q)));
    drawArm(p, b, w, C - 0.5, sh + 0.6, C + q.r[0], q.r[1] + drop, -1);
    held(p, q, C + q.r[0], q.r[1] + drop);
  } else {
    const back = q.view === "back";
    if (kay && !back) inHead(() => mane(p, b.head, q));
    frontLegs(p, b, w, q);
    neck();
    const arm = (s: -1 | 1) => {
      const h = s < 0 ? q.l : q.r;
      drawArm(p, b, w, C + s * (b.wide - 1.4), sh + 0.6, C + s * h[0], h[1] + drop, s);
    };
    torso(p, look, b, w, q);
    // Arms that hang, reach out or go straight up are behind the head; bent ones and hands in front of the chest go over it.
    const over = (s: -1 | 1) => {
      const [x, y] = s < 0 ? q.l : q.r;
      return y > OVERHEAD && (x < 8 || y <= BODY.jan.shoulder);
    };
    both((s) => !over(s) && arm(s));
    if (look.medal && !back) medal(p, sh + 5);
    if (kay && outfit === "photo") bag(p, b, q);
    if (outfit === "winter") scarf(p, look.who, b, q);
    inHead(() => (kay ? headKayla(p, b, q) : headJan(p, b, q)));
    if (q.hold === "sign") sign(p, Math.min(q.l[1], q.r[1]) + drop + 1);
    both((s) => {
      if (over(s)) return arm(s);
      const [x, y] = s < 0 ? q.l : q.r;
      if (y <= OVERHEAD) p.part(p.ell(C + s * x, y + drop, 2.1, 2.1), b.skin, { shade: b.skin + "-2" });
    });
    if (q.hold === "sparkler") held(p, q, C + q.r[0], q.r[1] + drop);
  }
  if (look.hat)
    inHead(() => partyHat(p, C + (q.view === "side" ? (kay ? 3 : 1) : kay ? -7 : 0), b.head - (kay ? (q.view === "side" ? 11 : 10) : 13)));
  return p;
}

/* ---------- movements ---------- */

export type PersonAnim = "stand" | "walk" | "run" | "wave" | "cheer" | "clap" | "stretch" | "kneel" | "wish" | "blow" | "sign" | "sparkler" | "joy" | "back" | "leave";
type Beat = Partial<Omit<PersonPose, "t">>;
const hold = (n: number, b: Beat = {}) => Array.from({ length: n }, () => b);
const GLAD: Beat = { eyes: "happy" };
const side = (b: Beat): Beat => ({ ...SIDE, ...b });
/** Eight steps of a stride: the near leg, and the far one half a stride later. */
const WALK: Array<[number, number]> = [[5, 0], [3, 0], [0, 0], [-3, 0], [-5, 1], [-3, 3], [0, 3], [4, 2]];
const RUN: Array<[number, number]> = [[7, 2], [4, 0], [0, 0], [-4, 1], [-8, 5], [-6, 8], [0, 7], [6, 5]];

export const PERSON_LOOPS: Record<PersonAnim, { ms: number; beats: Beat[] }> = {
  // Breathes, blinks, shifts a little: uneven, so it doesn't read as a loop.
  stand: { ms: 170, beats: [...hold(6), ...hold(4, { nod: 1 }), { nod: 1, eyes: "blink" }, ...hold(7), ...hold(4, { nod: 1 }), ...hold(3), { eyes: "blink" }, {}, { eyes: "blink" }, ...hold(5), ...hold(4, { nod: 1 })] },
  walk: { ms: 90, beats: WALK.map((near, i) => side({ feet: [WALK[(i + 4) % 8], near], y: i % 4 === 2 ? -1 : 0, r: [-near[0] * 1.1, 27 - Math.abs(near[0]) * 0.3], l: [near[0] * 1.1 + 1, 27 - Math.abs(near[0]) * 0.3] })) },
  run: { ms: 75, beats: RUN.map((near, i) => side({ feet: [RUN[(i + 4) % 8], near], y: [-2, 0, 0, -1][i % 4], eyes: "open", r: [-near[0] * 0.75 + 2.4, 21.6 - Math.abs(near[0]) * 0.25], l: [near[0] * 0.75 + 3.4, 21.6 - Math.abs(near[0]) * 0.25] })) },
  wave: { ms: 140, beats: [{}, { ...GLAD, r: [14, 14] }, ...[0, 1, 2].flatMap((): Beat[] => [{ ...GLAD, r: [16, 5] }, { ...GLAD, r: [14.6, 4] }, { ...GLAD, r: [13.4, 5], nod: 1 }, { ...GLAD, r: [14.6, 4] }]), { ...GLAD, r: [14, 14] }, {}] },
  cheer: { ms: 130, beats: [{ low: 1, ...GLAD }, { ...GLAD, l: [13, 4], r: [13, 4], y: -2 }, { ...GLAD, l: [14, 2], r: [14, 2], y: -4 }, { ...GLAD, l: [13, 4], r: [13, 4], y: -2 }, { ...GLAD, l: [14, 8], r: [14, 8], low: 1 }, { ...GLAD, l: [15, 5], r: [12, 3] }, { ...GLAD, l: [12, 3], r: [15, 5] }, { ...GLAD, l: [15, 5], r: [12, 3] }] },
  clap: { ms: 120, beats: [{ ...GLAD, l: [6, 21], r: [6, 21] }, { ...GLAD, l: [3.6, 20], r: [3.6, 20] }, { ...GLAD, l: [1.6, 20], r: [1.6, 20], nod: 1 }, { ...GLAD, l: [3.6, 20], r: [3.6, 20] }] },
  stretch: { ms: 220, beats: [...hold(2), { l: [12, 3], r: [12, 3] }, ...hold(3, { l: [3, -13], r: [3, -13], nod: -1 }), ...hold(4, { l: [10, 27], r: [-1, -11], tilt: -2 }), ...hold(2, { l: [3, -13], r: [3, -13], nod: -1 }), ...hold(4, { l: [-1, -11], r: [10, 27], tilt: 2 }), { l: [12, 3], r: [12, 3] }, ...hold(2), { eyes: "blink" }] },
  kneel: { ms: 200, beats: [...hold(3, side({ kneel: true, ...GLAD, r: [11, 24], l: [10, 25] })), ...[0, 1, 2].flatMap(() => [side({ kneel: true, ...GLAD, r: [12, 22], l: [10, 25] }), side({ kneel: true, ...GLAD, r: [13, 24], l: [10, 25], nod: 1 })]), side({ kneel: true, eyes: "blink", r: [11, 24], l: [10, 25] })] },
  // Hands together, eyes closed.
  wish: { ms: 240, beats: [...hold(6, side({ eyes: "blink", r: [5, 20], l: [7, 20] })), ...hold(5, side({ eyes: "blink", nod: 1, r: [5, 20], l: [7, 20] }))] },
  // A breath, a long puff, and glad that it worked.
  blow: { ms: 170, beats: [side({ eyes: "blink", nod: -1, tilt: -1 }), ...hold(5, side({ eyes: "blink", mouth: "blow", nod: 1, tilt: 3 })), ...hold(8, side({ ...GLAD, r: [5, 20], l: [7, 20] }))] },
  sign: { ms: 200, beats: [...hold(3, { hold: "sign", l: [13, -9], r: [13, -9] }), ...hold(2, { hold: "sign", l: [13, -11], r: [13, -11], ...GLAD }), { hold: "sign", l: [13, -9], r: [13, -9], ...GLAD }, ...hold(2, { hold: "sign", l: [13, -11], r: [13, -11], ...GLAD }), { hold: "sign", l: [13, -9], r: [13, -9], eyes: "blink" }] },
  sparkler: { ms: 110, beats: Array.from({ length: 16 }, (_, i): Beat => ({ hold: "sparkler", eyes: i % 16 === 11 ? "blink" : i < 8 ? "happy" : "open", r: [[14, 12], [15, 11], [15.6, 12], [15, 13]][(i >> 1) % 4] as Hand })) },
  joy: { ms: 110, beats: [{ low: 2, ...GLAD, l: [11, 25], r: [11, 25] }, { low: 1, ...GLAD, l: [14, 14], r: [14, 14] }, ...[-4, -7, -8, -7, -4].map((y): Beat => ({ y, ...GLAD, l: [13, 3], r: [13, 3] })), { low: 2, ...GLAD, l: [14, 10], r: [14, 10] }, { low: 1, ...GLAD, l: [12, 20], r: [12, 20] }, ...hold(3, GLAD)] },
  back: { ms: 240, beats: [...hold(6, { view: "back" }), ...hold(5, { view: "back", nod: 1 })] },
  // Walks away from you.
  leave: { ms: 130, beats: [{ view: "back", step: 1, y: -1 }, { view: "back" }, { view: "back", step: 2, y: -1 }, { view: "back" }] },
};
export const PERSON_ANIMS = Object.keys(PERSON_LOOPS) as PersonAnim[];

export function personFrames(look: PersonLook, anim: PersonAnim): { ms: number; frames: Painter[] } {
  const { ms, beats } = PERSON_LOOPS[anim];
  const drawn = new Map<string, Painter>();
  return {
    ms,
    frames: beats.map((b, t) => {
      const key = JSON.stringify(b) + (b.hold === "sparkler" ? t % 4 : "");
      let p = drawn.get(key);
      if (!p) drawn.set(key, (p = drawPerson(look, { ...b, t })));
      return p;
    }),
  };
}

/* ---------- the two of them ---------- */

export type PairAnim = "hands" | "lean" | "hug";
/** How far Kayla stands to the right of Jan. */
const APART: Record<PairAnim, number> = { hands: 27, lean: 23, hug: 17 };
export const PAIR_W = PERSON_W + 28;
export interface PairLook {
  jan: Omit<PersonLook, "who">;
  kayla: Omit<PersonLook, "who">;
}
interface PairBeat {
  jan: Beat;
  kayla: Beat;
  /** A small heart over them, this high. */
  heart?: number;
}
const HOLD: Hand = [13.4, 26];
const blit = (to: P, from: P, dx: number, flip = false) =>
  from.px.forEach((k, i) => {
    if (!k) return;
    const x = i % from.w;
    const at = (flip ? from.w - 1 - x : x) + dx;
    if (at >= 0 && at < to.w) to.px[Math.floor(i / from.w) * to.w + at] = k;
  });

/** Side by side, always Jan on the left like in the photo, so hands meet and a hug is one picture. */
export function drawPair(look: PairLook, anim: PairAnim, beat: PairBeat, t = 0): Painter {
  const p = new Painter(PAIR_W, PERSON_H);
  const gap = APART[anim];
  const left = Math.round((PAIR_W - PERSON_W - gap) / 2);
  const jan: PersonLook = { ...look.jan, who: "jan" };
  const kayla: PersonLook = { ...look.kayla, who: "kayla" };
  if (anim === "hug") {
    blit(p, drawPerson(jan, side({ ...beat.jan, t } as Beat)), left);
    // Mirrored, the middle moves one pixel.
    blit(p, drawPerson(kayla, side({ ...beat.kayla, t } as Beat)), left + gap, true);
    // Jan's arm goes around Kayla, so it's drawn last.
    p.ox = left + PERSON_PAD;
    p.oy = PERSON_TOP + (beat.jan.y ?? 0);
    const b = BODY.jan;
    drawArm(p, b, WEAR.jan[jan.outfit ?? "photo"], C - 0.5, b.shoulder + 0.6, C + 14, 22.6, -1);
  } else {
    blit(p, drawPerson(jan, { ...beat.jan, t }), left);
    blit(p, drawPerson(kayla, { ...beat.kayla, t }), left + gap);
  }
  if (beat.heart !== undefined) {
    p.ox = left + PERSON_PAD + C + Math.round(gap / 2);
    p.oy = PERSON_TOP;
    p.stamp(-4, beat.heart, [".ii.ii..", "irriiri.", "irrrrri.", ".irrri..", "..iri...", "...i...."], { i: "ink", r: "red" });
  }
  return p;
}
const two = (n: number, jan: Beat, kayla: Beat, heart?: number): PairBeat[] => Array.from({ length: n }, () => ({ jan, kayla, heart }));
const J: Beat = { r: HOLD };
const K: Beat = { l: [HOLD[0], HOLD[1] - 1.6] };
export const PAIR_LOOPS: Record<PairAnim, { ms: number; beats: PairBeat[] }> = {
  hands: { ms: 180, beats: [...two(6, J, K), ...two(3, { ...J, nod: 1 }, K), ...two(1, { ...J, nod: 1, eyes: "blink" }, { ...K, nod: 1 }), ...two(6, J, { ...K, nod: 1 }), ...two(1, J, { ...K, eyes: "blink" }), ...two(5, { ...J, ...GLAD }, { ...K, ...GLAD }), ...two(4, { ...J, nod: 1 }, K)] },
  lean: { ms: 200, beats: [...two(4, { ...J, tilt: 1 }, { ...K, tilt: -3, nod: 1 }), ...[0, -1, -2, -3, -4, -5, -6, -7].map((h): PairBeat => ({ jan: { ...J, tilt: 1, ...GLAD }, kayla: { ...K, tilt: -3, nod: 1, ...GLAD }, heart: h - 14 })), ...two(5, { ...J, tilt: 1, nod: 1 }, { ...K, tilt: -3, nod: 2 }), ...two(1, { ...J, tilt: 1, eyes: "blink" }, { ...K, tilt: -3, nod: 2, eyes: "blink" }), ...two(4, { ...J, tilt: 1 }, { ...K, tilt: -3, nod: 1 })] },
  hug: { ms: 220, beats: [...two(4, { ...GLAD, l: [13, 20], tilt: -1 }, { ...GLAD, nod: 2, r: [13, 22], l: [13, 20] }), ...two(3, { ...GLAD, l: [13, 20], tilt: -1, nod: 1 }, { ...GLAD, nod: 3, r: [13, 22], l: [13, 20] })] },
};
export const PAIR_ANIMS = Object.keys(PAIR_LOOPS) as PairAnim[];
export function pairFrames(look: PairLook, anim: PairAnim): { ms: number; frames: Painter[] } {
  const { ms, beats } = PAIR_LOOPS[anim];
  const drawn = new Map<string, Painter>();
  return {
    ms,
    frames: beats.map((b) => {
      const key = JSON.stringify(b);
      let p = drawn.get(key);
      if (!p) drawn.set(key, (p = drawPair(look, anim, b)));
      return p;
    }),
  };
}

/* ---------- when the egg hatches ---------- */

/** Side by side behind the egg, facing you: Jan on the left, so inwards is right for Jan and left for Kayla. */
const inward = (who: PersonId, n: number) => (who === "jan" ? n : -n);
const reach = (who: PersonId, inner: Hand, outer: Hand): Beat => (who === "jan" ? { l: outer, r: inner } : { l: inner, r: outer });
/** Hands together in front of the chest. */
const CLASP: Beat = { l: [1.8, 22], r: [1.8, 22] };
/** Before the tap: looking down at the egg, and at each other now and then. */
export const waitBeats = (who: PersonId): Beat[] => {
  const down: Beat = { ...CLASP, nod: 1 };
  const close: Beat = { ...CLASP, ...GLAD, tilt: inward(who, 2) };
  return who === "jan"
    ? [...hold(5, CLASP), ...hold(6, down), { ...down, eyes: "blink" }, ...hold(5, down), ...hold(6, close), ...hold(3, CLASP), { ...CLASP, eyes: "blink" }]
    : [...hold(3, CLASP), { ...CLASP, eyes: "blink" }, ...hold(8, down), ...hold(3, CLASP), ...hold(8, close), ...hold(4, down)];
};
/** What each of them does in one picture of the hatching (`HATCH` in hatch.ts, picture for picture). Kayla is a moment quicker. */
export function hatchBeat(who: PersonId, i: number): Beat {
  const n = who === "kayla" ? i : i - 1;
  if (n < HATCH.lid) {
    // Every knock makes them jump, a little higher each time.
    const nr = HATCH.cracks.filter((c) => c <= n).length;
    const t = nr ? n - HATCH.cracks[nr - 1] : 9;
    const oh: Beat = { l: [9.4, 9], r: [9.4, 9], mouth: "open" };
    return t === 0 ? { ...oh, y: -2 } : t === 1 ? { ...oh, y: -2 - nr } : t === 2 ? { ...oh, y: -1 } : t < 5 ? { ...oh, low: 1 } : { ...CLASP, nod: nr > 1 ? 2 : 1, low: nr > 1 ? 1 : 0 };
  }
  // Bending down to see who's in there.
  if (n < HATCH.shut) return { ...CLASP, low: 3, nod: n % 6 < 3 ? 1 : 2, tilt: inward(who, 1), mouth: n < HATCH.lid + 5 ? "open" : "smile", eyes: n === HATCH.lid + (who === "jan" ? 7 : 4) ? "blink" : "open" };
  if (n < HATCH.pop) return { ...CLASP, ...GLAD, tilt: inward(who, 2) };
  if (n < HATCH.pop + 8) {
    // Peekaboo!
    const t = n - HATCH.pop;
    return { ...GLAD, y: [0, -5, -8, -9, -8, -5, 0, 0][t], low: t === 0 || t > 5 ? 2 : 0, l: [13, 3], r: [13, 3] };
  }
  if (n < HATCH.out) return { ...GLAD, l: [n % 4 < 2 ? 4.4 : 1.6, 20], r: [n % 4 < 2 ? 4.4 : 1.6, 20], nod: n % 4 < 2 ? 1 : 0 };
  // Down to the little one, arms open.
  if (n < HATCH.out + 2) return { ...GLAD, low: 4, ...reach(who, [13, 22], [11, 24]) };
  return CROUCH(who)[n % 4 < 2 ? 0 : 1];
}
const CROUCH = (who: PersonId): Beat[] => [0, 1].map((k): Beat => ({ ...GLAD, low: 7, nod: k, ...reach(who, [13, 23 + k], [6, 26]) }));
const posed = (look: PersonLook, beats: Beat[]) => {
  const drawn = new Map<string, Painter>();
  return beats.map((b) => {
    const key = JSON.stringify(b);
    let p = drawn.get(key);
    if (!p) drawn.set(key, (p = drawPerson(look, b)));
    return p;
  });
};
/** At the hatching. `open`: one picture for each of the egg's, at the egg's pace. `out`: down with the little one. */
export function personHatch(look: PersonLook, step: "wait" | "open" | "out"): { ms: number; frames: Painter[] } {
  if (step === "wait") return { ms: 190, frames: posed(look, waitBeats(look.who)) };
  if (step === "out") return { ms: 260, frames: posed(look, CROUCH(look.who)) };
  return { ms: HATCH.ms, frames: posed(look, Array.from({ length: HATCH.end + 3 }, (_, i) => hatchBeat(look.who, i))) };
}
