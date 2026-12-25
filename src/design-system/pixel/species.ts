import { Painter, type Mask } from "./painter";

/**
 * The seven pets, drawn with the painter on a 40×44 grid (feet on y = 41) plus some head room. Each species has three bodies
 * (baby, junior, adult); a champion is an adult with a laurel. All art is original.
 */
export type SpeciesId = "golden" | "capybara" | "alpaca" | "redpanda" | "otter" | "penguin" | "bunny";
export type BodyId = "baby" | "junior" | "adult";
export type Eyes = "open" | "blink" | "happy" | "sad" | "sleep" | "wow";
export type Mouth = "smile" | "open" | "sad" | "none" | "chew";

export const SPRITE_W = 40;
export const SPRITE_H = 50;
/** Head room above the 44-row drawing grid, so tall hats fit. */
export const SPRITE_TOP = 6;

export interface Pose {
  eyes: Eyes;
  mouth: Mouth;
  /** Head offset in px (breathing, nodding). */
  head: number;
  /** Tail / ear swing: 0 or 1. */
  wag: 0 | 1;
  /** Whole-sprite offset (hop is negative). */
  y: number;
  /** Look sideways: shifts the face, in px. */
  turn: number;
  /** Lifted foot: 0 none, 1 left, 2 right. */
  step: 0 | 1 | 2;
  /** Mud splats after a run. */
  mud?: boolean;
}

export interface Frame {
  cx: number;
  /** Head center and radii. */
  hy: number;
  hrx: number;
  hry: number;
  /** Body center and radii. */
  by: number;
  brx: number;
  bry: number;
  /** Eye line (relative to nothing: absolute y) and half distance between the eyes. */
  eye: number;
  gap: number;
  big: boolean;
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
}

const FRAMES: Record<BodyId, Frame> = {
  baby: { cx: 20, hy: 31, hrx: 9, hry: 7.5, by: 38, brx: 6, bry: 3.6, eye: 32, gap: 4, big: false },
  junior: { cx: 20, hy: 25, hrx: 10, hry: 8.3, by: 35.6, brx: 7, bry: 5.8, eye: 26, gap: 4.5, big: true },
  adult: { cx: 20, hy: 19.5, hrx: 11, hry: 9, by: 33, brx: 9, bry: 8.4, eye: 20.5, gap: 5, big: true },
};

/* ---------- shared face ---------- */

const EYE: Record<Eyes, string[]> = {
  open: ["kk.", "kwk", "kkk", "kkk"],
  blink: ["...", "...", "kkk", "..."],
  happy: ["...", ".k.", "k.k", "..."],
  sad: ["...", "kk.", "kwk", "kkk"],
  sleep: ["...", "...", "k.k", ".k."],
  wow: [".k.", "kwk", "kkk", ".k."],
};
const EYE_S: Record<Eyes, string[]> = {
  open: ["kw", "kk", "kk"],
  blink: ["..", "..", "kk"],
  happy: [".k", "k.", ".."],
  sad: ["..", "kw", "kk"],
  sleep: ["..", "k.", ".k"],
  wow: ["kw", "kk", "kk"],
};

function eyes(p: Painter, f: Frame, pose: Pose, o: { dy?: number; gap?: number; sclera?: string } = {}) {
  const set = f.big ? EYE : EYE_S;
  const rows = set[pose.eyes];
  const w = rows[0].length;
  const y = f.eye - 2 + (o.dy ?? 0);
  const g = o.gap ?? f.gap;
  const map = { k: "ink", w: "white" };
  // The eyes mirror each other, but the glint stays on the same side.
  const lit = pose.eyes === "open" || pose.eyes === "wow" || pose.eyes === "sad";
  const mirror = (r: string) => (r === "kk." ? ".kk" : r);
  p.stamp(f.cx - g - w / 2 - 0.5 + pose.turn, y, lit ? rows.map(mirror) : rows, map);
  p.stamp(f.cx + g - w / 2 + 0.5 + pose.turn, y, rows, map, !lit);
  if (pose.eyes === "sad" && f.big) {
    // Worried brows: high in the middle.
    p.dots([[f.cx - g + 0.5 + pose.turn, y - 1], [f.cx - g - 0.5 + pose.turn, y - 1], [f.cx + g - 1 + pose.turn, y - 1], [f.cx + g + pose.turn, y - 1]], "ink");
  }
}

