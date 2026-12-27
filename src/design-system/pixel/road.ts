import { Painter } from "./painter";

/**
 * The road: a tall storybook map of California, and the picture on each stop's postcard. Drawn in code like everything
 * else here. Where things are is for reading and pacing, not for finding your way.
 */

/* ---------- where the stops are ---------- */

/** The map's own size in art pixels. On a wider screen there's more sea on the left and more land on the right. */
export const ROAD_W = 160;
export const ROAD_H = 456;
export type Point = [x: number, y: number];
export const START: Point = [58, 292];
/** Each stop, and the bends on the way to it. */
const WAY: Array<{ id: string; at: Point; via: Point[]; below?: boolean }> = [
  { id: "goldengate", at: [46, 262], via: [[48, 280]] },
  { id: "redwoods", at: [66, 234], via: [[50, 246]] },
  { id: "reyes", at: [32, 206], via: [[52, 214]] },
  { id: "mendocino", at: [32, 146], via: [[40, 188], [29, 166]] },
  { id: "shasta", at: [84, 60], via: [[36, 116], [62, 100], [64, 74]] },
  { id: "tahoe", at: [130, 128], via: [[108, 66], [112, 96]], below: true },
  { id: "napa", at: [80, 182], via: [[112, 150], [92, 158]] },
  { id: "yosemite", at: [130, 250], via: [[98, 200], [106, 232]], below: true },
  { id: "bigsur", at: [88, 428], via: [[136, 300], [112, 340], [122, 392]] },
  { id: "monterey", at: [76, 390], via: [[72, 412]] },
  { id: "santacruz", at: [66, 356], via: [[82, 372]] },
  { id: "halfmoon", at: [50, 324], via: [[52, 344]] },
  { id: "sf", at: START, via: [[46, 306]] },
];
export const ROAD_STOPS = WAY.map(({ id, at, below }) => ({ id, x: at[0], y: at[1], below: !!below }));

/** One bend after the other, softened. */
function smooth(pts: Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const at = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  return [...out, pts[pts.length - 1]];
}
/** Steps of the trail, evenly apart, for each stretch between two stops. */
export const TRAIL: Point[][] = WAY.map(({ at, via }, i) => {
  const line = smooth([i ? WAY[i - 1].at : START, ...via, at]);
  const steps: Point[] = [];
  let left = 0;
  for (let k = 1; k < line.length; k++) {
    const [[x0, y0], [x1, y1]] = [line[k - 1], line[k]];
    const d = Math.hypot(x1 - x0, y1 - y0);
    for (; left < d; left += 5) steps.push([Math.round(x0 + ((x1 - x0) * left) / d), Math.round(y0 + ((y1 - y0) * left) / d)]);
    left -= d;
  }
  return steps;
});
/** Where somebody stands: `leg` stretches done, and how far along the next one, 0 to 1. */
export function onTrail(leg: number, part: number): Point {
  if (leg >= TRAIL.length) return START;
  const steps = TRAIL[Math.max(0, leg)];
  return steps[Math.min(steps.length - 1, Math.floor(part * steps.length))];
}

/* ---------- small things to put on the land ---------- */

