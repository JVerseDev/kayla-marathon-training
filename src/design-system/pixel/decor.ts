import type { Species } from "../notebook/Flower";
import { drawVase } from "./flowers";
import { FIT, FLOOR, WALLPAPER, digit, drawSwatch, type Box, type HomeLayout } from "./home";
import { KEEPSAKE_ART, partyPhoto } from "./keepsakes";
import { Painter, type Mask } from "./painter";
import { PROPS } from "./props";
import { TROPHY_ART } from "./trophies";

/**
 * Every piece of the room that stands, hangs or lies somewhere, drawn in code like the pet. One picture each, on the pet's
 * pixel grid, no bigger than its kind of place allows (`FIT` in home.ts). A few move a little (`frames`), and a few shine
 * at night (`glow`). Wallpapers and floors are in home.ts; ids are the catalog's (data/petCatalog.ts).
 */
export interface DecorArt {
  w: number;
  h: number;
  /** More than one frame: it moves, `ms` a frame. Keep it slower and smaller than anything the pet does. */
  frames?: number;
  ms?: number;
  /** A lamp or a screen: the room's night doesn't dim it. */
  glow?: boolean;
  draw: (p: Painter, t: number) => void;
}
const art = (w: number, h: number, draw: (p: Painter, t: number) => void, more: Partial<DecorArt> = {}): DecorArt => ({ w, h, draw, ...more });
const soft = { shade: false } as const;
/** A pot, by the middle of its rim. */
const pot = (p: Painter, cx: number, top: number, w: number, h: number, key = "orange") => {
  p.part(p.poly([[cx - w / 2 + 1, top + 2], [cx + w / 2 - 1, top + 2], [cx + w / 2 - 1.8, top + h], [cx - w / 2 + 1.8, top + h]]), key);
  p.part(p.rect(cx - w / 2, top, w, 2.4), key, soft);
};
/** A rug lies flat: no dark outline, a darker rim along its near edge. */
const lay = (p: Painter, m: Mask, key: string, rim: string) => {
  p.patch(m, rim);
  p.patch(shift(p, m, -1), key, m);
};
/** The same shape, moved up or down. */
function shift(p: Painter, m: Mask, dy: number): Mask {
  const out = new Uint8Array(m.length);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (m[y * p.w + x] && y + dy >= 0 && y + dy < p.h) out[(y + dy) * p.w + x] = 1;
  return out;
}
/** A flat rug seen a little from above: wider at the near edge. */
const slab = (p: Painter, w: number, h: number, lean = 7) => p.poly([[lean, 1], [w - lean, 1], [w - 1, h - 1], [1, h - 1]]);

