import { Painter } from "./painter";

/** Small 16×16 art: food, meters, rewards and care icons. */
export const ITEM_SIZE = 16;

type Draw = (p: Painter) => void;

export const ITEM_ART: Record<string, Draw> = {
  /* ---- food ---- */
  kibble(p) {
    p.part(p.ell(8, 7.5, 5, 2.8), "bark");
    p.dots([[5, 6], [8, 5], [10, 7], [7, 7]], "capy-1");
    p.part(p.poly([[1.5, 8], [14.5, 8], [13, 14], [3, 14]]), "red");
    p.hline(6, 11, 4, "white");
  },
  banana(p) {
    p.part(p.minus(p.ell(8, 6, 6.4, 7), p.ell(9.6, 3.2, 6.4, 6.4)), "yellow");
    p.dots([[2, 5], [2, 4]], "bark");
  },
  apple(p) {
    p.part(p.or(p.ell(5.8, 9, 4, 4.8), p.ell(10.2, 9, 4, 4.8)), "red");
    p.dots([[8, 3], [8, 2]], "bark");
    p.part(p.ell(10.6, 2.8, 1.9, 1.1, 2, -20), "green", { shade: false });
    p.dots([[4, 7], [4, 8]], "white");
  },
  biscuit(p) {
    p.part(p.or(p.rect(4, 6, 8, 4), p.ell(4, 5.6, 2.2, 2.2), p.ell(4, 10.4, 2.2, 2.2), p.ell(12, 5.6, 2.2, 2.2), p.ell(12, 10.4, 2.2, 2.2)), "gold");
    p.dots([[7, 7], [9, 8]], "gold-2");
  },
  melon(p) {
    const outer = p.part(p.and(p.ell(8, 4, 7, 9), p.rect(0, 4, 16, 12)), "green");
    p.patch(p.and(p.ell(8, 4, 5.8, 7.6), p.rect(0, 4, 16, 12)), "white", outer);
    p.patch(p.and(p.ell(8, 4, 5, 6.7), p.rect(0, 4, 16, 12)), "red", outer);
    p.dots([[5, 6], [8, 7], [10, 5], [7, 9]], "ink");
  },
  hay(p) {
    p.part(p.rect(2, 5, 12, 8), "straw", { depth: 2 });
    p.dots([[4, 6], [5, 8], [8, 6], [9, 9], [12, 7], [11, 10], [3, 10]], "straw-2");
    p.dots([[4, 3], [7, 3], [11, 3], [13, 4]], "straw");
    p.hline(2, 8, 12, "red");
  },
  bamboo(p) {
    p.part(p.rect(4, 2, 3, 12), "green");
    p.part(p.rect(9, 4, 3, 10), "green");
    p.hline(4, 6, 3, "green-2");
    p.hline(4, 10, 3, "green-2");
    p.hline(9, 8, 3, "green-2");
    p.part(p.ell(12.6, 3, 2.4, 1.2, 2, -30), "green", { shade: false });
  },
  corn(p) {
    p.part(p.ell(8, 6.6, 3.2, 6), "yellow");
    p.dots([[6, 3], [8, 3], [7, 5], [9, 5], [6, 7], [8, 7], [7, 9], [9, 9]], "yellow-2");
    p.dots([[7, 1], [6, 5]], "white");
    p.part(p.poly([[2.4, 5.6], [5.4, 9], [8, 15], [5, 14.6], [2.6, 11]]), "green");
    p.part(p.poly([[13.6, 5.6], [10.6, 9], [8, 15], [11, 14.6], [13.4, 11]]), "green");
  },
  oats(p) {
    p.part(p.ell(8, 7, 6, 2.6), "cream");
    p.dots([[5, 6], [7, 7], [10, 6], [11, 7], [8, 5]], "cream-2");
    p.dots([[6, 6], [9, 6], [9, 7]], "blue-2");
    p.dots([[7, 5], [10, 7]], "red");
    p.part(p.poly([[1.5, 8], [14.5, 8], [12, 14], [4, 14]]), "teal");
    p.hline(5, 10, 6, "white");
  },
  berries(p) {
    p.part(p.ell(5, 10, 3.4, 3.4), "blue");
    p.part(p.ell(11, 10.6, 3.4, 3.4), "blue");
    p.part(p.ell(8.4, 5.6, 3.2, 3.2), "red");
    p.dots([[4, 8], [10, 9], [7, 4]], "white");
    p.part(p.ell(11.4, 2.8, 2.2, 1.2, 2, -24), "green", { shade: false });
  },
  carrot(p) {
    p.part(p.ell(6, 2.8, 1.2, 2.6, 2, -26), "green", { shade: false });
    p.part(p.ell(10, 2.8, 1.2, 2.6, 2, 26), "green", { shade: false });
    p.part(p.poly([[4, 5], [12, 5], [8.6, 15], [7.4, 15]]), "orange");
    p.dots([[6, 7], [7, 7], [9, 10], [8, 10]], "orange-2");
  },
  pancakes(p) {
    p.part(p.ell(8, 12, 6.4, 2.2), "gold");
    p.part(p.ell(8, 9.6, 6, 2.2), "gold");
    p.part(p.ell(8, 7, 5.8, 2.4), "gold");
    p.dots([[4, 8], [4, 9], [11, 8], [11, 9], [11, 10]], "bark");
    p.part(p.rect(6.5, 4.4, 3, 2.2), "yellow");
  },
  cupcake(p) {
    p.part(p.poly([[3.5, 9], [12.5, 9], [11, 15], [5, 15]]), "lilac");
    p.part(p.or(p.ell(8, 8.4, 5.4, 2.2), p.ell(8, 6, 3.6, 2.2)), "pink");
    p.part(p.ell(8, 3.2, 1.4, 1.4), "red", { shade: false });
    p.dots([[5, 8], [9, 7], [10, 9]], "white");
  },
  smoothie(p) {
    p.dots([[10, 1], [10, 2], [9, 3], [9, 4]], "red");
    const g = p.part(p.poly([[3.5, 5], [12.5, 5], [11, 15], [5, 15]]), "pink");
    p.patch(p.rect(0, 5, 16, 1.6), "white", g);
    p.dots([[6, 9], [9, 11]], "red");
  },
  gel(p) {
    p.part(p.rect(4, 3, 8, 11), "orange");
    p.part(p.rect(6, 1, 4, 2), "white", { shade: false });
    p.stamp(6, 5, ["..w.", ".ww.", "wwww", ".ww.", ".w.."], { w: "yellow" });
  },
  /* ---- interface ---- */
  coin(p) {
    p.part(p.ell(8, 8, 6, 6), "yellow", { depth: 2 });
    p.patch(p.rect(7, 5, 2, 6), "yellow-2");
    p.dots([[4, 5], [4, 6], [5, 4]], "white");
  },
  heart(p) {
    p.part(p.or(p.ell(5.2, 6, 3.3, 3.3), p.ell(10.8, 6, 3.3, 3.3), p.poly([[1.9, 7], [14.1, 7], [8, 14]])), "pink");
    p.dots([[4, 5], [4, 6], [5, 4]], "white");
  },
  tummy(p) {
    p.part(p.ell(10, 6, 4.6, 4.2, 2, 30), "gold", { depth: 2 });
    p.part(p.poly([[6.6, 8], [8.2, 9.8], [4.4, 13.4], [2.8, 11.8]]), "white", { shade: false });
    p.part(p.ell(3, 13.2, 1.5, 1.5), "white", { shade: false });
  },
  glow(p) {
    p.part(p.poly([[8, 1], [10, 6], [15, 8], [10, 10], [8, 15], [6, 10], [1, 8], [6, 6]]), "yellow");
    p.dots([[8, 6], [7, 7], [8, 7], [7, 8]], "white");
  },
  flame(p) {
    p.part(p.or(p.ell(8, 10, 4.8, 4.8), p.poly([[4, 9], [8.6, 1], [12, 9]])), "orange");
    p.patch(p.ell(8, 11.4, 2.4, 2.8), "yellow");
  },
  shoe(p) {
    p.part(p.or(p.rect(2, 5, 5, 6), p.ell(9, 9, 6, 3)), "teal");
    p.part(p.rect(1.5, 11, 13.5, 2), "white", { shade: false });
    p.dots([[7, 7], [9, 7], [8, 8]], "white");
  },
  ticket(p) {
    p.part(p.minus(p.rect(1, 4, 14, 8), p.or(p.ell(1, 8, 1.6, 1.6), p.ell(15, 8, 1.6, 1.6))), "yellow");
    p.stamp(6, 6, [".r.", "rrr", "r.r"], { r: "red" });
  },
  gift(p) {
    p.part(p.rect(2.5, 7, 11, 7), "pink");
    p.part(p.rect(1.5, 4.5, 13, 3), "pink");
    p.patch(p.rect(7, 4.5, 2, 9.5), "yellow");
    p.part(p.ell(5.6, 3, 2, 1.3, 2, 20), "yellow", { shade: false });
    p.part(p.ell(10.4, 3, 2, 1.3, 2, -20), "yellow", { shade: false });
  },
  chest(p) {
    p.part(p.rect(2, 7, 12, 7), "bark");
    p.part(p.and(p.ell(8, 7, 6.4, 4.4, 2.6), p.rect(0, 0, 16, 7)), "bark");
    p.hline(2, 7, 12, "yellow");
    p.part(p.rect(7, 6.5, 2, 3), "yellow", { shade: false });
  },
  chestopen(p) {
    p.part(p.and(p.ell(8, 4.4, 6.4, 3.8, 2.6), p.rect(0, 0, 16, 4.4)), "bark");
    p.part(p.ell(8, 7, 5.6, 2.6), "yellow");
    p.part(p.rect(2, 8, 12, 6), "bark");
    p.hline(2, 8, 12, "yellow");
  },
  soap(p) {
    p.part(p.rect(3, 7, 10, 6), "pink");
    p.part(p.ell(4.6, 5, 2.2, 2.2), "white", { shade: false });
    p.part(p.ell(9, 3.6, 1.7, 1.7), "white", { shade: false });
    p.part(p.ell(12.4, 5.6, 1.3, 1.3), "white", { shade: false });
    p.hline(5, 9, 5, "white");
  },
  shop(p) {
    p.part(p.rect(3, 7, 10, 7), "white");
    p.part(p.rect(1.5, 3, 13, 4), "red");
    p.patch(p.or(p.rect(4, 3, 2, 4), p.rect(8, 3, 2, 4), p.rect(12, 3, 2, 4)), "white");
    p.patch(p.rect(7, 9, 3, 5), "bark");
  },
  hanger(p) {
    // A little striped jersey.
    const m = p.part(p.or(p.rect(4, 3, 8, 11.5), p.poly([[4, 3], [4, 8.6], [1, 7.4], [2.4, 3]]), p.poly([[12, 3], [12, 8.6], [15, 7.4], [13.6, 3]])), "lilac");
    p.patch(p.rect(6, 2.5, 4, 2), "ink", m);
    p.patch(p.or(p.rect(4, 7, 8, 1), p.rect(4, 10, 8, 1)), "white", m);
  },
  ball(p) {
    const b = p.part(p.ell(8, 8, 6.2, 6.2), "green");
    p.patch(p.minus(p.ell(2, 3, 6.8, 6.8), p.ell(2, 3, 5.8, 5.8)), "white", b);
    p.patch(p.minus(p.ell(14, 13, 6.8, 6.8), p.ell(14, 13, 5.8, 5.8)), "white", b);
  },
  hand(p) {
    p.part(p.or(p.ell(8, 10, 4.4, 4.2), p.rect(3.8, 4, 2, 7), p.rect(6.4, 2, 2, 8), p.rect(9, 3, 2, 7), p.ell(12.6, 8.6, 1.2, 2.8, 2, 30)), "cream");
  },
  bag(p) {
    p.part(p.rect(6, 2.5, 4, 3), "bark", { shade: false });
    p.patch(p.rect(7, 3.5, 2, 2), "ink");
    p.part(p.rect(1.5, 5, 13, 9), "bark", { depth: 2 });
    p.patch(p.or(p.rect(4, 5, 1, 9), p.rect(11, 5, 1, 9)), "straw");
    p.part(p.ell(8, 9.4, 1.9, 1.9), "red", { shade: false });
  },
  letter(p) {
    p.part(p.rect(1.5, 4, 13, 9), "white");
    p.dots([[2, 4], [3, 5], [4, 6], [5, 7], [6, 8], [7, 8], [8, 8], [9, 8], [10, 7], [11, 6], [12, 5], [13, 4]], "bark");
    p.part(p.ell(8, 9, 1.6, 1.5), "red", { shade: false });
  },
  sitter(p) {
    p.part(p.poly([[8, 1.5], [15, 7.5], [1, 7.5]]), "red");
    p.part(p.rect(3, 7.5, 10, 6.5), "cream");
    p.patch(p.or(p.ell(6.6, 9.8, 1.4, 1.4), p.ell(9.4, 9.8, 1.4, 1.4), p.poly([[5.2, 10.2], [10.8, 10.2], [8, 13.4]])), "pink");
  },
  bell(p) {
    p.part(p.or(p.ell(8, 7, 4.4, 5), p.rect(3.6, 7, 8.8, 4.5)), "yellow");
    p.part(p.rect(2, 11, 12, 1.6), "yellow-2", { shade: false });
    p.dots([[7, 14], [8, 14]], "ink");
  },
  hurdle(p) {
    p.part(p.rect(2, 5, 12, 3), "white", { shade: false });
    p.patch(p.or(p.rect(2, 5, 3, 3), p.rect(8, 5, 3, 3)), "red");
    p.part(p.rect(3, 8, 2, 7), "bark", { shade: false });
    p.part(p.rect(11, 8, 2, 7), "bark", { shade: false });
  },
  /* ---- mini-games ---- */
  balloon(p) {
    p.part(p.or(p.ell(8, 5.6, 5.4, 5), p.poly([[4, 8], [12, 8], [9.6, 12], [6.4, 12]])), "red");
    p.patch(p.or(p.rect(7, 1.4, 2, 10)), "yellow");
    p.part(p.rect(6, 13, 4, 2), "bark", { shade: false });
  },
  paw(p) {
    p.part(p.ell(8, 8, 6.9, 6.9), "cream");
    p.patch(p.or(p.ell(8, 10.2, 2.9, 2.3), p.ell(4.2, 7.4, 1.1, 1.4), p.ell(6.6, 5, 1.1, 1.4), p.ell(9.6, 5, 1.1, 1.4), p.ell(12, 7.4, 1.1, 1.4)), "bark");
  },
  copycat(p) {
    p.part(p.ell(4.6, 12, 2.4, 1.9), "lilac");
    p.part(p.ell(11.6, 10.4, 2.4, 1.9), "lilac");
    p.part(p.rect(6, 3.4, 1.4, 9), "lilac", { shade: false });
    p.part(p.rect(13, 2, 1.4, 9), "lilac", { shade: false });
    p.part(p.poly([[6, 3.4], [14.4, 1.4], [14.4, 4.4], [6, 6.4]]), "lilac", { shade: false });
  },
  hop(p) {
    p.part(p.or(p.poly([[8, 1], [14.6, 8], [1.4, 8]]), p.rect(5.5, 7, 5, 7.5)), "yellow");
  },
  bow(p) {
    p.part(p.or(p.poly([[8, 15], [14.6, 8], [1.4, 8]]), p.rect(5.5, 1.5, 5, 7.5)), "pink");
  },
  spin(p) {
    p.part(p.minus(p.minus(p.ell(7.6, 8.4, 6, 6), p.ell(7.6, 8.4, 2.9, 2.9)), p.poly([[8, 8], [16, 0], [16, 9.5]])), "teal");
    p.part(p.poly([[9.4, 8.6], [15.6, 8.6], [13, 3.4]]), "teal", { shade: false });
  },
  shake(p) {
    p.part(p.or(p.rect(4, 6, 8, 4), p.poly([[0.8, 8], [5.6, 3], [5.6, 13]]), p.poly([[15.2, 8], [10.4, 3], [10.4, 13]])), "lilac");
  },
};

export function drawItem(id: string): Painter {
  const p = new Painter(ITEM_SIZE, ITEM_SIZE);
  ITEM_ART[id]?.(p);
  return p;
}