type Draw = (p: Painter) => void;
const make = (w: number, h: number, draw: Draw) => {
  const p = new Painter(w, h);
  draw(p);
  return p;
};
/** Stands with its foot on `y`. */
function set(on: Painter, what: Painter, x: number, y: number) {
  what.px.forEach((k, i) => k && on.dot(x - Math.floor(what.w / 2) + (i % what.w), y - what.h + 1 + Math.floor(i / what.w), k));
}
const flat = { shade: false } as const;
const thin = { outline: "green-2" } as const;
const PINE = make(9, 13, (p) => {
  p.box(4, 10, 1, 3, "bark");
  p.part(p.or(p.poly([[4.5, 0.5], [7, 5], [2, 5]]), p.poly([[4.5, 3], [8, 10], [1, 10]])), "green", { ...thin, shade: "green-2" });
});
const TREE = make(10, 11, (p) => {
  p.box(4, 8, 2, 3, "bark");
  p.part(p.ell(5, 4.6, 4, 3.8), "green", thin);
  p.dots([[3, 3], [4, 2]], "grass");
});
const PEAK = make(26, 18, (p) => {
  const m = p.part(p.poly([[13, 1], [25, 18], [1, 18]]), "stone", { outline: "stone-2", shade: "stone-2", depth: 1 });
  p.patch(p.poly([[13, 0], [18, 8], [15, 7], [13, 10], [10, 7], [8, 8]]), "white", m);
});
const HILL = make(28, 10, (p) => p.part(p.ell(14, 11, 13, 9), "grass-2", { outline: "green", shade: false }));
const HOUSE = make(15, 15, (p) => {
  p.part(p.rect(3, 7, 9, 7), "white");
  p.part(p.poly([[7.5, 0.6], [14, 7.4], [1, 7.4]]), "red");
  p.box(6, 10, 3, 4, "log");
  p.dot(8, 12, "yellow");
});
const BRIDGE = make(26, 14, (p) => {
  p.box(1, 9, 24, 2, "red");
  [7, 18].forEach((x) => p.box(x - 1, 1, 2, 12, "red-2"));
  for (let x = 1; x < 25; x++) {
    const near = Math.min(Math.abs(x - 7), Math.abs(x - 18));
    p.dot(x, Math.min(8, 1 + Math.round(near * near * 0.24)), "red");
  }
});
const LIGHT = make(9, 17, (p) => {
  p.part(p.poly([[2.6, 16], [3.4, 5], [5.6, 5], [6.4, 16]]), "white");
  p.box(3, 8, 3, 2, "red");
  p.box(3, 12, 3, 2, "red");
  p.part(p.rect(2.6, 2, 3.8, 3), "yellow", flat);
});
const DOME = make(24, 18, (p) => {
  const m = p.part(p.and(p.ell(9, 18, 13, 17), p.rect(0, 0, 15, 18)), "stone", { outline: "stone-2" });
  p.patch(p.rect(13, 4, 2, 14), "stone-2", m);
  p.dots([[6, 8], [8, 12], [4, 13]], "stone-2");
});
const VINES = make(24, 14, (p) => {
  for (let r = 0; r < 3; r++) for (let x = 1; x < 23; x += 4) {
    p.box(x, 2 + r * 5, 3, 2, r % 2 ? "green" : "green-2");
    p.dot(x + 1, 4 + r * 5, "lilac-2");
  }
});
const WAVE = make(8, 3, (p) => p.dots([[0, 1], [1, 0], [2, 0], [3, 1], [4, 1], [5, 0], [6, 0], [7, 1]], "sky"));
const BOAT = make(13, 13, (p) => {
  p.part(p.poly([[6, 1], [6, 8], [1.5, 8]]), "white", flat);
  p.part(p.poly([[7.4, 3], [7.4, 8], [11, 8]]), "cream", flat);
  p.part(p.poly([[1, 9], [12, 9], [10, 12], [3, 12]]), "red");
});
const WHALE = make(18, 9, (p) => {
  p.part(p.and(p.ell(8, 8, 7, 5.4), p.rect(0, 0, 18, 8)), "blue-2", { shade: false });
  p.dots([[4, 5]], "white");
  p.dots([[8, 1], [7, 0], [9, 0]], "sky");
  p.part(p.poly([[14, 5], [17, 2], [17, 6]]), "blue-2", flat);
});