export const DECOR_ART: Record<string, DecorArt> = {
  ...KEEPSAKE_ART,
  ...TROPHY_ART,

  /* ---------- on the wall ---------- */
  "wa-bib": art(20, 16, (p) => {
    p.outline = "frame-2";
    p.part(p.rect(1, 1, 18, 14), "frame", soft);
    p.outline = "ink";
    p.box(3, 3, 14, 10, "white");
    p.box(3, 3, 14, 2, "red");
    p.stamp(6, 7, digit(2), { "#": "ink" });
    p.stamp(11, 7, digit(7), { "#": "ink" });
    p.dots([[4, 6], [15, 6]], "yellow-2");
  }),
  "wa-cork": art(24, 18, (p) => {
    p.part(p.rect(1, 1, 22, 16), "bark");
    p.box(3, 3, 18, 12, "capy-1");
    p.dots([[5, 13], [9, 4], [14, 13], [19, 5], [11, 9], [18, 12]], "capy");
    p.box(4, 4, 6, 6, "white");
    p.hline(5, 6, 4, "white-2");
    p.hline(5, 8, 3, "white-2");
    p.box(12, 4, 5, 4, "yellow");
    p.box(14, 9, 6, 5, "pink");
    p.box(6, 11, 5, 3, "teal");
    p.dots([[7, 4], [14, 4], [17, 9], [8, 11]], "red");
  }),
  "wa-poster": art(18, 22, (p) => {
    p.part(p.rect(1, 1, 16, 20), "white", soft);
    const view = p.rect(3, 3, 12, 13);
    p.patch(view, "sky");
    p.patch(p.ell(12, 5.5, 1.6, 1.6), "yellow", view);
    p.patch(p.ell(9, 18, 9, 4), "hill", view);
    p.box(3, 14, 12, 2, "blue");
    p.box(6, 6, 1, 9, "red");
    p.box(11, 6, 1, 9, "red");
    p.hline(3, 11, 12, "red");
    p.dots([[7, 7], [8, 8], [9, 8], [10, 7], [5, 7], [4, 8], [3, 9], [12, 7], [13, 8], [14, 9]], "red-2");
    p.hline(5, 18, 8, "red");
  }),
  "wa-clock": art(
    24,
    12,
    (p, t) => {
      p.part(p.rect(1, 1, 22, 10), "coal");
      p.box(3, 3, 18, 6, "line");
      p.stamp(5, 4, digit(3).slice(0, 5), { "#": "red" });
      if (t % 2 === 0) p.dots([[9, 5], [9, 7]], "red");
      p.stamp(11, 4, digit(5), { "#": "red" });
      p.stamp(15, 4, digit(9), { "#": "red" });
      p.dot(20, 4, "green");
    },
    { frames: 2, ms: 1000, glow: true },
  ),
  "wa-mirror": art(18, 18, (p) => {
    p.part(p.ell(9, 9, 8, 8), "gold");
    const glass = p.ell(9, 9, 5.6, 5.6);
    p.patch(glass, "sky");
    p.patch(p.or(p.limb(5, 10, 10, 5, 0.7), p.limb(9, 12, 13, 8, 0.5)), "white", glass);
  }),
  "wa-medals": art(24, 20, (p) => {
    p.part(p.rect(1, 1, 22, 2.9), "bark");
    (["red", "blue", "green", "lilac"] as const).forEach((key, i) => {
      const x = 3 + i * 5.4;
      const len = 5 + (i % 2) * 3;
      p.box(Math.round(x), 4, 3, len, key);
      p.vline(Math.round(x) + 2, 4, len, key + "-2");
      p.part(p.ell(x + 1.5, 4 + len + 2.4, 2.3, 2.3), "yellow");
      p.dot(Math.round(x + 1), 4 + len + 2, "white");
    });
  }),

  /* ---------- for the yard ---------- */
  "yd-hammock": art(44, 34, (p) => {
    // Two posts and a cloth that already knows somebody's shape.
    [3, 38].forEach((x) => p.part(p.rect(x, 6, 3.6, 27), "log"));
    p.outline = "frame-2";
    p.dots([[6, 12], [7, 13], [37, 12], [36, 13]], "white");
    p.outline = "ink";
    const cloth = p.part(p.minus(p.ell(22, 14, 16, 13), p.rect(0, 0, 44, 15)), "teal");
    for (let x = 6; x < 40; x += 8) p.patch(p.rect(x, 14, 4, 16), "white", cloth);
    p.part(p.ell(10.6, 16.6, 4.4, 2.6, 2, 24), "pink");
    for (let x = 12; x < 34; x += 3) p.dot(x, 28 - Math.round(((x - 22) / 9) ** 2), "teal-2");
  }),
  "yd-sandbox": art(44, 28, (p) => {
    p.oy = 2;
    p.part(p.poly([[7, 5], [37, 5], [42, 24], [2, 24]]), "log");
    const sand = p.poly([[9, 7], [35, 7], [38.4, 18], [5.6, 18]]);
    p.patch(sand, "sand");
    p.patch(p.or(p.ell(16, 16, 7, 2), p.ell(29, 13, 6, 1.6)), "sand-2", sand);
    // A castle, half finished.
    p.part(p.or(p.rect(27, 4, 8, 7), p.rect(26, 2, 3, 4), p.rect(33, 2, 3, 4)), "sand-2", { shade: "straw-2" });
    p.box(30, 8, 2, 3, "bark");
    p.vline(31, -1, 5, "ink");
    p.box(32, 0, 3, 2, "red");
    p.part(p.poly([[9, 5], [15, 5], [14, 11], [10, 11]]), "red");
    p.hline(2, 19, 40, "log-1");
    [12, 31].forEach((x) => p.vline(x, 20, 4, "log-2"));
  }),
  "yd-birdbath": art(
    30,
    36,
    (p, t) => {
      p.part(p.or(p.rect(12, 14, 6, 17), p.ell(15, 32, 8, 2.6)), "stone");
      p.vline(13, 16, 13, "white");
      const bowl = p.part(p.or(p.ell(15, 12, 13, 3.6), p.ell(15, 14, 8, 4)), "stone");
      p.patch(p.ell(15, 11.4, 11, 2.2), "blue", bowl);
      p.hline(t % 2 ? 8 : 10, 11, 5, "tile");
      // A small bird who bathes a lot.
      const hop = [0, 0, 1, 0, 0, 0, 2, 0][t % 8];
      p.part(p.or(p.ell(18, 7 - hop, 3.4, 3), p.ell(20.6, 4 - hop, 2.3, 2.2)), "blue", { shade: "blue-2" });
      p.part(p.poly([[15, 6 - hop], [11, 4 - hop], [14, 8 - hop]]), "blue-2", soft);
      p.dot(21, 3 - hop, "ink");
      p.dots([[23, 4 - hop], [24, 4 - hop]], "orange");
      if (hop) p.dots([[13, 8], [23, 8], [25, 6]], "sky");
    },
    { frames: 8, ms: 420 },
  ),
  "yd-pinwheel": art(
    20,
    24,
    (p, t) => {
      p.part(p.rect(9, 9, 2, 14), "white", soft);
      p.part(p.ell(10, 22.6, 4, 1.2), "green", soft);
      const turn = (t * 22.5 * Math.PI) / 180;
      (["red", "yellow", "red", "yellow"] as const).forEach((key, i) => {
        const a = turn + (i * Math.PI) / 2;
        const at = (r: number, d: number): [number, number] => [10 + Math.cos(a + d) * r, 9.5 + Math.sin(a + d) * r];
        p.part(p.poly([[10, 9.5], at(8, 0), at(6.4, 0.75)]), key, soft);
      });
      p.part(p.ell(10, 9.5, 1.5, 1.5), "white", soft);
    },
    { frames: 8, ms: 260 },
  ),
  "yd-can": art(22, 18, (p) => {
    p.part(p.limb(5, 12, 1.6, 5, 1.2), "teal");
    p.part(p.ell(2, 4.4, 2.6, 1.4, 2, -30), "teal", soft);
    p.part(p.minus(p.ell(16, 8, 5.4, 6), p.ell(15.6, 8.6, 3, 3.8)), "teal", soft);
    p.part(p.or(p.rect(5, 7, 11, 10), p.ell(10.5, 7, 5.5, 2)), "teal");
    p.patch(p.ell(10.5, 7, 4, 1), "blue-2");
    p.dots([[7, 10], [7, 11], [7, 12]], "white");
    p.part(p.ell(11.4, 12.4, 1.8, 1.8), "yellow", soft);
  }),
  "yd-gnome": art(18, 24, (p) => {
    p.part(p.or(p.ell(6, 22.4, 3, 1.4), p.ell(12, 22.4, 3, 1.4)), "bark", soft);
    p.part(p.or(p.ell(9, 17, 5.6, 5), p.rect(4, 17, 10, 4.6)), "blue");
    p.box(4, 18, 10, 1, "bark");
    p.box(8, 18, 2, 1, "yellow");
    p.part(p.or(p.ell(9, 13.4, 5, 4.4), p.poly([[4.6, 14], [13.4, 14], [9, 20]])), "white", soft);
    p.patch(p.ell(9, 10.8, 3.6, 2), "face");
    p.dots([[7, 10], [11, 10]], "ink");
    p.dots([[9, 11], [8, 11]], "snout");
    p.part(p.poly([[3.6, 9.6], [14.4, 9.6], [10, 0.6], [8.4, 1.4]]), "red");
  }),

  /* ---------- on the shelf ---------- */
  "sh-vase": art(16, 18, (p) => drawVase(p, ["tulip", "daisy", "buttercup"], false)),
  "sh-plant": art(
    14,
    14,
    (p, t) => {
      const sway = [0, 0, 1, 1, 1, 0, 0, 0, -1, -1, 0, 0][t % 12];
      p.part(p.ell(7 + sway * 0.6, 4, 1.6, 3.6), "green", soft);
      p.part(p.ell(3.4 + sway, 5.6, 1.6, 3, 2, -38 + sway * 10), "green", soft);
      p.part(p.ell(10.6 + sway, 5.6, 1.6, 3, 2, 38 + sway * 10), "green", soft);
      pot(p, 7, 8, 8, 5);
    },
    { frames: 12, ms: 520 },
  ),
  "sh-cup": art(12, 13, (p) => {
    p.stamp(0, 2, ["kk........kk", "k.k......k.k", "k.k......k.k", ".kk......kk."], { k: "ink" });
    p.part(p.poly([[2.5, 1], [9.5, 1], [8.4, 7.4], [3.6, 7.4]]), "yellow");
    p.box(5, 8, 2, 2, "yellow-2");
    p.part(p.rect(3, 10, 6, 2), "yellow");
    p.dots([[4, 2], [4, 3]], "white");
  }),
  "sh-cactus": art(12, 14, (p) => {
    p.part(p.ell(9.2, 6.4, 1.5, 2.2), "green");
    p.part(p.ell(5.6, 5.6, 2.7, 4.6, 2.6), "green");
    p.dots([[5, 3], [6, 6], [4, 7], [9, 6]], "white");
    p.dots([[5, 0], [6, 0], [5, 1]], "pink");
    pot(p, 6, 9, 8, 4);
  }),
  "sh-books": art(14, 12, (p) => {
    p.part(p.rect(1, 2, 3, 9), "red");
    p.part(p.rect(5, 1, 3, 10), "blue");
    p.part(p.rect(9, 3, 4, 8), "green");
    p.hline(1, 4, 3, "white");
    p.hline(5, 3, 3, "white");
    p.hline(5, 8, 3, "yellow");
    p.box(10, 5, 2, 2, "white");
  }),
  "sh-radio": art(16, 12, (p) => {
    p.dots([[12, 4], [13, 3], [13, 2], [14, 1], [14, 0]], "ink");
    p.part(p.rect(1, 5, 14, 6), "red");
    p.patch(p.ell(5, 8, 2.3, 2.3), "coal");
    p.dots([[4, 7], [6, 9]], "coal-1");
    p.box(9, 6, 5, 2, "cream");
    p.dot(11, 6, "red-2");
    p.dots([[10, 9], [13, 9]], "yellow");
  }),
  "sh-lava": art(
    10,
    16,
    (p, t) => {
      const glass = p.part(p.poly([[3.2, 1], [6.8, 1], [8.4, 12], [1.6, 12]]), "lilac", soft);
      const y = [9, 7, 5, 4, 6, 8][t % 6];
      p.patch(p.ell(4.6, y, 1.6, 1.9), "pink", glass);
      p.patch(p.ell(5.6, 12 - (y - 3) * 0.6, 1.9, 1.5), "pink", glass);
      p.patch(p.ell(5.2, 11.6, 2.6, 1), "pink", glass);
      p.part(p.poly([[1.6, 12], [8.4, 12], [9, 15], [1, 15]]), "coal");
      p.box(3, 0, 4, 1, "coal");
    },
    { frames: 6, ms: 900, glow: true },
  ),
  "sh-fish": art(
    15,
    12,
    (p, t) => {
      const bowl = p.part(p.ell(7.5, 6.6, 6, 4.8), "sky", soft);
      p.patch(p.rect(0, 0, 15, 4), "white", bowl);
      p.box(5, 0, 5, 1, "ink");
      p.box(5, 1, 5, 1, "white");
      const x = [4, 5, 6, 7, 6, 5][t % 6];
      const right = t % 6 < 3;
      p.stamp(x, 6, right ? ["o.oo", "oooo", "o.oo"] : ["oo.o", "oooo", "oo.o"], { o: "orange" });
      p.dot(right ? x + 3 : x, 7, "ink");
      if (t % 3 === 0) p.dot(right ? x + 5 : x - 1, 5, "white");
      p.hline(4, 10, 7, "sand-2");
    },
    { frames: 6, ms: 700 },
  ),

  /* ---------- souvenirs from the Road ---------- */
  "sv-bridge": art(18, 13, (p) => {
    p.part(p.rect(1, 10, 16, 2), "bark");
    p.stamp(0, 0, ["....rr......rr....", "....rr......rr....", "...crrc....crrc...", "..c.rr.c..c.rr.c..", ".c..rr..cc..rr..c.", "c...rr......rr...c", "rrrrrrrrrrrrrrrrrr", "dddddddddddddddddd", "....rr......rr....", "....rr......rr...."], { r: "red", c: "red-2", d: "red-2" });
  }),
  "sv-pinecone": art(10, 13, (p) => {
    p.dots([[5, 0], [5, 1]], "ink");
    p.part(p.ell(5, 7.2, 3.7, 4.8), "bark");
    p.dots([[4, 4], [6, 4], [3, 6], [5, 6], [7, 6], [4, 8], [6, 8], [3, 10], [5, 10], [7, 10]], "capy-1");
    p.dots([[4, 5], [6, 5], [3, 7], [5, 7], [7, 7], [4, 9], [6, 9]], "bark-2");
  }),
  "sv-lighthouse": art(
    11,
    18,
    (p, t) => {
      const tower = p.part(p.poly([[3.6, 6], [7.4, 6], [9, 15.4], [2, 15.4]]), "white");
      p.patch(p.rect(0, 8, 11, 2), "red", tower);
      p.patch(p.rect(0, 12, 11, 2), "red", tower);
      p.part(p.rect(3, 3, 5, 2.9), t % 2 ? "white" : "yellow", soft);
      p.part(p.poly([[2.4, 3], [8.6, 3], [5.5, 0.2]]), "red");
      p.part(p.rect(1, 15.4, 9, 1.8), "coal");
      if (t % 2) p.dots([[0, 4], [10, 4]], "yellow");
    },
    { frames: 2, ms: 1600, glow: true },
  ),
  "sv-seaglass": art(11, 13, (p) => {
    const jar = p.part(p.ell(5.5, 8, 3.8, 4.4, 3), "glass", soft);
    p.part(p.rect(3, 1, 5, 2), "bark");
    p.patch(p.rect(0, 7, 11, 6), "glass-2", jar);
    p.dots([[4, 9], [6, 10], [7, 8]], "teal");
    p.dots([[5, 8], [3, 10], [7, 10]], "green");
    p.dots([[6, 9], [4, 11]], "blue");
    p.dots([[5, 10], [3, 6]], "white");
  }),
  "sv-snowglobe": art(
    14,
    14,
    (p, t) => {
      const dome = p.part(p.ell(7, 6, 5.4, 5.4), "sky", soft);
      p.patch(p.poly([[2, 11], [7, 4], [12, 11]]), "snow-2", dome);
      p.patch(p.poly([[5, 7], [7, 4], [9, 7], [8, 6.4], [7, 7.4], [6, 6.4]]), "white", dome);
      ([[4, 2], [9, 3], [6, 5], [10, 6], [3, 6]] as const).forEach(([x, y], i) => p.patch(p.rect(x, 1 + ((y + t + i) % 8), 1, 1), "white", dome));
      p.part(p.poly([[2.6, 10.4], [11.4, 10.4], [12.4, 13], [1.6, 13]]), "red");
    },
    { frames: 8, ms: 600 },
  ),
  "sv-boat": art(16, 15, (p) => {
    p.vline(8, 1, 10, "bark-2");
    p.part(p.poly([[9.4, 2], [9.4, 9], [14, 9]]), "white");
    p.part(p.poly([[6.6, 4], [6.6, 9], [3, 9]]), "white");
    p.part(p.poly([[1.6, 10.4], [14.4, 10.4], [12, 13.4], [4, 13.4]]), "red");
    p.hline(3, 11, 10, "white");
    p.dots([[9, 0], [10, 0], [9, 1]], "red");
  }),
  "sv-grapes": art(12, 14, (p) => {
    p.dots([[6, 1], [6, 2]], "bark-2");
    p.part(p.ell(8.4, 2.6, 2.2, 1.5, 2, -20), "green");
    p.part(p.or(p.ell(3.6, 5.4, 1.9, 1.9), p.ell(8.4, 5.4, 1.9, 1.9), p.ell(6, 5, 1.9, 1.9), p.ell(4.8, 8, 1.9, 1.9), p.ell(7.2, 8, 1.9, 1.9), p.ell(6, 10.6, 1.9, 1.9)), "lilac");
    p.dots([[3, 5], [5, 4], [8, 5], [4, 7], [7, 7], [5, 10]], "white");
  }),
  "sv-halfdome": art(16, 12, (p) => {
    p.part(p.poly([[1.4, 10.6], [2.6, 7.6], [5, 4], [8, 1.8], [10.4, 1.6], [11, 10.6]]), "concrete");
    p.dots([[8, 2], [9, 2], [7, 3]], "white");
    p.vline(9, 4, 6, "concrete-2");
    p.vline(7, 6, 4, "concrete-2");
    p.part(p.poly([[11, 10.6], [12.6, 6.4], [14.4, 10.6]]), "green-2", soft);
  }),
  "sv-shell": art(14, 11, (p) => {
    p.part(p.poly([[7, 9.6], [1.4, 5], [2.6, 2.4], [5, 1.2], [9, 1.2], [11.4, 2.4], [12.6, 5]]), "shell");
    p.dots([[7, 8], [7, 6], [7, 4], [7, 2], [5, 7], [4, 5], [3, 3], [9, 7], [10, 5], [11, 3]], "shell-2");
    p.dots([[5, 2], [9, 2]], "white");
    p.part(p.rect(5.6, 8.4, 2.8, 1.6), "shell", soft);
  }),
  "sv-jelly": art(
    12,
    16,
    (p, t) => {
      p.part(p.and(p.ell(6, 6.4, 4.8, 5.6), p.rect(0, 0, 12, 7)), "teal");
      p.dots([[4, 3], [5, 2]], "white");
      [3, 5, 7, 9].forEach((x, i) => {
        for (let y = 7; y < 13; y++) p.dot(x + ((y + t + i) % 4 < 2 ? 0 : i % 2 ? 1 : -1) * (y > 8 ? 1 : 0), y, i % 2 ? "pink" : "teal-2");
      });
      p.part(p.rect(2.6, 13.4, 6.8, 1.8), "coal");
    },
    { frames: 4, ms: 800, glow: true },
  ),
  "sv-cablecar": art(16, 12, (p) => {
    p.part(p.rect(1, 3.4, 14, 6), "red");
    p.part(p.rect(0.6, 1, 14.8, 2), "cream");
    [3, 6, 9, 12].forEach((x) => p.box(x, 4, 2, 3, "sky"));
    p.hline(1, 8, 14, "yellow");
    p.part(p.ell(4, 10.4, 1.1, 1.1), "coal", soft);
    p.part(p.ell(12, 10.4, 1.1, 1.1), "coal", soft);
  }),

  /* ---------- big pieces, standing on the floor ---------- */
  "co-plant": art(30, 44, (p) => {
    const leaf = (x: number, y: number, rx: number, ry: number, deg: number) => {
      p.part(p.limb(15, 30, x, y + 2, 0.6), "green-2", soft);
      p.part(p.ell(x, y, rx, ry, 2, deg), "green");
      p.patch(p.limb(x - Math.sin((deg * Math.PI) / 180) * -ry * 0.6, y + Math.cos((deg * Math.PI) / 180) * ry * 0.6, x + Math.sin((deg * Math.PI) / 180) * -ry * -0.6, y - Math.cos((deg * Math.PI) / 180) * ry * 0.6, 0.4), "green-2");
    };
    leaf(5.6, 23, 3.6, 6, -58);
    leaf(24.4, 22, 3.6, 6, 58);
    leaf(8, 12, 4.6, 8, -24);
    leaf(22, 11, 4.6, 8, 24);
    leaf(15, 7, 4.6, 6.4, 0);
    pot(p, 15, 30, 13, 13);
  }),
  "co-beanbag": art(38, 25, (p) => {
    p.part(p.or(p.ell(19, 16, 17, 7.6), p.ell(18, 10.4, 11.4, 8.4)), "teal", { depth: 3 });
    p.patch(p.ell(17, 9.4, 6.4, 2.2), "teal-2");
    p.patch(p.ell(17, 8.6, 6.4, 2), "teal");
    p.dots([[9, 8], [10, 7], [11, 6]], "white");
    p.dots([[27, 14], [29, 16], [30, 18]], "teal-2");
  }),
  "co-fridge": art(24, 41, (p) => {
    p.box(4, 38, 3, 3, "coal");
    p.box(17, 38, 3, 3, "coal");
    p.part(p.rect(2, 1, 20, 37), "snow", { depth: 2 });
    p.hline(3, 13, 18, "snow-2");
    p.hline(3, 14, 18, "white");
    p.box(18, 6, 2, 5, "coal-1");
    p.box(18, 17, 2, 8, "coal-1");
    p.box(5, 5, 2, 2, "red");
    p.box(9, 8, 2, 2, "yellow");
    p.box(5, 18, 6, 5, "sky");
    p.box(6, 21, 4, 2, "hill");
    p.dot(13, 19, "teal");
    p.stamp(6, 27, ["k.k", ".k.", "k.k"], { k: "pink" });
  }),
  "co-tent": art(44, 40, (p) => {
    p.patch(p.or(p.limb(22, 5, 17, 0, 0.7), p.limb(22, 5, 27, 0, 0.7)), "bark-2");
    const cloth = p.part(p.poly([[22, 3], [41.4, 38], [2.6, 38]]), "cream");
    for (let x = 0; x < 44; x++) p.patch(p.rect(x, 27 + (Math.floor(x / 3) % 2), 1, 3), "red", cloth);
    p.patch(p.rect(0, 33, 44, 1), "teal", cloth);
    p.part(p.poly([[22, 15], [30, 38], [14, 38]]), "bark-2", soft);
    p.part(p.poly([[22, 15], [17, 38], [14, 38]]), "cream");
    p.dots([[21, 9], [23, 9]], "red");
    p.part(p.poly([[27, 0.4], [32, 2], [27, 3.6]]), "yellow", soft);
  }),
  "co-treadmill": art(44, 34, (p) => {
    p.part(p.limb(36, 26, 39, 8, 1.2), "metal-2", soft);
    p.part(p.limb(37, 12, 26, 15, 1), "metal-2", soft);
    p.part(p.rect(31, 3, 11, 6.4), "coal");
    p.box(33, 4, 7, 3, "teal");
    p.dots([[34, 5], [36, 5], [38, 5]], "white");
    p.part(p.poly([[3, 24], [40, 22], [42, 30], [2, 31]]), "coal", { depth: 2 });
    p.patch(p.poly([[5, 24.6], [38, 22.8], [38.6, 25], [4.6, 26.6]]), "coal-1");
    for (let x = 8; x < 38; x += 5) p.dot(x, 25, "coal");
    p.box(4, 31, 3, 2, "line");
    p.box(37, 30, 3, 3, "line");
    p.hline(10, 29, 22, "yellow");
  }),
  "co-beach": art(38, 50, (p) => {
    const frond = (x: number, y: number, rx: number, ry: number, deg: number) => p.part(p.ell(x, y, rx, ry, 2, deg), "green");
    frond(9, 20, 9, 2.8, -52);
    frond(31, 20, 9, 2.8, 52);
    p.part(p.limb(19, 41, 20.4, 16, 2), "ear");
    [22, 27, 32, 37].forEach((y) => p.hline(18, y, 4, "ear-2"));
    frond(10, 10, 10, 3, -22);
    frond(30, 10, 10, 3, 22);
    frond(20.4, 6, 3.2, 6.4, 0);
    p.part(p.ell(18, 16.6, 2, 2), "bark");
    p.part(p.ell(22.6, 17, 2, 2), "bark");
    pot(p, 19.4, 40, 13, 9, "straw");
  }),
  "co-cabin": art(
    28,
    46,
    (p, t) => {
      p.part(p.rect(11, 1, 6, 21), "coal");
      p.hline(11, 8, 6, "coal-1");
      p.box(5, 40, 3, 5, "line");
      p.box(20, 40, 3, 5, "line");
      p.part(p.ell(14, 31, 11.4, 9.6, 4), "coal", { depth: 2 });
      p.part(p.rect(2, 20, 24, 2.9), "coal-1", soft);
      const door = p.part(p.rect(8, 26.4, 12, 8.4), "orange", soft);
      const f = t % 3;
      p.patch(p.poly([[9, 35], [11 + f, 29], [13, 33], [15, 28 + f], [17, 32], [19 - f, 30], [20, 35]]), "yellow", door);
      p.patch(p.poly([[12, 35], [14, 31 + f], [16, 35]]), "white", door);
      p.dot(22, 31, "coal-1");
    },
    { frames: 3, ms: 240, glow: true },
  ),
  "co-loft": art(
    24,
    50,
    (p) => {
      p.part(p.ell(10, 46.6, 7, 2.2), "coal");
      p.part(p.rect(9, 12, 2, 34), "metal-2", soft);
      p.box(7, 12, 6, 2, "yellow");
      p.part(p.poly([[5, 1.4], [15, 1.4], [19, 12], [1, 12]]), "cream");
      p.hline(4, 9, 13, "cream-2");
      p.dots([[14, 16], [14, 17], [14, 18], [14, 19]], "ink");
      p.dot(14, 20, "yellow-2");
    },
    { glow: true },
  ),
  "co-wine": art(30, 31, (p) => {
    const body = p.part(p.ell(15, 16, 12.4, 13.6, 3), "ear", { depth: 2 });
    [9, 15, 21].forEach((x) => p.patch(p.rect(x, 2, 1, 28), "ear-2", body));
    p.patch(p.rect(0, 6, 30, 2), "coal-1", body);
    p.patch(p.rect(0, 24, 30, 2), "coal-1", body);
    p.patch(p.ell(15, 4, 9.4, 1.8), "ear-1", body);
    p.box(10, 12, 10, 7, "cream");
    p.stamp(12, 13, ["..gg..", ".pppp.", ".pppp.", "..pp..", "..p..."], { g: "green-2", p: "lilac-2" });
    p.dot(22, 15, "coal");
  }),
  "co-green": art(34, 50, (p) => {
    p.part(p.rect(16, 26, 2.4, 15), "bark");
    p.part(p.or(p.ell(17, 15, 13.6, 12.4), p.ell(8, 21, 6, 6), p.ell(26, 21, 6, 6)), "green", { depth: 3 });
    p.dots([[9, 9], [10, 8], [12, 7], [22, 6], [24, 8], [7, 17], [16, 12], [27, 16]], "hill");
    ([[9, 15], [21, 9], [25, 21], [14, 22], [17, 4.6]] as const).forEach(([x, y]) => p.part(p.ell(x, y, 2, 2.4), "yellow"));
    pot(p, 17.2, 39, 14, 10, "terra");
  }),
  "co-space": art(
    28,
    48,
    (p, t) => {
      p.part(p.poly([[8, 28], [1.6, 43], [9, 40]]), "red");
      p.part(p.poly([[20, 28], [26.4, 43], [19, 40]]), "red");
      p.part(p.rect(11, 39, 6, 4.4), "coal-1", soft);
      const body = p.part(p.ell(14, 22, 7.4, 19, 2.4), "snow");
      p.patch(p.rect(0, 0, 28, 12), "red", body);
      p.patch(p.rect(0, 12, 28, 1), "red-2", body);
      p.part(p.ell(14, 21, 3.2, 3.2), "sky", soft);
      p.dot(13, 20, "white");
      p.patch(p.rect(0, 33, 28, 2), "teal", body);
      p.dot(14, 29, t % 2 ? "yellow" : "red");
      p.part(p.rect(6, 43.6, 16, 3), "metal-2", soft);
    },
    { frames: 2, ms: 1200, glow: true },
  ),
  "co-pool": art(
    44,
    18,
    (p, t) => {
      p.part(p.or(p.rect(1, 7, 42, 5), p.ell(22, 11.4, 21, 6, 2.6)), "teal", { depth: 2 });
      p.part(p.ell(22, 6.6, 21, 5.6, 2.4), "teal", soft);
      const water = p.ell(22, 6.8, 18.4, 3.9, 2.4);
      p.patch(p.ell(22, 6.8, 19.4, 4.7, 2.4), "teal-2");
      p.patch(water, "sky");
      ([[9, 6], [25, 5], [17, 9], [31, 8]] as const).forEach(([x, y], i) => p.patch(p.rect(x + ((t + i) % 2) * 2, y, 5, 1), "white", water));
      // Fish swim around the outside.
      [7, 20, 33].forEach((x) => p.stamp(x, 13, ["f.ff.", "fffkf", "f.ff."], { f: "yellow", k: "ink" }));
    },
    { frames: 2, ms: 900 },
  ),
  "co-ballpit": art(44, 24, (p) => {
    p.part(p.ell(22, 9, 21, 7.4, 2.8), "blue", soft);
    const inside = p.ell(22, 9, 18.6, 5.6, 2.8);
    p.patch(inside, "blue-2");
    const keys = ["red", "yellow", "teal", "pink", "green", "orange"];
    for (let r = 0, n = 0; r < 4; r++)
      for (let x = 3 + (r % 2) * 3; x < 42; x += 6, n++) {
        const key = keys[(n * n + n * 2 + r * 4) % 6];
        const ball = p.and(p.ell(x, 3.6 + r * 3.2, 2.9, 2.9), inside);
        p.patch(ball, key + "-2");
        p.patch(p.ell(x - 0.4, 3.2 + r * 3.2, 2.3, 2.3), key, ball);
        p.patch(p.rect(x - 2, 2 + r * 3.2, 1, 1), "white", ball);
      }
    // The padded wall in front.
    const wall = p.part(p.minus(p.or(p.rect(1, 9, 42, 8), p.ell(22, 16.6, 21, 6.4, 2.8)), p.ell(22, 9, 18.6, 5.8, 2.8)), "blue", { depth: 2 });
    [10, 21, 32].forEach((x) => p.patch(p.rect(x, 15, 1, 8), "blue-2", wall));
    p.dots([[3, 11], [4, 12], [15, 18], [26, 18]], "white");
  }),
  "co-bookcase": art(30, 47, (p) => {
    p.part(p.rect(1, 1, 28, 44), "log", { depth: 2 });
    const spines: Array<[number, number, string, number]> = [
      [4, 0, "red", 8], [7, 0, "cream", 7], [10, 0, "teal", 9], [13, 0, "yellow", 7], [21, 0, "lilac", 8], [24, 0, "green", 9],
      [4, 1, "blue", 9], [7, 1, "blue", 9], [15, 1, "pink", 7], [18, 1, "orange", 9], [21, 1, "teal", 8], [24, 1, "red", 8],
      [4, 2, "green", 8], [10, 2, "yellow", 9], [13, 2, "lilac", 7], [16, 2, "red", 9], [19, 2, "cream", 8],
    ];
    [0, 1, 2].forEach((r) => p.box(3, 4 + r * 13, 24, 11, "log-2"));
    spines.forEach(([x, r, key, h]) => {
      const y = 4 + r * 13 + 11 - h;
      p.box(x, y, 3, h, key);
      p.vline(x + 2, y, h, key + "-2");
      p.hline(x, y + 2, 2, "white");
    });
    // A medal, a tiny plant and a globe between them.
    p.dots([[17, 13], [18, 13], [17, 12], [18, 12]], "yellow");
    p.stamp(10, 24, [".gg.", "gggg", ".oo.", ".oo."], { g: "green", o: "orange" });
    p.stamp(23, 34, [".bb.", "bgbb", "bggb", ".bb.", ".kk."], { b: "blue", g: "green", k: "bark-2" });
    p.box(3, 45, 3, 2, "line");
    p.box(24, 45, 3, 2, "line");
  }),
  "rb-arch": art(44, 49, (p) => {
    // Air-filled, like the one you run through.
    const arch = p.part(p.minus(p.or(p.ell(22, 17, 21, 16, 3), p.rect(1, 17, 42, 31)), p.or(p.ell(22, 24, 11.6, 12, 2.6), p.rect(10.4, 24, 23.2, 30))), "blue", { depth: 2 });
    [22, 30, 38].forEach((y) => p.patch(p.rect(0, y, 44, 1), "blue-2", arch));
    p.box(5, 5, 34, 7, "white");
    p.hline(5, 11, 34, "white-2");
    p.stamp(8, 6, ["###.#.#..#.#..##.#.#", "#...#.##.#.#.#...#.#", "##..#.#.##.#..#..###", "#...#.#..#.#...#.#.#", "#...#.#..#.#.##..#.#"], { "#": "ink" });
    [0, 1, 2, 3, 4].forEach((i) => p.box(30 + (i % 2), 6 + i, 1, 1, "ink"));
    for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) if ((x + y) % 2) p.dot(31 + x, 6 + y, "coal");
    p.box(3, 43, 6, 3, "yellow");
    p.box(35, 43, 6, 3, "yellow");
  }),
  "rb-trophy": art(
    30,
    46,
    (p, t) => {
      p.part(p.rect(1, 1, 28, 42), "bark", { depth: 2 });
      p.box(4, 4, 22, 34, "space");
      [4, 16, 28].forEach((y) => p.hline(4, y + 10, 22, "log"));
      const cup = (x: number, y: number, key: string) => p.stamp(x, y, ["ggggggg", "g.ggg.g", ".ggggg.", "..ggg..", "...g...", "..kkk.."], { g: key, k: "coal-1" });
      cup(6, 8, "yellow");
      cup(16, 8, "metal");
      const medal = (x: number, y: number, key: string) => p.stamp(x, y, ["b...b", ".b.b.", "..b..", ".ggg.", "ggggg", ".ggg."], { b: "blue", g: key });
      medal(6, 18, "yellow");
      medal(13, 18, "orange");
      medal(20, 18, "metal");
      cup(6, 32, "orange");
      cup(16, 32, "yellow");
      // Light walks over the glass.
      ([[7, 8], [17, 8], [8, 22], [22, 22], [17, 32], [7, 32]] as const).forEach(([x, y], i) => i % 3 === t && p.dot(x, y, "white"));
      p.box(3, 43, 3, 2, "line");
      p.box(24, 43, 3, 2, "line");
      p.dot(26, 22, "yellow-2");
    },
    { frames: 3, ms: 800, glow: true },
  ),

  /* ---------- toys: small things on the floor ---------- */
  "ty-box": art(24, 16, (p) => {
    p.part(p.poly([[4, 1.4], [20, 1.4], [22.4, 6], [1.6, 6]]), "log-2", soft);
    p.part(p.rect(2, 5.4, 20, 10), "capy", { depth: 2 });
    p.part(p.poly([[2, 5.4], [0.6, 9.4], [5, 9.4], [6, 5.4]]), "capy-1", soft);
    p.part(p.poly([[22, 5.4], [23.4, 9.4], [19, 9.4], [18, 5.4]]), "capy-1", soft);
    p.box(11, 6, 2, 9, "straw");
    p.stamp(14, 10, ["r.r", "rrr", ".r."], { r: "red" });
  }),
  "ty-ball": art(9, 9, (p) => p.stamp(0, 0, PROPS.toyball.rows, PROPS.toyball.map)),
  "ty-yarn": art(9, 9, (p) => p.stamp(0, 0, PROPS.yarn.rows, PROPS.yarn.map)),
  "ty-fern": art(24, 22, (p) => {
    // Every frond goes up from the middle and hangs over at its tip.
    const fronds = ([[2.4, 9, 6, 3], [21.6, 9, 18, 3], [6, 3.4, 9, 1.6], [18, 3.4, 15, 1.6], [12, 1.6, 12, 4]] as const).map(([x, y, bx, by]) => p.or(p.limb(12, 13, bx, by + 1, 1.1), p.limb(bx, by + 1, x, y, 1.1)));
    const all = p.part(p.or(...fronds), "green", soft);
    ([[2.4, 9, 6, 3], [21.6, 9, 18, 3]] as const).forEach(([x, y, bx, by]) => p.patch(p.or(p.limb(12, 13, bx, by + 1.6, 0.3), p.limb(bx, by + 1.6, x, y, 0.3)), "green-2", all));
    p.patch(p.limb(12, 13, 12, 3, 0.3), "green-2", all);
    pot(p, 12, 13, 10, 8, "terra");
  }),
  "ty-pot": art(16, 22, (p) => {
    p.vline(7, 7, 8, "green-2");
    p.vline(4, 9, 5, "green-2");
    p.vline(11, 9, 5, "green-2");
    const bloom = (x: number, y: number, key: string) => {
      p.part(p.or(p.ell(x, y - 1.8, 1.7, 1.6), p.ell(x, y + 1.8, 1.7, 1.6), p.ell(x - 1.9, y, 1.6, 1.7), p.ell(x + 1.9, y, 1.6, 1.7)), key, soft);
      p.box(x - 1, y - 1, 2, 2, "yellow");
    };
    bloom(3.6, 8, "pink");
    bloom(12.4, 8, "lilac");
    bloom(8, 4, "red");
    p.part(p.ell(5, 13, 2.4, 1.2, 2, 20), "green", soft);
    p.part(p.ell(11, 13, 2.4, 1.2, 2, -20), "green", soft);
    pot(p, 8, 14, 11, 7.4, "blue");
    p.dots([[5, 18], [8, 18], [11, 18]], "white");
  }),
  "ty-cushion": art(24, 10, (p) => {
    p.part(p.or(p.ell(12, 5.2, 9.6, 4, 2.2), p.ell(3, 7.6, 2, 1.4), p.ell(21, 7.6, 2, 1.4)), "lilac", { depth: 3 });
    p.dots([[11, 4], [12, 4], [10, 3], [13, 3], [8, 3], [15, 3]], "lilac-2");
    p.dots([[2, 8], [21, 8]], "yellow");
    p.dots([[6, 3], [7, 2], [5, 4]], "white");
  }),
  "rb-umbrella": art(18, 22, (p) => {
    p.part(p.poly([[3.4, 4], [8.6, 2.6], [9.6, 15], [6, 15]]), "red");
    p.part(p.poly([[10, 3.4], [14.6, 5.4], [12.4, 15], [9, 15]]), "teal");
    p.part(p.limb(5.6, 3, 5, 0.6, 0.5), "bark", soft);
    p.part(p.limb(12.8, 4, 13.6, 1.4, 0.5), "bark", soft);
    p.part(p.poly([[3, 12], [15, 12], [14, 21], [4, 21]]), "blue");
    p.stamp(6, 14, ["..w..", ".www.", "wwyww", ".www.", "..w.."], { w: "white", y: "yellow" });
  }),
  "rb-lantern": art(
    16,
    22,
    (p, t) => {
      p.part(p.or(p.poly([[8, 1], [15, 8], [8, 17], [1, 8]]), p.poly([[8, 4], [13, 14], [3, 14]])), "yellow", soft);
      p.patch(p.ell(8, 9, 3.4, 3.8), "white");
      p.patch(p.ell(8, 9.6, 1.5 + (t % 2) * 0.5, 2.4), "orange");
      p.dots([[8, 2], [2, 8], [13, 8]], "yellow-2");
      p.part(p.rect(4, 17, 8, 3), "coal", soft);
      p.part(p.rect(3, 19, 10, 2), "coal", soft);
    },
    { frames: 2, ms: 700, glow: true },
  ),
  "rb-picnic": art(24, 20, (p) => {
    const cloth = p.poly([[4, 10], [20, 10], [23.6, 19], [0.4, 19]]);
    p.part(cloth, "white", soft);
    for (let y = 10; y < 19; y += 2) for (let x = 0; x < 24; x += 4) p.patch(p.rect(x + (((y - 10) / 2) % 2) * 2, y, 2, 2), "red", p.and(cloth, p.poly([[5, 11], [19, 11], [22, 18], [2, 18]])));
    p.part(p.minus(p.ell(9, 6.6, 5, 5.4), p.ell(9, 7, 3.6, 4)), "bark", soft);
    p.part(p.rect(3, 7, 12, 7), "straw");
    for (let y = 8; y < 13; y += 2) for (let x = 4; x < 14; x += 3) p.dot(x + ((y / 2) % 2), y, "straw-2");
    p.part(p.ell(18, 14, 2.4, 2.2), "red");
    p.dots([[18, 11], [19, 11]], "green");
  }),

  /* ---------- on the window sill ---------- */
  "si-chime": art(
    14,
    22,
    (p, t) => {
      // One pipe swings, then it hangs still, then another.
      p.vline(7, 0, 3, "bark-2");
      p.part(p.rect(1.6, 3, 11, 2), "log", soft);
      [2, 5, 8, 11].forEach((x, i) => {
        const h = [9, 11, 10, 8][i];
        const o = t % 2 === 0 && i === t + 1 ? 1 : 0;
        p.dot(x, 6, "bark-2");
        p.vline(x + o, 7, h - 1, "metal");
        p.dot(x + o, 7 + h - 1, "metal-2");
      });
      p.stamp(5, 18, [".p.", "ppp", ".p."], { p: "pink" });
    },
    { frames: 4, ms: 900 },
  ),
  "si-feeder": art(
    20,
    22,
    (p, t) => {
      p.vline(8, 0, 3, "bark-2");
      p.part(p.poly([[8, 2], [15, 7.6], [1.6, 7.6]]), "red", soft);
      p.part(p.rect(4, 7.6, 9, 7), "glass", soft);
      p.box(5, 10, 7, 4, "straw");
      p.dots([[6, 11], [9, 12], [11, 11]], "bark");
      p.part(p.rect(1.6, 14.6, 14, 2), "log", soft);
      // Someone comes by now and then.
      if (t > 5) p.stamp(11, t % 2 ? 10 : 9, [".bbb..", "bkbbb.", "obbbbb", ".wwb.b"].map((r) => r), { b: "blue", k: "ink", o: "orange", w: "white" });
    },
    { frames: 10, ms: 800 },
  ),
  "sv-surfboard": art(18, 50, (p) => {
    const board = p.part(p.ell(9, 25, 5.6, 23.4, 2.6, 5), "teal");
    p.patch(p.limb(11, 3, 7, 47, 0.7), "white", board);
    p.patch(p.rect(0, 31, 18, 3), "yellow", board);
    p.patch(p.rect(0, 12, 18, 2), "pink", board);
  }),
  "sv-pumpkin": art(26, 19, (p) => {
    p.part(p.rect(11.6, 1.4, 2.6, 4), "green-2", soft);
    p.part(p.or(p.ell(7, 11.6, 5.4, 6), p.ell(19, 11.6, 5.4, 6), p.ell(13, 11.4, 6.4, 6.6)), "orange", { depth: 2 });
    p.patch(p.or(p.limb(8.6, 7, 8, 16, 0.4), p.limb(17.4, 7, 18, 16, 0.4)), "orange-2");
    p.dots([[5, 8], [6, 7], [12, 6]], "yellow");
  }),

  /* ---------- rugs ---------- */
  "rg-home": art(80, 24, (p) => {
    lay(p, p.ell(40, 12, 38.4, 11), "rug", "shell-2");
    p.patch(p.minus(p.ell(40, 11.4, 33, 8.4), p.ell(40, 11.4, 30.6, 7.2)), "rug-2");
  }),
  "rg-heart": art(64, 28, (p) => {
    const heart = p.or(p.ell(19, 9.6, 14.6, 8.4), p.ell(45, 9.6, 14.6, 8.4), p.poly([[5.6, 13], [58.4, 13], [32, 27]]));
    lay(p, heart, "red", "red-2");
    p.patch(p.or(p.ell(20, 9, 9, 4.6), p.ell(44, 9, 9, 4.6), p.poly([[12, 11], [52, 11], [32, 21]])), "blush", heart);
    p.patch(p.ell(14, 7, 3, 1.4), "white", heart);
  }),
  "rg-sun": art(86, 28, (p) => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const [c1, s1] = [Math.cos(a - 0.17), Math.sin(a - 0.17)];
      const [c2, s2] = [Math.cos(a + 0.17), Math.sin(a + 0.17)];
      p.patch(p.poly([[43 + c1 * 28, 14 + s1 * 8.6], [43 + c * 41, 14 + s * 13], [43 + c2 * 28, 14 + s2 * 8.6]]), "orange");
    }
    lay(p, p.ell(43, 14, 29, 9.4), "yellow", "yellow-2");
    p.patch(p.minus(p.ell(43, 13.6, 23, 7), p.ell(43, 13.6, 21, 6)), "gold-1");
  }),
  "rg-paw": art(80, 24, (p) => {
    lay(p, p.ell(40, 12, 38.4, 11), "cream", "cream-2");
    p.patch(p.ell(40, 15.4, 9.4, 4.2), "capy");
    ([[26, 10.4], [35, 6.4], [45, 6.4], [54, 10.4]] as const).forEach(([x, y]) => p.patch(p.ell(x, y, 4, 2.3), "capy"));
  }),
  "rg-rainbow": art(80, 24, (p) => {
    lay(p, p.ell(40, 12, 38.4, 11), "red", "red-2");
    (["orange", "yellow", "green", "blue", "lilac", "white"] as const).forEach((key, i) => p.patch(p.ell(40, 11.6, 33.4 - i * 5.4, 9.4 - i * 1.5), key));
  }),
  "rg-finish": art(80, 22, (p) => {
    const m = slab(p, 80, 22);
    lay(p, m, "white", "coal-1");
    for (let y = 1; y < 21; y++)
      for (let x = 0; x < 80; x++) {
        // Squares get wider towards the near edge, like the rug.
        const row = Math.floor((y - 1) / 5);
        const half = 33 + (y / 21) * 6;
        const col = Math.floor(((x - 40) / half) * 5 + 5);
        if ((row + col) % 2 === 0) p.patch(p.rect(x, y, 1, 1), "coal", m);
      }
    p.patch(p.minus(m, shift(p, m, -1)), "coal-1");
  }),
  "rg-beach": art(76, 22, (p) => {
    const m = slab(p, 76, 22);
    lay(p, m, "white", "teal-2");
    for (let x = 0; x < 76; x++) {
      const band = Math.floor(x / 6) % 4;
      if (band !== 1 && band !== 3) p.patch(p.rect(x, 0, 1, 20), band ? "yellow" : "teal", m);
    }
    for (let x = 3; x < 76; x += 4) p.dot(x, 21, "white");
  }),
  "rg-cabin": art(76, 22, (p) => {
    const m = slab(p, 76, 22);
    lay(p, m, "red", "red-2");
    for (let x = 6; x < 76; x += 12) p.patch(p.rect(x, 0, 4, 22), "red-2", m);
    for (let y = 4; y < 22; y += 7) p.patch(p.rect(0, y, 76, 3), "red-2", m);
    for (let x = 6; x < 76; x += 12) for (let y = 4; y < 22; y += 7) p.patch(p.rect(x, y, 4, 3), "soot", m);
    for (let x = 0; x < 76; x += 12) p.patch(p.rect(x, 0, 1, 22), "cream", m);
  }),
  "rg-loft": art(86, 25, (p) => {
    const cloud = p.or(p.ell(43, 14, 31, 9.4), p.ell(19, 15, 15, 7.4), p.ell(67, 15, 15, 7.4), p.ell(31, 8.4, 13, 6.4), p.ell(54, 8, 13, 6.4));
    lay(p, cloud, "white", "concrete-2");
    p.patch(p.or(p.ell(30, 12, 9, 1.2), p.ell(56, 15, 11, 1.2), p.ell(40, 18.4, 8, 1)), "trim-2", cloud);
  }),
  "rg-wine": art(80, 24, (p) => {
    lay(p, p.ell(40, 12, 38.4, 11), "lilac", "lilac-2");
    p.patch(p.minus(p.ell(40, 11.4, 34, 8.8), p.ell(40, 11.4, 32, 7.8)), "green");
    ([[34, 9], [40, 8], [46, 9], [37, 12], [43, 12], [40, 15.4]] as const).forEach(([x, y]) => p.patch(p.ell(x, y, 3.2, 1.9), "lilac-2"));
    p.patch(p.ell(47, 5.6, 3, 1.2), "green-2");
  }),
  "rg-green": art(86, 26, (p) => {
    const leaf = p.and(p.ell(43, 3, 46, 21), p.ell(43, 23, 46, 21));
    lay(p, leaf, "green", "green-2");
    p.patch(p.rect(6, 12, 74, 1), "green-2", leaf);
    for (let x = 14; x < 76; x += 9) {
      p.patch(p.limb(x, 12.4, x + 6, 5, 0.4), "green-2", leaf);
      p.patch(p.limb(x, 12.4, x + 6, 20, 0.4), "green-2", leaf);
    }
    p.patch(p.limb(2, 14, 8, 12.6, 0.8), "green-2");
  }),
  "rg-space": art(74, 24, (p) => {
    lay(p, p.ell(37, 12, 35.4, 11), "trim-2", "snow-2");
    ([[22, 9, 6, 2.6], [46, 15, 8, 3.2], [53, 6.4, 4.4, 1.9], [30, 17, 3.4, 1.5], [12, 13, 3, 1.4], [62, 12, 3, 1.4]] as const).forEach(([x, y, rx, ry]) => {
      p.patch(p.ell(x, y, rx, ry), "snow-2");
      p.patch(p.ell(x, y + 0.8, rx - 1, ry - 0.7), "concrete");
    });
  }),
};

