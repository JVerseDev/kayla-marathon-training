import { Painter } from "../../design-system/pixel/painter";
import { ITEM_ART } from "../../design-system/pixel/items";
import { seeded } from "../../lib/seeded";
import { customStrip, type Strip } from "../../design-system/pixel/render";

/**
 * Concept sketches for the Game plan tab: things GAME.md describes that have no art yet. They use the pet's own painter and
 * colors, so they sit well beside the real sprites, but they are stand-ins: each gets drawn properly in its own plan.
 */

type P = Painter;

/* ---------- things you put out ---------- */

const TOY_ART: Record<string, { w: number; h: number; draw: (p: P, front: boolean) => void }> = {
  ball: { w: 16, h: 16, draw: (p) => ITEM_ART.ball(p) },
  // Things a friend sits in: the back is drawn behind it, the front over it.
  box: {
    w: 36,
    h: 20,
    draw(p, front) {
      if (!front) return void p.part(p.rect(3, 5, 30, 12), "capy-2", { shade: false });
      p.part(p.or(p.poly([[3, 6], [0.5, 11], [3, 13]]), p.poly([[33, 6], [35.5, 11], [33, 13]])), "capy", { shade: false });
      p.part(p.rect(3, 9, 30, 10), "capy", { depth: 2 });
      p.box(16, 9, 4, 6, "straw");
      p.dots([[24, 15], [26, 15], [28, 15], [25, 13], [27, 13]], "capy-2");
    },
  },
  yarn: {
    w: 20,
    h: 16,
    draw(p) {
      p.part(p.limb(12, 14, 19, 14, 0.7), "pink", { shade: false });
      p.part(p.ell(8.5, 8.5, 6.5, 6.5), "pink", { depth: 2 });
      p.dots([[5, 6], [6, 5], [7, 4], [6, 9], [7, 8], [8, 7], [9, 6], [10, 5], [8, 11], [9, 10], [10, 9], [11, 8]], "pink-2");
    },
  },
  cushion: {
    w: 36,
    h: 12,
    draw(p) {
      p.part(p.ell(18, 6, 16.5, 4.8, 3), "lilac", { depth: 2 });
      p.patch(p.ell(18, 4.6, 11, 2), "lilac-2");
      p.dots([[2, 3], [1, 2], [33, 3], [34, 2]], "yellow");
    },
  },
  umbrella: {
    w: 18,
    h: 30,
    draw(p) {
      p.part(p.limb(6, 4, 7, 20, 1.6), "blue");
      p.part(p.limb(12, 2, 11, 20, 1.6), "red");
      p.dots([[6, 1], [6, 2], [12, 0], [13, 0]], "bark");
      p.part(p.rect(3, 15, 12, 14), "teal", { depth: 2 });
      p.hline(4, 19, 10, "white");
    },
  },
  lantern: {
    w: 18,
    h: 26,
    draw(p) {
      p.vline(8, 0, 5, "bark");
      p.part(p.poly([[9, 3], [11.6, 9], [17, 10], [13, 14.4], [14.4, 21], [9, 17.6], [3.6, 21], [5, 14.4], [1, 10], [6.4, 9]]), "yellow", { depth: 2 });
      p.box(8, 10, 2, 4, "white");
    },
  },
  plant: {
    w: 22,
    h: 26,
    draw(p) {
      p.part(p.or(p.ell(5, 9, 2.2, 6.4, 2, -48), p.ell(17, 9, 2.2, 6.4, 2, 48), p.ell(8, 6, 2.2, 6.4, 2, -18), p.ell(14, 6, 2.2, 6.4, 2, 18)), "green", { depth: 2 });
      p.part(p.poly([[5, 14], [17, 14], [15, 25], [7, 25]]), "orange", { depth: 2 });
      p.hline(6, 16, 10, "orange-2");
    },
  },
  flowers: {
    w: 24,
    h: 26,
    draw(p) {
      p.part(p.or(p.limb(6, 7, 11, 16, 0.6), p.limb(12, 4, 12, 16, 0.6), p.limb(18, 7, 13, 16, 0.6)), "green", { shade: false });
      ([[5, 7, "pink"], [12, 4.4, "yellow"], [19, 7, "red"]] as const).forEach(([x, y, k]) => {
        p.part(p.ell(x, y, 3.6, 3.4), k);
        p.box(x - 1, y - 1, 2, 2, k === "yellow" ? "orange" : "white");
      });
      p.part(p.poly([[6, 14], [18, 14], [16, 25], [8, 25]]), "blue", { depth: 2 });
      p.hline(8, 19, 8, "white");
    },
  },
  tent: {
    w: 60,
    h: 48,
    draw(p) {
      const t = p.part(p.poly([[30, 3], [58, 46], [2, 46]]), "red", { depth: 2 });
      p.patch(p.or(p.poly([[30, 3], [22, 46], [12, 46]]), p.poly([[30, 3], [38, 46], [48, 46]])), "cream", t);
      p.patch(p.poly([[30, 14], [42, 46], [18, 46]]), "coal", t);
      p.part(p.poly([[30, 0], [38, 2.4], [30, 5]]), "yellow", { shade: false });
    },
  },
  pool: {
    w: 64,
    h: 24,
    draw(p, front) {
      if (!front) {
        p.part(p.ell(32, 9, 30, 8), "teal", { shade: false });
        p.patch(p.ell(32, 10, 26, 6), "blue");
        p.dots([[18, 8], [19, 8], [40, 10], [41, 10], [28, 7], [29, 7]], "white");
        return;
      }
      const f = p.part(p.minus(p.ell(32, 12, 30, 10.5), p.ell(32, 7, 27, 7)), "teal", { depth: 2 });
      p.patch(p.or(p.rect(9, 8, 5, 16), p.rect(24, 8, 5, 16), p.rect(39, 8, 5, 16), p.rect(52, 8, 5, 16)), "yellow", f);
    },
  },
  ballpit: {
    w: 64,
    h: 32,
    draw(p, front) {
      const keys = ["red", "yellow", "blue", "green", "pink", "lilac"];
      const balls = (y: number, n: number, x0: number) => Array.from({ length: n }, (_, i) => p.part(p.ell(x0 + i * 8, y, 3.8, 3.8), keys[(i * 5 + y) % keys.length]));
      if (!front) {
        p.part(p.rect(2, 4, 60, 26), "lilac-2", { shade: false });
        balls(10, 7, 8);
        return;
      }
      balls(17, 8, 4);
      p.part(p.rect(2, 19, 60, 12), "lilac", { depth: 2 });
      p.hline(4, 23, 56, "white");
    },
  },
  bookcase: {
    w: 40,
    h: 56,
    draw(p) {
      p.part(p.rect(2, 2, 36, 52), "bark", { depth: 2 });
      const books: Array<[number, number, number, string]> = [];
      const keys = ["red", "teal", "yellow", "lilac", "green", "pink", "blue"];
      [6, 23, 39].forEach((y, row) => {
        p.box(5, y, 30, 12, "bark-2");
        for (let x = 6, i = row * 2; x < 32; i++) {
          const w = 2 + (i % 3);
          const h = 8 + ((i * 3) % 4);
          if ((i * 7) % 5 !== 0) books.push([x, y + 12 - h, w, keys[i % keys.length]]);
          x += w + 1;
        }
      });
      books.forEach(([x, y, w, k]) => (p.box(x, y, w, y < 18 ? 18 - y : y < 35 ? 35 - y : 51 - y, k), p.vline(x + w - 1, y, y < 18 ? 18 - y : y < 35 ? 35 - y : 51 - y, k + "-2")));
    },
  },
  feeder: {
    w: 18,
    h: 22,
    draw(p) {
      p.vline(9, 0, 4, "ink");
      p.part(p.rect(5, 6, 8, 10), "red", { depth: 2 });
      p.part(p.ell(9, 5.4, 6.4, 2.4), "bark");
      p.part(p.ell(9, 17.6, 7, 2), "yellow");
    },
  },
  chime: {
    w: 18,
    h: 24,
    draw(p) {
      p.vline(9, 0, 3, "ink");
      p.part(p.ell(9, 4.4, 7, 1.8), "bark");
      [3, 6, 9, 12, 14].forEach((x, i) => p.box(x, 7, 2, 7 + ((i * 3) % 7), i % 2 ? "teal" : "snow-2"));
    },
  },
  plate: {
    w: 28,
    h: 10,
    draw(p) {
      p.part(p.ell(14, 5.4, 12.6, 3.8), "white", { depth: 2 });
      p.patch(p.ell(14, 4.6, 8.6, 1.8), "white-2");
    },
  },
  bowl: {
    w: 22,
    h: 12,
    draw(p) {
      p.part(p.ell(11, 4, 8, 2.6), "bark", { shade: false });
      p.part(p.poly([[1.5, 4.5], [20.5, 4.5], [18, 11], [4, 11]]), "teal", { depth: 2 });
      p.dots([[10, 7], [12, 7], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [10, 9], [11, 9], [12, 9]], "white");
    },
  },
};
export const toySize = (id: string) => TOY_ART[id];
/** Two layers for things a friend climbs into. */
export const toyStrip = (id: string, layer: "whole" | "back" | "front" = "whole"): Strip =>
  customStrip(`plan:toy:${id}:${layer}`, 0, () => {
    const { w, h, draw } = TOY_ART[id];
    const p = new Painter(w, h);
    if (layer !== "front") draw(p, false);
    if (layer !== "back") draw(p, true);
    return [p];
  });