/** Where the land begins, from top to bottom. */
const COAST: Point[] = [[26, 0], [18, 40], [25, 84], [19, 120], [23, 160], [18, 196], [27, 214], [36, 246], [38, 270], [40, 292], [38, 316], [46, 342], [57, 360], [70, 372], [62, 386], [70, 410], [84, 456]];
const coastAt = (y: number) => {
  const i = Math.max(1, COAST.findIndex((c) => c[1] >= y));
  const [[x0, y0], [x1, y1]] = [COAST[i - 1], COAST[i]];
  const t = (y - y0) / (y1 - y0);
  return x0 + (x1 - x0) * (t * t * (3 - 2 * t)) + Math.sin(y * 0.42) * 1.1 + Math.sin(y * 0.17) * 1.5;
};
/** Steady noise, so the map is the same every time. */
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** The land without the trail. `w`: as wide as the screen has room for. */
export function drawRoadMap(w: number): Painter {
  const p = new Painter(w, ROAD_H);
  const ox = Math.floor((w - ROAD_W) / 2);
  for (let y = 0; y < ROAD_H; y++) {
    const c = Math.round(coastAt(y)) + ox;
    for (let x = 0; x < w; x++) p.px[y * w + x] = x < c - 5 ? "blue" : x < c - 2 ? "teal" : x < c - 1 ? "white" : x < c + 2 ? "sand" : "grass";
  }
  // The valley in the middle, a quilt of fields.
  for (let r = 0; r < 19; r++)
    for (let c = -2; c < 3; c++) {
      const y = 206 + r * 11;
      const wide = 2.4 * Math.sin(((r + 0.7) / 19) * Math.PI) - Math.abs(c + 0.4);
      if (wide + rnd(r * 5 + c) * 0.9 < 0.4) continue;
      const x = Math.round(106 + r * 0.7 + c * 9);
      const kind = Math.floor(rnd(r * 7 + c + 0.6) * 3);
      for (let j = 0; j < 10; j++) for (let k = 0; k < 8; k++) p.dot(x + k + ox, y + j, kind === 0 ? (k % 3 ? "straw" : "straw-2") : kind === 1 ? (j % 3 ? "grass-2" : "green") : j % 3 ? "straw" : "sand");
    }
  // Blades of grass.
  for (let i = 0; i < (w * ROAD_H) / 170; i++) {
    const x = Math.floor(rnd(i) * w);
    const y = Math.floor(rnd(i + 0.5) * ROAD_H);
    if (p.px[y * w + x] === "grass") p.dots([[x, y], [x + 1, y - 1]], "grass-2");
  }
  // The sea.
  for (let i = 0; i < 60; i++) {
    const y = 8 + i * 7.6;
    const x = 5 + rnd(i + 0.2) * Math.max(1, coastAt(y) + ox - 20);
    if (coastAt(y) + ox > 20) set(p, WAVE, Math.round(x), Math.round(y));
  }
  const at = (x: number) => x + ox;
  // Clear of the trail, so it always reads.
  const free = (x: number, y: number, r: number) => TRAIL.flat().every(([tx, ty]) => Math.abs(tx - x) > r || ty - y > 5 || ty - y < -15) && WAY.every((s) => Math.abs(s.at[0] + (s.below ? 0 : 28) - x) > (s.below ? 26 : 46) || Math.abs(s.at[1] + (s.below ? 14 : 0) - y + 5) > 15);
  const things: Array<[y: number, what: Painter, x: number]> = [];
  const put = (what: Painter, x: number, y: number, r = 9) => free(x, y, r) && things.push([y, what, x]);
  // The Sierra down the right side, and hills by the sea.
  for (let i = 0; i < 9; i++) put(PEAK, 150 + (i % 3) * 5, 100 + i * 28, 15);
  for (let x = 176; x < w - ox + 20; x += 24) for (let i = 0; i < 12; i++) things.push([64 + i * 34 + (x % 3) * 7, i % 3 ? PEAK : HILL, x + (i % 2) * 9]);
  for (let i = 0; i < 30; i++) put(HILL, 78 + rnd(i + 3) * 84, 262 + i * 6.5, 11);
  // Woods up north, fewer the further south.
  for (let i = 0; i < 260; i++) {
    const y = Math.floor(8 + Math.pow(rnd(i + 0.7), 1.25) * (ROAD_H - 20));
    const c = coastAt(y);
    const x = Math.floor(c + 9 + rnd(i + 0.1) * (w - ox - c - 12));
    if (y > 204 && y < 414 && x > 86 + (y - 204) * 0.06 && x < 134 + (y - 204) * 0.06) continue;
    put(y < 240 ? PINE : TREE, x, y, 7);
  }
  things.sort((a, b) => a[0] - b[0]).forEach(([y, what, x]) => set(p, what, at(Math.round(x)), y));
  // The places themselves, beside their stops.
  const lake = new Painter(26, 14);
  lake.part(lake.ell(13, 7, 11, 5.6), "teal", { outline: "white", shade: "blue" });
  const big = make(40, 30, (q) => {
    const m = q.part(q.poly([[20, 1], [39, 30], [1, 30]]), "stone", { outline: "stone-2", shade: "stone-2" });
    q.patch(q.poly([[20, 0], [29, 14], [25, 12], [22, 17], [18, 12], [14, 16], [11, 14]]), "white", m);
  });
  set(p, big, at(84), 48);
  set(p, lake, at(130), 118);
  // The far side of the Golden Gate.
  p.patch(p.ell(at(7), 268, 9, 8), "sand");
  p.patch(p.ell(at(6), 267, 8, 7), "grass");
  set(p, BRIDGE, at(25), 270);
  set(p, LIGHT, at(16), 208);
  set(p, VINES, at(80), 172);
  set(p, DOME, at(133), 236);
  set(p, HOUSE, at(72), 284);
  if (ox > -6) set(p, WHALE, at(18), 348);
  set(p, BOAT, at(38), 402);
  if (ox > 14) set(p, BOAT, 14, 96);
  return p;
}