/* ---------- lights: they hang across the whole room ---------- */

export interface LightsArt {
  frames?: number;
  ms?: number;
  glow?: boolean;
  /** `w`: the room's width. The picture is `FIT.lights.h` high. */
  draw: (p: Painter, w: number, t: number) => void;
}
/** A string pinned at both walls and in the middle, sagging in between. */
const sag = (x: number, w: number, deep = 6) => 2 + Math.round(deep * Math.sin(Math.PI * ((x % (w / 2)) / (w / 2))));
export const LIGHTS_ART: Record<string, LightsArt> = {
  "li-bunting": {
    draw(p, w) {
      for (let x = 0; x < w; x++) p.dot(x, sag(x, w), "bark-2");
      for (let x = 3, i = 0; x + 6 < w; x += 9, i++) {
        const y = sag(x + 3, w);
        p.part(p.poly([[x, y + 1], [x + 6, y + 1], [x + 3, y + 8]]), ["red", "yellow", "teal", "pink", "green"][i % 5], soft);
      }
    },
  },
  "li-string": {
    frames: 2,
    ms: 900,
    glow: true,
    draw(p, w, t) {
      for (let x = 0; x < w; x++) p.dot(x, sag(x, w), "coal-1");
      for (let x = 4, i = 0; x < w - 2; x += 8, i++) {
        const y = sag(x, w);
        const key = ["yellow", "pink", "teal"][i % 3];
        p.dot(x, y + 1, "coal");
        p.box(x - 1, y + 2, 3, 3, key);
        p.dot(x, y + 5, key + "-2");
        // Every other bulb is the bright one, and they take turns.
        if ((i + t) % 2 === 0) p.dot(x, y + 3, "white");
      }
    },
  },
  "rb-garland": {
    glow: true,
    draw(p, w) {
      for (let x = 0; x < w; x++) p.dot(x, sag(x, w), "blue-2");
      const n = Math.max(4, Math.round(w / 22));
      for (let i = 0; i < n; i++) {
        const x = Math.round(((i + 0.5) / n) * w);
        const y = sag(x, w);
        const key = ["yellow", "metal", "orange"][i % 3];
        p.stamp(x - 4, y, ["krrk.kssk", ".krrkssk.", ".krrsssk.", "..krssk..", "..kgggk..", ".kgwgggk.", "kgwgGgggk", "kggGgGgdk", "kgggGggdk", ".kgggddk.", "..kkkkk.."], { k: "ink", r: i % 2 ? "red" : "blue", s: i % 2 ? "red-2" : "blue-2", g: key, G: key + "-2", d: key + "-2", w: "white" });
      }
    },
  },
  "li-lantern": {
    glow: true,
    draw(p, w) {
      for (let x = 0; x < w; x++) p.dot(x, sag(x, w, 4), "bark-2");
      const n = Math.max(3, Math.round(w / 30));
      for (let i = 0; i < n; i++) {
        const x = Math.round(((i + 0.5) / n) * w);
        const y = sag(x, w, 4);
        const key = ["red", "orange", "yellow", "pink"][i % 4];
        p.vline(x, y + 1, 2, "bark-2");
        p.part(p.ell(x + 0.5, y + 8.6, 4.6, 5), key);
        p.box(x - 1, y + 3, 3, 1, "coal");
        p.box(x - 1, y + 13, 3, 1, "coal");
        p.vline(x - 2, y + 6, 6, key + "-2");
        p.vline(x + 2, y + 6, 6, key + "-2");
        p.dot(x, y + 15, "red");
      }
    },
  },
  "li-disco": {
    frames: 4,
    ms: 380,
    glow: true,
    draw(p, w, t) {
      const cx = Math.round(w / 2);
      p.vline(cx, 0, 7, "coal-1");
      const ball = p.part(p.ell(cx + 0.5, 15, 7.4, 7.4), "metal");
      for (let y = 8; y < 23; y += 2) for (let x = cx - 8; x < cx + 9; x += 2) p.patch(p.rect(x + ((y / 2) % 2), y, 1, 1), (x + y + t * 2) % 6 < 2 ? "white" : "metal-2", ball);
      // Spots of colored light wander over the wall.
      (["pink", "teal", "yellow", "lilac", "pink", "teal"] as const).forEach((key, i) => {
        const a = ((i * 60 + t * 15) * Math.PI) / 180;
        const x = Math.round(cx + Math.cos(a) * (16 + (i % 2) * 14));
        const y = Math.round(13 + Math.sin(a) * 9);
        if (x > 1 && x < w - 2 && y > 0 && y < FIT.lights.h - 2) p.box(x, y, 2, 2, key);
      });
    },
  },
};

