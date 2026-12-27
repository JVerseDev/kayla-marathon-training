import type { WeatherKind } from "../../lib/weather";
import { Painter } from "./painter";

/**
 * The view on Today: the bridge over the bay, under the real weather. The upper half is open sky, kept clear for the greeting;
 * the pet stands on the headland at the right. Same colors and pixel grid as the room (`room.ts`).
 * A still picture, plus small pieces that move on top. Rain, snow and water are tiles, so one strip fits a scene of any width.
 */
export interface SceneLook {
  night: boolean;
  weather: WeatherKind;
}

/** Height in art pixels. */
export const SCENE_H = 72;
/** Nothing drifts above this line: the words are there. */
export const SKY_LINE = 34;
export const TILE = 48;
const DECK = 55;
const WATER = 60;
const TOWER = 36;

const isGray = (w: WeatherKind) => w !== "clear" && w !== "partly";
/** Where the two towers stand, in a scene this wide. */
const towers = (w: number): [number, number] => [Math.round(w * 0.17), Math.round(w * 0.5)];

export function drawScene(w: number, { night, weather }: SceneLook): Painter {
  const p = new Painter(w, SCENE_H);
  const gray = isGray(weather);
  p.patch(p.rect(0, 0, w, SCENE_H), night ? "sky-n" : gray ? "sky-g" : "sky");
  // Sun or moon, in the corner the words don't reach.
  if (!gray) {
    if (night) {
      p.patch(p.ell(w - 14, 13, 6, 6), "moon");
      p.patch(p.ell(w - 11, 11, 5, 5), "sky-n");
      // Stars: over the bridge, and beside the moon. Never between the words.
      for (let x = 11, i = 0; x < w - 6; x += 23, i++) p.dot(x, [40, 36, 43][i % 3], i % 2 ? "cloud-n" : "moon");
      p.dots([[w - 34, 6], [w - 28, 25], [w - 5, 28]], "cloud-n");
    } else {
      p.patch(p.ell(w - 14, 13, 6.5, 6.5), "yellow");
      p.dots([[w - 14, 3], [w - 14, 22], [w - 24, 13], [w - 5, 13], [w - 21, 6], [w - 7, 6], [w - 21, 20], [w - 7, 20]], "yellow");
    }
  }
  // Far hills behind the water.
  const hills: number[] = [];
  for (let x = -6; x < w + 20; x += 34) hills.push(x);
  p.patch(p.and(p.or(...hills.map((x, i) => p.ell(x, WATER, 24, i % 2 ? 9 : 13))), p.rect(0, 0, w, WATER)), night ? "hill-n" : "hill");
  // The bay.
  p.patch(p.rect(0, WATER, w, SCENE_H - WATER), night ? "wall-2-n" : gray ? "blue-2" : "blue");
  // The bridge: deck, two towers, cables, hangers.
  const [a, b] = towers(w);
  const body = night ? "red-2" : "red";
  const top = TOWER + 2;
  const cable: Array<[number, number]> = [];
  const hang: Array<[number, number]> = [];
  for (let x = 0; x < w; x++) {
    const mid = (a + b) / 2;
    const y = x < a ? DECK - 1 - (DECK - 1 - top) * Math.pow(x / a, 2) : x <= b ? top + (DECK - 3 - top) * (1 - Math.pow((x - mid) / (mid - a), 2)) : DECK - 1 - (DECK - 1 - top) * Math.pow(Math.max(0, 1 - (x - b) / (a + 6)), 2);
    if (x > b + a + 6) break;
    cable.push([x, Math.round(y)]);
    if (x % 4 === 1) for (let h = Math.round(y) + 2; h < DECK; h += 2) hang.push([x, h]);
  }
  p.dots(hang, "red-2");
  p.dots(cable, body);
  p.patch(p.rect(0, DECK, w, 2), body);
  p.patch(p.rect(0, DECK + 2, w, 1), "red-2");
  [a, b].forEach((x) => {
    p.patch(p.or(p.rect(x - 2, TOWER, 1, WATER + 3 - TOWER), p.rect(x + 1, TOWER, 1, WATER + 3 - TOWER)), body);
    p.patch(p.or(...[TOWER, TOWER + 6, TOWER + 12, DECK + 1].map((y) => p.rect(x - 2, y, 4, 1))), body);
    p.patch(p.rect(x - 3, WATER + 3, 6, 2), night ? "cloud-n" : "frame-2");
  });
  // The headland: where the pet stands.
  const land = p.and(p.or(p.ell(w - 20, SCENE_H + 3, 40, 14, 2.6), p.rect(w - 22, SCENE_H - 11, 22, 11)), p.rect(0, 0, w, SCENE_H));
  p.patch(land, night ? "hill-n" : "green");
  p.patch(p.minus(land, p.or(p.ell(w - 20, SCENE_H + 5, 40, 14, 2.6), p.rect(w - 22, SCENE_H - 9, 22, 9))), night ? "green-2" : "hill");
  for (let x = w - 50, i = 0; x < w - 2; x += 7, i++) p.dots([[x, SCENE_H - 5 + (i % 3)], [x + 1, SCENE_H - 6 + (i % 3)]], "green-2");
  if (weather === "snow") p.patch(p.minus(land, p.or(p.ell(w - 20, SCENE_H + 6, 40, 14, 2.6), p.rect(w - 22, SCENE_H - 8, 22, 8))), night ? "cloud-n" : "white");
  return p;
}