function blush(p: Painter, f: Frame, pose: Pose, dy = 3, gap = f.gap + 3) {
  const y = f.eye + dy;
  p.hline(f.cx - gap - 1 + pose.turn, y, 2, "blush");
  p.hline(f.cx + gap - 1 + pose.turn, y, 2, "blush");
}

/** Little animal mouth under a nose at (cx, y). */
function mouth(p: Painter, cx: number, y: number, pose: Pose, big: boolean, flat = false) {
  switch (pose.mouth) {
    case "smile":
      if (flat) {
        p.dots([[cx - 3, y], [cx + 2, y]], "ink");
        p.hline(cx - 2, y + 1, 4, "ink");
      } else if (big) p.dots([[cx - 3, y], [cx - 2, y + 1], [cx - 1, y], [cx, y], [cx + 1, y + 1], [cx + 2, y]], "ink");
      else p.dots([[cx - 2, y], [cx - 1, y + 1], [cx, y + 1], [cx + 1, y]], "ink");
      break;
    case "open":
      p.hline(cx - 2, y, 4, "ink");
      p.dots([[cx - 2, y + 1], [cx + 1, y + 1], [cx - 1, y + (big ? 3 : 2)], [cx, y + (big ? 3 : 2)]], "ink");
      p.hline(cx - 1, y + 1, 2, "tongue");
      if (big) {
        p.dots([[cx - 2, y + 2], [cx + 1, y + 2]], "ink");
        p.hline(cx - 1, y + 2, 2, "tongue");
      }
      break;
    case "chew":
      p.hline(cx - 1, y + 1, 2, "ink");
      break;
    case "sad":
      p.dots([[cx - 2, y + 1], [cx - 1, y], [cx, y], [cx + 1, y + 1]], "ink");
      break;
  }
}

/** Two small front feet. */
function feet(p: Painter, f: Frame, pose: Pose, key: string, o: { gap?: number; rx?: number; ry?: number; shade?: string | false } = {}) {
  const g = o.gap ?? f.brx * 0.52;
  const rx = o.rx ?? (f.big ? 3 : 2.4);
  const ry = o.ry ?? 1.9;
  p.part(p.ell(f.cx - g, 40 - (pose.step === 1 ? 2 : 0), rx, ry, 2.4), key, { shade: o.shade });
  p.part(p.ell(f.cx + g, 40 - (pose.step === 2 ? 2 : 0), rx, ry, 2.4), key, { shade: o.shade });
}

function withHead(p: Painter, pose: Pose, draw: () => void) {
  const y = p.oy;
  p.oy = y + pose.head;
  draw();
  p.oy = y;
}

export interface SpeciesDef {
  /** Drawn in order: tail → body → (neck accessory) → head → (face, head accessories). */
  tail: (p: Painter, f: Frame, pose: Pose) => void;
  body: (p: Painter, f: Frame, pose: Pose) => Mask;
  head: (p: Painter, f: Frame, pose: Pose) => void;
  frames?: Partial<Record<BodyId, Partial<Frame>>>;
  /** Tweaks to where hats and glasses sit. */
  hat?: Partial<Record<BodyId, number>>;
}

/* ---------- golden retriever ---------- */