/* ---------- the two scenes ---------- */

export const SCENE_W = 164;
export const SCENE_H = 268;
export type Sky = "clear" | "rain" | "fog";
export interface SceneLook {
  yard: boolean;
  night: boolean;
  sky: Sky;
}
const FLOOR = 116;

function view(p: P, x: number, y: number, w: number, h: number, { night, sky }: SceneLook) {
  const box = p.rect(x, y, w, h);
  p.patch(box, night ? "sky-n" : sky === "clear" ? "sky" : "sky-g");
  if (night) {
    p.patch(p.ell(x + w * 0.76, y + h * 0.24, 4, 4), "moon", box);
    p.patch(p.ell(x + w * 0.76 + 2, y + h * 0.24 - 1, 3.4, 3.4), "sky-n", box);
    for (let i = 0; i < w / 6; i++) p.dot(x + ((i * 29) % (w - 4)) + 2, y + ((i * 13) % Math.round(h * 0.45)) + 2, "moon");
  } else if (sky === "clear") {
    p.patch(p.ell(x + w * 0.78, y + h * 0.24, 4.6, 4.6), "yellow", box);
    p.patch(p.or(p.ell(x + w * 0.26, y + h * 0.24, 6, 2.4), p.ell(x + w * 0.32, y + h * 0.18, 4, 3)), "white", box);
  }
  p.patch(p.or(p.ell(x + w * 0.16, y + h, w * 0.36, h * 0.3), p.ell(x + w * 0.86, y + h, w * 0.4, h * 0.24)), night ? "hill-n" : "hill", box);
  // The bridge.
  const red = night ? "red-2" : "red";
  const [a, b, deck] = [Math.round(x + w * 0.3), Math.round(x + w * 0.66), Math.round(y + h * 0.72)];
  p.patch(p.or(p.rect(a, y + h * 0.36, 2, h * 0.5), p.rect(b, y + h * 0.36, 2, h * 0.5), p.rect(x, deck, w, 2)), red, box);
  for (let i = a; i <= b; i++) {
    const u = (i - a) / (b - a);
    p.dot(i, y + h * 0.38 + 4 * u * (1 - u) * h * 0.28, red);
  }
}
function weather(p: P, x: number, y: number, w: number, h: number, look: SceneLook, t: number) {
  if (look.sky === "rain")
    for (let i = 0; i < (w * h) / 90; i++) p.vline(x + Math.floor(seeded("x" + i) * w), y + ((Math.floor(seeded("y" + i) * (h - 2)) + Math.floor((t * (h - 2)) / 6)) % (h - 2)), 2, "blue");
  if (look.sky === "fog") for (let i = 0; i < h / 7; i++) p.patch(p.and(p.rect(x + ((i * 17 + t * 3) % w) - w * 0.4, y + i * 7 + 3, w * 0.62, 3), p.rect(x, y, w, h)), look.night ? "cloud-n" : "white");
}

