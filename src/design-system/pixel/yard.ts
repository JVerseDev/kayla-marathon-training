import type { Species } from "../notebook/Flower";
import { FLOWER, drawFlower } from "./flowers";
import { FIT, type Box, type HomeLayout, type Point, type RoomLayer, type RoomLook } from "./home";
import { Painter } from "./painter";

/**
 * The yard, beside the room and as big: sky, hills, a fence with a gate, a tree, a pond, and the bed where every finished
 * week grows a flower. Like the room it's one still picture (two: the clouds pass between them) with everything else on top.
 */
export interface YardLayout extends HomeLayout {
  tree: Point;
  pond: Point & { rx: number; ry: number };
  gate: Point;
  /** Where flowers stand, in the order they're planted. */
  bed: Point[];
}
/** Enough for both plans, start to finish: most stand along the fence, the last ones spill over into the grass. */
export const BED = 66;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
/** The same number for the same place, every time. */
const rnd = (a: number, b = 0) => {
  let n = Math.imul(a + 1, 374761393) + Math.imul(b + 1, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

export function yardLayoutOf(w: number, h: number): YardLayout {
  const depth = clamp(Math.round(h * 0.6), 112, 176);
  const floor = h - depth;
  const cx = Math.round(w / 2);
  const line = floor + 62;
  const big = (x: number): Box => ({ x: x - FIT.big.w / 2, y: line - FIT.big.h, w: FIT.big.w, h: FIT.big.h });
  const toy = (x: number, y: number): Box => ({ x: Math.round(x - FIT.toy.w / 2), y: Math.round(y - FIT.toy.h), w: FIT.toy.w, h: FIT.toy.h });
  const deep = h - line >= 66;
  const tree = { x: 24, y: floor + 11 };
  const pond = { x: w - 36, y: floor + 15, rx: 27, ry: 8 };
  const side = Math.min(67, cx - 15);
  return {
    scene: "yard",
    w,
    h,
    floor,
    tree,
    pond,
    gate: { x: cx, y: floor },
    bed: bedOf(w, floor, cx, tree, pond),
    places: {
      ybig1: big(25),
      ybig2: big(w - 25),
      ytoy1: deep ? toy(cx - side, h - 30) : toy(cx - 34, h - 13),
      ytoy2: deep ? toy(cx + side, h - 30) : toy(cx + 34, h - 13),
      ytoy3: toy(cx, h - (deep ? 10 : 12)),
    },
    pet: { x: cx, y: line },
    reach: clamp(cx - 62, 10, 60),
    gift: { x: cx - 40, y: line + 12 },
    chest: { x: cx + 31, y: line + 1 },
    bag: { x: cx - 26, y: line + 3 },
    later: { plate: { x: cx - 20, y: line + 12 } },
    stands: {
      tree: [{ x: tree.x + 21, y: floor + 24, left: true }],
      pond: [{ x: pond.x - pond.rx - 7, y: floor + 27 }],
      swim: [{ x: pond.x - 1, y: pond.y + 5, water: true, left: true }],
      branch: [{ x: tree.x + 20, y: floor - 20, perch: true }],
      fence: [{ x: cx + 26, y: floor + 6, perch: true, left: true }],
      gate: [{ x: Math.round((tree.x + 21 + pond.x - pond.rx - 7) / 2), y: floor + 17 }],
      grass: [deep ? { x: cx - 34, y: h - 16 } : { x: 20, y: h - 33 }],
      lawn: [deep ? { x: cx + 34, y: h - 16, left: true } : { x: w - 20, y: h - 33, left: true }],
      // Two who come together: in front of the gate (or beside the pet, where that's too narrow), or whispering in the grass.
      pair: w < 172 ? [w - 45, w - 18].map((x, i) => ({ x, y: h - 33, left: i > 0 })) : [-14, 14].map((d) => ({ x: Math.round((tree.x + 21 + pond.x - pond.rx - 7) / 2) + d, y: floor + 15, left: d > 0 })),
      whisper: [0, 27].map((d) => ({ x: (deep ? cx - 42 : 18) + d, y: deep ? h - 16 : h - 33, left: d > 0 })),
    },
  };
}

const ALONG = 48;
/** Three loose rows along the fence, left and right of the gate. Early flowers spread out, later ones fill the gaps. */
function bedOf(w: number, floor: number, gate: number, tree: Point, pond: { x: number; rx: number }): Point[] {
  const out: Array<Point & { luck: number }> = [];
  for (let gap = 9; out.length < ALONG && gap > 4; gap--) {
    out.length = 0;
    [0, 3, 6].forEach((dy, row) => {
      for (let x = 6 + ((row * gap) / 3) * 1; x < w - 5; x += gap) {
        const at = Math.round(x);
        if (Math.abs(at - gate) < 15 || Math.abs(at - tree.x) < 7 || (dy === 6 && Math.abs(at - pond.x) < pond.rx + 2)) continue;
        out.push({ x: at, y: floor + dy - 1, luck: rnd(at, row) });
      }
    });
  }
  const along = out.sort((a, b) => a.luck - b.luck).slice(0, ALONG);
  const wild: Point[] = [];
  for (let i = 0; along.length + wild.length < BED; i++) {
    const x = Math.round(6 + rnd(i, 50) * (w - 12));
    const y = floor + 13 + Math.round(rnd(i, 51) * 9);
    if (Math.abs(x - gate) < 11 || Math.abs(x - tree.x) < 9 || Math.abs(x - pond.x) < pond.rx + 5 || (i < 400 && wild.some((p) => Math.abs(p.x - x) < 5 && Math.abs(p.y - y) < 4))) continue;
    wild.push({ x, y });
  }
  return [...along, ...wild].map(({ x, y }) => ({ x, y }));
}

/**
 * Where a crowd stands when everybody comes: in two rows along the fence, then beside the pet, then in front of it. The more
 * there are, the closer they stand. Nobody stands on the pet or under the buttons in the corners, or in front of the people
 * whose places are in `keep`.
 */
export function crowdOf(l: YardLayout, n: number, keep: Array<Point & { w: number }> = []): Array<Point & { left: boolean }> {
  const { w, floor, pet } = l;
  const out: Point[] = [];
  const row = (y: number, gap: number, from: number, shift = 0) => {
    const k = Math.max(1, Math.floor((w - 2 * from) / gap));
    const step = (w - 2 * from) / k;
    for (let i = 0; i <= k - (shift ? 1 : 0); i++) out.push({ x: Math.round(from + (i + shift) * step), y });
  };
  // With people among them there are fewer places left, so a full house stands even closer.
  for (let gap = 32; out.length < n && gap > (keep.length ? 4 : 11); gap--) {
    out.length = 0;
    row(floor + 14, gap, 18);
    row(floor + 30, gap, 18, 0.5);
    // A dozen fit along the fence. With people in the middle of it, some come forward.
    if (n > 12 || keep.length) {
      const beside = Math.min(60, pet.x - 18);
      [-1, 1].forEach((s) => out.push({ x: pet.x + s * beside, y: pet.y + 6 }, ...(keep.length && n > 24 ? [{ x: pet.x + s * beside, y: pet.y + 25 }] : [])));
      // A small screen has no room in front of the pet: a third row behind it instead.
      if (l.h - pet.y >= 66) row(pet.y + 47, gap, 18);
      else row(floor + 45, gap, 18);
      if (l.h - pet.y >= 90) row(pet.y + 68, gap, 46);
    }
    const free = out.filter((p, i) => out.findIndex((q) => q.x === p.x && q.y === p.y) === i && !keep.some((k) => Math.abs(p.x - k.x) < k.w / 2 + 15 && p.y > k.y - 34 && p.y < k.y + 26));
    out.splice(0, out.length, ...free);
  }
  // Never fewer places than friends, however small the screen.
  return Array.from({ length: n }, (_, i) => out[i % out.length]).map((p) => ({ ...p, left: p.x > w / 2 }));
}

/* ---------- the still pictures ---------- */

const gray = (look: RoomLook) => look.weather !== "clear" && look.weather !== "partly";

/** Sky, hills and the bridge. At night it's painted a shade lighter than it looks: the evening's tint lies over it. */
export function drawYardSky(w: number, h: number, look: RoomLook): Painter {
  const p = new Painter(w, h);
  const { floor } = yardLayoutOf(w, h);
  const n = look.night;
  p.box(0, 0, w, floor + 2, n ? "cloud-n" : gray(look) ? "sky-g" : "sky");
  if (!n && !gray(look)) {
    // The sun, away from the buttons in the corner.
    p.patch(p.ell(w * 0.56, floor * 0.42, 8, 8), "yellow");
    p.patch(p.ell(w * 0.56 - 1.5, floor * 0.42 - 1.5, 5, 5), "gold-1");
  }
  // Far away: the bridge between two hills. In thick fog only the tips of its towers show.
  const by = floor - 27;
  const red = n ? "red-2" : "red";
  const x0 = Math.round(w * 0.36);
  p.patch(p.ell(w * 0.1, floor - 4, w * 0.32, 27), n ? "hill-n" : "hill");
  p.patch(p.ell(w * 0.92, floor - 2, w * 0.36, 25), n ? "hill-n" : "hill");
  if (look.weather !== "fog") {
    p.hline(x0 - 4, by + 9, Math.round(w * 0.34), red);
    [x0 + 6, x0 + 34].forEach((x) => (p.box(x, by - 8, 2, 22, red), p.box(x + 3, by - 8, 2, 22, red), p.hline(x, by - 6, 5, red), p.hline(x, by, 5, red)));
    for (let i = 0; i <= 26; i++) p.dot(x0 + 9 + i, by - 7 + Math.round(((13 - Math.abs(13 - i)) / 13) ** 0.7 * 13), red);
  } else [x0 + 6, x0 + 34].forEach((x) => (p.box(x, by - 8, 2, 5, red), p.box(x + 3, by - 8, 2, 5, red)));
  return p;
}

/** The gate's posts in race week hold a banner, high enough for Kayla and Jan (and a sign) to stand under it. */
const raceGate = (floor: number) => Math.max(34, Math.min(60, floor - 8));

/** Everything on the ground: fence, gate, grass, the empty bed, the tree and the pond. */
export function drawYardGround(w: number, h: number, look: RoomLook, race?: "napa" | "sf" | "race", open = true): Painter {
  const p = new Painter(w, h);
  const l = yardLayoutOf(w, h);
  const { floor, tree, pond, gate } = l;
  const cx = gate.x;
  // Fence.
  for (let x = 1; x < w; x += 9) {
    if (Math.abs(x + 3 - cx) < 14) continue;
    p.part(p.or(p.rect(x, floor - 18, 6, 20), p.poly([[x, floor - 18], [x + 6, floor - 18], [x + 3, floor - 22]])), "frame", { shade: "white-2" });
  }
  [floor - 14, floor - 6].forEach((y) => [[0, cx - 13], [cx + 13, w]].forEach(([a, b]) => p.part(p.rect(a, y, b - a, 2.9), "frame", { shade: "white-2" })));
  // Grass, with tufts and a few specks of clover.
  p.box(0, floor, w, h - floor, "grass");
  for (let i = 0; i < (w * (h - floor)) / 230; i++) {
    const x = Math.round(rnd(i, 1) * (w - 4));
    const y = Math.round(floor + 12 + rnd(i, 2) * (h - floor - 16));
    p.dots([[x, y - 1], [x + 1, y], [x + 2, y], [x + 3, y - 1]], "grass-2");
    if (i % 6 === 0) p.dots([[x + 6, y + 2], [x + 7, y + 1]], i % 12 ? "white" : "gold-1");
  }
  // The bed at the foot of the fence.
  [[2, cx - 14], [cx + 14, w - 2]].forEach(([a, b]) => {
    p.patch(p.rect(a, floor, b - a, 7), "mud");
    p.hline(a, floor + 7, b - a, "bark-2");
    for (let x = a + 2; x < b - 2; x += 5) p.dot(x, floor + 2 + Math.floor(rnd(x) * 4), "bark-2");
  });
  // Stepping stones: from the house on the left, and up to the gate.
  [[8, 71], [23, 68], [38, 72], [cx, 24], [cx + 1, 38], [cx - 1, 52]].forEach(([x, y], i) => {
    if (i > 2 || x < cx - 24) p.part(p.ell(x, floor + y, 6.4, 2.6), "stone", { outline: false, depth: 1 });
  });
  // The gate: two posts and a leaf that stands open when you may go through.
  if (open) {
    p.part(p.poly([[cx - 11, floor - 16], [cx - 4, floor - 12], [cx - 4, floor + 6], [cx - 11, floor + 1]]), "frame", { shade: "white-2" });
    p.box(cx - 3, floor - 14, 13, 16, "grass-2");
    p.box(cx - 3, floor - 4, 13, 6, "grass");
  } else {
    p.part(p.or(p.rect(cx - 10, floor - 15, 20, 16), p.ell(cx, floor - 15, 10, 5)), "frame", { shade: "white-2" });
    [-6, -1, 4].forEach((x) => p.vline(cx + x, floor - 16, 16, "white-2"));
    p.part(p.rect(cx + 5, floor - 7, 3, 3), "yellow", { shade: "yellow-2" });
  }
  const tall = race ? raceGate(floor) : 22;
  [cx - 14, cx + 10].forEach((x) => p.part(p.rect(x, floor - tall, 4, tall + 3), "bark"));
  if (race) {
    // The banner over it.
    const m = p.part(p.or(p.rect(cx - 19, floor - tall - 3, 38, 11)), race === "napa" ? "lilac" : race === "sf" ? "red" : "teal");
    letters(p, race === "napa" ? "NAPA" : race === "sf" ? "SF" : "RACE", cx, floor - tall - 1);
    for (let x = cx - 18; x < cx + 19; x += 4) p.patch(p.rect(x, floor - tall + 6, 2, 2), "white", m);
  }
  // The pond, with a lily pad.
  const water = p.part(p.ell(pond.x, pond.y, pond.rx, pond.ry), look.night ? "blue-2" : "blue", { shade: "blue-2", depth: 2, outline: "stone-2" });
  p.patch(p.ell(pond.x - 8, pond.y - 3, 12, 2), "tile", water);
  p.part(p.ell(pond.x + 16, pond.y + 2, 4.4, 1.9), "green", { shade: "green-2", outline: false });
  p.dots([[pond.x + 15, pond.y], [pond.x + 16, pond.y - 1], [pond.x + 17, pond.y]], "pink");
  // The tree, and a branch to sit on.
  const top = floor - 38;
  p.part(p.or(p.poly([[tree.x - 5, tree.y], [tree.x - 3, top], [tree.x + 4, top], [tree.x + 6, tree.y]]), p.limb(tree.x + 3, floor - 14, tree.x + 24, floor - 19, 1.7)), "bark", { depth: 1 });
  p.vline(tree.x, floor - 10, 8, "bark-2");
  p.vline(tree.x + 2, floor - 2, 6, "bark-2");
  const crown = p.part(p.or(p.ell(tree.x, top - 4, 23, 17), p.ell(tree.x - 14, top + 5, 13, 10), p.ell(tree.x + 14, top + 3, 13, 10), p.ell(tree.x + 6, top - 15, 14, 10)), "green", { depth: 3 });
  p.patch(p.or(p.ell(tree.x - 5, top - 12, 9, 4), p.ell(tree.x + 10, top - 18, 6, 3), p.ell(tree.x - 15, top + 1, 5, 2.6)), "grass-2", crown);
  // Lemons: it's California.
  [[-14, 8], [-4, -2], [8, 4], [16, -4], [3, -14], [-10, -8]].forEach(([x, y]) => p.part(p.ell(tree.x + x, top + y, 1.9, 1.6), "yellow", { outline: false }));
  return p;
}

const LETTERS: Record<string, string[]> = {
  N: ["x..x", "xx.x", "x.xx", "x..x", "x..x"], A: [".x.", "x.x", "xxx", "x.x", "x.x"], P: ["xx.", "x.x", "xx.", "x..", "x.."],
  S: [".xx", "x..", ".x.", "..x", "xx."], F: ["xxx", "x..", "xx.", "x..", "x.."], R: ["xx.", "x.x", "xx.", "x.x", "x.x"], C: [".xx", "x..", "x..", "x..", ".xx"], E: ["xxx", "x..", "xx.", "x..", "xxx"],
};
const letters = (p: Painter, text: string, cx: number, y: number) => {
  let x = cx - Math.floor([...text].reduce((n, c) => n + LETTERS[c][0].length + 1, -1) / 2);
  for (const c of text) {
    p.stamp(x, y, LETTERS[c], { x: "white" });
    x += LETTERS[c][0].length + 1;
  }
};

/** All the flowers of the bed in one picture, back to front. `null`: that one grows in by itself. */
export function drawBed(l: YardLayout, flowers: Array<{ kind: Species; gold: boolean } | null>): Painter {
  const p = new Painter(l.w, FLOWER.h + 24);
  flowers
    .slice(0, l.bed.length)
    .flatMap((f, i) => (f ? [{ ...f, at: l.bed[i] }] : []))
    .sort((a, b) => a.at.y - b.at.y || a.at.x - b.at.x)
    .forEach((f) => drawFlower(p, f.kind, f.gold, f.at.x - 4, f.at.y - l.floor + 1));
  return p;
}
/** Where that picture goes. */
export const bedTop = (l: YardLayout) => l.floor - FLOWER.h;
export const flowerStanding = (l: YardLayout, i: number): Point => ({ x: l.bed[i].x - 4, y: l.bed[i].y - FLOWER.h + 1 });

/* ---------- what moves ---------- */

export const CLOUDS = [{ w: 34, h: 12 }, { w: 24, h: 9 }];
export function drawCloud(i: number, look: RoomLook): Painter {
  const { w, h } = CLOUDS[i];
  const p = new Painter(w, h);
  const c = look.night ? "hill-n" : "white";
  p.patch(p.or(p.ell(w * 0.5, h - 3.5, w * 0.48, 3.4), p.ell(w * 0.36, h * 0.5, w * 0.2, h * 0.42), p.ell(w * 0.62, h * 0.42, w * 0.22, h * 0.4)), c);
  return p;
}
const strip = (n: number, w: number, h: number, draw: (p: Painter, t: number) => void) => () =>
  Array.from({ length: n }, (_, t) => {
    const p = new Painter(w, h);
    draw(p, t);
    return p;
  });

/** In the scene itself, under whoever is there: ripples, stars and the moon, butterflies by day and fireflies by night. */
export function yardLife(l: YardLayout, look: RoomLook, /** The banner is up: the sky keeps clear of it. */ race?: boolean): RoomLayer[] {
  const { pond } = l;
  const wet = look.weather === "rain" || look.weather === "storm";
  const layers: RoomLayer[] = [
    {
      id: "ripples",
      x: pond.x - pond.rx,
      y: pond.y - pond.ry,
      ms: wet ? 160 : 620,
      frames: strip(4, pond.rx * 2, pond.ry * 2, (p, t) => {
        if (wet) [[10, 6], [28, 9], [40, 5], [20, 12]].forEach(([x, y], i) => (i + t) % 4 < 2 && (p.hline(x - ((i + t) % 4), y, 3 + 2 * ((i + t) % 4), "white")));
        else [[12, 9, 9], [32, 12, 7], [30, 5, 6]].forEach(([x, y, n], i) => p.hline(x + ((t + i) % 4 > 1 ? 1 : 0), y, n, "tile"));
      }),
    },
  ];
  if (look.night) {
    if (!gray(look))
      layers.push({
        id: "stars",
        x: 0,
        y: 0,
        ms: 700,
        frames: strip(6, l.w, l.floor - 26, (p, t) => {
          for (let i = 0; i < l.w / 7; i++) {
            const [x, y] = [Math.floor(rnd(i, 4) * l.w), Math.floor(rnd(i, 5) * (l.floor - 30))];
            // Not in the crown of the tree.
            if (race && Math.abs(x - l.gate.x) < 21 && y > l.floor - raceGate(l.floor) - 5) continue;
            if (Math.hypot(x - l.tree.x, (y - l.floor + 42) * 1.2) > 30 && (t + i * 5) % 6) p.dot(x, y, "moon");
          }
          const y = race ? Math.min(l.floor * 0.4, l.floor - raceGate(l.floor) - 13) : l.floor * 0.4;
          if (y < 7) return;
          p.patch(p.minus(p.ell(l.w * 0.56, y, 7, 7), p.ell(l.w * 0.56 + 3.4, y - 2, 6, 6)), "moon");
        }),
      });
    if (!wet)
      layers.push({
        id: "fireflies",
        x: 0,
        y: l.floor + 18,
        ms: 260,
        frames: strip(12, l.w, 60, (p, t) => {
          for (let i = 0; i < 7; i++) {
            const a = (t + i * 5) % 12;
            if (a < 7) p.dot(Math.floor(rnd(i, 7) * (l.w - 8)) + Math.floor(a / 2), 50 - Math.floor(rnd(i, 8) * 40) - Math.floor(a / 3), a === 0 || a === 6 ? "yellow-2" : "yellow");
          }
        }),
      });
  } else if (!gray(look))
    layers.push({
      id: "butterfly",
      x: Math.round(l.w * 0.62),
      y: l.floor - 20,
      ms: 150,
      frames: strip(24, 34, 20, (p, t) => {
        const a = (t / 24) * Math.PI * 2;
        const x = Math.round(16 + Math.sin(a) * 13);
        const y = Math.round(9 + Math.sin(a * 2) * 6);
        if (t % 2) p.dots([[x - 1, y - 1], [x + 1, y - 1], [x - 1, y], [x + 1, y]], "orange");
        else p.dots([[x - 2, y - 1], [x + 2, y - 1], [x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1], [x + 1, y + 1]], "orange");
        p.vline(x, y - 1, 3, "ink");
      }),
    });
  return layers;
}

/** What falls, over everything and everybody. Few drops, so nothing is hard to see. */
export function yardFall(l: YardLayout, look: RoomLook): RoomLayer | undefined {
  const { w, h } = l;
  const n = Math.round((w * h) / 620);
  if (look.weather === "rain" || look.weather === "storm") {
    const many = look.weather === "storm" ? n * 1.6 : n;
    return { id: "fall", x: 0, y: 0, ms: look.weather === "storm" ? 70 : 100, frames: strip(6, w, h, (p, t) => {
      for (let i = 0; i < many; i++) {
        const x = Math.floor(rnd(i, 11) * w);
        const y = (Math.floor(rnd(i, 12) * h) + t * Math.round(h / 6)) % h;
        p.vline(x, y, 3, i % 3 ? "sky-g" : "sky");
      }
    }) };
  }
  if (look.weather === "snow")
    return { id: "fall", x: 0, y: 0, ms: 220, frames: strip(12, w, h, (p, t) => {
      for (let i = 0; i < n * 0.8; i++) p.dot(Math.floor(rnd(i, 13) * w) + ((t + i) % 6 > 2 ? 1 : 0), (Math.floor(rnd(i, 14) * h) + t * Math.round(h / 12)) % h, "white");
    }) };
}
/** One bank of fog, as wide as the yard: two of them slide past each other. Every other pixel, so you see through it. */
export function drawFog(w: number, look: RoomLook, i: number): Painter {
  const p = new Painter(w, 26);
  const c = look.night ? "cloud-n" : "white";
  for (let k = 0; k < 6; k++) {
    const m = p.ell(rnd(k, 20 + i) * w, 8 + rnd(k, 30 + i) * 10, w * 0.2, 4 + rnd(k, 40 + i) * 4);
    for (let y = 0; y < 26; y++) for (let x = 0; x < w; x++) if (m[y * w + x] && (x + y) % 2) p.px[y * w + x] = c;
  }
  return p;
}
