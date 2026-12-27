import { Painter, type Mask } from "./painter";

/**
 * The eight pets, drawn with the painter on a 40×44 grid (feet on y = 41) plus some head room. Each species has three
 * bodies (baby, junior, adult); a champion is an adult with a laurel. All art is drawn here from scratch.
 *
 * House style: a big round head on a small sitting body, dark brown outline, a light rim along the top, shade down the
 * sides and underneath, block eyes with a light lid, block blush, and the neck left open so head and body are one shape.
 */
export type SpeciesId = "golden" | "pig" | "panda" | "highland" | "capybara" | "alpaca" | "redpanda" | "bunny";
export type BodyId = "baby" | "junior" | "adult";
/** `wink`: fast asleep, except for the one eye that has a quick look. */
export type Eyes = "open" | "blink" | "happy" | "sad" | "sleep" | "wow" | "wink";
/** What the eye on side `s` does. */
const eyeOf = (eyes: Eyes, s: -1 | 1): Exclude<Eyes, "wink"> => (eyes === "wink" ? (s < 0 ? "sleep" : "wow") : eyes);
export type Mouth = "smile" | "open" | "sad" | "none" | "chew";

/** Space around the 40×44 drawing grid: raised arms, tilted heads and wagging tails to the sides, tall hats and jumps above. */
export const SPRITE_PAD = 6;
export const SPRITE_TOP = 18;
export const SPRITE_W = 52;
export const SPRITE_H = 62;
/** A piece of a sprite, given in drawing-grid coordinates (feet on y = 41, middle on x = 20). */
export const artCrop = (x: number, y: number, w: number, h: number) => ({ x: x + SPRITE_PAD, y: y + SPRITE_TOP, w, h });
/** The whole pet with a hat on, minus the space for jumps and raised arms. */
export const PET_CROP = artCrop(0, -6, 40, 50);
export const EGG_CROP = artCrop(8, 16, 24, 28);

export interface Pose {
  eyes: Eyes;
  mouth: Mouth;
  /** Head offset in px (breathing, nodding). */
  head: number;
  /** Tail swing: 0 at rest, 1 up, 2 all the way. */
  wag: 0 | 1 | 2;
  /** Ear flick. */
  ear: 0 | 1;
  /** Whole-sprite offset (hop is negative). */
  y: number;
  /** Look sideways: shifts the face, in px. */
  turn: number;
  /** Lifted foot: 0 none, 1 left, 2 right. */
  step: 0 | 1 | 2;
  /** Breath: fills the chest, in half pixels. */
  puff: number;
  /** Squash (positive: wider and lower) and stretch (negative: taller and thinner). About −3 to 3. */
  squash: number;
  /** Settling down: 0 sits, 3 crouches, 5 is curled up on the floor. */
  low: number;
  /** Head tilt, −1 left to 1 right; hats and glasses tilt along. */
  tilt: -1 | 0 | 1;
  /** Head and body moved sideways, in px. */
  lean: number;
  hip: number;
  /** What each front paw does: 0 stands on it, 1 reaches out, 2 touches the cheek, 3 goes up in the air, 4 waves from up there. */
  left: Reach;
  right: Reach;
  /** Little extras some animals use: nose twitch, sideways chewing, a lifted fringe. */
  nose: 0 | 1;
  jaw: -1 | 0 | 1;
  fringe: 0 | 1;
  /** Turning around: 1 faces us, 0 is edge-on, −1 is mirrored. */
  flip: number;
  /** Tipped over onto its side: −1 left, 1 right. */
  roll: -1 | 0 | 1;
  /** Something small in the picture: which, and where. */
  prop?: Prop | Prop[];
  /** Eggs only: how far it has cracked (0–3), and light shining out. */
  crack: number;
  lit: 0 | 1;
}
export type Reach = 0 | 1 | 2 | 3 | 4;
export interface Prop {
  id: PropId;
  x: number;
  y: number;
  /** Follows the top of the head or the mouth (then `x`, `y` count from there). */
  on?: "head" | "mouth";
  flip?: boolean;
}
export type PropId = "ball" | "toyball" | "toyball2" | "yarn" | "yarn2" | "pit" | "pit2" | "bamboo" | "bamboo2" | "bamboo3" | "bird" | "bird2" | "puff" | "puff2" | "drops" | "drops2" | "glint" | "glint2" | "hic" | "rumble" | "fly" | "fly2" | "tap";

export interface Frame {
  cx: number;
  /** Head center, radii and squareness. */
  hy: number;
  hrx: number;
  hry: number;
  hn: number;
  /** Body center and radii. */
  by: number;
  brx: number;
  bry: number;
  /** Top row of the eyes, and how far each eye is from the middle. */
  eye: number;
  gap: number;
  /** Front legs: width, and the row where they start to show. */
  leg: number;
  legTop: number;
  /** Half the width of the open neck. */
  neck: number;
  big: boolean;
  /** 0 baby, 1 junior, 2 grown. */
  size: 0 | 1 | 2;
}

/** Where accessories attach. All absolute, before the pose's head offset. */
export interface Anchors {
  cx: number;
  headTop: number;
  headW: number;
  eye: number;
  gap: number;
  neck: number;
  neckW: number;
  back: number;
  bodyW: number;
  /** Where a nose ends and a mustache starts. */
  lip: number;
  /** The body itself, for tops: its middle, its radii and the row where the front legs come out from under a hem. */
  by: number;
  brx: number;
  bry: number;
  hem: number;
  /** Half the width that the two front legs take, line included. 0: none in front (a panda sits on its seat). */
  legs: number;
  big: boolean;
  paws: Paw[];
}
/** A foot to put a shoe on. */
export interface Paw {
  s: -1 | 1;
  /** Its middle, and its lowest row of fur. */
  x: number;
  y: number;
  /** How wide the leg is, or the sole. */
  w: number;
  /** Seen from below, the way a panda sits. */
  sole?: boolean;
  /** Up in the air: drawn over the head, with the raised paw. */
  up?: boolean;
}