function room(p: P, look: SceneLook) {
  const k = (key: string) => key + (look.night ? "-n" : "");
  p.patch(p.rect(0, 0, SCENE_W, FLOOR), k("wall"));
  for (let x = 6; x < SCENE_W; x += 12) p.patch(p.rect(x, 0, 1, FLOOR), k("wall-2"));
  p.patch(p.rect(0, FLOOR - 4, SCENE_W, 4), k("trim"));
  p.patch(p.rect(0, FLOOR, SCENE_W, SCENE_H - FLOOR), k("floor"));
  for (let y = FLOOR + 9, i = 0; y < SCENE_H; y += 11, i++) {
    p.patch(p.rect(0, y, SCENE_W, 1), k("floor-2"));
    for (let x = i % 2 ? 14 : 38; x < SCENE_W; x += 48) p.patch(p.rect(x, y - 10, 1, 10), k("floor-2"));
  }
  p.outline = k("frame-2");
  p.part(p.rect(10, 24, 52, 44), k("frame"), { shade: false });
  view(p, 13, 27, 46, 38, look);
  p.part(p.rect(7, 68, 58, 3), k("frame"), { shade: false });
  // Two things on the wall, then the shelf.
  p.part(p.rect(76, 26, 28, 20), k("frame"), { shade: false });
  p.box(78, 28, 24, 16, "white");
  p.box(78, 28, 24, 4, "red");
  p.stamp(82, 35, ["b..bbb.bbb", "b..b.b.b.b", "b..bbb.bbb", "b....b.b.b", "b..bbb.bbb"], { b: "ink" });
  p.part(p.ell(130, 36, 11, 11), k("frame"), { shade: false });
  p.patch(p.ell(130, 36, 8.6, 8.6), "white");
  p.vline(130, 30, 6, "ink");
  p.hline(130, 36, 5, "ink");
  p.part(p.rect(80, 82, 70, 3), k("frame"), { shade: false });
  p.outline = "ink";
  p.part(p.or(p.ell(87, 72, 2.4, 4.4, 2, -28), p.ell(93, 72, 2.4, 4.4, 2, 28)), "green");
  p.part(p.rect(86, 75, 8, 7), "orange");
  p.part(p.poly([[108, 72], [118, 72], [116, 78], [110, 78]]), "yellow");
  p.part(p.rect(110, 79, 6, 3), "bark", { shade: false });
  p.part(p.ell(138, 76, 6.6, 6), "sky", { shade: "blue" });
  p.dots([[136, 77], [137, 77], [138, 76]], "orange");
  // String lights, on after dark.
  const bulbs = ["red", "yellow", "teal", "pink", "green"];
  for (let x = 0; x < SCENE_W; x++) p.dot(x, 8 + Math.round(Math.sin(((x % 41) / 41) * Math.PI) * 6), k("frame-2"));
  for (let i = 0; i < 12; i++) {
    const x = 7 + i * 13.6;
    const y = 10 + Math.round(Math.sin(((x % 41) / 41) * Math.PI) * 6);
    if (look.night) p.patch(p.ell(x, y + 1, 3.4, 3.4), "beam-2");
    p.box(x, y, 2, 3, look.night ? bulbs[i % 5] : bulbs[i % 5] + "-2");
  }
  p.patch(p.ell(82, 192, 46, 17), k("rug"));
  p.patch(p.minus(p.ell(82, 192, 42, 14.6), p.ell(82, 192, 39, 12.8)), k("rug-2"));
}

