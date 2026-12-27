import { Painter } from "./painter";

/** The Corner Shop: its back wall with the awning, and the counter the keeper stands behind. Any width; drawn in code. */

export const SHOP_H = 64;
/** Where paws stand: the keeper's behind the counter, a visitor's in front of it. */
export const SHOP_FEET = { keeper: 53, visitor: 61 };
/** The counter's top edge, where a thing can stand. */
export const COUNTER_Y = 46;
export const COUNTER_H = SHOP_H - COUNTER_Y;

const STRIPE = 8;

/** Little things on the shelves behind the keeper: a jar, a stack of boxes, a hat, a plant, books, a bottle. */
const WARES: Array<(p: Painter, x: number, y: number) => void> = [
  (p, x, y) => (p.box(x, y - 5, 5, 5, "glass"), p.box(x, y - 3, 5, 3, "pink"), p.hline(x, y - 6, 5, "bark")),
  (p, x, y) => (p.box(x, y - 3, 7, 3, "blue"), p.box(x + 1, y - 6, 5, 3, "yellow"), p.vline(x + 3, y - 6, 6, "white")),
  (p, x, y) => (p.hline(x, y - 1, 8, "straw-2"), p.box(x + 2, y - 4, 4, 3, "straw"), p.hline(x + 2, y - 2, 4, "red")),
  (p, x, y) => (p.box(x + 1, y - 3, 4, 3, "terra"), p.hline(x, y - 4, 6, "terra-2"), p.dots([[x + 1, y - 5], [x + 2, y - 6], [x + 3, y - 7], [x + 4, y - 5], [x + 3, y - 5]], "green"), p.dot(x + 2, y - 5, "green-2")),
  (p, x, y) => (p.box(x, y - 6, 2, 6, "red"), p.box(x + 2, y - 5, 2, 5, "teal"), p.box(x + 4, y - 6, 2, 6, "lilac"), p.dots([[x, y - 4], [x + 2, y - 3], [x + 4, y - 4]], "cream")),
  (p, x, y) => (p.box(x, y - 5, 4, 5, "orange"), p.box(x + 1, y - 7, 2, 2, "cream-2"), p.vline(x + 1, y - 4, 3, "yellow")),
];

/** The wall behind the counter, with its shelves and the awning over it all. */
export function drawShop(w: number): Painter {
  const p = new Painter(w, SHOP_H);
  p.box(0, 0, w, SHOP_H, "cream");
  // Boards on the wall, a darker line between them.
  for (let x = 11; x < w; x += 14) p.vline(x, 0, SHOP_H - 9, "cream-2");
  // The floor in front.
  p.box(0, SHOP_H - 8, w, 8, "floor");
  p.hline(0, SHOP_H - 9, w, "bark-2");
  for (let x = 6; x < w; x += 22) p.hline(x, SHOP_H - 5, 12, "floor-2");
  for (let x = 16; x < w; x += 26) p.hline(x, SHOP_H - 2, 9, "floor-2");
  // Two shelves, full of things.
  [24, 37].forEach((y, row) => {
    p.box(0, y, w, 2, "bark");
    p.hline(0, y + 2, w, "bark-2");
    for (let x = 3 + row * 5, i = row * 3; x < w - 8; x += 13, i++) WARES[i % WARES.length](p, x, y);
  });
  // The awning: stripes with a scalloped edge, and its shade on the wall.
  for (let x = 0; x < w; x++) {
    const n = Math.floor(x / STRIPE);
    const at = x % STRIPE;
    const drop = at === 0 || at === STRIPE - 1 ? 0 : at === 1 || at === STRIPE - 2 ? 2 : 3;
    const key = n % 2 ? "white" : "red";
    p.vline(x, 0, 9 + drop, key);
    p.dot(x, 8 + drop, `${key}-2`);
    p.dot(x, 9 + drop, "ink");
    p.dot(x, 10 + drop, "cream-2");
  }
  p.hline(0, 0, w, "ink");
  return p;
}

/** The counter, drawn over the keeper. Its right end is rounded off: that's where your pet stands. */
export function drawCounter(w: number): Painter {
  const p = new Painter(w, COUNTER_H + 1);
  p.part(p.rect(-2, 4, w - 1, COUNTER_H - 6), "log", { depth: 2 });
  for (let x = 4; x < w - 12; x += 17) {
    p.box(x, 8, 13, COUNTER_H - 13, "log-1");
    p.hline(x, 8, 13, "log-2");
    p.vline(x, 8, COUNTER_H - 13, "log-2");
  }
  p.part(p.rect(-2, 1, w + 1, 3), "bun", { shade: "bun-2" });
  p.hline(0, 1, w - 2, "bun-1");
  return p;
}