const FRAMES: Record<BodyId, Frame> = {
  baby: { cx: 20, hy: 29.5, hrx: 10.5, hry: 8.2, hn: 2.5, by: 37.4, brx: 6.6, bry: 3.4, eye: 29, gap: 5, leg: 2, legTop: 39, neck: 3, big: false, size: 0 },
  junior: { cx: 20, hy: 25, hrx: 12, hry: 9.8, hn: 2.5, by: 36, brx: 7.4, bry: 4.8, eye: 25, gap: 6, leg: 2, legTop: 38, neck: 4, big: true, size: 1 },
  adult: { cx: 20, hy: 19.4, hrx: 13, hry: 11, hn: 2.5, by: 34, brx: 8.8, bry: 6.8, eye: 19, gap: 6, leg: 3, legTop: 36, neck: 5, big: true, size: 2 },
};

/** The body as this pose shapes it: breathing, squashed, stretched or settled low. The feet stay where they are. */
export function posed(f: Frame, q: Pick<Pose, "puff" | "squash" | "low">): Frame {
  if (!q.puff && !q.squash && !q.low) return f;
  // Babies are half the height, so everything moves half as far.
  const k = f.big ? 1 : 0.55;
  const low = q.low * k;
  const sq = q.squash * k;
  const drop = Math.round(low + sq * 0.9);
  const sink = Math.min(f.bry - 2.4, low * 0.42 + sq * 0.36);
  return {
    ...f,
    hy: f.hy + drop,
    eye: f.eye + drop,
    hrx: f.hrx + sq * 0.4,
    hry: f.hry - sq * 0.32,
    by: f.by + sink,
    bry: f.bry - sink,
    brx: f.brx + low * 0.36 + sq * 0.4 + q.puff * 0.5,
    legTop: Math.min(39, f.legTop + Math.max(0, Math.round(low * 0.6 + sq * 0.4))),
  };
}

/* ---------- shared face ---------- */

/** A stamp centered on `cx` (even widths only, so it stays symmetrical). */
const mid = (p: Painter, cx: number, y: number, rows: string[], map: Record<string, string>) => p.stamp(cx - rows[0].length / 2, y, rows, map);

/** Block eyes: 2×3 with a light lid above and a little shade below. `coat` is the fur they sit on. */
function eyes(p: Painter, f: Frame, pose: Pose, coat: string, o: { ink?: string; dy?: number } = {}) {
  const ink = o.ink ?? p.outline;
  const y = f.eye + (o.dy ?? 0);
  ([-1, 1] as const).forEach((s) => {
    const x = f.cx + (s < 0 ? -f.gap - 1 : f.gap - 1) + pose.turn;
    /** Column counted from the inner edge of the eye outward. */
    const col = (n: number) => (s < 0 ? x + 1 - n : x + n);
    switch (eyeOf(pose.eyes, s)) {
      case "open":
        p.hline(x, y - 1, 2, coat + "-1");
        p.box(x, y, 2, 3, ink);
        p.hline(x, y + 3, 2, coat + "-2");
        break;
      case "wow":
        p.box(x, y - 1, 2, 4, ink);
        p.dot(x, y - 1, "white");
        p.hline(x, y + 3, 2, coat + "-2");
        break;
      case "blink":
        p.hline(x, y + 2, 2, ink);
        p.hline(x, y + 1, 2, coat + "-1");
        break;
      case "happy":
        p.hline(x, y, 2, ink);
        p.dots([[x - 1, y + 1], [x + 2, y + 1]], ink);
        break;
      case "sleep":
        p.dots([[x - 1, y + 1], [x + 2, y + 1]], ink);
        p.hline(x, y + 2, 2, ink);
        break;
      case "sad":
        p.box(x, y + 1, 2, 2, ink);
        // Worried brows: high in the middle.
        p.dots([[col(-1), y - 2], [col(0), y - 1], [col(1), y - 1]], ink);
        p.hline(x, y + 3, 2, coat + "-2");
        break;
    }
  });
}

function blush(p: Painter, f: Frame, pose: Pose, head: Mask, key = "blush", o: { dy?: number; out?: number } = {}) {
  const w = f.big ? 3 : 2;
  const y = f.eye + (o.dy ?? 3);
  const out = f.gap + (o.out ?? 1);
  p.patch(p.or(p.rect(f.cx - out - w + pose.turn, y, w, 2), p.rect(f.cx + out + pose.turn, y, w, 2)), key, head);
}

/** The mouth under a nose, top row at `y`. `grin`: smiles with its mouth open, like a happy dog. */
function mouth(p: Painter, cx: number, y: number, pose: Pose, o: { grin?: boolean; ink?: string } = {}) {
  const map = { k: o.ink ?? p.outline, r: "tongue" };
  const m = pose.mouth === "smile" && o.grin ? "grin" : pose.mouth;
  if (m === "smile") mid(p, cx, y, ["k..kk..k", ".kk..kk."], map);
  else if (m === "grin") mid(p, cx, y, ["k..kk..k", ".kkrrkk.", "..krrk..", "...kk..."], map);
  else if (m === "open") mid(p, cx, y, ["k..kk..k", ".kkkkkk.", ".krrrrk.", "..krrk..", "...kk..."], map);
  else if (m === "chew") mid(p, cx, y, ["..kk..", ".kkkk."], map);
  else if (m === "sad") mid(p, cx, y, ["..kk..", ".k..k."], map);
}