/* ---------- one way in, for every kind ---------- */

/** There's a picture for this piece: only then may the room or a tray show it. */
/** What stands on the floor without being a piece of the room: the pet's bowl, and its bag when it's about to leave. */
/** `lit`: burning, blown out, or no candles any more. */
function cake(p: Painter, t: number, lit: boolean | undefined) {
  p.part(p.ell(15, 30, 14, 2.6), "blue", soft);
  p.part(p.rect(3, 19, 24, 10), "pink", { depth: 2 });
  p.part(p.rect(7, 11, 16, 8), "white", { depth: 2 });
  for (let x = 3, i = 0; x < 27; x += 4, i++) p.box(x, 19, 3, 2 + (i % 2), "white");
  for (let x = 7, i = 0; x < 23; x += 4, i++) p.box(x, 11, 3, 1 + (i % 2), "lilac");
  p.dots([[6, 25], [12, 26], [18, 25], [24, 26]], "yellow");
  p.dots([[10, 15], [15, 16], [20, 15]], "red");
  if (lit === undefined) return;
  [10, 15, 20].forEach((x, i) => {
    p.box(x - 1, 6, 2, 5, ["teal", "yellow", "red"][i]);
    if (lit) {
      const up = (i + t) % 2;
      p.part(p.ell(x, 3.4 - up * 0.4, 1.3, 2 + up * 0.5), "orange", { shade: false, outline: false });
      p.dot(x - 1, 4, "yellow");
    } else if (t < 3) p.dots([[x - 1 + ((t + i) % 2), 4 - t], [x - ((t + i) % 2), 3 - t]], "white-2");
  });
}
export const PROP_ART: Record<string, DecorArt> = {
  bowl: art(16, 9, (p) => {
    p.part(p.poly([[1, 2], [15, 2], [13, 8], [3, 8]]), "blue");
    p.part(p.ell(8, 2.6, 6.4, 1.6), "blue-2", soft);
    p.hline(4, 6, 3, "white");
  }),
  /** Out for guests: what's on it is an item, drawn on top. */
  plate: art(24, 8, (p) => {
    p.part(p.ell(12, 4, 11, 3), "blue", soft);
    p.patch(p.ell(12, 3.4, 8.6, 1.8), "white");
    p.dots([[2, 4], [5, 6], [9, 6], [14, 6], [18, 6], [21, 4]], "white");
  }),
  /** Left where a friend sat: a little pouch, with a coin peeking out. */
  parcel: art(14, 14, (p) => {
    p.part(p.poly([[4, 1.2], [10, 1.2], [8.6, 5], [5.4, 5]]), "lilac", soft);
    p.part(p.ell(7, 8.6, 5.4, 4.4, 2.5), "lilac", { depth: 2 });
    p.hline(5, 4, 4, "yellow");
    p.dots([[9, 5], [10, 6]], "yellow");
    p.part(p.ell(10, 10.4, 2.6, 2.6), "gold", { shade: "gold-2" });
    p.dot(9, 9, "white");
  }),
  /* ---- birthdays ---- */
  /** Two tiers with three candles. `cake-out`: blown out, a little smoke still rising. */
  cake: art(30, 34, (p, t) => cake(p, t, true), { frames: 2, ms: 180, glow: true }),
  "cake-out": art(30, 34, (p, t) => cake(p, t, false), { frames: 4, ms: 260 }),
  /** Later that day: a big slice is gone. */
  "cake-cut": art(30, 34, (p) => {
    cake(p, 0, undefined);
    p.erase(p.poly([[18, 0], [30, 0], [30, 29], [18, 29]]));
    p.part(p.poly([[17, 21], [19, 21], [19, 28], [17, 28]]), "straw", soft);
    p.box(18, 24, 1, 1, "pink");
    p.dots([[22, 28], [25, 27]], "straw");
  }),
  balloons: art(30, 50, (p, t) => {
    const sway = [0, 1, 1, 0, -1, -1][t];
    ([[8, 16, "red"], [22, 14, "teal"], [15, 9, "yellow"]] as const).forEach(([x, y, key], i) => {
      const dx = x + (i === 1 ? -sway : sway);
      p.patch(p.limb(dx, y + 8, 15, 45, 0.4), "white-2");
      p.part(p.or(p.ell(dx, y, 6, 7), p.poly([[dx - 1.6, y + 8.6], [dx + 1.6, y + 8.6], [dx, y + 6]])), key, { depth: 2 });
      p.dots([[dx - 3, y - 3], [dx - 3, y - 2], [dx - 2, y - 4]], "white");
    });
    p.part(p.rect(11, 44, 8, 5), "lilac");
    p.vline(15, 45, 4, "yellow");
  }, { frames: 6, ms: 420 }),
  /** Still sealed, with a heart. */
  card: art(18, 14, (p) => {
    p.part(p.rect(1, 1, 16, 12), "white");
    p.dots([[2, 2], [3, 3], [4, 4], [5, 5], [12, 5], [13, 4], [14, 3], [15, 2]], "white-2");
    p.stamp(6, 5, ["rr.rr", "rrrrr", ".rrr.", "..r.."], { r: "red" });
  }),
  /** Read, and standing on the floor. */
  "card-open": art(16, 16, (p) => {
    p.part(p.poly([[8, 2], [15, 1], [15, 14], [8, 15]]), "white");
    p.part(p.poly([[1, 1], [8, 2], [8, 15], [1, 14]]), "pink", soft);
    p.stamp(2, 5, ["r.r", "rrr", ".r."], { r: "red" });
    p.hline(10, 5, 4, "ink");
    p.hline(10, 7, 3, "ink");
    p.hline(10, 9, 4, "ink");
  }),
  bag: art(15, 14, (p) => {
    p.part(p.rect(5, 0.5, 5, 3), "bark", soft);
    p.erase(p.rect(6.4, 1.9, 2.2, 1.6));
    p.part(p.rect(1, 3, 13, 10), "bark", { depth: 2 });
    p.patch(p.or(p.rect(4, 3.6, 1, 9), p.rect(10, 3.6, 1, 9)), "straw");
    p.box(6, 6, 3, 2, "yellow");
  }),
};