const golden: SpeciesDef = {
  tail(p, f, pose) {
    const up = pose.wag ? 2 : 0;
    const x = f.cx + f.brx;
    if (!f.big) p.part(p.ell(x + 1, f.by - 1 - up, 3.2, 1.8, 2, pose.wag ? -50 : -25), "gold");
    else {
      const t = p.part(p.ell(x + 2.6, f.by - 0.5 - up, 5, 2.7, 2, pose.wag ? -58 : -32), "gold");
      p.patch(p.ell(x + 4, f.by - 3 - up * 1.5, 2.2, 1.4, 2, -45), "cream", t);
    }
  },
  body(p, f, pose) {
    const b = p.part(p.ell(f.cx, f.by, f.brx, f.bry, 2.3), "gold", { depth: 2 });
    p.patch(p.ell(f.cx, f.by - 1, f.brx * 0.58, f.bry * 0.85), "cream", b);
    if (f.big) p.dots([[f.cx - 3, f.by + 2], [f.cx + 2, f.by + 2], [f.cx - 1, f.by + 4], [f.cx, f.by + 4]], "cream-2");
    feet(p, f, pose, "cream");
    return b;
  },
  head(p, f, pose) {
    const h = p.part(p.ell(f.cx, f.hy, f.hrx, f.hry, 2.1), "gold", { depth: 2 });
    // Lighter brow blaze and muzzle.
    p.patch(p.ell(f.cx + pose.turn, f.eye + f.hry * 0.42, f.hrx * 0.5, f.hry * 0.46), "cream", h);
    p.patch(p.ell(f.cx + pose.turn * 0.5, f.hy - f.hry + 1.5, 1.6, 2.6), "cream", h);
    // Soft folded ears.
    const ex = f.hrx - (f.big ? 0.2 : -0.6);
    const ey = f.hy - f.hry * 0.12;
    const ew = f.big ? 2.8 : 2;
    const swing = pose.wag ? 6 : 0;
    p.part(p.ell(f.cx - ex, ey + 0.8, ew, f.hry * 0.7, 2.2, 10 + swing), "ear");
    p.part(p.ell(f.cx + ex, ey + 0.8, ew, f.hry * 0.7, 2.2, -10 - swing), "ear");
    eyes(p, f, pose, { gap: f.gap - 0.2 });
    const ny = f.eye + 2;
    const cx = f.cx + pose.turn;
    if (f.big) {
      p.hline(cx - 2, ny, 4, "ink");
      p.hline(cx - 1, ny + 1, 2, "ink");
      p.dot(cx - 1, ny, "shine");
      mouth(p, cx, ny + 2, pose, true);
    } else {
      p.hline(cx - 1, ny, 2, "ink");
      mouth(p, cx, ny + 1, pose, false);
    }
    blush(p, f, pose, 3, f.gap + 2.5);
  },
};

/* ---------- capybara ---------- */

const capybara: SpeciesDef = {
  frames: {
    baby: { hrx: 9.2, hry: 7.2, eye: 29, gap: 5, hy: 31.3 },
    junior: { hrx: 10.2, hry: 8, eye: 22, gap: 6, brx: 8 },
    adult: { hrx: 11, hry: 8.8, eye: 16, gap: 6.5, brx: 10.5, hy: 20, bry: 8 },
  },
  tail() {},
  body(p, f, pose) {
    const b = p.part(p.ell(f.cx, f.by, f.brx, f.bry, 2.8), "capy", { depth: 2 });
    p.patch(p.ell(f.cx, f.by + 1.5, f.brx * 0.6, f.bry * 0.7), "capy-3", b);
    feet(p, f, pose, "bark", { gap: f.brx * 0.55 });
    return b;
  },
  head(p, f, pose) {
    const flick = pose.wag ? 1 : 0;
    const er = f.big ? 2.4 : 1.9;
    p.part(p.ell(f.cx - f.hrx * 0.68, f.hy - f.hry + 0.6 - flick, er, er), "bark");
    p.part(p.ell(f.cx + f.hrx * 0.68, f.hy - f.hry + 0.6, er, er), "bark");
    // Blocky head with a long, heavy snout.
    const h = p.part(p.ell(f.cx, f.hy, f.hrx, f.hry, 3.4), "capy", { depth: 2 });
    p.patch(p.ell(f.cx + pose.turn, f.hy + f.hry * 0.5, f.hrx * 0.66, f.hry * 0.52, 2.8), "capy-3", h);
    eyes(p, f, pose);
    const cx = f.cx + pose.turn;
    const ny = f.hy + (f.big ? 1 : 0);
    p.patch(p.ell(cx, ny + 1, f.big ? 4 : 3, f.big ? 1.7 : 1.4, 2.6), "bark-2");
    p.dots([[cx - 3, ny + 1], [cx + 2, ny + 1]], "ink");
    mouth(p, cx, ny + (f.big ? 4 : 3), pose, f.big, f.big);
    blush(p, f, pose, f.big ? 4 : 3, f.gap + 1.5);
  },
  // Its eyes sit high, so hats perch on top.
  hat: { baby: -1, junior: -2, adult: -2 },
};

/* ---------- alpaca ---------- */

