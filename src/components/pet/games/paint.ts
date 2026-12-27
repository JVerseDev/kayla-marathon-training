import type { PetLook } from "../../../design-system";
import { speciesInfo } from "../../../data/petCatalog";
import { GAME_ART, type GameArt } from "../../../design-system/pixel/gameArt";
import type { FriendAnim } from "../../../design-system/pixel/friends";
import type { AnimId } from "../../../design-system/pixel/motion";
import { color, friendSheet, itemCanvas, petSheet, toCanvas } from "../../../design-system/pixel/render";
import { SPRITE_H, SPRITE_PAD, SPRITE_W } from "../../../design-system/pixel/species";
import { FIELD } from "../../../lib/games/core";

/** Drawing helpers for the mini-games. Everything is in field pixels: 0–120 across, 0–200 down. */

export type Sheet = ReturnType<typeof petSheet>;
export interface View {
  g: CanvasRenderingContext2D;
  /** The whole canvas, which may show more than the field. */
  w: number;
  h: number;
  /** Where the field starts on it. */
  ox: number;
  oy: number;
  /** Reduce Motion is on: nothing behind the game moves. */
  still: boolean;
}
export interface Cast {
  sheet: (anim: AnimId) => Sheet;
  art: (id: GameArt) => HTMLCanvasElement;
  item: (id: string) => HTMLCanvasElement;
  /** The pet's favorite food: what the treats look like. */
  treat: HTMLCanvasElement;
  /** Someone you've met, who joins in on two of the machines. */
  friend: (anim: FriendAnim, move?: AnimId) => Sheet;
}
/** Everything a game draws, made once. Moves are painted when first asked for, so ask while the game loads. */
export function castOf(look: PetLook, friend: string): Cast {
  const made = new Map<string, unknown>();
  const once = <T,>(key: string, make: () => T): T => (made.has(key) || made.set(key, make()), made.get(key) as T);
  const clean = { ...look, mud: false };
  const item = (id: string) => once("i" + id, () => itemCanvas(id));
  return {
    sheet: (anim) => once("p" + anim, () => petSheet(clean, anim)),
    art: (id) => once("a" + id, () => toCanvas([GAME_ART[id]()])),
    item,
    treat: item(speciesInfo(look.species).favorite),
    friend: (anim, move) => once(`f${anim}${move}`, () => friendSheet(friend, anim, move)),
  };
}

export const rect = (v: View, x: number, y: number, w: number, h: number, key: string) => {
  v.g.fillStyle = color(key);
  v.g.fillRect(Math.round(x) + v.ox, Math.round(y) + v.oy, Math.round(w), Math.round(h));
};
/** From edge to edge, whatever the screen's size. */
export const band = (v: View, y: number, h: number, key: string) => rect(v, -v.ox, y, v.w, h, key);
export const image = (v: View, c: HTMLCanvasElement, x: number, y: number, flip = false) => {
  const X = Math.round(x) + v.ox;
  const Y = Math.round(y) + v.oy;
  if (!flip) return v.g.drawImage(c, X, Y);
  v.g.save();
  v.g.translate(X + c.width, Y);
  v.g.scale(-1, 1);
  v.g.drawImage(c, 0, 0);
  v.g.restore();
};
/** A filled ellipse without soft edges. */
export const oval = (v: View, x: number, y: number, rx: number, ry: number, key: string) => {
  for (let j = -Math.floor(ry); j <= ry; j++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry || 1))));
    if (half) rect(v, x - half, y + j, half * 2, 1, key);
  }
};

export const loop = (s: Sheet, t: number) => Math.floor((t * 1000) / s.ms) % s.n;
/** Plays once and stays on the last picture. */
export const once = (s: Sheet, t: number) => Math.min(s.n - 1, Math.max(0, Math.floor((t * 1000) / s.ms)));
/** The pet, by its middle and its feet. */
export const drawPet = (v: View, s: Sheet, frame: number, x: number, feet: number, flip = false) => {
  const X = Math.round(x - SPRITE_W / 2) + v.ox;
  const Y = Math.round(feet) - SPRITE_H + 3 + v.oy;
  v.g.save();
  if (flip) {
    v.g.translate(X + SPRITE_W, Y);
    v.g.scale(-1, 1);
  } else v.g.translate(X, Y);
  v.g.drawImage(s.canvas, frame * s.w, 0, s.w, s.h, 0, 0, s.w, s.h);
  v.g.restore();
};
/** How tall the pet stands, hat and all: little ones are shorter. Measured around its middle. */
export function tall(s: Sheet): number {
  const px = s.canvas.getContext("2d")!.getImageData(SPRITE_PAD + 12, 0, 16, s.h).data;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < 16; x++) if (px[(y * 16 + x) * 4 + 3]) return SPRITE_H - 3 - y;
  return 0;
}