/** The vase of a certain week: `sh-vase@tulip.rose`, with a `*` when it's golden. Only the picture knows this kind of id. */
export const vaseId = (kinds: Species[], gold: boolean) => `sh-vase@${kinds.join(".")}${gold ? "*" : ""}`;
function artOf(id: string): DecorArt | undefined {
  if (id.startsWith("bp-")) return partyPhoto(id);
  if (!id.startsWith("sh-vase@")) return DECOR_ART[id];
  const kinds = id.slice(8).replace("*", "").split(".") as Species[];
  return { ...DECOR_ART["sh-vase"], draw: (p) => drawVase(p, kinds, id.endsWith("*")) };
}

export const isDrawn = (id: string) => id.startsWith("bp-") || id in DECOR_ART || id in LIGHTS_ART || id in WALLPAPER || id in FLOOR;
/** It shines at night. */
export const glows = (id: string) => !!(DECOR_ART[id] ?? LIGHTS_ART[id])?.glow;

/** The frames of a piece that stands, hangs or lies in the room. Lights need the room's width. */
/** Where a piece is drawn in a room of this layout, in art pixels. Things on the wall and the rug sit in the middle of their place; the rest stands on its bottom edge. */
export function pieceBox(l: HomeLayout, place: keyof HomeLayout["places"], id: string): Box | undefined {
  const b = l.places[place];
  if (!b) return;
  if (LIGHTS_ART[id]) return { x: 0, y: b.y, w: l.w, h: FIT.lights.h };
  const a = artOf(id);
  if (!a) return;
  const hangs = place === "wall" || place === "wall2" || place === "rug";
  return { x: Math.round(b.x + (b.w - a.w) / 2), y: hangs ? Math.round(b.y + (b.h - a.h) / 2) : b.y + b.h - a.h, w: a.w, h: a.h };
}

export function decorFrames(id: string, w = 60): { ms: number; frames: Painter[] } {
  const a = artOf(id) ?? PROP_ART[id];
  const l = LIGHTS_ART[id];
  const n = (a ?? l)?.frames ?? 1;
  const frames = Array.from({ length: n }, (_, t) => {
    const p = new Painter(a ? a.w : w, a ? a.h : FIT.lights.h);
    if (a) a.draw(p, t);
    else l?.draw(p, w, t);
    return p;
  });
  return { ms: (a ?? l)?.ms ?? 0, frames };
}

/** A picture of any piece for a tile: the piece itself, a sample of a wallpaper or floor, the middle of a string of lights. */
export function drawTile(id: string): Painter {
  if (artOf(id)) return decorFrames(id).frames[0];
  if (LIGHTS_ART[id]) return decorFrames(id, 48).frames[0];
  return drawSwatch(id);
}