const alpaca: SpeciesDef = {
  frames: {
    baby: { hrx: 7.6, hry: 7, hy: 29.5, eye: 30.5, gap: 3.5, brx: 7.5, bry: 4 },
    junior: { hrx: 7.8, hry: 7.2, hy: 21, eye: 22, gap: 4, brx: 9, bry: 5.6 },
    adult: { hrx: 8.2, hry: 7.6, hy: 14.5, eye: 15.5, gap: 4, brx: 10.5, bry: 7.2, by: 34 },
  },
  tail(p, f, pose) {
    p.part(p.ell(f.cx + f.brx * 0.98, f.by - f.bry * 0.55 - pose.wag, 2.2, 2.2), "wool");
  },
  body(p, f, pose) {
    feet(p, f, pose, "face", { gap: f.brx * 0.5, rx: 2.2, ry: 2.4, shade: "face-2" });
    // Fluffy wool: a cloud of overlapping puffs, plus a tall neck.
    const y = f.by - 1;
    const puff = p.or(
      p.ell(f.cx, y, f.brx, f.bry - 0.5, 2.2),
      p.ell(f.cx - f.brx * 0.66, y - 0.5, f.brx * 0.44, f.bry * 0.78),
      p.ell(f.cx + f.brx * 0.66, y - 0.5, f.brx * 0.44, f.bry * 0.78),
      p.ell(f.cx - f.brx * 0.4, y + f.bry * 0.55, f.brx * 0.4, f.bry * 0.45),
      p.ell(f.cx + f.brx * 0.4, y + f.bry * 0.55, f.brx * 0.4, f.bry * 0.45),
      f.big ? p.rect(f.cx - f.hrx * 0.74, f.hy, f.hrx * 1.48, y - f.hy) : p.ell(f.cx, y, 1, 1),
    );
    const b = p.part(puff, "wool", { depth: 2 });
    if (f.big) {
      const c: Array<[number, number]> = [[-6, 0], [-5, 1], [-4, 0], [3, 1], [4, 2], [5, 1], [-1, 3], [0, 4], [1, 3]];
      p.dots(c.map(([x, dy]) => [f.cx + x, y + dy - 1]), "wool-2");
    }
    return b;
  },
  head(p, f, pose) {
    const perk = pose.wag ? 1 : 0;
    const ey = f.hy - f.hry * 0.62;
    // Banana ears.
    p.part(p.ell(f.cx - f.hrx * 0.92, ey - 1 - perk, 1.9, 3.8, 2, -24), "wool");
    p.part(p.ell(f.cx + f.hrx * 0.92, ey - 1, 1.9, 3.8, 2, 24), "wool");
    p.dots([[f.cx - f.hrx * 0.92 - 1, ey - 1 - perk], [f.cx - f.hrx * 0.92 - 1, ey - perk], [f.cx + f.hrx * 0.92, ey - 1], [f.cx + f.hrx * 0.92, ey]], "blush");
    const h = p.part(p.ell(f.cx, f.hy, f.hrx, f.hry, 2.4), "wool", { depth: 1 });
    p.patch(p.ell(f.cx + pose.turn * 0.7, f.hy + 1.6, f.hrx * 0.78, f.hry * 0.78, 2.3), "face", h);
    // Topknot.
    const ty = f.hy - f.hry + 0.6;
    const r = f.big ? 2.9 : 2.4;
    p.part(p.or(p.ell(f.cx, ty - 0.8, r + 0.6, r), p.ell(f.cx - r * 1.2, ty + 1, r * 0.95, r * 0.85), p.ell(f.cx + r * 1.2, ty + 1, r * 0.95, r * 0.85)), "wool");
    eyes(p, f, pose);
    const cx = f.cx + pose.turn;
    const ny = f.eye + 2;
    p.patch(p.ell(cx, ny + 1.6, f.big ? 3.2 : 2.6, f.big ? 2.4 : 1.9), "white");
    p.hline(cx - 1, ny, 2, "ink");
    mouth(p, cx, ny + 1, pose, false);
    blush(p, f, pose, 2, f.gap + 1.5);
  },
  hat: { baby: -2, junior: -3, adult: -3 },
};

/* ---------- red panda ---------- */