/** Let head and body flow into each other: clears the chin line in the middle. */
function openNeck(p: Painter, f: Frame, head: Mask, key: string, half = f.neck) {
  const oy = Math.round(p.oy);
  const ox = Math.round(p.ox);
  for (let x = f.cx - half; x < f.cx + half; x++) {
    let y = Math.round(f.hy);
    while (y < 43 && head[(y + oy) * p.w + x + ox]) y++;
    const edge = x === f.cx - half || x === f.cx + half - 1;
    p.dot(x, y - 1, key);
    p.dot(x, y, edge ? key + "-2" : key);
  }
}

/* ---------- shared body ---------- */

/** Narrow shoulders, wide seat. */
const pear = (p: Painter, f: Frame) => p.or(p.ell(f.cx, f.by - f.bry * 0.3, f.brx * 0.8, f.bry * 0.8, 2.2), p.ell(f.cx, f.by + f.bry * 0.38, f.brx, f.bry * 0.64, 2.7));

/** Where a raised paw ends up. In the air is up beside the cheeks: the head is too big to reach over, and the face stays clear. */
function armEnd(f: Frame, s: -1 | 1, reach: Reach): [number, number] {
  const k = f.big ? 1 : 0.75;
  if (reach === 1) return [f.cx + s * (f.brx + 4 * k), f.by + f.bry * 0.2];
  if (reach === 2) return [f.cx + s * (f.hrx - 0.6), f.eye + 6.5];
  if (reach === 4) return [f.cx + s * (f.brx + 8.6 * k), f.by - f.bry * 0.35 - 3.2 * k];
  return [f.cx + s * (f.brx + 5.6 * k), f.by - f.bry * 0.35 - 6.4 * k];
}
/** A raised front leg, drawn over the head. `reach` as in `Pose.left`. */
export function arm(p: Painter, f: Frame, s: -1 | 1, reach: Reach, limb: SpeciesDef["limb"]) {
  if (!reach) return;
  const k = f.big ? 1 : 0.75;
  const from: [number, number] = [f.cx + s * f.brx * 0.82, f.by - f.bry * 0.1];
  const to = armEnd(f, s, reach);
  const r = 1.7 * k + 0.2;
  p.fur(p.limb(...from, ...to, r), limb.coat, { out: s });
  p.patch(p.ell(to[0], to[1], r - 0.3, r - 0.3), limb.paw);
}

/** Two straight front legs with a line on each side. `paw` colors the toes. */
function legs(p: Painter, f: Frame, pose: Pose, key: string, o: { paw?: string; gap?: number } = {}) {
  const g = o.gap ?? 1;
  const w = f.leg;
  p.box(f.cx - g, f.legTop, g * 2, 41 - f.legTop, key + "-2");
  ([-1, 1] as const).forEach((s) => {
    const x = s < 0 ? f.cx - g - 1 - w : f.cx + g + 1;
    if (pose[s < 0 ? "left" : "right"]) {
      // This paw is busy elsewhere (see `arm`): only the seat shows.
      p.box(x, f.legTop, w, 40 - f.legTop, key);
      p.hline(x, 40, w, key + "-2");
      return;
    }
    const up = pose.step === (s < 0 ? 1 : 2) ? 2 : 0;
    const foot = 40 - up;
    if (up) p.erase(p.rect(x, foot + 1, w, 6));
    p.box(x, f.legTop, w, foot - f.legTop + 1, key);
    p.vline(x - 1, f.legTop, 41 - f.legTop, p.outline);
    p.vline(x + w, f.legTop, 41 - f.legTop, p.outline);
    p.hline(x, foot, w, o.paw ?? key + "-2");
    p.hline(x, foot + 1, w, p.outline);
  });
}

export interface SpeciesDef {
  /** Drawn in order: tail → body → (neck accessory) → head → (face, head accessories). */
  tail: (p: Painter, f: Frame, pose: Pose) => void;
  /** Returns the body's shape, so tops can follow it. */
  body: (p: Painter, f: Frame, pose: Pose) => Mask;
  /** `bare`: nothing around the neck, so it can stay open. */
  head: (p: Painter, f: Frame, pose: Pose, bare: boolean) => void;
  frames?: Partial<Record<BodyId, Partial<Frame>>>;
  /** Tweaks to where hats sit. */
  hat?: Partial<Record<BodyId, number>>;
  /** Rows from the eyes to under the nose. */
  lip?: number;
  /** Extra width of the arms and legs around the body, so what's worn on the back shows past them. */
  girth?: number;
  outline?: string;
  /** Colors of a raised front leg. */
  limb: { coat: string; paw: string };
}

/* ---------- golden retriever ---------- */

