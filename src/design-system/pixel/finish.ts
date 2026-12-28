import { Painter } from "./painter";

/**
 * The finish line: an arch you run through, as tall as Kayla and Jan need it, and the ribbon in it. Both on one grid with
 * the ground on row ARCH_FEET, so the ribbon can be drawn in front of whoever runs in. Shown by components/pet/FinishLine.tsx.
 */
export const ARCH_W = 96;
export const ARCH_H = 80;
export const ARCH_FEET = 78;
const LEG = 10;
/** Where the ribbon hangs: across the chest. */
const RIBBON = 52;

const FINISH = ["###.#.#..#.#..##.#.#", "#...#.##.#.#.#...#.#", "##..#.#.##.#..#..###", "#...#.#..#.#...#.#.#", "#...#.#..#.#.##..#.#"];

export function drawArch(race: "napa" | "sf" | "race"): Painter {
  const p = new Painter(ARCH_W, ARCH_H);
  const key = race === "napa" ? "lilac" : race === "sf" ? "red" : "teal";
  const top = 17;
  const arch = p.part(p.or(p.rect(1, 1, ARCH_W - 2, top), p.rect(1, 1, LEG, ARCH_FEET - 1), p.rect(ARCH_W - LEG - 1, 1, LEG, ARCH_FEET - 1)), key, { depth: 2 });
  [30, 44, 58].forEach((y) => p.patch(p.rect(0, y, ARCH_W, 1), key + "-2", arch));
  // The name, twice as big as on the ribbon shelf's little arch.
  p.box(17, 3, 62, 13, "white");
  p.hline(17, 15, 62, "white-2");
  FINISH.forEach((row, y) => [...row].forEach((c, x) => c === "#" && p.box(20 + x * 2, 4 + y * 2, 2, 2, "ink")));
  for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) if ((x + y) % 2) p.box(63 + x * 2, 4 + y * 2, 2, 2, "coal");
  // Sandbags hold it down.
  [0, ARCH_W - LEG - 2].forEach((x) => p.part(p.rect(x, ARCH_FEET - 5, LEG + 2, 6), "yellow", { shade: "yellow-2" }));
  return p;
}

/** The ribbon: 0 is tied across, then it tears and both halves fly up and sink down. */
export function drawRibbon(t: number): Painter {
  const p = new Painter(ARCH_W, ARCH_H);
  const from = LEG + 1;
  const to = ARCH_W - LEG - 1;
  const mid = ARCH_W / 2;
  const band = (x: number, y: number) => {
    p.box(x, Math.round(y), 1, 4, "red");
    p.box(x, Math.round(y) + 1, 1, 1, "white");
    p.box(x, Math.round(y) + 3, 1, 1, "red-2");
  };
  if (!t) {
    for (let x = from; x < to; x++) band(x, RIBBON + Math.sin(((x - from) / (to - from)) * Math.PI) * 2);
    return p;
  }
  // Each half hangs on its leg: shorter to the side the more it has fallen, and waving.
  const fall = Math.min(1, t / (RIBBON_TEARS - 1));
  const long = (mid - from) * (1 - fall * 0.72);
  for (let i = 0; i < long; i++) {
    const far = i / long;
    const y = RIBBON - Math.sin(fall * Math.PI) * 13 * far + fall * fall * 19 * far + Math.sin(i / 3 + t * 1.3) * 1.6 * far;
    band(from + i, y);
    band(to - 1 - i, y);
  }
  return p;
}
/** Pictures of the ribbon, the first one still whole. */
export const RIBBON_TEARS = 9;