const redpanda: SpeciesDef = {
  tail(p, f, pose) {
    // Big ringed tail.
    const lift = pose.wag ? 1.5 : 0;
    const x = f.cx + f.brx;
    const n = f.big ? 4 : 3;
    const s = f.big ? 1 : 0.72;
    const seg: Array<[number, number]> = Array.from({ length: n }, (_, i) => [x + (1 + i * 2) * s, f.by + 3 * s - i * 3.1 * s - (lift * i) / n]);
    const m = p.or(...seg.map(([sx, sy]) => p.ell(sx, sy, 3.6 * s, 2.7 * s)));
    p.part(m, "rust");
    seg.forEach(([sx, sy], i) => i % 2 === 1 && p.patch(p.ell(sx, sy, 3.9 * s, 1.25 * s, 2, 16), "gold", m));
  },
  body(p, f, pose) {
    const b = p.part(p.ell(f.cx, f.by, f.brx, f.bry, 2.3), "rust", { depth: 2 });
    p.patch(p.ell(f.cx, f.by + 0.8, f.brx * 0.62, f.bry * 0.86), "soot", b);
    if (f.big) {
      // Dark arms.
      const reach = f.brx * 0.86;
      p.part(p.ell(f.cx - reach, f.by + 0.5, 2.1, f.bry * 0.5, 2, 14), "soot", { shade: false });
      p.part(p.ell(f.cx + reach, f.by + 0.5, 2.1, f.bry * 0.5, 2, -14), "soot", { shade: false });
    }
    feet(p, f, pose, "soot", { shade: false });
    return b;
  },
  head(p, f, pose) {
    const flick = pose.wag ? 0.8 : 0;
    const ex = f.hrx * 0.72;
    const ey = f.hy - f.hry * 0.78;
    const er = f.big ? 3.5 : 2.8;
    ([-1, 1] as const).forEach((s) => {
      const y = ey - (s < 0 ? flick : 0);
      p.part(p.ell(f.cx + s * ex, y, er, er + 0.4, 2, s * 18), "white", { shade: false });
      p.patch(p.ell(f.cx + s * ex, y + 1, er * 0.55, er * 0.62), "soot");
    });
    const h = p.part(p.ell(f.cx, f.hy, f.hrx, f.hry, 2.1), "rust", { depth: 2 });
    const cx = f.cx + pose.turn;
    // White brows, cheeks and muzzle, with rust tear marks between.
    ([-1, 1] as const).forEach((s) => {
      p.patch(p.ell(cx + s * (f.gap + 0.4), f.eye - (f.big ? 4 : 3), f.big ? 2 : 1.6, 1.2), "white", h);
      p.patch(p.ell(cx + s * (f.gap + (f.big ? 3.4 : 2.8)), f.eye + 2.4, f.big ? 2.8 : 2.2, f.big ? 2.5 : 1.8), "white", h);
      p.patch(p.ell(cx + s * (f.gap - 0.2), f.eye + 3.5, 1.1, 2.6, 2, s * 14), "rust-2", h);
    });
    p.patch(p.ell(cx, f.eye + (f.big ? 4 : 3), f.big ? 3.6 : 2.8, f.big ? 2.8 : 2.2), "white", h);
    eyes(p, f, pose);
    const ny = f.eye + 2;
    p.hline(cx - 1, ny, 2, "ink");
    if (f.big) p.hline(cx - 1, ny + 1, 2, "ink");
    mouth(p, cx, ny + (f.big ? 2 : 1), pose, false);
    blush(p, f, pose, 3, f.gap + 3.4);
  },
};

/* ---------- sea otter ---------- */