const golden: SpeciesDef = {
  limb: { coat: "gold", paw: "gold-2" },
  tail(p, f, pose) {
    const x = f.cx + f.brx;
    const s = f.big ? 1 : 0.75;
    const lift = pose.wag * 1.5;
    p.fur(p.or(p.ell(x + 1.6, 37.4, 3 * s, 1.7 * s, 2, -20), p.ell(x + 3.6 * s, 35 - lift, 1.7 * s, 3.4 * s, 2, 14 + lift * 8)), "gold", { out: 1 });
  },
  body(p, f, pose) {
    const b = p.fur(pear(p, f), "gold");
    legs(p, f, pose, "gold");
    return b;
  },
  head(p, f, pose, bare) {
    const top = f.hy - f.hry;
    const lift = pose.ear ? 0.8 : 0;
    ([-1, 1] as const).forEach((s) => {
      const at = (x: number, y: number): [number, number] => [f.cx + s * f.hrx * x, top + f.hry * 2 * y];
      const flap = p.poly([at(0.6, 0.06), at(0.94, 0.06), at(1.16, 0.2 - lift / 20), at(1.4, 0.42 - lift / 12), at(1.45, 0.58 - lift / 12), at(1.34, 0.71 - lift / 14), at(1.04, 0.72), at(0.8, 0.7)]);
      p.fur(flap, "ear", { out: s });
    });
    const h = p.fur(p.ell(f.cx, f.hy, f.hrx, f.hry, f.hn), "gold");
    const cx = f.cx + pose.turn;
    p.patch(p.ell(cx, f.eye + 4, 4.6, 3.4, 2.3), "gold-1", h);
    if (f.big && pose.eyes !== "sad")
      ([-1, 1] as const).forEach((s) => {
        p.hline(cx + s * f.gap - 1, f.eye - 5, 2, "gold-1");
        p.hline(cx + s * f.gap - 1, f.eye - 4, 2, p.outline);
      });
    eyes(p, f, pose, "gold");
    blush(p, f, pose, h);
    mid(p, cx, f.eye + 1, ["kkkk", "kkkk"], { k: p.outline });
    mouth(p, cx, f.eye + 3, pose, { grin: true });
    if (bare) openNeck(p, f, h, "gold");
  },
};

/* ---------- pig ---------- */

const pig: SpeciesDef = {
  limb: { coat: "pig", paw: "snout-2" },
  lip: 6,
  frames: {
    baby: { hrx: 10.8, hn: 2.8, gap: 6 },
    junior: { hrx: 12.4, hry: 9.4, hn: 2.8, gap: 7 },
    adult: { hrx: 13.6, hry: 10.4, hn: 2.8, gap: 7, brx: 9 },
  },
  tail(p, f, pose) {
    // A curl.
    const x = f.cx + f.brx + 1;
    const y = 35 - pose.wag;
    p.stamp(x - 1, y, ["..kkk.", ".kpppk", ".kpkpk", "kkkppk", "ppppk.", "kkkk.."], { k: p.outline, p: "pig" });
  },
  body(p, f, pose) {
    const b = p.fur(pear(p, f), "pig");
    legs(p, f, pose, "pig", { paw: "snout-2" });
    return b;
  },
  head(p, f, pose, bare) {
    const h = p.fur(p.ell(f.cx, f.hy, f.hrx, f.hry, f.hn), "pig");
    const top = f.hy - f.hry;
    const k = f.big ? 1 : 0.8;
    // Ears that fold over at the corners.
    ([-1, 1] as const).forEach((s) => {
      const flop = pose.ear && s > 0 ? 1 : 0;
      const at = (x: number, y: number): [number, number] => [f.cx + s * (f.hrx + x * k), top + y * k + flop];
      p.fur(p.poly([at(-7.5, 1.6), at(-1, -2.4), at(2.4, -1.4), at(2.6, 6), at(0.4, 7.6), at(-3, 4.6)]), "pig", { out: s });
      p.patch(p.poly([at(-3.4, 2), at(0.6, 0.6), at(0.8, 5.4)]), "snout");
    });
    const cx = f.cx + pose.turn;
    eyes(p, f, pose, "pig");
    blush(p, f, pose, h, "snout-1", { dy: 4 });
    const y = f.eye + 2 - pose.nose;
    const w = f.big ? 4 : 3.4;
    const sn = p.part(p.ell(cx, y + 2, w, 2.5, 2.8), "snout", { shade: false });
    p.patch(p.and(sn, p.rect(0, y + 3, 40, 4)), "snout-2");
    p.hline(cx - 2, y - 2, 4, "pig-1");
    p.box(cx - 2, y + 1, 1, 2, p.outline);
    p.box(cx + 1, y + 1, 1, 2, p.outline);
    if (pose.mouth === "open") mid(p, cx, y + 6, ["kkkk", "krrk", ".kk."], { k: p.outline, r: "tongue" });
    else if (pose.mouth === "sad") mid(p, cx, y + 6, [".kk.", "k..k"], { k: p.outline });
    else if (pose.mouth === "chew") mid(p, cx, y + 6, ["kk"], { k: p.outline });
    else p.hline(cx - 3, y + 6, 6, "pig-2");
    if (bare) openNeck(p, f, h, "pig");
  },
};

/* ---------- panda ---------- */

