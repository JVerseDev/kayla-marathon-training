import type { Mask, Painter } from "./painter";
import type { Anchors, Paw } from "./species";

export type Slot = "head" | "face" | "neck" | "body" | "back" | "feet";
export type Wear = Partial<Record<Slot, string>>;

/** `body`: the shape of the body as it was just drawn, for tops. */
type Draw = (p: Painter, a: Anchors, wag: 0 | 1, body?: Mask) => void;

/* ---------- tops and shoes: the parts they share ---------- */

/** The cloth of a top: the body without its front legs (and without a panda's feet), from the neck down to `low` rows above the floor. */
function cloth(p: Painter, a: Anchors, body: Mask | undefined, low = 1.5): Mask {
  const all = p.and(body ?? p.ell(a.cx, a.by, a.brx, a.bry), p.rect(-20, Math.max(a.by - a.bry - 1, a.neck - 5), 80, 60));
  const above = p.rect(-20, -20, 80, 20 + (a.legs ? a.hem + 1 : 41 - low));
  const beside = p.minus(p.rect(-20, -20, 80, 61 - low), p.rect(a.cx - a.legs, -20, a.legs * 2, 80));
  const m = p.and(all, p.or(above, beside));
  // A panda's soles stay in front of whatever it wears.
  return a.paws.filter((w) => w.sole).reduce((rest, w) => p.minus(rest, p.ell(w.x, w.y, w.w / 2 + 1, w.w / 2 + 1.2, 2.8)), m);
}
/** Rows of a pattern that only show on the cloth. */
const band = (p: Painter, m: Mask, y: number, h: number, key: string) => p.patch(p.rect(-20, y, 80, h), key, m);

interface Shoe {
  key: string;
  shade?: string;
  sole?: string;
  /** Rows of upper above the sole. */
  high?: number;
  /** How much wider than the leg, on each side. */
  wide?: number;
  /** Color of the rim at the top. */
  rim?: string;
  /** The finishing touch: `x`, `y` the top left pixel of the shoe, `w`, `h` its size. */
  more?: (x: number, y: number, w: number, h: number, paw: Paw) => void;
}
/** One shoe on one foot, whichever way the foot points. */
function shoe(p: Painter, a: Anchors, paw: Paw, o: Shoe) {
  const shade = o.shade ?? o.key + "-2";
  if (paw.sole || paw.up) {
    // From below, or in the air: a round toe, with its sole or its rim showing.
    const r = paw.sole ? paw.w / 2 + 0.2 : a.big ? 2.5 : 2;
    const m = p.part(p.ell(paw.x, paw.y, r, r + 0.3, 2.8), o.key, { shade });
    if (paw.sole) p.patch(p.ell(paw.x, paw.y, r - 1.4, r - 1), o.sole ?? shade, m);
    else if (o.rim) p.patch(p.rect(paw.x - 6, paw.y + r - 1, 12, 2), o.rim, m);
    return;
  }
  const wide = o.wide ?? 1;
  const h = Math.min(o.high ?? 2, a.big ? 9 : 2) + 1;
  const w = Math.round(paw.w + wide * 2);
  const x = Math.round(paw.x - paw.w / 2 - wide - (paw.s < 0 ? wide - 1 : 1 - wide) * (wide > 1 ? 1 : 0));
  const y = paw.y - h + 1;
  p.part(p.rect(x, y, w, h), o.key, { shade });
  if (o.rim) p.hline(x, y, w, o.rim);
  p.hline(x, paw.y, w, o.sole ?? shade);
  o.more?.(x, y, w, h, paw);
}
const shoes = (o: Shoe | ((p: Painter, paw: Paw) => Shoe)): Draw => (p, a) => a.paws.forEach((paw) => shoe(p, a, paw, typeof o === "function" ? o(p, paw) : o));

/** A cloud: a few round puffs in a row, `w` wide around `cx`, flat underneath at `y`. */
const cloud = (p: Painter, cx: number, y: number, w: number, h: number) => p.or(p.ell(cx, y - h * 0.55, w * 0.3, h * 0.62), p.ell(cx - w * 0.28, y - h * 0.32, w * 0.24, h * 0.42), p.ell(cx + w * 0.28, y - h * 0.34, w * 0.22, h * 0.44), p.ell(cx, y - h * 0.2, w * 0.5, h * 0.3, 2.6));