/* ---------- places ---------- */

const HILLS = [22, 34, 26, 42, 30, 24, 38, 28, 36];
/** Sky, hills that drift by slowly, and a path. `far` is how far the view has moved. */
export function meadow(v: View, floor: number, far = 0) {
  const drift = v.still ? 0 : far;
  band(v, -v.oy, floor + v.oy, "sky");
  clouds(v, drift * 0.08, 30);
  HILLS.forEach((r, i) => {
    const lap = HILLS.length * 46;
    const x = ((((i * 46 - drift * 0.25) % lap) + lap) % lap) - 60 - v.ox;
    for (let j = 0; j < r; j++) {
      const half = Math.round(Math.sqrt(r * r - j * j) * 1.3);
      rect(v, x - half, floor - j - 1, half * 2, 1, "hill");
    }
  });
  band(v, floor, FIELD.h - floor + 40, "cream");
  band(v, floor, 2, "green-2");
  band(v, floor + 2, 3, "green");
  // The path itself moves with the pet, whatever the setting: it's part of the game.
  for (let x = -v.ox - 24 - (Math.round(far) % 24); x < v.w; x += 24) rect(v, x, floor + 13, 10, 2, "cream-2");
}
export function clouds(v: View, drift: number, y: number) {
  [[10, 0, 11], [70, 26, 14], [128, 8, 10], [190, 34, 13]].forEach(([x, dy, r]) => {
    const at = ((((x - drift) % 240) + 240) % 240) - 40 - v.ox;
    oval(v, at, y + dy, r, r * 0.42, "white");
    oval(v, at + r * 0.7, y + dy + 1, r * 0.8, r * 0.3, "white");
    oval(v, at - 1, y + dy - r * 0.3, r * 0.5, r * 0.4, "white");
  });
}
/** A golden snack: worth more, and brighter than anything around it. */
export const golden = (v: View, art: HTMLCanvasElement, x: number, y: number, t: number) => {
  oval(v, x, y, 9, 9, "white");
  image(v, art, x - 8, y - 8);
  if (!v.still && Math.floor(t * 3) % 2) rect(v, x + 6, y - 8, 2, 2, "yellow");
};
/** Wind you can see: streaks across the whole field. `way` is where it blows. */
export const gusts = (v: View, t: number, way: number, n = 5) => {
  for (let i = 0; i < n; i++) {
    const k = v.still ? (i * 0.29) % 1 : (t * 0.45 + i * 0.29) % 1;
    const at = k * (v.w + 20) - 10 - v.ox;
    rect(v, way > 0 ? at : 120 - at, 14 + ((i * 41) % 96), 9, 1, "white");
  }
};
/** A light in the dark, by its middle. */
export interface Lamp {
  x: number;
  y: number;
  rx: number;
  ry?: number;
}
let shade: HTMLCanvasElement | undefined;
/** Night: what's outside the lights is hard to see, but never gone, so nothing jumps out of nowhere. */
export function night(v: View, lamps: Lamp[], deep = 0.8) {
  shade ??= document.createElement("canvas");
  if (shade.width !== v.w || shade.height !== v.h) (shade.width = v.w), (shade.height = v.h);
  const g = shade.getContext("2d")!;
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  g.clearRect(0, 0, v.w, v.h);
  g.globalAlpha = deep;
  g.fillStyle = color("space");
  g.fillRect(0, 0, v.w, v.h);
  g.globalCompositeOperation = "destination-out";
  // A soft edge in one step, the way everything here is shaded.
  const on = { ...v, g };
  for (const [more, much] of [[6, 0.5], [0, 1]]) {
    g.globalAlpha = much;
    lamps.forEach((l) => oval(on, l.x, l.y, l.rx + more, (l.ry ?? l.rx) + more, "ink"));
  }
  v.g.drawImage(shade, 0, 0);
}
/** Little stars around something good. */
export const sparkle = (v: View, x: number, y: number, t: number, key = "white") => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const r = 6 + t * 26;
    rect(v, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, t < 0.25 ? 2 : 1, t < 0.25 ? 2 : 1, key);
  }
};

/** Draws one moment of a game. `s` is the state from lib/games. */
export type Painting<S> = (v: View, s: S) => void;
/** Gets everything ready, then hands back the painter. */
export type Screen<S> = (cast: Cast) => Painting<S>;