const panda: SpeciesDef = {
  limb: { coat: "coal", paw: "coal" },
  outline: "line",
  girth: 8,
  lip: 4,
  frames: { baby: { gap: 5 }, junior: { gap: 5, hrx: 12.2 }, adult: { gap: 6, hrx: 13.2, brx: 8.6 } },
  tail() {},
  body(p, f, pose) {
    const b = p.fur(pear(p, f), "coal");
    const t = p.fur(p.ell(f.cx, f.by + 0.6, f.brx * 0.6, f.bry * 0.98, 2.4), "snow", { light: false });
    p.patch(p.and(t, p.rect(0, 40, 40, 9)), "snow-2");
    // Feet out to the sides, soles showing.
    const r = f.big ? 3.4 : 2.6;
    ([-1, 1] as const).forEach((s) => {
      const x = f.cx + s * (f.brx + (f.big ? 1.4 : 0.6));
      const y = 41 - r - (pose.step === (s < 0 ? 1 : 2) ? 2 : 0);
      p.fur(p.ell(x, y, r, r + 0.4, 2.8), "coal");
      const l = Math.round(x) - 1;
      p.box(l, y, 2, 2, "pad");
      p.dots([[l - 1, y - 2], [l + 2, y - 2]], "pad");
      if (f.big) p.hline(l, y + 1, 2, "pad-2");
    });
    return b;
  },
  head(p, f, pose) {
    const top = f.hy - f.hry;
    const r = f.big ? 4 : 3.4;
    ([-1, 1] as const).forEach((s) => {
      const x = f.cx + s * (f.hrx * 0.82);
      const y = top + 1.6 - (pose.ear && s < 0 ? 0.8 : 0);
      p.fur(p.ell(x, y, r, r), "coal");
      p.patch(p.ell(x + s * 0.2, y + 0.6, r * 0.45, r * 0.5), "pad-2");
    });
    const h = p.fur(p.ell(f.cx, f.hy, f.hrx, f.hry, f.hn), "snow", { from: 0.45, lit: 0.5 });
    const cx = f.cx + pose.turn;
    const ink = p.outline;
    // Patches lean outward, like sleepy raindrops.
    ([-1, 1] as const).forEach((s) => {
      const m = p.and(p.ell(cx + s * (f.gap + 0.5), f.eye + 1.4, f.big ? 3.2 : 2.7, f.big ? 4.6 : 3.8, 2.1, s * -24), h);
      p.patch(m, "coal");
      p.patch(p.minus(m, p.ell(cx + s * (f.gap + 0.5), f.eye + 2.4, 9, f.big ? 4.6 : 3.8)), "coal-1");
    });
    ([-1, 1] as const).forEach((s) => {
      const x = cx + s * f.gap - 1;
      const y = f.eye;
      const inner = s < 0 ? x + 1 : x;
      const eye = eyeOf(pose.eyes, s);
      if (eye === "open" || eye === "wow" || eye === "sad") {
        const tall = eye === "sad" ? 2 : 3;
        p.box(x - (s < 0 ? 1 : 0), y + 3 - tall, 3, tall, "snow-1");
        p.box(x, y + 3 - Math.min(2, tall), 2, Math.min(2, tall), ink);
        if (eye === "open") p.dot(inner, y, ink);
        if (eye === "sad") p.hline(x - (s < 0 ? 1 : 0), y, 3, "coal-2");
      } else if (eye === "happy") {
        p.hline(x, y, 2, "snow-1");
        p.dots([[x - 1, y + 1], [x + 2, y + 1]], "snow-1");
      } else {
        if (eye === "sleep") p.dots([[x - 1, y + 1], [x + 2, y + 1]], "snow-2");
        p.hline(x, y + 2, 2, "snow-2");
      }
    });
    p.hline(cx - 2, f.eye + 2, 4, "snow-1");
    mid(p, cx, f.eye + 3, ["kkkk", ".kk."], { k: ink });
    mouth(p, cx, f.eye + 5, pose, { grin: f.big });
  },
};

/* ---------- highland cow ---------- */

const highland: SpeciesDef = {
  limb: { coat: "ginger", paw: "bark" },
  lip: 7,
  frames: {
    baby: { hrx: 9.8, hry: 8, gap: 5, eye: 28 },
    junior: { hrx: 10.8, hry: 9.4, gap: 6, eye: 24 },
    adult: { hrx: 11.6, hry: 10.6, gap: 7, eye: 18, brx: 9.4 },
  },
  tail(p, f, pose) {
    const x = f.cx + f.brx;
    const lift = pose.wag;
    p.fur(p.ell(x + 1.8, 36 - lift, 2.4, 1.1, 2, -28), "ginger", { light: false });
    p.fur(p.ell(x + 4, 36.6 - lift, 1.6, 2.8, 2, -10), "ginger", { out: 1 });
  },
  body(p, f, pose) {
    const b = p.fur(pear(p, f), "ginger");
    // A shaggy coat.
    const y = Math.round(f.by);
    const tuft = (x: number, dy: number) => p.dots([[f.cx + x, y + dy], [f.cx + x, y + dy + 1], [f.cx + x + 1, y + dy + 2]], "ginger-2");
    if (f.big) [[-5, 1], [-3, -1], [2, -1], [4, 1]].forEach(([x, dy]) => tuft(x, dy));
    legs(p, f, pose, "ginger", { paw: "bark" });
    return b;
  },
  head(p, f, pose, bare) {
    const top = f.hy - f.hry;
    const k = f.big ? 1 : 0.62;
    const grown = f.size === 2 ? 1 : 0.75;
    ([-1, 1] as const).forEach((s) => {
      // Long horns: out, then up.
      const at = (x: number, y: number): [number, number] => [f.cx + s * (f.hrx - 3 + x * k * grown), top + 4 + y * k * grown];
      const horn = p.fur(p.poly([at(0, 0.8), at(5.4, 0.8), at(7.6, -0.8), at(8.6, -3.6), at(8.2, -7.4), at(9.6, -7), at(10.8, -3.6), at(10, 0.8), at(6.6, 3.6), at(0, 3.8)]), "horn", { out: s });
      p.patch(p.and(horn, p.rect(0, -9, 40, top + 4 - 5 * k * grown + 9)), "bark");
      // Shaggy ears below them.
      const droop = pose.ear && s < 0 ? 8 : 0;
      p.fur(p.ell(f.cx + s * (f.hrx + 1.8 * k), f.hy - f.hry * 0.12, 3.6 * k + 0.6, 1.9, 2, s * (18 + droop)), "ginger", { out: s });
    });
    const h = p.fur(p.ell(f.cx, f.hy, f.hrx, f.hry, f.hn), "ginger");
    const cx = f.cx + pose.turn;
    blush(p, f, pose, h, "blush", { dy: 4, out: 0 });
    const y = f.eye + 5;
    p.fur(p.ell(cx, y + 1.8, f.big ? 5 : 4.2, f.big ? 3 : 2.6, 2.6), "muz");
    p.dots([[cx - 3, y + 1], [cx + 2, y + 1]], p.outline);
    if (f.big) p.dots([[cx - 3, y + 2], [cx + 2, y + 2]], p.outline);
    if (pose.mouth === "open") mid(p, cx, y + 3, ["kkkk", "krrk", ".kk."], { k: p.outline, r: "tongue" });
    else if (pose.mouth === "sad") mid(p, cx, y + 3, [".kk.", "k..k"], { k: p.outline });
    else if (pose.mouth === "chew") p.hline(cx - 1, y + 3, 2, p.outline);
    // The famous fringe, down to the eyes.
    const lock = (x: number, w: number, len: number, key: string) => p.patch(p.and(p.poly([[cx + x - w, top - 1], [cx + x + w, top - 1], [cx + x + (x < 0 ? -0.6 : 0.6), top + len]]), h), key);
    const len = f.eye - top - pose.fringe * 3;
    lock(-7.5, 3, len + 0.5, "ginger-2");
    lock(7.5, 3, len + 0.5, "ginger-2");
    lock(-4, 3.4, len + 1.6, "ginger-1");
    lock(4, 3.4, len + 1.6, "ginger-1");
    lock(0, 3.6, len + 3.2, "ginger");
    lock(-1.6, 1.4, len + 1, "ginger-1");
    lock(1.8, 1.1, len, "ginger-2");
    // Eyes peek out from under it, so it can still show how it feels.
    eyes(p, f, pose, "ginger");
    if (bare) openNeck(p, f, h, "ginger");
  },
  hat: { baby: 1, junior: 1, adult: 1 },
};