/* ---------- postcards ---------- */

export const CARD_W = 140;
export const CARD_H = 60;
const sky = (p: Painter, top = "sky", low?: string) => {
  p.box(0, 0, CARD_W, CARD_H, top);
  if (low) p.box(0, 30, CARD_W, 30, low);
};
const sun = (p: Painter, x: number, y: number, r = 6, key = "yellow") => p.patch(p.ell(x, y, r, r), key);
const cloud = (p: Painter, x: number, y: number, key = "white") => p.patch(p.or(p.ell(x, y, 6, 3), p.ell(x + 6, y - 2, 5, 4), p.ell(x + 12, y, 6, 3)), key);
const sea = (p: Painter, y: number, key = "blue") => {
  p.box(0, y, CARD_W, CARD_H - y, key);
  for (let i = 0; i < 16; i++) p.hline(Math.floor(rnd(i) * CARD_W), y + 2 + Math.floor(rnd(i + 0.4) * (CARD_H - y - 3)), 5, "sky");
};
const ground = (p: Painter, y: number, key = "grass", edge = "green") => {
  p.box(0, y, CARD_W, CARD_H - y, key);
  p.hline(0, y, CARD_W, edge);
};
const pine = (p: Painter, x: number, foot: number, s: number) => {
  p.box(x - 1, foot - 3 * s, 2, 3 * s, "bark");
  p.part(p.or(p.poly([[x, foot - 13 * s], [x + 4 * s, foot - 7 * s], [x - 4 * s, foot - 7 * s]]), p.poly([[x, foot - 10 * s], [x + 5 * s, foot - 2 * s], [x - 5 * s, foot - 2 * s]])), "green", { outline: "green-2" });
};
const mount = (p: Painter, x: number, foot: number, h: number, half: number, snow = 0.4, key = "stone") => {
  const m = p.part(p.poly([[x, foot - h], [x + half, foot], [x - half, foot]]), key, { outline: "stone-2" });
  if (!snow) return;
  const y = foot - h + h * snow;
  const u = half * snow;
  p.patch(p.poly([[x, foot - h - 1], [x + u, y], [x + u * 0.4, y - 2], [x, y + 3], [x - u * 0.5, y - 2], [x - u, y + 1]]), "white", m);
};

