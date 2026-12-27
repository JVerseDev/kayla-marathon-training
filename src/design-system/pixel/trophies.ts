import type { DecorArt } from "./decor";
import type { Painter } from "./painter";

/** The Arcade's trophies, one for each game (ids in data/petCatalog.ts): the same cup in three metals, with the game's own thing in it. */
const METAL: Array<[face: string, shade: string, shine: string]> = [
  ["ginger", "ginger-2", "gold-1"],
  ["metal", "metal-2", "white"],
  ["yellow", "yellow-2", "white"],
];
const soft = { shade: false } as const;
const TOP: Record<string, (p: Painter) => void> = {
  // A hurdle.
  dash: (p) => {
    p.part(p.rect(3, 1.4, 10, 2.6), "white", soft);
    p.dots([[5, 2], [8, 2], [11, 2], [5, 3], [8, 3], [11, 3]], "red");
    p.dots([[4, 5], [4, 6], [11, 5], [11, 6]], "ink");
  },
  stack: (p) => {
    p.part(p.rect(3, 4.4, 10, 2.8), "gold", soft);
    p.part(p.rect(3.6, 2, 9, 2.8), "gold", soft);
    p.box(7, 1, 3, 2, "yellow");
    p.dots([[5, 3], [10, 4]], "gold-2");
  },
  balloon: (p) => {
    const m = p.part(p.ell(8, 3.6, 3.4, 3.2), "red", soft);
    p.patch(p.rect(7, 0, 2, 8), "yellow", m);
  },
  // Three notes to dance to.
  copycat: (p) => {
    p.part(p.ell(5.4, 5.4, 1.9, 1.5), "lilac", soft);
    p.part(p.ell(10.4, 4.6, 1.9, 1.5), "lilac", soft);
    p.vline(6, 1, 4, "ink");
    p.vline(11, 0, 4, "ink");
    p.hline(7, 1, 4, "ink");
  },
  fetch: (p) => {
    p.part(p.ell(8, 4, 3.4, 3.2), "green", soft);
    p.dots([[6, 2], [7, 3], [7, 4], [6, 5], [10, 2], [9, 3], [9, 4], [10, 5]], "white");
  },
  drop: (p) => {
    p.part(p.ell(8, 4, 3.4, 3.2), "sky", { shade: "lilac" });
    p.dots([[6, 3], [7, 2]], "white");
  },
  trail: (p) => {
    p.patch(p.or(p.ell(8, 5.4, 2.2, 1.7), p.ell(4.8, 3.6, 0.9, 1.1), p.ell(6.8, 1.9, 0.9, 1.1), p.ell(9.2, 1.9, 0.9, 1.1), p.ell(11.2, 3.6, 0.9, 1.1)), "ink");
  },
};
export const TROPHY_ART: Record<string, DecorArt> = Object.fromEntries(
  Object.entries(TOP).flatMap(([game, top]) =>
    METAL.map(([face, shade, shine], i): [string, DecorArt] => [
      `tr-${game}-${i + 1}`,
      {
        w: 16,
        h: 18,
        draw: (p) => {
          top(p);
          p.stamp(1, 7, ["kk..........kk", "k.k........k.k", ".kk........kk."], { k: "ink" });
          p.part(p.poly([[3, 7], [13, 7], [11.4, 12], [9, 13], [7, 13], [4.6, 12]]), face, { shade });
          p.dots([[5, 8], [5, 9]], shine);
          p.box(7, 13, 2, 1, shade);
          p.part(p.rect(4, 14, 8, 3), i === 2 ? "red" : "bark", soft);
          p.hline(6, 15, 4, shine);
        },
      },
    ]),
  ),
);
