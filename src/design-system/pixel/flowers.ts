import type { Species } from "../notebook/Flower";
import { Painter } from "./painter";

/**
 * The yard's flowers, small enough for a whole season of them to fit in one bed. One kind for each kind of workout, like the
 * Garden's notebook, but drawn on the pixel grid: the notebook's own drawings are never used here, nor changed for this.
 */
export const FLOWER = { w: 9, h: 14 };
const PETALS: Record<Species, string> = { buttercup: "yellow", rose: "red", tulip: "pink", sprig: "lilac", daisy: "white", star: "orange" };
export const FLOWER_KINDS: Species[] = ["buttercup", "rose", "tulip", "sprig", "daisy", "star"];

/** One flower on its stem; it stands on the picture's bottom edge. A golden one is for a week in full bloom. */
export function drawFlower(p: Painter, kind: Species, gold: boolean, x = 0, y = 0) {
  const { ox, oy } = p;
  p.ox += x;
  p.oy += y;
  const c = gold ? "yellow" : PETALS[kind];
  const d = c + "-2";
  const map = { c, d, w: "white", y: gold ? "gold-1" : "yellow", o: "orange-2", g: "green-2", G: "green" };
  const stem = ["....g....", "....g.G..", ".G..gG...", "..G.g....", "...Gg....", "....g...."];
  const head: Record<Species, string[]> = {
    buttercup: ["..c.c....", ".ccccc...", ".ccycc...", ".dcccd...", "..d.d...."].map((r) => "." + r.slice(0, 8)),
    rose: ["..cccc...", ".ccddcc..", ".cdccdc..", ".ccdccd..", "..dccd...", "...dd...."],
    tulip: ["..c.c.c..", "..ccccc..", "..ccccd..", "..ccccd..", "...cdd..."],
    sprig: ["....c....", "...cd....", "....cc...", "..cc.d...", "...dcc...", "..cc.d..."],
    daisy: ["...c.c...", "..ccccc..", ".ccyyycc.", "..cyyyc..", ".ccyyycc.", "..dcccd..", "...d.d..."],
    star: ["....c....", "....c....", ".ccccccc.", "..ccycc..", "..ccccc..", ".cd...dc."],
  };
  const top = head[kind];
  p.stamp(0, FLOWER.h - stem.length, stem, map);
  p.stamp(0, FLOWER.h - stem.length - top.length + 1, top, map);
  // A golden one glints.
  if (gold) p.dots([[2, FLOWER.h - stem.length - top.length + 2], [7, FLOWER.h - stem.length - 1]], "white");
  p.ox = ox;
  p.oy = oy;
}

/** The vase with a week's flowers in it: 16×18, like everything on the shelf. */
export function drawVase(p: Painter, kinds: Species[], gold: boolean) {
  const n = kinds.length;
  // From the sides to the middle, so the tallest stands in front.
  const at = [[8, 1], [5, 3], [11, 3], [2, 5], [14, 5], [6, 5], [10, 5]] as const;
  [...kinds].slice(0, at.length).map((kind, i) => ({ kind, x: at[n === 1 ? 0 : i][0], y: at[i][1] })).sort((a, b) => a.y - b.y).forEach(({ kind, x, y }) => {
    const c = gold ? "yellow" : PETALS[kind];
    p.limb(x, y, 8, 11, 0.5);
    p.vline(x, y + 2, Math.max(1, 9 - y), "green-2");
    p.part(p.or(p.rect(x - 2, y - 1, 4, 3), p.rect(x - 1, y - 2, 2, 5)), c, { outline: false });
    p.dot(x - 0.5, y, kind === "daisy" || gold ? "orange" : "yellow");
  });
  p.part(p.or(p.rect(5, 10, 6, 2), p.ell(8, 14, 4.4, 3.4)), gold ? "gold" : "teal", { shade: gold ? "gold-2" : "teal-2" });
  p.vline(5.5, 13, 2, "white");
}