const otter: SpeciesDef = {
  frames: { adult: { brx: 8.4, bry: 9, by: 32.6 } },
  tail(p, f, pose) {
    const x = f.cx + f.brx;
    p.part(p.ell(x + 1.5, 39 - pose.wag, f.big ? 5 : 3.4, 1.9, 2, pose.wag ? -24 : -10), "otter");
  },
  body(p, f, pose) {
    feet(p, f, pose, "otter-3", { gap: f.brx * 0.66, rx: f.big ? 3.4 : 2.6, ry: 1.7, shade: false });
    const b = p.part(p.ell(f.cx, f.by, f.brx, f.bry, 2.3), "otter", { depth: 2 });
    p.patch(p.ell(f.cx, f.by + 0.6, f.brx * 0.62, f.bry * 0.8), "sand", b);
    if (f.big) {
      // Paws holding a shell on the tummy.
      const y = f.by + (f.bry > 7 ? 1.5 : 1);
      const s = f.bry > 7 ? 1 : 0.82;
      p.part(p.or(p.ell(f.cx, y - 0.6, 4.4 * s, 3 * s), p.poly([[f.cx - 4 * s, y], [f.cx + 4 * s, y], [f.cx + 1.6, y + 3.4 * s], [f.cx - 1.6, y + 3.4 * s]])), "shell");
      for (let i = 0; i < 3; i++) p.dots([[f.cx - 3, y - 1 + i * 0.6], [f.cx + 2, y - 1 + i * 0.6], [f.cx - 1, y - 2 + i], [f.cx, y - 2 + i]], "shell-2");
      p.part(p.ell(f.cx - f.brx * 0.68, y + 1, 2.3, 1.7, 2, 28), "otter");
      p.part(p.ell(f.cx + f.brx * 0.68, y + 1, 2.3, 1.7, 2, -28), "otter");
    }
    return b;
  },
  head(p, f, pose) {
    const er = f.big ? 2 : 1.7;
    p.part(p.ell(f.cx - f.hrx * 0.82, f.hy - f.hry * 0.62 - (pose.wag ? 0.6 : 0), er, er), "otter");
    p.part(p.ell(f.cx + f.hrx * 0.82, f.hy - f.hry * 0.62, er, er), "otter");
    const h = p.part(p.ell(f.cx, f.hy, f.hrx, f.hry, 2.15), "otter", { depth: 1 });
    // Pale face.
    p.patch(p.ell(f.cx + pose.turn * 0.6, f.hy + 2, f.hrx * 0.88, f.hry * 0.76, 2.3), "sand", h);
    const cx = f.cx + pose.turn;
    eyes(p, f, pose);
    const ny = f.eye + 2;
    p.patch(p.ell(cx, ny + 2, f.big ? 3.8 : 2.9, f.big ? 2.4 : 1.8), "white", h);
    p.hline(cx - (f.big ? 2 : 1), ny, f.big ? 4 : 2, "ink");
    if (f.big) p.hline(cx - 1, ny + 1, 2, "ink");
    mouth(p, cx, ny + (f.big ? 2 : 1), pose, false);
    // Whiskers.
    if (f.big) {
      p.dots([[cx - 6, ny + 2], [cx - 7, ny + 1], [cx + 5, ny + 2], [cx + 6, ny + 1]], "otter-3");
    }
    blush(p, f, pose, 4, f.gap + 2.8);
  },
};

/* ---------- penguin ---------- */

const penguin: SpeciesDef = {
  frames: {
    baby: { hrx: 9, hry: 7.8, brx: 7 },
    junior: { brx: 8, bry: 6.4, by: 35 },
    adult: { hrx: 10.4, hry: 9, brx: 10, bry: 9.4, by: 32, gap: 4.5 },
  },
  tail() {},
  body(p, f, pose) {
    const flap = pose.wag ? 26 : 8;
    const fx = f.brx * 0.96;
    ([-1, 1] as const).forEach((s) =>
      p.part(p.ell(f.cx + s * (fx + pose.wag), f.by - 1 - pose.wag, f.big ? 2.1 : 1.6, f.bry * 0.7, 2, -s * flap), "navy"),
    );
    const b = p.part(p.ell(f.cx, f.by, f.brx, f.bry, 2.3), "navy", { depth: 2 });
    p.patch(p.ell(f.cx, f.by + 1.4, f.brx * 0.72, f.bry * 0.88), "white", b);
    p.patch(p.and(p.ell(f.cx, f.by + 1.4, f.brx * 0.72, f.bry * 0.88), p.rect(0, f.by + f.bry * 0.62, 40, 9)), "white-2", b);
    feet(p, f, pose, "beak", { gap: f.brx * 0.42, rx: f.big ? 2.9 : 2.3, ry: 1.3 });
    return b;
  },
  head(p, f, pose) {
    const h = p.part(p.ell(f.cx, f.hy, f.hrx, f.hry, 2.05), "navy", { depth: 1 });
    const cx = f.cx + pose.turn;
    // Heart-shaped face.
    ([-1, 1] as const).forEach((s) => p.patch(p.ell(cx + s * f.gap * 0.82, f.eye + 0.2, f.gap * 1.02, f.hry * 0.56), "white", h));
    p.patch(p.ell(cx, f.eye + f.hry * 0.32, f.hrx * 0.68, f.hry * 0.44), "white", h);
    // Little tuft.
    if (f.big) p.dots([[f.cx - 1, f.hy - f.hry - 1.5], [f.cx, f.hy - f.hry - 2.5], [f.cx + 1, f.hy - f.hry - 1.5]], "ink");
    eyes(p, f, pose);
    const y = f.eye + (f.big ? 2 : 1);
    const open = pose.mouth === "open";
    p.hline(cx - 2, y, 4, "beak");
    p.hline(cx - 1, y + 1, 2, open ? "ink" : "beak-2");
    if (open) {
      p.hline(cx - 1, y + 2, 2, "tongue");
      p.hline(cx - 1, y + 3, 2, "beak-2");
    }
    if (pose.mouth === "sad") p.dots([[cx - 2, y + 1], [cx + 1, y + 1]], "beak-2");
    blush(p, f, pose, 2.6, f.gap + 2.2);
  },
};

