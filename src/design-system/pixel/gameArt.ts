import { Painter } from "./painter";

/** Bigger pieces for the mini-games. Each is drawn once; the rules in lib/games know nothing about them. */

const art = (w: number, h: number, draw: (p: Painter) => void) => () => {
  const p = new Painter(w, h);
  draw(p);
  return p;
};
/** A striped bar on two legs, `h` tall. */
const fence = (h: number) =>
  art(16, h + 2, (p) => {
    p.part(p.rect(3, 5, 2, h - 4), "bark", { shade: false });
    p.part(p.rect(11, 5, 2, h - 4), "bark", { shade: false });
    for (let y = 1; y < h - 8; y += 12) {
      p.part(p.rect(1, y, 14, 4), "white", { shade: false });
      p.patch(p.or(p.rect(1, y, 3, 4), p.rect(7, y, 3, 4), p.rect(13, y, 2, 4)), "red");
    }
  });
/** A slim tree, `h` tall, to throw over. */
const poplar = (h: number) =>
  art(18, h + 2, (p) => {
    p.part(p.rect(7, h - 10, 3.9, 11), "bark", { shade: false });
    p.part(p.or(p.ell(8.5, h * 0.44, 6.6, h * 0.4), p.ell(8.5, h * 0.62, 7.4, h * 0.24)), "green", { depth: 2 });
    for (let y = 8; y < h - 12; y += 7) p.patch(p.ell(y % 2 ? 6 : 11, y, 2.4, 1.6), "green-2");
    p.dots([[6, 6], [5, 13], [6, 20]], "white");
  });
/** A print you can only leave one way: 0 right, 1 down, 2 left, 3 up. */
const way = (turn: number) =>
  art(12, 12, (p) => {
    const at = (x: number, y: number): [number, number] => (turn === 0 ? [x, y] : turn === 1 ? [11 - y, x] : turn === 2 ? [11 - x, y] : [y, 11 - x]);
    const m = (x0: number, y0: number, x1: number, y1: number) => {
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) p.dot(...at(x, y), "teal-2");
    };
    m(1, 4, 6, 7);
    for (let k = 0; k < 5; k++) m(6 + k, 1 + k, 6 + k, 10 - k);
  });
const paw = (key: string) =>
  art(12, 12, (p) => {
    p.patch(p.or(p.ell(6, 8, 3, 2.4), p.ell(2.2, 5.2, 1.1, 1.4), p.ell(4.6, 2.8, 1.1, 1.4), p.ell(7.6, 2.8, 1.1, 1.4), p.ell(10, 5.2, 1.1, 1.4)), key);
  });
const leaf = (p: Painter, x: number, y: number, r: number) => p.patch(p.ell(x, y, r, r * 0.7), "green-2");

