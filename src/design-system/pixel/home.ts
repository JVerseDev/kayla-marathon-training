import type { Place, SceneId, YardPlace } from "../../data/petCatalog";
import type { WeatherKind } from "../../lib/weather";
import { Painter } from "./painter";

/**
 * The pet's room, at any size. One still picture holds the wallpaper, the floor, the window and the shelf's board
 * (`drawHome`); everything that can be changed stands on top of it as its own picture (see decor.ts), at the places
 * `layoutOf` gives. All of it is on the same pixel grid as the pet.
 */

export interface RoomLook {
  night: boolean;
  weather: WeatherKind;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Point {
  x: number;
  y: number;
}
/** The smallest room that fits everything: narrower or lower and the page scrolls instead. */
export const HOME_MIN = { w: 150, h: 170 };
/** The window, with its frame and sill. */
export const WINDOW = { w: 43, h: 40 };
/** The most a piece may measure at each kind of place. */
export const FIT = { wall: { w: 24, h: 22 }, shelf: { w: 16, h: 18 }, big: { w: 44, h: 50 }, rug: { w: 88, h: 28 }, lights: { h: 26 }, toy: { w: 24, h: 22 }, sill: { w: 20, h: 22 } };

/** What both screens of Home have: the room (`RoomLayout`) and the yard (`YardLayout` in yard.ts). */
export interface HomeLayout {
  scene: SceneId;
  w: number;
  h: number;
  /** Where the wall ends and the floor begins; outside, where the fence stands on the grass. */
  floor: number;
  /**
   * The room a piece has at each place. Wall pieces hang in the middle of theirs, a rug lies in the middle of its own,
   * shelf and big pieces stand on the bottom edge, in the middle. Wallpaper, floor and lights fill theirs.
   */
  places: Partial<Record<Place, Box>>;
  /** Where the pet stands when it's home: its feet. It walks left and right from here, `reach` pixels at most. */
  pet: Point;
  reach: number;
  /** Things on the floor, by the middle of their bottom edge. The pet only eats inside. */
  bowl?: Point;
  gift: Point;
  chest: Point;
  bag: Point;
  /** The guests' plate, beside the pet. Nothing else may stand here. */
  later: { plate: Point };
  /** Only outside: where friends are who came for the tree, the pond, the fence or the gate. */
  stands?: Record<string, Array<Point & { water?: boolean; perch?: boolean; left?: boolean }>>;
}
export interface RoomLayout extends HomeLayout {
  window: Point;
  /** The shelf's board: pieces stand on its top edge. */
  shelf: Box;
  bowl: Point;
  places: Record<Exclude<Place, YardPlace>, Box>;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function layoutOf(w: number, h: number): RoomLayout {
  // A taller room gets a deeper floor and a higher wall, about half each.
  const depth = clamp(Math.round(h * 0.45), 70, 140);
  const floor = Math.max(100, h - depth);
  const cx = Math.round(w / 2);
  // What hangs on the wall keeps close to the floor, so it shows behind the pet in the close-up. A very high wall lifts it a little.
  const base = floor - Math.round(Math.max(0, floor - 124) * 0.5);
  const shelf: Box = { x: Math.min(cx + 14, w - 64), y: base - 34, w: 60, h: 3 };
  const on = (i: number): Box => ({ x: shelf.x + 2 + i * 20, y: shelf.y - FIT.shelf.h, w: FIT.shelf.w, h: FIT.shelf.h });
  const big = (x: number): Box => ({ x: x - FIT.big.w / 2, y: floor + 26 - FIT.big.h, w: FIT.big.w, h: FIT.big.h });
  const toy = (x: number, y: number): Box => ({ x: Math.round(x - FIT.toy.w / 2), y: Math.round(y - FIT.toy.h), w: FIT.toy.w, h: FIT.toy.h });
  // The sound and view buttons lie over the front corners of the floor: toys stand behind them, or between them where the floor is short.
  const deep = h - floor >= 92;
  // The window, one wall piece and the shelf sit together behind the pet, the way they always have.
  const window = { x: cx - 16 - WINDOW.w, y: base - 37 - WINDOW.h };
  return {
    scene: "room",
    w,
    h,
    floor,
    window,
    shelf,
    places: {
      wallpaper: { x: 0, y: 0, w, h: floor },
      floor: { x: 0, y: floor, w, h: h - floor },
      lights: { x: 0, y: 1, w, h: FIT.lights.h },
      wall: { x: Math.max(window.x + WINDOW.w + 1, shelf.x - 6 - FIT.wall.w), y: base - 66, w: FIT.wall.w, h: FIT.wall.h },
      wall2: { x: shelf.x + shelf.w / 2 - FIT.wall.w / 2, y: base - 84, w: FIT.wall.w, h: FIT.wall.h },
      shelf1: on(0),
      shelf2: on(1),
      shelf3: on(2),
      sill: { x: window.x + Math.round((WINDOW.w - FIT.sill.w) / 2), y: window.y + WINDOW.h - 1 - FIT.sill.h, w: FIT.sill.w, h: FIT.sill.h },
      toy1: deep ? toy(cx - Math.min(67, cx - 15), h - 30) : toy(cx - 34, h - 15),
      toy2: deep ? toy(cx + Math.min(67, cx - 15), h - 30) : toy(cx + 34, h - 15),
      toy3: toy(cx, h - (deep ? 10 : 15)),
      corner: big(25),
      big2: big(w - 25),
      rug: { x: cx - FIT.rug.w / 2, y: floor + 29 - FIT.rug.h / 2, w: FIT.rug.w, h: FIT.rug.h },
    },
    pet: { x: cx, y: floor + 26 },
    reach: Math.max(10, Math.min(60, cx - 62)),
    bowl: { x: cx + 22, y: floor + 36 },
    gift: { x: cx - 40, y: floor + 38 },
    chest: { x: cx + 31, y: floor + 27 },
    bag: { x: cx - 26, y: floor + 29 },
    later: { plate: { x: cx - 20, y: floor + 38 } },
  };
}

/* ---------- wallpaper and floors ---------- */

/** The same number for the same place, every time: for dots, knots and stars that mustn't move between two drawings. */
const rnd = (a: number, b = 0) => {
  let n = Math.imul(a + 1, 374761393) + Math.imul(b + 1, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
type Surface = (p: Painter, w: number, h: number) => void;
const fill = (p: Painter, w: number, h: number, key: string) => p.box(0, 0, w, h, key);
const blob = (p: Painter, m: Uint8Array, key: string) => p.patch(m, key);

/** Painted from the top-left corner of the wall, `h` pixels down to the floor. */
export const WALLPAPER: Record<string, Surface> = {
  "wp-home"(p, w, h) {
    fill(p, w, h, "wall");
    for (let x = 4; x < w; x += 9) p.vline(x, 0, h, "wall-2");
  },
  "wp-stripe"(p, w, h) {
    for (let x = 0, i = 0; x < w; x += 7, i++) {
      p.box(x, 0, 7, h, i % 2 ? "candy" : "white");
      if (i % 2) p.vline(x + 6, 0, h, "candy-2");
    }
  },
  "wp-dots"(p, w, h) {
    fill(p, w, h, "cream");
    for (let y = 4, r = 0; y < h; y += 9, r++) for (let x = r % 2 ? 9 : 3; x < w; x += 12) p.box(x, y, 2, 2, r % 3 === 0 ? "shell" : r % 3 === 1 ? "teal" : "yellow");
  },
  "wp-sky"(p, w, h) {
    fill(p, w, h, "sky");
    for (let gy = 0; gy * 24 < h; gy++)
      for (let gx = 0; gx * 38 < w + 20; gx++) {
        const x = gx * 38 + (gy % 2 ? 20 : 2) + Math.round(rnd(gx, gy) * 8);
        const y = gy * 24 + 8 + Math.round(rnd(gy, gx) * 6);
        if (y > h - 6) continue;
        blob(p, p.or(p.ell(x, y, 7, 2.6), p.ell(x + 3, y - 2, 4, 3), p.ell(x - 4, y - 1, 3, 2)), "white");
        p.hline(x - 5, y + 2, 10, "white-2");
      }
  },
  "wp-forest"(p, w, h) {
    fill(p, w, h, "grove");
    // Far trunks first, pale and thin.
    for (let x = 14, i = 0; x < w; x += 22, i++) p.box(x + Math.round(rnd(i, 3) * 6), 0, 3, h, "grove-2");
    for (let x = 3, i = 0; x < w; x += 22, i++) {
      const tx = x + Math.round(rnd(i, 9) * 4);
      p.box(tx, 0, 8, h, "rust");
      p.box(tx + 6, 0, 2, h, "rust-2");
      p.vline(tx, 0, h, "rust-1");
      for (let y = 5 + Math.round(rnd(i) * 8); y < h; y += 11) p.vline(tx + 3, y, 5, "rust-2");
    }
    for (let x = -4, i = 0; x < w + 8; x += 11, i++) blob(p, p.ell(x + rnd(i, 1) * 5, -2 + rnd(i, 2) * 3, 8, 7 + rnd(i, 4) * 4), i % 2 ? "green" : "green-2");
    for (let x = 0, i = 0; x < w; x += 6, i++) if (rnd(i, 7) > 0.35) blob(p, p.poly([[x, h], [x + 3, h - 4 - rnd(i, 8) * 5], [x + 6, h]]), i % 2 ? "green-2" : "green");
  },
  "wp-map"(p, w, h) {
    fill(p, w, h, "cream");
    for (let x = 6; x < w; x += 14) p.vline(x, 0, h, "cream-2");
    for (let y = 8; y < h; y += 14) p.hline(0, y, w, "cream-2");
    // The bay, top left, and a park.
    blob(p, p.or(p.ell(w * 0.12, h * 0.16, w * 0.2, h * 0.14), p.ell(w * 0.3, 0, w * 0.22, h * 0.1)), "sky");
    blob(p, p.ell(w * 0.78, h * 0.74, w * 0.13, h * 0.1, 3), "hill");
    // The course: out along the water, through the park and back.
    const route: Array<[number, number]> = [[0.08, 0.84], [0.1, 0.5], [0.2, 0.36], [0.34, 0.3], [0.46, 0.42], [0.5, 0.62], [0.62, 0.74], [0.78, 0.62], [0.9, 0.44], [0.86, 0.22], [0.7, 0.14], [0.56, 0.18]];
    route.forEach(([x, y], i) => i && blob(p, p.limb(route[i - 1][0] * w, route[i - 1][1] * h, x * w, y * h, 1.1), "red"));
    route.forEach(([x, y], i) => i % 3 === 1 && p.box(Math.round(x * w) - 1, Math.round(y * h) - 1, 2, 2, "white"));
    const [sx, sy] = [Math.round(route[0][0] * w), Math.round(route[0][1] * h)];
    p.box(sx - 2, sy - 2, 4, 4, "green-2");
    const [fx, fy] = [Math.round(route[route.length - 1][0] * w), Math.round(route[route.length - 1][1] * h)];
    p.vline(fx, fy - 7, 8, "ink");
    p.stamp(fx + 1, fy - 7, ["kwk", "wkw", "kwk"], { k: "ink", w: "white" });
  },
  "wp-stars"(p, w, h) {
    fill(p, w, h, "sky-n");
    for (let i = 0; i < (w * h) / 46; i++) {
      const x = Math.floor(rnd(i, 11) * w);
      const y = Math.floor(rnd(i, 12) * (h - 4));
      p.dot(x, y, rnd(i, 13) > 0.6 ? "moon" : "cloud-n");
      if (rnd(i, 14) > 0.9) p.dots([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], "moon");
    }
    const mx = w * 0.46;
    blob(p, p.minus(p.ell(mx, 30, 6, 6), p.ell(mx + 3, 28, 5.2, 5.2)), "moon");
  },
  "wp-beach"(p, w, h) {
    fill(p, w, h, "board");
    for (let y = 8, r = 0; y < h; y += 9, r++) {
      p.hline(0, y, w, "board-2");
      for (let x = r % 2 ? 12 : 34; x < w; x += 44) p.vline(x, y - 8, 8, "board-2");
    }
    // A band the color of the sea, with a wave on top.
    p.box(0, h - 20, w, 20, "teal");
    for (let x = 0; x < w; x++) p.box(x, h - 20 - (Math.floor(x / 3) % 2), 1, 2, "white");
    for (let x = 4, i = 0; x < w; x += 13, i++) p.hline(x, h - 12 + (i % 2) * 5, 5, "teal-2");
  },
  "wp-cabin"(p, w, h) {
    for (let y = 0, r = 0; y < h; y += 10, r++) {
      p.box(0, y, w, 10, "log");
      p.hline(0, y, w, "log-1");
      p.box(0, y + 8, w, 2, "log-2");
      for (let i = 0; i < w / 40; i++) {
        const x = Math.floor(rnd(r, i) * w);
        p.hline(x, y + 4, 6 + Math.round(rnd(i, r) * 8), "log-2");
        if (rnd(r, i + 20) > 0.6) p.box(x + 10, y + 3, 3, 3, "log-2");
      }
    }
  },
  "wp-loft"(p, w, h) {
    fill(p, w, h, "mortar");
    for (let y = 0, r = 0; y < h; y += 6, r++)
      for (let x = r % 2 ? -6 : 0, i = 0; x < w; x += 12, i++) p.box(x, y, 11, 5, rnd(r, i) > 0.78 ? "brick-2" : rnd(r, i) < 0.12 ? "brick-1" : "brick");
  },
  "wp-wine"(p, w, h) {
    fill(p, w, h, "sky");
    blob(p, p.ell(w * 0.58, h * 0.24, 7, 7), "yellow");
    blob(p, p.or(p.ell(w * 0.26, h * 0.3, 9, 2.6), p.ell(w * 0.3, h * 0.27, 5, 3)), "white");
    const hill = (y0: number, amp: number, len: number, shift: number, key: string, rows: string) => {
      for (let x = 0; x < w; x++) {
        const top = Math.round(y0 + Math.sin(x / len + shift) * amp);
        p.box(x, top, 1, h - top, key);
        // Rows of vines, following the hill.
        for (let y = top + 3; y < h; y += 5) if ((x + Math.floor((y - top) / 5) * 2) % 4 < 2) p.dot(x, y, rows);
      }
    };
    hill(h * 0.5, 5, 21, 0.4, "hill", "green");
    hill(h * 0.66, 6, 27, 2.2, "green", "green-2");
    hill(h * 0.86, 4, 17, 4, "green-2", "lilac-2");
  },
  "wp-green"(p, w, h) {
    fill(p, w, h, "glass");
    // Leaves outside, behind the panes.
    for (let x = -2, i = 0; x < w + 6; x += 9, i++) {
      const top = h - 16 - rnd(i, 21) * 22;
      blob(p, p.ell(x + 2, top + 8, 5 + rnd(i, 22) * 3, 10 + rnd(i, 23) * 4, 2, (rnd(i, 24) - 0.5) * 50), i % 3 ? "green" : "green-2");
    }
    for (let i = 0; i < w / 30; i++) blob(p, p.ell(8 + i * 34 + rnd(i, 25) * 10, 6 + rnd(i, 26) * 8, 9, 2.4), "white");
    for (let x = 10; x < w; x += 24) p.box(x, 0, 2, h, "white");
    [0.3, 0.64].forEach((f) => p.box(0, Math.round(h * f), w, 2, "white"));
    for (let x = 10; x < w; x += 24) p.vline(x + 2, 0, h, "glass-2");
  },
  "wp-space"(p, w, h) {
    fill(p, w, h, "space");
    for (let x = 14; x < w; x += 32) p.vline(x, 0, h, "space-2");
    for (let y = 12; y < h; y += 30) p.hline(0, y, w, "space-2");
    for (let x = 14; x < w; x += 32) for (let y = 12; y < h; y += 30) p.dots([[x - 2, y - 2], [x + 2, y - 2], [x - 2, y + 2], [x + 2, y + 2]], "metal-2");
    // Portholes, high up: stars, and a planet in the middle one.
    [0.22, 0.5, 0.8].forEach((f, i) => {
      const x = Math.round(w * f);
      const y = 30;
      blob(p, p.ell(x, y, 10, 10), "metal");
      blob(p, p.ell(x, y + 0.6, 10, 9.4), "metal-2");
      blob(p, p.ell(x, y, 8.4, 8.4), "metal");
      const glass = p.ell(x, y, 7, 7);
      blob(p, glass, "sky-n");
      for (let n = 0; n < 5; n++) p.patch(p.rect(x - 6 + Math.floor(rnd(n, i + 30) * 12), y - 6 + Math.floor(rnd(n, i + 40) * 12), 1, 1), "moon", glass);
      if (i === 1) {
        p.patch(p.ell(x + 1, y + 1, 3.4, 3.4), "orange", glass);
        p.patch(p.ell(x + 1, y + 1.4, 6, 1.1, 2, -18), "yellow", glass);
      }
    });
  },
};

/** Painted from the top-left corner of the floor, `h` pixels down to the bottom of the room. */
export const FLOOR: Record<string, Surface> = {
  "fl-home"(p, w, h) {
    fill(p, w, h, "floor");
    for (let y = 5, r = 0; y < h; y += 6, r++) {
      p.hline(0, y, w, "floor-2");
      for (let x = r % 2 ? 7 : 19; x < w; x += 24) p.vline(x, y - 5, 5, "floor-2");
    }
  },
  "fl-checker"(p, w, h) {
    for (let y = 0, r = 0; y < h; y += 8, r++) for (let x = -(r % 2) * 10, i = 0; x < w; x += 10, i++) p.box(x, y, 10, 8, i % 2 ? "tile" : "white");
    for (let y = 7; y < h; y += 8) p.hline(0, y, w, "tile-2");
  },
  "fl-grass"(p, w, h) {
    fill(p, w, h, "grass");
    for (let i = 0; i < (w * h) / 60; i++) {
      const x = Math.floor(rnd(i, 51) * w);
      const y = 2 + Math.floor(rnd(i, 52) * (h - 3));
      p.dots([[x, y], [x + 1, y - 1], [x + 2, y]], "grass-2");
      if (rnd(i, 53) > 0.86) p.dot(x + 1, y - 2, ["white", "yellow", "pink"][i % 3]);
    }
  },
  "fl-tatami"(p, w, h) {
    fill(p, w, h, "tatami");
    for (let y = 2; y < h; y += 3) p.hline(0, y, w, "tatami-2");
    for (let y = 0, r = 0; y < h; y += 18, r++) {
      p.box(0, y, w, 2, "green-2");
      for (let x = r % 2 ? 18 : 0; x < w; x += 36) p.box(x, y, 2, 18, "green-2");
    }
  },
  "fl-track"(p, w, h) {
    fill(p, w, h, "track");
    for (let i = 0; i < (w * h) / 30; i++) p.dot(Math.floor(rnd(i, 61) * w), Math.floor(rnd(i, 62) * h), "track-2");
    for (let y = 4, lane = 1; y < h; y += 15, lane++) {
      p.hline(0, y, w, "white");
      if (lane < 9 && y + 11 < h) p.stamp(5, y + 5, DIGITS[lane], { "#": "white" });
    }
  },
  "fl-beach"(p, w, h) {
    fill(p, w, h, "sand");
    for (let i = 0; i < (w * h) / 26; i++) p.dot(Math.floor(rnd(i, 71) * w), Math.floor(rnd(i, 72) * h), rnd(i, 73) > 0.5 ? "sand-2" : "white");
    for (let i = 0; i < w / 36; i++) {
      const x = 10 + Math.floor(rnd(i, 74) * (w - 20));
      const y = 8 + Math.floor(rnd(i, 75) * Math.max(1, h - 16));
      if (i % 2) p.stamp(x, y, ["..o..", "ooooo", ".ooo.", ".o.o."], { o: "orange" });
      else p.stamp(x, y, [".pp.", "pwpp", ".pp."], { p: "pink", w: "white" });
    }
  },
  "fl-cabin"(p, w, h) {
    fill(p, w, h, "ear");
    for (let y = 9, r = 0; y < h + 9; y += 10, r++) {
      p.hline(0, y, w, "ear-2");
      for (let x = r % 2 ? 11 : 33; x < w; x += 46) p.vline(x, y - 9, 9, "ear-2");
      for (let i = 0; i < w / 50; i++) {
        const x = Math.floor(rnd(r, i + 80) * w);
        p.hline(x, y - 5, 7, "ear-1");
        if (rnd(i, r + 81) > 0.7) p.box(x + 9, y - 6, 2, 2, "ear-2");
      }
    }
  },
  "fl-loft"(p, w, h) {
    fill(p, w, h, "concrete");
    for (let i = 0; i < (w * h) / 40; i++) p.dot(Math.floor(rnd(i, 91) * w), Math.floor(rnd(i, 92) * h), rnd(i, 93) > 0.5 ? "concrete-2" : "white");
    for (let y = 22; y < h; y += 26) p.hline(0, y, w, "concrete-2");
    for (let x = 30, i = 0; x < w; x += 44, i++) p.vline(x + (i % 2) * 8, 0, h, "concrete-2");
  },
  "fl-wine"(p, w, h) {
    fill(p, w, h, "cream-2");
    for (let y = 0, r = 0; y < h; y += 9, r++) for (let x = 0, i = 0; x < w; x += 12, i++) p.box(x, y, 11, 8, rnd(r, i + 100) > 0.75 ? "terra-2" : rnd(r, i + 100) < 0.15 ? "terra-1" : "terra");
  },
  "fl-green"(p, w, h) {
    FLOOR["fl-grass"](p, w, h);
    // Stepping stones, winding across.
    for (let x = 6, i = 0; x < w; x += 19, i++) {
      const y = h * 0.55 + Math.sin(i * 1.1) * h * 0.2;
      blob(p, p.ell(x + 4, y + 1.4, 7, 3.4), "stone-2");
      blob(p, p.ell(x + 4, y, 7, 3.4), "stone");
    }
  },
  "fl-space"(p, w, h) {
    fill(p, w, h, "metal");
    for (let x = 0, i = 0; x < w; x += 4, i++) p.box(x, 0, 4, 3, i % 2 ? "coal" : "yellow");
    for (let y = 3; y < h; y += 17) p.hline(0, y, w, "metal-2");
    for (let x = 22; x < w; x += 34) p.vline(x, 3, h, "metal-2");
    for (let y = 3; y < h; y += 17) for (let x = 22; x < w; x += 34) p.dots([[x - 2, y + 2], [x + 2, y + 2]], "white");
  },
};
const DIGITS: Record<number, string[]> = {
  1: [".#.", "##.", ".#.", ".#.", "###"],
  2: ["###", "..#", "###", "#..", "###"],
  3: ["###", "..#", ".##", "..#", "###"],
  4: ["#.#", "#.#", "###", "..#", "..#"],
  5: ["###", "#..", "###", "..#", "###"],
  6: ["###", "#..", "###", "#.#", "###"],
  7: ["###", "..#", "..#", ".#.", ".#."],
  8: ["###", "#.#", "###", "#.#", "###"],
  9: ["###", "#.#", "###", "..#", "###"],
  0: ["###", "#.#", "#.#", "#.#", "###"],
};
export const digit = (n: number) => DIGITS[n];

/* ---------- the view outside ---------- */

/** The glass, inside the window frame, and its two bars: one down the middle, one across the upper third. */
const GLASS = { w: WINDOW.w - 6, h: WINDOW.h - 7 };
const BAR = { x: GLASS.w >> 1, y: 11 };
const onBar = (x: number, y: number) => x === BAR.x || y === BAR.y;
const drawBars = (p: Painter, x: number, y: number, key: string) => p.patch(p.or(p.rect(x + BAR.x, y, 1, GLASS.h), p.rect(x, y + BAR.y, GLASS.w, 1)), key);

/** Steps after which the sky is back where it started: long enough for a cloud to cross it. */
const SKY = 52;
const STARS: Array<[number, number]> = [[3, 4], [9, 2], [15, 7], [6, 9], [22, 3], [34, 14], [2, 15], [14, 14], [23, 9]];
/** The two towers of the bridge, its deck, and where the water begins. */
const TOWERS = [9, 27];
const DECK = 24;
const SEA = 27;
/** The cable's height above the deck: high at the towers, low between them, and down to the shore on both sides. */
const cable = (x: number) => {
  const mid = (TOWERS[0] + TOWERS[1]) / 2;
  if (x >= TOWERS[0] && x <= TOWERS[1]) return DECK - 2 - Math.round((((x - mid) / (TOWERS[1] - mid)) ** 2) * 8);
  const far = x < TOWERS[0] ? TOWERS[0] - x : x - TOWERS[1];
  return Math.min(DECK, DECK - 10 + far);
};

/** The view outside at step `t` of `SKY`: clouds drift one pixel a step, stars twinkle, fog slides past the bridge. */
function drawSky(p: Painter, x: number, y: number, { night, weather }: RoomLook, t: number) {
  const { w, h } = GLASS;
  const sky = p.rect(x, y, w, h);
  const gray = weather === "cloudy" || weather === "rain" || weather === "storm" || weather === "fog" || weather === "snow";
  /** Something drifting right: hidden at both ends of its trip. */
  const drift = (from: number, size: number) => x - size + ((from + size + t) % SKY);
  p.patch(sky, night ? "sky-n" : gray ? "sky-g" : "sky");
  if (night) {
    if (!gray) {
      p.patch(p.ell(x + 28.5, y + 6, 4.4, 4.4), "moon", sky);
      p.patch(p.ell(x + 30.6, y + 5, 3.7, 3.7), "sky-n", sky);
    }
    STARS.forEach(([sx, sy], i) => p.dot(x + sx, y + sy, (t + i * 5) % 26 > 22 ? "cloud-n" : "moon"));
  } else if (weather === "clear" || weather === "partly") {
    p.patch(p.ell(x + 28.5, y + 6, 4.6, 4.6), "yellow", sky);
    // The sun glints now and then.
    if (t % 26 > 21) p.dots([[x + 22, y + 1], [x + 35, y + 1], [x + 22, y + 12], [x + 35, y + 12]], "yellow");
  }
  // Hills on the other side, the water, and the bridge between them.
  p.patch(p.or(p.ell(x + 4, y + SEA + 1, 13, 8), p.ell(x + 34, y + SEA + 1, 11, 6)), night ? "hill-n" : "hill", sky);
  p.patch(p.rect(x, y + SEA, w, h - SEA), night ? "cloud-n" : gray ? "glass-2" : "blue", sky);
  [[3, 1, 5], [15, 2, 6], [28, 1, 5], [8, 4, 4], [22, 4, 6]].forEach(([wx, wy, len], i) => p.hline(x + wx + ((t >> 2) + i) % 3, y + SEA + wy, len, night ? "sky-n" : gray ? "sky-g" : "sky"));
  const red = night ? "red-2" : "red";
  for (let i = 0; i < w; i++) {
    p.dot(x + i, y + cable(i), red);
    // A hanger every third pixel, fainter than the rest of the bridge.
    if (i % 3 === 0 && !TOWERS.includes(i) && cable(i) < DECK - 1) for (let v = cable(i) + 1; v < DECK; v += 2) p.dot(x + i, y + v, red);
  }
  p.box(x, y + DECK, w, 1, red);
  TOWERS.forEach((tx) => {
    p.box(x + tx - 1, y + DECK - 11, 1, 16, red);
    p.box(x + tx + 1, y + DECK - 11, 1, 16, red);
    [DECK - 10, DECK - 6, DECK - 2].forEach((v) => p.dot(x + tx, y + v, red));
  });
  if (night) {
    // Its towers blink, and somebody on the other side is still up.
    if (t % 4 > 1) TOWERS.forEach((tx) => p.dot(x + tx, y + DECK - 12, "red"));
    p.dots([[x + 2, y + 25], [x + 5, y + 23], [x + 33, y + 25], [x + 36, y + 24]], "yellow");
  }
  if (weather !== "clear") {
    const c = night ? "cloud-n" : "white";
    const cloud = (cx: number, cy: number) => p.patch(p.or(p.ell(cx, cy, 5.4, 2.2), p.ell(cx + 3, cy - 1.4, 3.6, 2.8), p.ell(cx - 3, cy - 0.6, 2.6, 1.8)), c, sky);
    cloud(drift(7, 9), y + 7);
    if (gray) {
      cloud(drift(25, 9), y + 5);
      cloud(drift(41, 9), y + 9);
    }
  }
  if (weather === "fog") {
    const back = x - 20 + ((9 + 20 - t + SKY) % SKY);
    p.patch(p.or(p.rect(drift(0, 15), y + 15, 15, 2), p.rect(drift(26, 15), y + 17, 15, 1), p.rect(back, y + 19, 20, 2), p.rect(drift(8, 15), y + 23, 15, 2), p.rect(drift(33, 15), y + 27, 14, 2)), night ? "cloud-n" : "white", sky);
  }
}

const DROPS: Array<[number, number]> = [[2, 3], [5, 14], [8, 0], [11, 19], [14, 8], [16, 22], [20, 5], [23, 16], [26, 1], [29, 11], [32, 20], [35, 7]];
/** Where drops and flakes start, below the clouds, and how far they fall before they begin again. */
const FROM = 9;
const FALL = 24;
const RAIN = 8;
const SNOW = 48;
/** Rain and snow as pixels on the glass, at step `t`. Nothing falls in front of the window frame. */
function weatherDots({ weather }: RoomLook, t: number): Array<[number, number]> {
  const list: Array<[number, number]> =
    weather === "rain" || weather === "storm"
      ? DROPS.flatMap(([x, y0], i): Array<[number, number]> => {
          const y = FROM + ((y0 + t * 3) % FALL);
          return i % 2 || weather === "storm" ? [[x, y], [x, y + 1]] : [[x, y]];
        })
      : weather === "snow"
        ? DROPS.map(([x, y0], i): [number, number] => [x + ((t + i * 5) % 12 > 5 ? 1 : 0), FROM + ((y0 + Math.floor(t / 2)) % FALL)])
        : [];
  return list.filter(([x, y]) => !onBar(x, y) && x < GLASS.w && y < GLASS.h);
}

/** The window: frame, the view at its first step, bars and a sill. Drawn with the day's colors; the room's light dims it. */
function drawWindow(p: Painter, x: number, y: number, look: RoomLook) {
  p.outline = "frame-2";
  p.part(p.rect(x + 1, y, WINDOW.w - 2, WINDOW.h - 3), "frame", { shade: false });
  drawSky(p, x + 3, y + 2, look, 0);
  p.dots(weatherDots(look, 0).map(([dx, dy]) => [x + 3 + dx, y + 2 + dy]), look.weather === "snow" ? "white" : "blue");
  drawBars(p, x + 3, y + 2, "frame");
  p.part(p.rect(x, y + WINDOW.h - 3, WINDOW.w, 1.9), "frame", { shade: false });
  p.outline = "ink";
}

/* ---------- the still picture ---------- */

/** Wallpaper, floor, the window and the shelf's board. Every other piece lies on top (decor.ts). */
export function drawHome(w: number, h: number, wallpaper: string, floor: string, look: RoomLook): Painter {
  const p = new Painter(w, h);
  const l = layoutOf(w, h);
  (WALLPAPER[wallpaper] ?? WALLPAPER["wp-home"])(p, w, l.floor);
  p.oy = l.floor;
  (FLOOR[floor] ?? FLOOR["fl-home"])(p, w, h - l.floor);
  p.oy = 0;
  // Where the wall meets the floor.
  p.box(0, l.floor - 3, w, 3, "trim");
  p.hline(0, l.floor - 1, w, "trim-2");
  drawWindow(p, l.window.x, l.window.y, look);
  // The shelf: a board on two brackets.
  const s = l.shelf;
  p.outline = "frame-2";
  p.part(p.rect(s.x, s.y, s.w, 2.9), "frame", { shade: false });
  p.outline = "ink";
  [s.x + 6, s.x + s.w - 8].forEach((x) => p.stamp(x, s.y + 4, ["ff", "f.", "f."], { f: "frame-2" }));
  return p;
}

/** A small sample of a wallpaper or a floor, for a tile in the tray. */
export function drawSwatch(id: string, size = 24): Painter {
  const p = new Painter(size, size);
  const big = new Painter(96, 64);
  (WALLPAPER[id] ?? FLOOR[id] ?? WALLPAPER["wp-home"])(big, 96, 64);
  // The most telling part: scenery from the middle, patterns from a corner.
  const [ox, oy] = SWATCH_FROM[id] ?? [4, 4];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) p.px[y * size + x] = big.px[(y + oy) * 96 + x + ox];
  return p;
}
const SWATCH_FROM: Record<string, [number, number]> = { "wp-map": [2, 6], "wp-stars": [30, 16], "wp-wine": [40, 6], "wp-space": [36, 18], "wp-beach": [4, 34], "wp-green": [4, 30], "wp-forest": [0, 0], "fl-space": [10, 0], "fl-track": [0, 2], "fl-green": [2, 22] };

/* ---------- what moves ---------- */

export interface RoomLayer {
  id: string;
  /** Where it goes in the room, in art pixels. */
  x: number;
  y: number;
  ms: number;
  frames: () => Painter[];
}
const strip = (n: number, pw: number, ph: number, draw: (p: Painter, t: number) => void) => () =>
  Array.from({ length: n }, (_, t) => {
    const p = new Painter(pw, ph);
    draw(p, t);
    return p;
  });

/** Clear weather: light falls in through the window. */
export const lit = (look: RoomLook) => look.weather === "clear";

/**
 * What moves in the room itself, as small pictures on top of the still one: the view outside, rain or snow on the glass,
 * and the light that falls in. Keep it quiet: paler and slower than the pet. The first frame of each matches the still room.
 */
export function homeLife(l: RoomLayout, look: RoomLook): RoomLayer[] {
  const { night, weather } = look;
  const glass = { x: l.window.x + 3, y: l.window.y + 2 };
  const layers: RoomLayer[] = [
    {
      id: "sky",
      ...glass,
      ms: weather === "clear" ? 600 : weather === "rain" || weather === "storm" ? 900 : 1300,
      frames: strip(SKY, GLASS.w, GLASS.h, (p, t) => {
        drawSky(p, 0, 0, look, t);
        drawBars(p, 0, 0, "frame");
      }),
    },
  ];
  if (weather === "rain" || weather === "storm") layers.push({ id: "rain", ...glass, ms: weather === "storm" ? 85 : 120, frames: strip(RAIN, GLASS.w, GLASS.h, (p, t) => p.dots(weatherDots(look, t), "blue")) });
  if (weather === "snow") layers.push({ id: "snow", ...glass, ms: 260, frames: strip(SNOW, GLASS.w, GLASS.h, (p, t) => p.dots(weatherDots(look, t), "white")) });
  if (lit(look)) {
    // Light from the window: down the wall and onto the floor, beside the pet. By day, dust floats in it.
    const top = l.window.y + WINDOW.h;
    const reach = l.pet.y + 8 - top;
    const lean = Math.round(reach * 0.5);
    const wide = WINDOW.w - 4;
    layers.push({
      id: "light",
      x: l.window.x + 2,
      y: top,
      ms: 420,
      frames: strip(night ? 1 : 24, wide + lean + 14, reach, (p, t) => {
        const beam = p.poly([[0, 0], [wide, 0], [wide + lean + 10, reach], [lean - 4, reach]]);
        p.patch(beam, night ? "beam-n" : "beam");
        p.patch(p.and(beam, p.rect(0, l.floor - top, p.w, reach)), night ? "beam-2-n" : "beam-2");
        if (!night)
          ([[12, 6, 0], [32, 14, 15], [22, 20, 7], [40, 30, 12], [28, 40, 18], [52, 44, 4], [42, 58, 9]] as const).forEach(([x, y, from], i) => {
            const age = (t + from) % 24;
            // Each speck rises a little, then is gone for a while.
            if (age < 17 && y < reach) p.dot(x + (Math.floor((age + i) / 5) % 2), y - Math.floor(age / 4) + 2, "mote");
          });
      }),
    });
  }
  return layers;
}

/** Now and then something passes the window: a gull by day, a shooting star by night. Only when the sky is open. */
export function passerBy(l: RoomLayout, { night, weather }: RoomLook): RoomLayer | undefined {
  if (weather !== "clear" && weather !== "partly" && weather !== "cloudy") return;
  const { w, h } = GLASS;
  const n = night ? 14 : w + 8;
  return {
    id: "passer",
    x: l.window.x + 3,
    y: l.window.y + 2,
    ms: night ? 70 : 110,
    frames: () =>
      Array.from({ length: n }, (_, t) => {
        const p = new Painter(w, h);
        const px = (x: number, y: number, key: string) => !onBar(x, y) && p.dot(x, y, key);
        if (night) {
          // Falls to the left, with a tail; the last frames are empty.
          for (let i = 0; i < 6; i++) if (t - i >= 0 && t - i < 9) px(25 - (t - i) * 2, 1 + (t - i), i ? "cloud-n" : "moon");
        } else {
          const x = w - t;
          const y = 16 - Math.round(Math.sin((t / n) * Math.PI) * 3);
          const up = t % 4 < 2;
          ([[0, up ? -2 : 1], [1, up ? -1 : 0], [2, 0], [3, 0], [4, 0], [5, up ? -1 : 0], [6, up ? -2 : 1]] as const).forEach(([dx, dy], i) => px(x + dx, y + dy, i === 0 || i === 6 ? "ink" : "white"));
        }
        return p;
      }),
  };
}
/** The glass's place and size, for the flash of a storm. */
export const glassOf = (l: RoomLayout): Box => ({ x: l.window.x + 3, y: l.window.y + 2, ...GLASS });