function yard(p: P, look: SceneLook) {
  view(p, 0, 0, SCENE_W, FLOOR, look);
  const grass = look.night ? "hill-n" : "hill";
  p.patch(p.rect(0, FLOOR - 6, SCENE_W, SCENE_H), grass);
  // Fence.
  p.outline = "ink";
  for (let x = 2; x < SCENE_W; x += 14) p.part(p.or(p.rect(x, FLOOR - 24, 5, 24), p.poly([[x, FLOOR - 24], [x + 5, FLOOR - 24], [x + 2.5, FLOOR - 28]])), "cream");
  p.part(p.rect(0, FLOOR - 18, SCENE_W, 3), "cream");
  for (let i = 0; i < 40; i++) {
    const [x, y] = [(i * 47) % SCENE_W, FLOOR + 6 + ((i * 31) % (SCENE_H - FLOOR - 10))];
    p.dots([[x, y], [x + 2, y], [x + 1, y + 1]], "green");
    if (i % 5 === 0) p.dots([[x + 5, y], [x + 7, y], [x + 6, y - 1], [x + 6, y + 1]], i % 2 ? "white" : "pink");
  }
  // The pond, and the tree that comes with the yard.
  p.part(p.ell(126, 136, 32, 13), "blue", { shade: "blue-2", depth: 2 });
  p.hline(112, 133, 9, "white");
  p.hline(132, 139, 7, "white");
  p.part(p.ell(142, 131, 4.4, 1.8), "green", { shade: false });
  p.part(p.rect(24, 92, 10, 44), "bark", { depth: 2 });
  p.part(p.or(p.ell(29, 66, 25, 21), p.ell(13, 78, 14, 12), p.ell(45, 78, 14, 12)), "green", { depth: 4 });
  p.dots([[20, 62], [34, 56], [42, 72], [14, 76], [28, 78]], "red");
}