export const GAME_ART = {
  hurdle: fence(15),
  tall: fence(33),
  /** A tree with one low bough. The bough hangs at head height. */
  treeBack: art(60, 100, (p) => {
    p.part(p.rect(38, 20, 8, 79), "bark", { depth: 2 });
    p.part(p.limb(42, 40, 24, 32, 2.6), "bark", { shade: false });
    p.patch(p.or(p.rect(40, 60, 1, 5), p.rect(43, 74, 1, 6)), "bark-2");
  }),
  bough: art(60, 60, (p) => {
    p.part(p.or(p.ell(22, 34, 15, 9), p.ell(10, 27, 8, 7), p.ell(34, 24, 15, 11), p.ell(24, 16, 14, 11), p.ell(42, 14, 14, 11)), "green", { depth: 2 });
    [[14, 32, 3], [26, 36, 3], [30, 20, 4], [18, 16, 3], [44, 12, 4], [38, 28, 3]].forEach(([x, y, r]) => leaf(p, x, y, r));
    p.dots([[16, 22], [28, 11], [40, 6], [48, 18], [21, 29]], "white");
  }),
  gull: art(18, 12, (p) => {
    p.part(p.ell(9, 8, 5, 2.6), "white");
    p.part(p.ell(4, 6.6, 2, 1.8), "white", { shade: false });
    p.part(p.poly([[8, 8], [14, 0.5], [13, 8]]), "white-2", { shade: false });
    p.dots([[1, 7], [2, 7]], "orange");
    p.dot(4, 6, "ink");
  }),
  gull2: art(18, 12, (p) => {
    p.part(p.ell(9, 5, 5, 2.6), "white");
    p.part(p.ell(4, 3.6, 2, 1.8), "white", { shade: false });
    p.part(p.poly([[8, 5], [14, 11.5], [13, 5]]), "white-2", { shade: false });
    p.dots([[1, 4], [2, 4]], "orange");
    p.dot(4, 3, "ink");
  }),
  /** The balloon, without the basket. The pet hangs right under it. */
  envelope: art(44, 44, (p) => {
    const m = p.part(p.or(p.ell(22, 18, 19, 17), p.poly([[4.5, 24], [39.5, 24], [28, 41], [16, 41]])), "red", { depth: 2 });
    p.patch(p.ell(22, 18, 11.5, 40), "yellow", m);
    p.patch(p.ell(22, 18, 4.5, 40), "red", m);
    p.patch(p.ell(9, 10, 2, 4, 2, 30), "white", m);
  }),
  basket: art(34, 15, (p) => {
    p.part(p.rect(2, 3, 30, 11), "straw", { depth: 2 });
    for (let x = 4; x < 31; x += 4) p.dots([[x, 7], [x + 2, 10]], "straw-2");
    p.part(p.rect(1, 1, 32, 3), "bark", { shade: false });
  }),
  bubble: art(18, 18, (p) => {
    const m = p.ell(9, 9, 7, 7);
    p.outline = "lilac-2";
    p.part(m, "lilac", { shade: "pink", depth: 2 });
    p.outline = "ink";
    p.patch(p.ell(6, 6, 2.2, 1.8), "white");
    p.dots([[11, 5], [12, 6]], "white");
  }),
  /** A little wind sock, blowing right. */
  sock: art(20, 30, (p) => {
    p.part(p.rect(2, 2, 1.9, 27), "bark", { shade: false });
    const m = p.part(p.poly([[4, 2], [18, 4], [18, 8], [4, 10]]), "orange", { shade: false });
    p.patch(p.or(p.rect(8, 0, 3, 12), p.rect(14, 0, 3, 12)), "white", m);
  }),
  rock: art(18, 16, (p) => {
    p.part(p.or(p.ell(8, 10, 6.6, 5), p.ell(12, 8, 4.4, 5)), "coal-1", { shade: "coal", depth: 2 });
    p.dots([[6, 7], [7, 7], [11, 5]], "white-2");
  }),
  print: paw("bark"),
  /** Blown nearly away: nobody has to step on it. */
  printFaint: paw("sand-2"),
  printGold: paw("gold-2"),
  way0: way(0),
  way1: way(1),
  way2: way(2),
  way3: way(3),
  tree30: poplar(30),
  tree34: poplar(34),
  tree38: poplar(38),
  tree42: poplar(42),
  /** A paper bag, folded shut. */
  bag: art(18, 20, (p) => {
    p.part(p.rect(3, 5, 12, 13), "straw", { depth: 2 });
    p.part(p.rect(2, 2, 14, 4), "straw", { shade: false });
    p.hline(3, 6, 12, "straw-2");
    p.dots([[6, 11], [9, 10], [11, 12], [8, 14], [9, 13]], "straw-2");
  }),
  flag: art(14, 20, (p) => {
    p.part(p.rect(3, 2, 1.9, 17), "bark", { shade: false });
    p.part(p.poly([[5, 2], [13, 5.5], [5, 9]]), "red", { shade: false });
  }),
};
export type GameArt = keyof typeof GAME_ART;