/* ---------- capybara ---------- */

const capybara: SpeciesDef = {
  limb: { coat: "capy", paw: "bark" },
  lip: 7,
  frames: {
    baby: { hrx: 10.4, hry: 8, hn: 3.2, eye: 26, gap: 7 },
    junior: { hrx: 11.8, hry: 9.8, hn: 3.2, eye: 21, gap: 8, brx: 8.6 },
    adult: { hrx: 13, hry: 11, hn: 3.2, eye: 15, gap: 9, brx: 10.4, neck: 6 },
  },
  tail() {},
  body(p, f, pose) {
    const b = p.fur(pear(p, f), "capy");
    legs(p, f, pose, "capy", { paw: "bark" });
    return b;
  },
  head(p, f, pose, bare) {
    const er = f.big ? 2.2 : 1.8;
    const top = f.hy - f.hry;
    ([-1, 1] as const).forEach((s) => {
      // Tiny round ears.
      const x = f.cx + s * f.hrx * 0.78;
      const y = top + 0.6 - (pose.ear && s < 0 ? 1 : 0);
      p.fur(p.ell(x, y, er, er), "capy", { shade: false });
      p.patch(p.ell(x, y + 0.6, er * 0.5, er * 0.6), "bark");
    });
    const h = p.fur(p.ell(f.cx, f.hy, f.hrx, f.hry, f.hn), "capy");
    const cx = f.cx + pose.turn;
    eyes(p, f, pose, "capy");
    // A long, heavy snout: the most capybara thing about it. Nostrils up high, mouth down low.
    const mx = f.big ? f.hrx * 0.6 : 6;
    const y0 = f.eye + 1;
    const y1 = f.hy + f.hry - 1.4;
    const snout = p.ell(cx, (y0 + y1) / 2, mx, (y1 - y0) / 2, 3);
    p.patch(snout, "capy-1", h);
    p.patch(p.and(snout, p.rect(0, y0, 40, (y1 - y0) * 0.52)), "capy-2", h);
    p.hline(cx - Math.round(mx * 0.55), y0, Math.round(mx * 0.55) * 2, "capy-1");
    const ny = y0 + (f.big ? 2 : 1);
    ([-1, 1] as const).forEach((s) => p.box(cx + (s < 0 ? -4 : 2), ny, 2, f.big ? 2 : 1, p.outline));
    const my = Math.round(y0 + (y1 - y0) * 0.52);
    // The calmest smile there is.
    if (pose.mouth === "smile") mid(p, cx, my, ["..kk..", "..kk..", "kk..kk"].slice(f.big ? 0 : 1), { k: p.outline });
    else mouth(p, cx, my, pose);
    blush(p, f, pose, h, "blush", { dy: f.big ? 5 : 4, out: f.big ? 0 : -1 });
    if (bare) openNeck(p, f, h, "capy");
  },
  hat: { baby: -1, junior: -1, adult: -1 },
};

/* ---------- alpaca ---------- */