/** The front of each postcard. */
export const CARD_ART: Record<string, Draw> = {
  goldengate(p) {
    sky(p);
    sun(p, 118, 13);
    cloud(p, 14, 12);
    p.patch(p.or(p.ell(16, 48, 34, 14), p.ell(130, 48, 28, 16)), "hill");
    sea(p, 46);
    const [a, b, top, deck] = [44, 98, 9, 40];
    for (let x = 0; x < CARD_W; x++) {
      const y = x < a ? deck - 1 - (deck - top) * (x / a) ** 2 : x <= b ? top + (deck - 3 - top) * (1 - ((x - 71) / 27) ** 2) : deck - 1 - (deck - top) * (1 - (x - b) / 42) ** 2;
      p.dot(x, Math.round(y), "red");
      if (x % 4 === 0) p.vline(x, Math.round(y) + 1, deck - Math.round(y) - 1, "red-2");
    }
    p.box(0, deck, CARD_W, 3, "red");
    p.hline(0, deck + 3, CARD_W, "red-2");
    [a, b].forEach((x) => {
      p.box(x - 3, top - 3, 2, 45, "red");
      p.box(x + 1, top - 3, 2, 45, "red-2");
      [top - 3, top + 8, top + 19].forEach((y) => p.box(x - 3, y, 6, 2, "red"));
    });
    cloud(p, 62, 50);
    cloud(p, 6, 52);
  },
  redwoods(p) {
    p.box(0, 0, CARD_W, CARD_H, "grove-2");
    p.box(0, 0, CARD_W, 16, "green");
    for (let i = 0; i < 9; i++) p.box(6 + i * 16, 0, 4, 48, "green-2");
    ground(p, 48, "green", "green-2");
    ([[18, 9], [52, 13], [96, 10], [126, 12]] as const).forEach(([x, r]) => {
      p.part(p.poly([[x - r * 0.7, 0], [x + r * 0.7, 0], [x + r, 54], [x - r, 54]]), "rust-2", { shade: "bark-2", depth: 2 });
      for (let k = 0; k < 5; k++) p.vline(x - r * 0.5 + k * r * 0.25, 4 + k * 7, 14, "rust");
    });
    p.patch(p.poly([[66, 0], [84, 0], [60, 60], [28, 60]]), "beam-2");
    for (let i = 0; i < 9; i++) p.part(p.ell(6 + i * 16, 58, 8, 5), "green", { outline: "green-2" });
  },
  reyes(p) {
    sky(p, "sky-g");
    cloud(p, 14, 10);
    cloud(p, 96, 15);
    sea(p, 38, "blue-2");
    p.part(p.poly([[64, 60], [72, 34], [96, 27], [140, 24], [140, 60]]), "straw", { outline: "bark" });
    p.part(p.poly([[64, 60], [72, 34], [84, 31], [80, 60]]), "bark", { outline: false });
    p.part(p.poly([[82, 31], [84, 12], [92, 12], [94, 31]]), "white");
    p.box(84, 17, 8, 4, "red");
    p.box(83, 25, 10, 4, "red");
    p.part(p.rect(84, 5, 8, 7), "yellow", flat);
    p.part(p.poly([[88, 0], [94, 5], [82, 5]]), "red", flat);
    p.patch(p.poly([[83, 6], [83, 10], [20, 20], [20, 0]]), "shine-warm");
    for (let i = 0; i < 8; i++) p.box(100 + i * 5, 34 + i * 3, 5, 2, "stone-2");
  },
  mendocino(p) {
    sky(p, "sky");
    sun(p, 24, 12);
    cloud(p, 84, 12);
    sea(p, 28, "teal");
    p.part(p.ell(112, 30, 13, 9), "stone", { outline: "stone-2" });
    p.part(p.ell(90, 32, 6, 5), "stone", { outline: "stone-2" });
    p.box(0, 42, CARD_W, 1, "white");
    p.box(0, 43, CARD_W, 17, "sand");
    const glass = ["teal", "green", "blue", "sky", "white", "teal-2", "lilac", "orange"];
    for (let i = 0; i < 64; i++) p.part(p.ell(3 + rnd(i) * 134, 46 + rnd(i + 0.3) * 13, 1.6, 1.2), glass[i % 8], { outline: i % 3 ? false : "sand-2", shade: false });
  },
  shasta(p) {
    sky(p, "sky", "glass");
    cloud(p, 100, 11);
    mount(p, 70, 50, 46, 62, 0.62);
    mount(p, 104, 50, 26, 26, 0.5);
    ground(p, 48, "white", "white-2");
    [8, 24, 116, 132].forEach((x, i) => pine(p, x, 54, i % 2 ? 2 : 2.4));
    // The one it made itself.
    p.part(p.ell(62, 54, 5, 4), "white");
    p.part(p.ell(62, 47, 4.4, 4), "white");
    p.part(p.or(p.ell(58.6, 44, 1.6, 2), p.ell(65.4, 44, 1.6, 2)), "white", flat);
    p.dots([[60, 47], [64, 47]], "ink");
    p.dot(62, 48, "orange");
  },
  tahoe(p) {
    sky(p);
    sun(p, 70, 11, 7);
    for (let i = 0; i < 5; i++) mount(p, 12 + i * 30, 32, 16 + (i % 2) * 7, 22, 0.45);
    p.box(0, 31, CARD_W, 29, "teal");
    p.box(0, 31, CARD_W, 3, "blue");
    // Everything twice: the lake is that clear.
    for (let i = 0; i < 5; i++) p.patch(p.poly([[12 + i * 30, 40 + (i % 2) * 4], [26 + i * 30, 34], [-2 + i * 30, 34]]), "teal-2");
    for (let i = 0; i < 9; i++) p.hline(58 + rnd(i) * 18, 37 + i * 2, 8, "yellow");
    [5, 16, 128, 137].forEach((x, i) => pine(p, x, 60, i % 2 ? 2.4 : 3));
  },
  napa(p) {
    sky(p, "gold-1");
    sun(p, 112, 17, 8, "orange");
    p.patch(p.or(p.ell(28, 34, 44, 14), p.ell(110, 36, 46, 12)), "hill");
    ground(p, 32, "grass-2", "green");
    for (let i = -5; i < 6; i++) p.patch(p.limb(70 + i * 9, 33, 70 + i * 30, 62, 2.4), "green-2");
    for (let i = -5; i < 6; i++) for (let k = 0; k < 4; k++) {
      const y = 38 + k * 6;
      const x = 70 + i * (9 + (21 * (y - 33)) / 29);
      p.dots([[x, y], [x + 1, y], [x, y + 1]], "lilac-2");
    }
    p.part(p.rect(18, 21, 18, 12), "wool");
    p.part(p.poly([[27, 13], [39, 22], [15, 22]]), "terra");
    p.box(25, 26, 4, 7, "bark");
  },
  yosemite(p) {
    sky(p, "sky", "sky-g");
    cloud(p, 14, 11);
    mount(p, 20, 46, 26, 34, 0, "concrete");
    const m = p.part(p.and(p.ell(84, 50, 34, 44), p.rect(40, 0, 62, 50)), "stone", { outline: "stone-2", depth: 2 });
    p.patch(p.rect(97, 8, 5, 42), "stone-2", m);
    for (let i = 0; i < 7; i++) p.vline(62 + i * 5, 18 + ((i * 7) % 12), 9, "stone-2");
    p.patch(p.rect(28, 24, 3, 22), "white");
    ground(p, 46);
    for (let i = 0; i < 10; i++) pine(p, 5 + i * 14.4, 52, 1.1 + (i % 3) * 0.3);
    p.patch(p.poly([[0, 60], [48, 52], [92, 56], [140, 51], [140, 60]]), "blue");
  },
  bigsur(p) {
    sky(p, "sky", "gold-1");
    sun(p, 26, 28, 7, "orange");
    sea(p, 32, "blue-2");
    p.part(p.poly([[72, 60], [78, 36], [96, 22], [140, 12], [140, 60]]), "green", { outline: "green-2" });
    p.part(p.poly([[56, 60], [72, 44], [80, 34], [86, 60]]), "bark", { outline: false });
    // The road that goes wiggle.
    const way: Point[] = [[138, 24], [112, 29], [124, 36], [98, 40], [112, 47], [88, 51], [100, 60]];
    for (let i = 1; i < way.length; i++) p.patch(p.limb(...way[i - 1], ...way[i], 2), "stone-2");
    for (let i = 1; i < way.length; i++) p.patch(p.limb(...way[i - 1], ...way[i], 0.4), "white");
    p.patch(p.and(p.minus(p.ell(74, 50, 14, 11), p.ell(74, 54, 9, 10)), p.rect(56, 36, 34, 14)), "stone");
    p.hline(52, 57, 18, "white");
    p.hline(46, 54, 14, "sky");
  },
  monterey(p) {
    p.box(0, 0, CARD_W, CARD_H, "blue-2");
    p.box(0, 0, CARD_W, 18, "blue");
    for (let i = 0; i < 4; i++) p.patch(p.poly([[20 + i * 32, 0], [28 + i * 32, 0], [16 + i * 32, 60], [2 + i * 32, 60]]), "blue");
    ([[24, 20, 9, "pink"], [64, 14, 7, "lilac"], [92, 28, 11, "orange"], [124, 16, 7, "pink"]] as const).forEach(([x, y, r, key], n) => {
      for (let k = -2; k <= 2; k++) for (let i = 0; i < r * 2.2; i++) p.dot(x + k * r * 0.34 + Math.sin((i + n * 3 + k) * 0.7) * 1.4, y + i, k % 2 ? key : "white");
      p.part(p.and(p.ell(x, y, r, r * 0.85), p.rect(x - r - 1, y - r, r * 2 + 2, r)), key, { shade: key + "-2" });
      p.dots([[x - r * 0.4, y - r * 0.5], [x - r * 0.2, y - r * 0.6]], "white");
    });
    for (let i = 0; i < 7; i++) p.patch(p.or(...[0, 1, 2, 3].map((k) => p.ell(6 + i * 21 + Math.sin(k + i) * 2.6, 58 - k * 6, 2, 4))), "green-2");
  },
  santacruz(p) {
    sky(p, "sky", "gold-1");
    sun(p, 20, 14);
    sea(p, 36, "teal");
    // The big wheel on the beach.
    p.patch(p.rect(74, 34, 66, 5), "bark");
    for (let x = 76; x < 140; x += 8) p.vline(x, 38, 8, "bark-2");
    const ring = p.minus(p.ell(108, 19, 16, 16), p.ell(108, 19, 14, 14));
    for (let a = 0; a < 8; a++) p.patch(p.limb(108, 19, 108 + Math.cos((a * Math.PI) / 4) * 14, 19 + Math.sin((a * Math.PI) / 4) * 14, 0.5), "white-2");
    p.patch(ring, "red");
    for (let a = 0; a < 8; a++) p.part(p.ell(108 + Math.cos((a * Math.PI) / 4) * 16, 19 + Math.sin((a * Math.PI) / 4) * 16, 2.2, 2), ["yellow", "blue", "pink", "green"][a % 4], flat);
    // A board on a wave.
    p.part(p.poly([[0, 60], [0, 44], [18, 38], [36, 42], [48, 54], [60, 60]]), "teal-2", { outline: "white", shade: false });
    p.part(p.ell(32, 43, 10, 2.4, 2, 18), "yellow");
    p.box(0, 57, CARD_W, 3, "sand");
  },
  halfmoon(p) {
    sky(p, "gold-1");
    p.patch(p.ell(112, 14, 9, 9), "white");
    p.patch(p.ell(116, 12, 8, 8), "gold-1");
    p.patch(p.or(p.ell(30, 38, 50, 12), p.ell(112, 40, 44, 12)), "hill");
    ground(p, 36, "grass-2", "green");
    const pumpkin = (x: number, foot: number, r: number) => {
      p.part(p.or(p.ell(x - r * 0.55, foot - r * 0.8, r * 0.7, r * 0.8), p.ell(x + r * 0.55, foot - r * 0.8, r * 0.7, r * 0.8)), "orange");
      p.part(p.ell(x, foot - r * 0.8, r * 0.6, r * 0.86), "orange");
      p.box(x - 1, foot - r * 1.9, 2, Math.max(2, r * 0.35), "green-2");
    };
    [10, 34, 56, 116, 132].forEach((x, i) => pumpkin(x, 45 + (i % 2) * 2, 4 + (i % 2)));
    pumpkin(84, 58, 19);
    pumpkin(26, 58, 6);
    pumpkin(122, 58, 7);
  },
  sf(p) {
    sky(p, "sky", "gold-1");
    sun(p, 16, 13);
    cloud(p, 100, 9);
    p.part(p.poly([[70, 2], [76, 40], [64, 40]]), "white", { shade: "white-2", outline: "frame-2" });
    ([[44, 16, 11, "lilac"], [56, 22, 9, "glass"], [84, 14, 11, "glass"], [97, 24, 10, "terra"], [32, 26, 10, "candy"], [109, 20, 9, "lilac"], [120, 28, 12, "candy"]] as const).forEach(([x, y, w, key]) => {
      p.part(p.rect(x, y, w, 44 - y), key, { shade: false, outline: "frame-2" });
      for (let j = y + 3; j < 38; j += 4) for (let i = x + 2; i < x + w - 1; i += 3) p.dot(i, j, "yellow");
    });
    p.part(p.poly([[0, 60], [0, 46], [60, 38], [140, 48], [140, 60]]), "stone", { outline: "stone-2", shade: false });
    p.patch(p.limb(0, 53, 140, 53, 0.5), "stone-2");
    // Home by cable car.
    p.part(p.rect(52, 40, 36, 14), "red");
    p.part(p.rect(48, 36, 44, 4), "gold", flat);
    for (let i = 0; i < 4; i++) p.box(55 + i * 8, 43, 6, 5, "cream");
    p.part(p.or(p.ell(60, 55, 2.6, 2.6), p.ell(80, 55, 2.6, 2.6)), "coal", flat);
  },
};
export function drawCard(id: string): Painter {
  const p = new Painter(CARD_W, CARD_H);
  CARD_ART[id]?.(p);
  return p;
}