/* ---------- bunny ---------- */

const bunny: SpeciesDef = {
  frames: {
    baby: { hrx: 8.6, hry: 7, hy: 31.6, eye: 32 },
    junior: { hrx: 9.4, hry: 7.8, hy: 26, eye: 26.6 },
    adult: { hrx: 10.2, hry: 8.4, hy: 22, eye: 22.6, by: 34, brx: 8.6, bry: 7.4 },
  },
  tail(p, f, pose) {
    p.part(p.ell(f.cx + f.brx + 1, f.by + 1 - pose.wag, f.big ? 2.8 : 2, f.big ? 2.6 : 1.9), "white", { shade: "bun-2" });
  },
  body(p, f, pose) {
    const b = p.part(p.ell(f.cx, f.by, f.brx, f.bry, 2.3), "bun", { depth: 2 });
    p.patch(p.ell(f.cx, f.by + 0.6, f.brx * 0.56, f.bry * 0.78), "white", b);
    feet(p, f, pose, "bun", { rx: f.big ? 3.5 : 2.6 });
    return b;
  },
  head(p, f, pose) {
    const sad = pose.eyes === "sad" || pose.eyes === "sleep";
    const len = f.hy > 30 ? 4.6 : f.hy > 24 ? 6.4 : 8;
    ([-1, 1] as const).forEach((s) => {
      const tilt = sad ? 74 : s > 0 && pose.wag ? 34 : 10;
      const a = (s * tilt * Math.PI) / 180;
      const bx = f.cx + s * f.hrx * 0.45;
      const by = f.hy - f.hry * 0.7;
      const x = bx + Math.sin(a) * len * 0.8;
      const y = by - Math.cos(a) * len * 0.8;
      p.part(p.ell(x, y, f.big ? 2.7 : 2.2, len, 2.2, s * tilt), "bun");
      p.patch(p.ell(x, y, f.big ? 1.1 : 0.8, len * 0.66, 2.2, s * tilt), "blush");
    });
    p.part(p.ell(f.cx, f.hy, f.hrx, f.hry, 2.1), "bun", { depth: 2 });
    const cx = f.cx + pose.turn;
    eyes(p, f, pose);
    const ny = f.eye + 2;
    p.patch(p.ell(cx, ny + 1.6, f.big ? 3.4 : 2.6, f.big ? 2.2 : 1.7), "white");
    p.hline(cx - 1, ny, 2, "nose");
    mouth(p, cx, ny + 1, pose, false);
    if (f.big && pose.mouth === "smile") p.hline(cx - 1, ny + 3, 2, "white");
    blush(p, f, pose, 2.6, f.gap + 2.6);
  },
  hat: { baby: -1, junior: 1, adult: 1 },
};

export const SPECIES_ART: Record<SpeciesId, SpeciesDef> = { golden, capybara, alpaca, redpanda, otter, penguin, bunny };
export const SPECIES_IDS = Object.keys(SPECIES_ART) as SpeciesId[];

export function frameOf(species: SpeciesId, body: BodyId): Frame {
  return { ...FRAMES[body], ...SPECIES_ART[species].frames?.[body] };
}

export function anchorsOf(species: SpeciesId, body: BodyId): Anchors {
  const f = frameOf(species, body);
  return {
    cx: f.cx,
    headTop: Math.round(f.hy - f.hry + (SPECIES_ART[species].hat?.[body] ?? 0)),
    headW: Math.round(f.hrx * 2),
    eye: f.eye,
    gap: f.gap,
    neck: Math.round(species === "alpaca" && body !== "baby" ? f.hy + f.hry + 1 : f.hy + f.hry - 0.5),
    neckW: Math.round(species === "alpaca" ? f.hrx * 1.5 : Math.min(f.hrx, f.brx) * 1.7),
    back: Math.round(f.by - f.bry * 0.35),
    bodyW: Math.round(f.brx * 2),
  };
}

export { withHead };