const scene = (key: string, ms: number, n: number, draw: (p: P, t: number) => void) =>
  customStrip("plan:scene:" + key, ms, () =>
    Array.from({ length: n }, (_, t) => {
      const p = new Painter(SCENE_W, SCENE_H);
      draw(p, t);
      return p;
    }),
  );
export const sceneStrip = (look: SceneLook) => scene(JSON.stringify(look), 0, 1, (p) => (look.yard ? yard : room)(p, look));
/** Rain and fog, moving: over the whole yard, or only behind the window. */
export const weatherStrip = (look: SceneLook) =>
  look.sky === "clear" ? undefined : scene("weather" + JSON.stringify(look), look.sky === "rain" ? 120 : 420, 6, (p, t) => (look.yard ? weather(p, 0, 0, SCENE_W, SCENE_H, look, t) : weather(p, 13, 27, 46, 38, look, t)));

/* ---------- swatches for the shop's Home shelf ---------- */

const SWATCH: Record<string, (p: P) => void> = {
  "wp-stripe": (p) => (p.box(0, 0, 32, 24, "white"), [2, 10, 18, 26].forEach((x) => p.box(x, 0, 4, 24, "pink"))),
  "wp-dots": (p) => (p.box(0, 0, 32, 24, "lilac"), Array.from({ length: 12 }, (_, i) => p.patch(p.ell(4 + (i % 4) * 8 + (i > 3 && i < 8 ? 4 : 0), 4 + Math.floor(i / 4) * 8, 2, 2), "white"))),
  "wp-stars": (p) => (p.box(0, 0, 32, 24, "sky-n"), p.dots([[4, 4], [12, 9], [20, 3], [27, 12], [8, 17], [17, 19], [25, 20]], "moon"), p.patch(p.ell(25, 6, 3, 3), "moon")),
  "fl-checker": (p) => (p.box(0, 0, 32, 24, "white"), Array.from({ length: 12 }, (_, i) => p.box((i % 4) * 8 + (Math.floor(i / 4) % 2 ? 0 : 0), Math.floor(i / 4) * 8, 8, 8, (i + Math.floor(i / 4)) % 2 ? "coal-1" : "white"))),
  "th-cabin": (p) => (p.box(0, 0, 32, 24, "bark"), [5, 11, 17].forEach((y) => p.hline(0, y, 32, "bark-2")), p.box(0, 18, 32, 6, "red"), [4, 12, 20, 28].forEach((x) => p.vline(x, 18, 6, "white"))),
  "th-space": (p) => (p.box(0, 0, 32, 24, "sky-n"), p.part(p.ell(10, 9, 6, 6), "orange", { depth: 2 }), p.dots([[22, 4], [27, 9], [20, 13], [3, 3]], "moon"), p.box(0, 18, 32, 6, "coal-1")),
  yard: (p) => (p.box(0, 0, 32, 24, "sky"), p.box(0, 14, 32, 10, "hill"), p.part(p.rect(7, 10, 3, 8), "bark"), p.part(p.ell(8.5, 7, 6, 5.4), "green", { depth: 2 }), p.patch(p.ell(23, 19, 6, 2.6), "blue"), p.patch(p.ell(26, 5, 2.4, 2.4), "yellow")),
};
export const swatchStrip = (id: string): Strip =>
  customStrip("plan:swatch:" + id, 0, () => {
    const p = new Painter(32, 24);
    SWATCH[id](p);
    return [p];
  });