/** Accessory art. Head and face pieces move with the head; back pieces sit behind the pet; tops follow the body, shoes the feet. */
export const ACCESSORY_ART: Record<string, { slot: Slot; draw: Draw }> = {
  /* ---- head ---- */
  beanie: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.42;
      p.part(p.and(p.ell(a.cx, a.headTop + 3, w, 6.4), p.rect(0, -10, 40, a.headTop + 2 + 10)), "red");
      p.part(p.rect(a.cx - w - 0.5, a.headTop + 1, w * 2 + 1, 2.9), "white");
      p.part(p.ell(a.cx, a.headTop - 4, 1.9, 1.9), "white");
    },
  },
  visor: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.46;
      const brim = p.ell(a.cx, a.headTop + 3.6, w * 0.95, 1.7, 2.6);
      p.part(p.or(p.rect(a.cx - w, a.headTop, w * 2, 3), brim), "teal", { shade: false });
      p.patch(brim, "teal-2");
      p.patch(p.rect(a.cx - 1, a.headTop + 0.6, 2, 1), "white");
    },
  },
  party: {
    slot: "head",
    draw(p, a) {
      const t = a.headTop + 1.5;
      const m = p.part(p.poly([[a.cx - 4.6, t], [a.cx + 4.6, t], [a.cx, t - 8.5]]), "lilac");
      p.patch(p.rect(0, t - 3, 40, 1), "yellow", m);
      p.patch(p.rect(0, t - 6, 40, 1), "pink", m);
      p.part(p.ell(a.cx, t - 8.2, 1.5, 1.5), "yellow");
    },
  },
  straw: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.6;
      p.part(p.ell(a.cx, a.headTop + 2, w, 1.9), "straw");
      const c = p.part(p.and(p.ell(a.cx, a.headTop + 1, a.headW * 0.34, 5), p.rect(0, -10, 40, a.headTop + 1.5 + 10)), "straw");
      p.patch(p.rect(0, a.headTop - 0.5, 40, 2), "red", c);
    },
  },
  flowers: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.4;
      const keys = ["pink", "yellow", "lilac", "pink", "yellow"];
      [-1, -0.5, 0, 0.5, 1].forEach((k, i) => {
        const x = a.cx + k * w;
        const y = a.headTop + 1 + Math.abs(k) * 1.6;
        p.part(p.ell(x, y, 2, 2), keys[i]);
        p.dot(x - 0.5, y - 0.5, "white");
      });
      p.dots([[a.cx - w * 0.75, a.headTop + 3], [a.cx + w * 0.75 - 1, a.headTop + 3]], "green");
    },
  },
  beret: {
    slot: "head",
    draw(p, a) {
      p.part(p.ell(a.cx - 1.5, a.headTop + 0.4, a.headW * 0.42, 3, 2.2, -8), "red");
      p.dots([[a.cx - 2, a.headTop - 4], [a.cx - 1, a.headTop - 4]], "ink");
    },
  },
  headphones: {
    slot: "head",
    draw(p, a) {
      const w = a.headW / 2 + 0.4;
      const band = p.minus(p.ell(a.cx, a.eye - 1, w + 0.6, a.eye - a.headTop + 1.6), p.ell(a.cx, a.eye - 1, w - 0.9, a.eye - a.headTop + 0.2));
      p.part(p.and(band, p.rect(0, -10, 40, a.eye - 1 + 10)), "teal", { shade: false });
      p.part(p.ell(a.cx - w, a.eye, 2, 3), "teal");
      p.part(p.ell(a.cx + w, a.eye, 2, 3), "teal");
    },
  },
  yuzu: {
    slot: "head",
    draw(p, a) {
      p.part(p.ell(a.cx, a.headTop - 1.6, 3.4, 3), "yellow");
      p.dot(a.cx - 2, a.headTop - 3, "white");
      p.dots([[a.cx, a.headTop - 5], [a.cx + 1, a.headTop - 6], [a.cx + 2, a.headTop - 6]], "green");
    },
  },
  cap100: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.42;
      const c = p.part(p.and(p.ell(a.cx, a.headTop + 3, w, 6), p.rect(0, -10, 40, a.headTop + 3 + 10)), "blue");
      p.part(p.ell(a.cx + w * 0.75, a.headTop + 3, w * 0.62, 1.3), "blue-2", { shade: false });
      p.patch(p.ell(a.cx, a.headTop + 0.4, 2.2, 1.9), "white", c);
      p.dots([[a.cx - 1, a.headTop], [a.cx, a.headTop]], "red");
    },
  },
  streakbow: {
    slot: "head",
    draw(p, a) {
      const x = a.cx + a.headW * 0.3;
      const y = a.headTop + 1.4;
      p.part(p.ell(x - 2.6, y, 2.4, 2, 2, 22), "pink");
      p.part(p.ell(x + 2.6, y, 2.4, 2, 2, -22), "pink");
      p.part(p.ell(x, y, 1.2, 1.2), "yellow", { shade: false });
    },
  },
  laurel: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.46;
      ([-1, 1] as const).forEach((s) => {
        for (let i = 0; i < 4; i++) {
          const t = i / 3;
          p.part(p.ell(a.cx + s * (w - t * w * 0.68), a.headTop + 4 - t * 4.4, 1.9, 1.1, 2, s * (68 - t * 50)), "yellow");
        }
      });
      p.part(p.ell(a.cx, a.headTop - 0.6, 1.2, 1.2), "red", { shade: false });
    },
  },
  rainhat: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.58;
      const c = p.part(p.and(p.ell(a.cx, a.headTop + 1.5, a.headW * 0.38, 6), p.rect(-10, -20, 60, a.headTop + 1.5 + 20)), "yellow");
      p.patch(p.rect(-10, a.headTop - 1, 60, 1), "yellow-2", c);
      p.part(p.or(p.ell(a.cx, a.headTop + 1.8, w, 1.8, 2.4), p.ell(a.cx - w + 2, a.headTop + 3, 2.6, 1.6), p.ell(a.cx + w - 2, a.headTop + 3, 2.6, 1.6)), "yellow");
      p.dots([[a.cx - 3, a.headTop - 3], [a.cx - 2, a.headTop - 4]], "white");
    },
  },
  toque: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.32;
      const t = a.headTop + 1;
      p.part(p.or(p.ell(a.cx, t - 7, w * 0.8, 3.4), p.ell(a.cx - w * 0.8, t - 5.4, w * 0.62, 3), p.ell(a.cx + w * 0.8, t - 5.4, w * 0.62, 3), p.rect(a.cx - w * 0.9, t - 5, w * 1.8, 4)), "white");
      p.part(p.rect(a.cx - w, t - 2.4, w * 2, 3.4), "white");
      p.dots([[a.cx - 3, t - 5], [a.cx, t - 6], [a.cx + 2, t - 5]], "white-2");
    },
  },
  grapecrown: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.4;
      ([-1, 1] as const).forEach((s) => p.part(p.ell(a.cx + s * w * 0.9, a.headTop + 1.2, 2.8, 1.7, 2, s * 30), "green"));
      ([[-0.62, 0.4], [0.62, 0.4], [-0.34, -1], [0.34, -1], [0, -0.4], [-0.16, 1.6], [0.2, 1.6]] as const).forEach(([k, y]) => {
        p.part(p.ell(a.cx + k * w, a.headTop + y, 1.7, 1.7), "lilac");
        p.dot(a.cx + k * w - 1, a.headTop + y - 1, "white");
      });
      p.part(p.ell(a.cx, a.headTop - 3, 2.4, 1.4, 2, -16), "green");
    },
  },
  dinohood: {
    slot: "head",
    draw(p, a) {
      const h = a.neck - a.headTop;
      const cy = a.headTop + h * 0.5;
      const w = a.headW / 2;
      // Spikes first, so the hood sits in front of them.
      [-0.5, 0, 0.5].forEach((k) => p.part(p.poly([[a.cx + k * w - 2.4, a.headTop], [a.cx + k * w + 2.4, a.headTop], [a.cx + k * w * 1.15, a.headTop - (k ? 4 : 5.6)]]), "orange"));
      const face = p.ell(a.cx, a.eye + 3, Math.max(w * 0.86, a.gap + 2.8), a.eye + 3 - a.headTop - 3.4, 2.5);
      const hood = p.and(p.minus(p.ell(a.cx, cy, w + 1.4, h * 0.5 + 2.2, 2.4), face), p.rect(-10, -20, 60, a.eye + 3 + 20));
      p.part(hood, "green", { depth: 2 });
      // Its own two eyes, and teeth over the forehead.
      ([-1, 1] as const).forEach((s) => {
        p.box(a.cx + s * w * 0.62 - 1, a.headTop + 1, 2, 2, "white");
        p.dot(a.cx + s * w * 0.62 - (s < 0 ? 0 : 1), a.headTop + 2, "ink");
      });
      for (let x = -6; x <= 5; x += 3) p.dots([[a.cx + x, a.headTop + 4], [a.cx + x + 1, a.headTop + 4]], "white");
    },
  },
  fogcloud: {
    slot: "head",
    draw(p, a) {
      p.part(cloud(p, a.cx, a.headTop + 2.6, a.headW * 0.96, 9), "white", { shade: "sky-g", depth: 2 });
      p.dots([[a.cx - 2, a.headTop - 3], [a.cx + 2, a.headTop - 3]], "ink");
      p.hline(a.cx - 1, a.headTop - 1, 3, "ink");
    },
  },
  helmet: {
    slot: "head",
    draw(p, a) {
      const h = a.neck - a.headTop;
      const cy = a.headTop + h * 0.5 - 0.5;
      const [rx, ry] = [a.headW / 2 + 3.4, h / 2 + 3.4];
      const glass = p.ell(a.cx, cy, rx, ry, 2.2);
      p.patch(p.minus(glass, p.ell(a.cx, cy, rx - 1, ry - 1, 2.2)), "ink");
      p.patch(p.minus(p.ell(a.cx, cy, rx - 1, ry - 1, 2.2), p.ell(a.cx, cy, rx - 2, ry - 2, 2.2)), "glass");
      // Light on the glass, top left.
      p.dots([[a.cx - rx * 0.62, cy - ry * 0.62], [a.cx - rx * 0.62 + 1, cy - ry * 0.62 - 1], [a.cx - rx * 0.62 + 2, cy - ry * 0.62 - 1], [a.cx - rx * 0.62 - 1, cy - ry * 0.62 + 1], [a.cx - rx * 0.62 - 1, cy - ry * 0.62 + 2]], "white");
      p.part(p.ell(a.cx, a.neck + 1.4, a.neckW * 0.56, 1.6, 3), "metal");
      p.part(p.limb(a.cx + rx * 0.7, cy - ry * 0.74, a.cx + rx * 0.7 + 1.4, cy - ry * 0.74 - 2.4, 0.5), "metal-2", { shade: false });
      p.part(p.ell(a.cx + rx * 0.7 + 1.6, cy - ry * 0.74 - 3.4, 1.2, 1.2), "red", { shade: false });
    },
  },
  wingband: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.46;
      p.part(p.rect(a.cx - w, a.headTop + 1.6, w * 2, 2.4), "blue", { shade: false });
      p.hline(a.cx - Math.round(w) + 1, a.headTop + 2, Math.round(w) * 2 - 2, "yellow");
      ([-1, 1] as const).forEach((s) => {
        const x = a.cx + s * w;
        p.part(p.or(p.ell(x + s * 1.6, a.headTop - 1.4, 1.5, 4.4, 2, s * 24), p.ell(x + s * 3.2, a.headTop + 0.4, 1.4, 3.4, 2, s * 44), p.ell(x + s * 3, a.headTop + 2.4, 1.2, 2.4, 2, s * 70)), "white");
      });
    },
  },
  /* ---- face ---- */
  glasses: {
    slot: "face",
    draw(p, a) {
      ([-1, 1] as const).forEach((s) => {
        const x = a.cx + s * (a.gap + 0.4);
        const r = a.gap > 4.2 ? 3.4 : 2.8;
        p.patch(p.minus(p.ell(x, a.eye, r, r), p.ell(x, a.eye, r - 1, r - 1)), "red-2");
      });
      p.hline(a.cx - 1, a.eye - 1, 2, "red-2");
    },
  },
  sunnies: {
    slot: "face",
    draw(p, a) {
      p.hline(a.cx - a.gap - 3, a.eye - 2, (a.gap + 3) * 2, "ink");
      ([-1, 1] as const).forEach((s) => {
        const x = a.cx + s * (a.gap + 0.2);
        p.patch(p.ell(x, a.eye, 3.3, 2.4, 3), "ink");
        p.dots([[x - 1.5, a.eye - 1], [x - 0.5, a.eye - 1]], "teal");
      });
    },
  },
  starshades: {
    slot: "face",
    draw(p, a) {
      p.hline(a.cx - 2, a.eye - 1, 4, "pink-2");
      ([-1, 1] as const).forEach((s) => {
        const x = Math.round(a.cx + s * (a.gap + 0.3)) - 3;
        p.stamp(x, a.eye - 3, ["...p...", "...p...", "ppppppp", ".ppwpp.", ".ppppp.", ".pp.pp."], { p: "pink-2", w: "white" });
      });
    },
  },
  mustache: {
    slot: "face",
    draw(p, a) {
      p.stamp(a.cx - 6, a.lip, ["...kkkkkk...", "k.kkkkkkkk.k", "kkkkk..kkkkk", ".kk......kk."], { k: "bark-2" });
      p.hline(a.cx - 3, a.lip, 2, "bark");
      p.hline(a.cx + 1, a.lip, 2, "bark");
    },
  },
  /* ---- neck ---- */
  rosette: {
    slot: "neck",
    draw(p, a) {
      const x = Math.round(a.cx + a.neckW * 0.3);
      const y = a.neck + 2;
      ([-1, 1] as const).forEach((s) => p.part(p.poly([[x, y], [x + s * 3, y], [x + s * 3.6, y + 7.4], [x + s * 0.6, y + 6]]), "blue"));
      p.part(p.ell(x, y, 3.6, 3.6, 2.4), "yellow");
      p.box(x - 1, y - 1, 2, 2, "white");
    },
  },
  scarf: {
    slot: "neck",
    draw(p, a) {
      p.part(p.rect(a.cx + a.neckW * 0.12, a.neck + 1, 3.6, 7), "red");
      p.part(p.ell(a.cx, a.neck + 1.4, a.neckW / 2 + 0.8, 2.3, 3), "red");
      for (let i = -2; i <= 2; i++) p.dot(a.cx + i * 3, a.neck + 1, "white");
    },
  },
  bowtie: {
    slot: "neck",
    draw(p, a) {
      const y = a.neck + 2.6;
      p.part(p.poly([[a.cx - 5, y - 2.6], [a.cx, y], [a.cx - 5, y + 2.6]]), "blue");
      p.part(p.poly([[a.cx + 5, y - 2.6], [a.cx, y], [a.cx + 5, y + 2.6]]), "blue");
      p.part(p.ell(a.cx, y, 1.2, 1.2), "yellow", { shade: false });
    },
  },
  lei: {
    slot: "neck",
    draw(p, a) {
      const keys = ["pink", "yellow", "orange", "yellow", "pink"];
      keys.forEach((k, i) => {
        const t = (i - 2) / 2;
        const x = a.cx + t * a.neckW * 0.5;
        const y = a.neck + 4.6 - t * t * 2.6;
        p.part(p.ell(x, y, 2.1, 1.9), k, { shade: false });
        p.dot(x - 0.5, y - 0.5, "white");
      });
    },
  },
  bandana: {
    slot: "neck",
    draw(p, a) {
      const w = a.neckW / 2 + 0.6;
      p.part(p.or(p.rect(a.cx - w, a.neck, w * 2, 2.4), p.poly([[a.cx - w, a.neck + 2], [a.cx + w, a.neck + 2], [a.cx, a.neck + 7.6]])), "teal");
      p.dots([[a.cx - 3, a.neck + 3], [a.cx, a.neck + 4], [a.cx + 2, a.neck + 2], [a.cx - 1, a.neck + 1]], "white");
    },
  },
  "medal-sf": { slot: "neck", draw: (p, a) => medal(p, a, "orange", "yellow") },
  "medal-napa": { slot: "neck", draw: (p, a) => medal(p, a, "lilac", "yellow") },
  /* ---- tops ---- */
  singlet: {
    slot: "body",
    draw(p, a, _wag, body) {
      const m = p.part(cloth(p, a, body), "teal");
      // Bare shoulders, a stripe down each side and a race number.
      ([-1, 1] as const).forEach((s) => p.patch(p.rect(a.cx + s * a.brx * 0.82 - 0.6, a.by - a.bry, 1.2, 20), "white", m));
      const y = Math.max(a.neck + 2, a.hem - 4);
      p.box(a.cx - 3, y, 6, 3, "white");
      p.dots([[a.cx - 2, y + 1], [a.cx, y + 1], [a.cx + 1, y + 1]], "red");
    },
  },
  apron: {
    slot: "body",
    draw(p, a, _wag, body) {
      const all = cloth(p, a, body);
      const w = Math.round(a.brx * 0.68);
      // A bib with a strap around the back; the skirt hangs a little over the legs.
      band(p, all, a.hem - 3, 1, "blue-2");
      const m = p.part(p.or(p.and(all, p.rect(a.cx - w + 1, -10, w * 2 - 2, 60)), p.rect(a.cx - w, a.hem - 2, w * 2, 4)), "blue");
      p.patch(p.rect(a.cx - w, a.hem + 1, w * 2, 1), "white", m);
      p.box(a.cx - 2, a.hem - 2, 4, 2, "white");
    },
  },
  tutu: {
    slot: "body",
    draw(p, a, wag, body) {
      p.part(cloth(p, a, body), "pink");
      const w = a.brx + 5;
      const y = Math.min(a.hem, 38);
      const skirt = p.or(p.ell(a.cx, y, w, 2.2, 2.4), ...[-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => p.ell(a.cx + k * w * 0.86, y + 0.8 + (wag && k > 0 ? -0.6 : 0), w * 0.2, 1.8)));
      p.part(skirt, "candy", { shade: "pink", depth: 1 });
      p.hline(a.cx - Math.round(a.brx * 0.8), y - 2, Math.round(a.brx * 0.8) * 2, "pink-2");
      p.dots([[a.cx - 1, y - 2], [a.cx, y - 2]], "yellow");
    },
  },
  sweater: {
    slot: "body",
    draw(p, a, _wag, body) {
      const m = p.part(cloth(p, a, body), "red");
      const y = a.hem - 2;
      band(p, m, y, 1, "white");
      for (let x = -14; x < 14; x += 2) p.patch(p.rect(a.cx + x, y - 1, 1, 1), "white", m);
      for (let x = -13; x < 14; x += 2) p.patch(p.rect(a.cx + x, y + 1, 1, 1), "white", m);
      if (a.big) band(p, m, 39, 1, "white-2");
      p.part(p.ell(a.cx, a.neck + 0.8, a.neckW * 0.44, 1.5, 3), "red", { shade: false });
    },
  },
  vest: {
    slot: "body",
    draw(p, a, _wag, body) {
      const all = cloth(p, a, body);
      const half = Math.max(1.4, a.brx * 0.2);
      const open = p.poly([[a.cx - half * 2.4, a.by - a.bry - 2], [a.cx + half * 2.4, a.by - a.bry - 2], [a.cx + 0.6, a.hem], [a.cx - 0.6, a.hem]]);
      p.patch(open, "white", all);
      const m = p.part(p.minus(all, open), "straw");
      p.dots([[a.cx + 2, a.hem - 1], [a.cx + 2, a.hem - 3]], "bark");
      ([-1, 1] as const).forEach((s) => p.patch(p.rect(a.cx + s * a.brx * 0.62 - 1, a.hem - 1, 2, 1), "lilac-2", m));
    },
  },
  raincoat: {
    slot: "body",
    draw(p, a, _wag, body) {
      // Wider than the pet, like every good raincoat.
      const m = p.part(p.or(cloth(p, a, body, 0.6), p.minus(p.and(p.ell(a.cx, a.by + a.bry * 0.42, a.brx + 1.2, a.bry * 0.7, 2.7), p.rect(-20, -20, 80, 60.4)), p.rect(a.cx - a.legs, a.hem + 1, a.legs * 2, 20))), "yellow");
      p.patch(p.rect(a.cx - 0.5, a.by - a.bry, 1, a.hem - a.by + a.bry), "yellow-2", m);
      p.dots([[a.cx + 1, a.hem - 1], [a.cx + 1, a.hem - 3]], "white");
      band(p, m, 39, 1, "white");
      p.part(p.ell(a.cx, a.neck + 0.8, a.neckW * 0.46, 1.4, 3), "yellow", { shade: false });
    },
  },
  spacesuit: {
    slot: "body",
    draw(p, a, _wag, body) {
      const m = p.part(cloth(p, a, body, 0.6), "snow");
      ([-1, 1] as const).forEach((s) => p.patch(p.rect(a.cx + s * a.brx * 0.84 - 1, a.hem - 1, 2, 2), "orange", m));
      const y = Math.max(a.neck + 1, a.hem - 4);
      p.box(a.cx - 3, y, 6, 3, "metal-2");
      p.dots([[a.cx - 2, y + 1]], "red");
      p.dots([[a.cx, y + 1], [a.cx + 1, y + 1]], "teal");
      p.part(p.ell(a.cx, a.neck + 0.7, a.neckW * 0.48, 1.3, 3), "metal", { shade: false });
    },
  },
  /* ---- shoes ---- */
  socks: { slot: "feet", draw: shoes((_, paw) => (paw.s < 0 ? { key: "pink", high: 3, rim: "white", sole: "yellow" } : { key: "teal", high: 3, rim: "white", sole: "orange" })) },
  clogs: { slot: "feet", draw: shoes((p) => ({ key: "red", high: 2, wide: 2, sole: "bark", more: (x, y) => p.dot(x + 1, y, "white") })) },
  trailshoes: { slot: "feet", draw: shoes((p) => ({ key: "green", high: 2, wide: 2, sole: "bark-2", more: (x, y, w) => (p.hline(x + 1, y, w - 2, "orange"), p.dot(x + Math.floor(w / 2), y + 1, "white")) })) },
  rainboots: { slot: "feet", draw: shoes((p) => ({ key: "blue", high: 4, wide: 1, rim: "white", sole: "blue-2", more: (x, y, _w, h) => p.dot(x + 1, y + Math.max(1, h - 3), "white") })) },
  dinofeet: { slot: "feet", draw: shoes((p) => ({ key: "green", high: 2, wide: 2, sole: "green-2", more: (x, y, w, h) => [0, 0.5, 1].forEach((k) => p.dot(x + Math.round(k * (w - 1)), y + h - 1, "white")) })) },
  fogslippers: { slot: "feet", draw: shoes((p) => ({ key: "white", shade: "sky-g", high: 2, wide: 2, sole: "sky-g", more: (x, y, w) => (p.dots([[x + 1, y - 1], [x + w - 2, y - 1]], "white"), p.dots([[x + 1, y + 1], [x + w - 2, y + 1]], "ink")) })) },
  racers: { slot: "feet", draw: shoes((p) => ({ key: "pink", shade: "pink-2", high: 2, wide: 2, sole: "white", more: (x, y, w) => (p.dots([[x + 1, y + 1], [x + 2, y]], "yellow"), p.dot(x + w - 1, y, "teal")) })) },
  moonboots: { slot: "feet", draw: shoes((p) => ({ key: "metal", high: 4, wide: 2, rim: "snow-1", sole: "coal", more: (x, y, w, h) => h > 3 && p.hline(x, y + 2, w, "orange") })) },
  goldshoes: { slot: "feet", draw: shoes((p) => ({ key: "yellow", high: 2, wide: 2, sole: "white", more: (x, y, w) => (p.dot(x + 1, y, "white"), p.dot(x + w - 2, y + 1, "yellow-2")) })) },
  /* ---- back ---- */
  basket: {
    slot: "back",
    draw(p, a) {
      const w = a.bodyW / 2 + 4.4;
      const y = Math.min(a.back + 1, 34);
      p.part(p.poly([[a.cx - w, y], [a.cx + w, y], [a.cx + w - 1.4, y + 6.6], [a.cx - w + 1.4, y + 6.6]]), "straw", { depth: 2 });
      ([-1, 1] as const).forEach((s) => {
        for (let i = 0; i < 3; i++) p.dots([[a.cx + s * (w - 1.4) - (s < 0 ? 0 : 1), y + 1 + i * 2], [a.cx + s * (w - 3) - (s < 0 ? 0 : 1), y + 2 + i * 2]], "straw-2");
        // The cloth hangs over the rim.
        p.part(p.poly([[a.cx + s * (w + 0.6), y - 1.6], [a.cx + s * (w - 4.6), y - 1.6], [a.cx + s * (w - 2), y + 2.6]]), "red", { shade: "white" });
      });
    },
  },
  dinospikes: {
    slot: "back",
    draw(p, a, wag) {
      const w = a.bodyW / 2;
      ([-1, 1] as const).forEach((s) =>
        [0, 1, 2].forEach((i) => {
          const y = a.back - 2 + i * (a.big ? 3.6 : 2.2);
          const out = [3.4, 5, 4][i] + (s > 0 ? wag * 0.8 : 0);
          p.part(p.poly([[a.cx + s * (w - 3), y - 2.2], [a.cx + s * (w + out), y - 1.6 + i * 0.5], [a.cx + s * (w - 3), y + 2.4]]), i % 2 ? "yellow" : "orange");
        }),
      );
    },
  },
  umbrella: {
    slot: "back",
    draw(p, a, wag) {
      const w = a.headW / 2 + 4;
      const y = a.headTop + 5;
      const top = a.headTop - 7;
      p.part(p.limb(a.cx + a.bodyW / 2 + 1.6, a.back + 5, a.cx + w * 0.7, y - 2, 0.6), "bark", { shade: false });
      const dome = p.part(p.and(p.ell(a.cx + wag, y, w, y - top), p.rect(-20, -30, 80, y + 30)), "red", { depth: 2 });
      ([-1, 1] as const).forEach((s) => p.patch(p.minus(p.ell(a.cx + wag, y, w * 0.72, y - top), p.ell(a.cx + wag, y, w * 0.34, y - top + 1)), "white", p.and(dome, s < 0 ? p.rect(-20, -30, 20 + a.cx, 80) : p.rect(a.cx, -30, 40, 80))));
      p.part(p.rect(a.cx + wag - 0.5, top - 2, 1, 2), "bark", { shade: false });
    },
  },
  fogcape: {
    slot: "back",
    draw(p, a, wag) {
      const w = a.bodyW / 2;
      const out = Math.min(4.6, 17 - w);
      // Puffs down both sides and along the floor: a piece of fog that came home with you.
      const down = a.big ? 13 : 6;
      const side = ([-1, 1] as const).flatMap((s) => [0.1, 0.45, 0.8].map((k, i) => p.ell(a.cx + s * (w + out * [0.1, 0.5, 0.8][i]), a.neck + k * down + (wag && s > 0 ? -0.6 : 0), 2.6 + i * 0.7, 3 + i * 0.3)));
      p.part(p.or(p.poly([[a.cx - w * 0.7, a.neck - 1], [a.cx + w * 0.7, a.neck - 1], [a.cx + w + out - 1, 39], [a.cx - w - out + 1, 39]]), ...side, p.ell(a.cx, 38.6, w + out + 1.4, 2.4, 3)), "white", { shade: "sky-g", depth: 2 });
    },
  },
  jetpack: {
    slot: "back",
    draw(p, a, wag) {
      const y = Math.min(a.back + 1, 33);
      const h = a.big ? 5.6 : 4;
      ([-1, 1] as const).forEach((s) => {
        const x = a.cx + s * (a.bodyW / 2 + 1.6);
        const low = Math.min(40.4, y + h + 3.4 + (wag ? 0 : 1));
        p.part(p.poly([[x - 2, y + h - 0.6], [x + 2, y + h - 0.6], [x, low]]), "orange", { shade: "yellow" });
        p.part(p.ell(x, y, 2.8, h, 2.8), "metal", { depth: 2 });
        p.patch(p.rect(x - 4, y - h, 8, 2.6), "red", p.ell(x, y, 2.8, h, 2.8));
        p.dot(x - 1, y - 1, "white");
      });
    },
  },
  cape: {
    slot: "back",
    draw(p, a, wag) {
      const w = a.bodyW / 2;
      p.part(p.poly([[a.cx - w * 0.7, a.neck - 1], [a.cx + w * 0.7, a.neck - 1], [a.cx + w + 7 + wag, 40], [a.cx - w - 7 - wag, 40]]), "red", { depth: 2 });
    },
  },
  backpack: {
    slot: "back",
    draw(p, a) {
      const w = a.bodyW / 2 + 3;
      p.part(p.ell(a.cx, a.back + 1.5, w, 6, 3.4), "blue", { depth: 2 });
      p.part(p.ell(a.cx - w + 0.6, a.back + 3.5, 1.8, 2.8, 3), "yellow");
    },
  },
  balloon: {
    slot: "back",
    draw(p, a, wag) {
      const x = 5.5 + wag;
      const top = Math.max(7, a.headTop - 1);
      for (let y = top + 5; y < a.back + 2; y++) p.dot(x + (y - top) * ((a.cx - a.bodyW / 2 - x) / (a.back + 2 - top)), y, "ink");
      p.part(p.ell(x, top, 4.2, 5), "red");
      p.dots([[x - 2, top - 3], [x - 2, top - 2], [x - 1, top - 3]], "white");
    },
  },
  wings: {
    slot: "back",
    draw(p, a, wag) {
      const w = a.bodyW / 2;
      ([-1, 1] as const).forEach((s) => {
        const x = a.cx + s * (w + 2.5 - wag);
        p.part(p.ell(x, a.back - 2.5, 5 - wag, 4.6, 2, s * -28), "lilac");
        p.part(p.ell(x - s * 1, a.back + 4, 3.4 - wag * 0.6, 3, 2, s * 30), "pink");
        p.patch(p.ell(x + s, a.back - 3, 1.6, 1.4), "yellow");
      });
    },
  },
};

function medal(p: Painter, a: Anchors, ribbon: string, disc: string) {
  const y = a.neck + 6;
  for (let i = 0; i < 5; i++) p.dots([[a.cx - 5 + i, a.neck + 1 + i], [a.cx + 4 - i, a.neck + 1 + i], [a.cx - 4 + i, a.neck + 1 + i], [a.cx + 3 - i, a.neck + 1 + i]], ribbon);
  p.part(p.ell(a.cx, y + 1.2, 2.9, 2.9), disc);
  p.dots([[a.cx - 1, y], [a.cx, y], [a.cx - 1, y + 1], [a.cx, y + 1]], "white");
}

export const slotOf = (id: string): Slot | undefined => ACCESSORY_ART[id]?.slot;