const alpaca: SpeciesDef = {
  limb: { coat: "face", paw: "face-2" },
  frames: {
    baby: { hrx: 9.2, hry: 7.8, hy: 28.6, eye: 28, gap: 5, brx: 7.4 },
    junior: { hrx: 10, hry: 8.6, hy: 22, eye: 22, gap: 5, brx: 8.4, bry: 5 },
    adult: { hrx: 11, hry: 9.4, hy: 16, eye: 16, gap: 5, brx: 9.8, bry: 6.4, by: 34.4 },
  },
  tail(p, f, pose) {
    p.fur(p.ell(f.cx + f.brx * 0.98, f.by - f.bry * 0.3 - pose.wag, 2.6, 2.6), "wool");
  },
  body(p, f, pose) {
    // A cloud of wool, plus a tall neck.
    const y = f.by;
    const puff = p.or(
      p.ell(f.cx, y, f.brx * 0.92, f.bry, 2.2),
      p.ell(f.cx - f.brx * 0.68, y - 0.4, f.brx * 0.42, f.bry * 0.62),
      p.ell(f.cx + f.brx * 0.68, y - 0.4, f.brx * 0.42, f.bry * 0.62),
      p.ell(f.cx - f.brx * 0.56, y + f.bry * 0.55, f.brx * 0.42, f.bry * 0.42),
      p.ell(f.cx + f.brx * 0.56, y + f.bry * 0.55, f.brx * 0.42, f.bry * 0.42),
      p.rect(f.cx - f.hrx * 0.6, f.hy, f.hrx * 1.2, y - f.hy),
    );
    const b = p.fur(puff, "wool", { light: false });
    if (f.big) {
      const curl = (x: number, dy: number) => p.dots([[f.cx + x, y + dy], [f.cx + x + 1, y + dy + 1], [f.cx + x + 2, y + dy]], "wool-2");
      curl(-7, -1);
      curl(4, -1);
      curl(-2, -4);
      curl(0, 0);
    }
    legs(p, f, pose, "face", { gap: 2 });
    return b;
  },
  head(p, f, pose, bare) {
    const top = f.hy - f.hry;
    ([-1, 1] as const).forEach((s) => {
      // Banana ears.
      const y = top + 2 - (pose.ear && s < 0 ? 1 : 0);
      p.fur(p.ell(f.cx + s * (f.hrx + 0.2), y, 2, f.big ? 4.2 : 3.6, 2, s * 26), "wool", { out: s });
      p.dots([[f.cx + s * (f.hrx + 0.2) - 0.5, y], [f.cx + s * (f.hrx + 0.2) - 0.5, y + 1]], "blush");
    });
    const h = p.fur(p.ell(f.cx, f.hy, f.hrx, f.hry, f.hn), "wool");
    const cx = f.cx + pose.turn;
    p.patch(p.ell(f.cx + pose.turn * 0.7, f.hy + 2, f.hrx * 0.8, f.hry * 0.74, 2.5), "face", h);
    // Topknot.
    const r = f.big ? 3.2 : 2.7;
    p.fur(p.or(p.ell(f.cx, top - 0.6, r + 0.4, r), p.ell(f.cx - r * 1.2, top + 1.8, r, r * 0.86), p.ell(f.cx + r * 1.2, top + 1.8, r, r * 0.86)), "wool");
    eyes(p, f, pose, "face");
    blush(p, f, pose, h, "blush", { out: 0 });
    p.patch(p.ell(cx + pose.jaw * 0.6, f.eye + 4.4, f.big ? 3.6 : 3, 2.6), "wool-1", h);
    mid(p, cx, f.eye + 2, ["kkkk", ".kk."], { k: p.outline });
    if (pose.jaw) p.hline(cx + pose.jaw * 2 - 2, f.eye + 5, 4, p.outline);
    else if (pose.mouth === "smile") mid(p, cx, f.eye + 4, ["..kk..", "kk..kk"], { k: p.outline });
    else mouth(p, cx, f.eye + 4, pose);
    if (bare) openNeck(p, f, h, "wool");
  },
  hat: { baby: -2, junior: -3, adult: -3 },
};

/* ---------- red panda ---------- */

const redpanda: SpeciesDef = {
  limb: { coat: "soot", paw: "soot" },
  frames: { junior: { gap: 6 }, adult: { gap: 6 } },
  tail(p, f, pose) {
    // Big ringed tail.
    const lift = pose.wag * 1.5;
    const x = f.cx + f.brx;
    const n = f.big ? 4 : 3;
    const s = f.big ? 1 : 0.72;
    const seg: Array<[number, number]> = Array.from({ length: n }, (_, i) => [x + (1.4 + i * 1.7) * s, 37.6 - i * 3.1 * s - (lift * i) / n]);
    const m = p.or(...seg.map(([sx, sy]) => p.ell(sx, sy, 3.7 * s, 2.8 * s)));
    p.fur(m, "rust", { out: 1 });
    seg.forEach(([sx, sy], i) => i % 2 === 1 && p.patch(p.ell(sx, sy, 4 * s, 1.3 * s, 2, 14), "gold", m));
  },
  body(p, f, pose) {
    const b = p.fur(pear(p, f), "rust");
    p.patch(p.ell(f.cx, f.by + 1, f.brx * 0.6, f.bry * 0.9), "soot", b);
    legs(p, f, pose, "soot");
    return b;
  },
  head(p, f, pose) {
    const top = f.hy - f.hry;
    ([-1, 1] as const).forEach((s) => {
      const k = f.big ? 1 : 0.82;
      const y = top + 2.4 * k - (pose.ear && s < 0 ? 0.8 : 0);
      const at = (x: number, dy: number): [number, number] => [f.cx + s * (f.hrx * 0.72 + x * k), y + dy * k];
      p.fur(p.poly([at(-3.6, 1.6), at(-1.4, -4.4), at(1.6, -5.4), at(5, -1.6), at(4.7, 4)]), "snow", { out: s });
      p.patch(p.poly([at(-1, 1), at(0.2, -2.4), at(1.8, -2.6), at(3.4, 0), at(3.4, 4)]), "soot");
    });
    const h = p.fur(p.ell(f.cx, f.hy, f.hrx, f.hry, f.hn), "rust");
    const cx = f.cx + pose.turn;
    // Pale brows, cheeks and muzzle.
    ([-1, 1] as const).forEach((s) => {
      p.patch(p.ell(cx + s * f.gap, f.eye - (f.big ? 3 : 2.4), f.big ? 2.4 : 1.8, 1.2), "snow", h);
      p.patch(p.ell(cx + s * (f.gap + 4), f.eye + 3.6, 3.4, f.big ? 3.4 : 2.6), "snow", h);
    });
    p.patch(p.ell(cx, f.eye + 5, f.big ? 4.4 : 3.8, f.big ? 3.6 : 3), "snow", h);
    eyes(p, f, pose, "rust");
    blush(p, f, pose, h, "blush", { dy: 4, out: 2 });
    mid(p, cx, f.eye + 2, ["kkkk", ".kk."], { k: p.outline });
    mouth(p, cx, f.eye + 4, pose, { grin: f.big });
  },
};