export interface SceneLayer {
  id: string;
  x: number;
  y: number;
  ms: number;
  frames: () => Painter[];
}
const strip = (n: number, w: number, h: number, draw: (p: Painter, t: number) => void) =>
  Array.from({ length: n }, (_, t) => {
    const p = new Painter(w, h);
    draw(p, t);
    return p;
  });

/** Things that repeat across the whole width: glints on the water, and rain or snow. */
export function sceneTiles({ night, weather }: SceneLook): SceneLayer[] {
  const list: SceneLayer[] = [
    {
      id: "water",
      x: 0,
      y: WATER + 2,
      ms: 900,
      frames: () =>
        strip(4, TILE, 9, (p, t) => {
          const shift = [0, 1, 2, 1][t];
          ([[4, 1, 5], [19, 3, 4], [34, 0, 6], [11, 6, 4], [28, 7, 5], [42, 5, 3]] as const).forEach(([x, y, n], i) => p.patch(p.rect(x + (i % 2 ? shift : 2 - shift), y, n, 1), night ? "cloud-n" : isGray(weather) ? "sky-g" : "sky"));
        }),
    },
  ];
  const fall = (n: number, step: number, count: number): Array<[number, number, number]> => Array.from({ length: count }, (_, i) => [(i * 17 + (i % 3) * 5) % TILE, (i * 29) % (n * step), i]);
  if (weather === "rain" || weather === "storm") {
    const heavy = weather === "storm";
    const n = 6;
    list.push({
      id: "rain",
      x: 0,
      y: 0,
      ms: heavy ? 85 : 120,
      frames: () =>
        strip(n, TILE, SCENE_H, (p, t) =>
          fall(n, 4, heavy ? 11 : 7).forEach(([x, y0]) => {
            // One drop every 24 pixels down, so it starts over without a jump.
            for (let y = ((y0 + t * 4) % (n * 4)) - (n * 4); y < SCENE_H; y += n * 4) p.dots([[x, y], [x, y + 1], ...(heavy ? ([[x, y + 2]] as Array<[number, number]>) : [])], night ? "cloud-n" : "blue");
          }),
        ),
    });
  }
  if (weather === "snow")
    list.push({
      id: "snow",
      x: 0,
      y: 0,
      ms: 240,
      frames: () =>
        strip(12, TILE, SCENE_H, (p, t) =>
          fall(12, 2, 6).forEach(([x, y0, i]) => {
            for (let y = ((y0 + t * 2) % 24) - 24; y < SCENE_H; y += 24) p.dot(x + ((t + i * 3) % 12 > 5 ? 1 : 0), y, "white");
          }),
        ),
    });
  return list;
}

/** The two lights on top of the towers, at night. */
export function sceneLights(w: number, { night }: SceneLook): SceneLayer | undefined {
  if (!night) return;
  const [a, b] = towers(w);
  return { id: `lights ${w}`, x: a - 2, y: TOWER - 2, ms: 800, frames: () => strip(4, b - a + 4, 2, (p, t) => t > 1 && [0, b - a].forEach((x) => p.patch(p.rect(x + 1, 0, 2, 2), "red"))) };
}

/** Clouds or fog, one still picture each: the page moves them across, a whole pixel at a time. */
export function sceneDrifters({ weather }: SceneLook): Array<{ id: "cloud" | "puff" | "fog"; y: number; w: number; h: number; from: number }> {
  if (weather === "clear") return [];
  if (weather === "fog") return [{ id: "fog", y: 47, w: 92, h: 10, from: 0.2 }, { id: "fog", y: 36, w: 92, h: 10, from: 0.45 }, { id: "fog", y: 54, w: 92, h: 10, from: 0.75 }];
  if (weather === "partly") return [{ id: "puff", y: 38, w: 20, h: 8, from: 0.62 }];
  return [{ id: "cloud", y: SKY_LINE, w: 30, h: 11, from: 0.12 }, { id: "puff", y: 41, w: 20, h: 8, from: 0.42 }, { id: "cloud", y: 36, w: 30, h: 11, from: 0.74 }];
}
export function drawDrifter(id: "cloud" | "puff" | "fog", { night, weather }: SceneLook): Painter {
  const main = night ? "cloud-n" : "white";
  const low = night ? "wall-n" : weather === "storm" || weather === "rain" ? "frame-n" : "sky-g";
  if (id === "fog") {
    const p = new Painter(92, 10);
    p.patch(p.or(p.ell(34, 7, 33, 2.6, 4), p.ell(60, 7.5, 31, 2, 4)), low);
    p.patch(p.or(p.ell(30, 3, 24, 2.6, 4), p.ell(48, 5, 34, 2.6, 4)), main);
    return p;
  }
  const big = id === "cloud";
  const p = new Painter(big ? 30 : 20, big ? 11 : 8);
  const m = big ? p.or(p.ell(8, 7, 7, 4), p.ell(16, 5, 7, 5), p.ell(23, 7, 6, 3.6)) : p.or(p.ell(6, 5, 5.5, 3), p.ell(12, 4, 5.5, 3.8), p.ell(16, 5.5, 3.5, 2.3));
  p.patch(m, main);
  if (!night || weather !== "clear") p.patch(p.and(m, p.rect(0, big ? 8 : 6, 30, 3)), low);
  return p;
}