/* ---------- bunny ---------- */

const bunny: SpeciesDef = {
  limb: { coat: "bun", paw: "bun-2" },
  frames: {
    baby: { hrx: 10, hry: 7.8, hy: 30, eye: 30 },
    junior: { hrx: 11.2, hry: 9, hy: 26, eye: 26 },
    adult: { hrx: 12.2, hry: 10, hy: 21, eye: 21, gap: 6, by: 34.6, brx: 8.4, bry: 6.2 },
  },
  tail(p, f, pose) {
    p.fur(p.ell(f.cx + f.brx + 1, 37.4 - pose.wag, f.big ? 3 : 2.2, f.big ? 2.8 : 2.1), "snow", { shade: "bun-2" });
  },
  body(p, f, pose) {
    const b = p.fur(pear(p, f), "bun");
    legs(p, f, pose, "bun");
    return b;
  },
  head(p, f, pose, bare) {
    // Ears tell how it feels: up, halfway (drowsy), or hanging down (sad, or fast asleep). A blink changes nothing.
    const droop = pose.eyes === "sad" || pose.mouth === "sad" || (pose.eyes === "sleep" && pose.low > 3) ? 2 : pose.eyes === "sleep" || pose.eyes === "wink" || (pose.low === 3 && pose.eyes === "blink") ? 1 : 0;
    const len = [5, 6.8, 8.2][f.size];
    ([-1, 1] as const).forEach((s) => {
      const tilt = [s > 0 && pose.ear ? 30 : 9, s > 0 && pose.ear ? 66 : 80, 152][droop];
      const a = (s * tilt * Math.PI) / 180;
      const x = f.cx + s * f.hrx * [0.46, 0.68, 0.84][droop] + Math.sin(a) * len * 0.8;
      const y = f.hy - f.hry * [0.72, 0.6, 0.5][droop] - Math.cos(a) * len * 0.8;
      p.fur(p.ell(x, y, f.big ? 3 : 2.5, len, 2.3, s * tilt), "bun", { out: s });
      p.patch(p.ell(x, y + 0.6, f.big ? 1.2 : 0.9, len * 0.64, 2.2, s * tilt), "blush");
    });
    const h = p.fur(p.ell(f.cx, f.hy, f.hrx, f.hry, f.hn), "bun");
    const cx = f.cx + pose.turn;
    eyes(p, f, pose, "bun");
    blush(p, f, pose, h);
    p.patch(p.ell(cx, f.eye + 4.4, f.big ? 3.6 : 3, 2.4), "bun-1", h);
    mid(p, cx, f.eye + 2 - pose.nose, ["nnnn", ".nn."], { n: "nose" });
    if (pose.mouth === "smile") {
      mid(p, cx, f.eye + 4, ["..kk..", "kkkkkk"], { k: p.outline });
      p.hline(cx - 1, f.eye + 6, 2, "white");
    } else mouth(p, cx, f.eye + 4, pose);
    if (bare) openNeck(p, f, h, "bun");
  },
  hat: { baby: 0, junior: 1, adult: 1 },
};

export const SPECIES_ART: Record<SpeciesId, SpeciesDef> = { golden, pig, panda, highland, capybara, alpaca, redpanda, bunny };
export const SPECIES_IDS = Object.keys(SPECIES_ART) as SpeciesId[];

export function frameOf(species: SpeciesId, body: BodyId): Frame {
  return { ...FRAMES[body], ...SPECIES_ART[species].frames?.[body] };
}

/** Where the feet are, in this pose. */
function pawsOf(species: SpeciesId, f: Frame, q?: Pose): Paw[] {
  return ([-1, 1] as const).map((s): Paw => {
    const reach = q?.[s < 0 ? "left" : "right"] ?? 0;
    const step = q?.step === (s < 0 ? 1 : 2) ? 2 : 0;
    // The panda's soles stay where they are, whatever its paws do.
    if (species === "panda") {
      const r = f.big ? 3.4 : 2.6;
      return { s, x: f.cx + s * (f.brx + (f.big ? 1.4 : 0.6)), y: 41 - r - step, w: r * 2, sole: true };
    }
    if (reach) {
      const [x, y] = armEnd(f, s, reach);
      return { s, x, y, w: f.leg, up: true };
    }
    return { s, x: f.cx + s * (legGap(species) + 1 + f.leg / 2), y: 40 - step, w: f.leg };
  });
}
const legGap = (species: SpeciesId) => (species === "alpaca" ? 2 : 1);

/** Pass a `posed` frame (and the pose, for the feet) and outfits follow it. */
export function anchorsOf(species: SpeciesId, body: BodyId, f = frameOf(species, body), pose?: Pose): Anchors {
  return {
    lip: f.eye + (SPECIES_ART[species].lip ?? 3),
    by: f.by,
    brx: f.brx,
    bry: f.bry,
    hem: f.legTop,
    legs: species === "panda" ? 0 : legGap(species) + 1 + f.leg + 1,
    big: f.big,
    paws: pawsOf(species, f, pose),
    cx: f.cx,
    headTop: Math.round(f.hy - f.hry + (SPECIES_ART[species].hat?.[body] ?? 0)),
    headW: Math.round(f.hrx * 2),
    eye: f.eye + 1,
    gap: f.gap,
    // Babies sit so low that neckwear tucks up under the chin.
    neck: Math.round(f.hy + f.hry - (f.big ? 0.5 : 2)),
    neckW: Math.round(species === "alpaca" && f.big ? f.hrx * 1.4 : Math.min(f.hrx, f.brx) * 1.7),
    back: Math.round(f.by - f.bry * 0.35),
    bodyW: Math.round(f.brx * 2 + (SPECIES_ART[species].girth ?? 0)),
  };
}

