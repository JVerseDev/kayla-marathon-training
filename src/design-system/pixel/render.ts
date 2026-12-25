import { petFrames, type PetLook } from "./compose";
import { drawItem } from "./items";
import type { AnimId } from "./motion";
import type { Painter } from "./painter";
import { drawRoom, type RoomLayer, type RoomLook } from "./room";

/** Turns painted grids into images. Colors come from the `--px-*` tokens; every image is drawn once and cached. */

const colors = new Map<string, string>();
/** The value of a `--px-*` token, for drawing on a canvas. */
export function color(key: string): string {
  let c = colors.get(key);
  if (!c) {
    c = getComputedStyle(document.documentElement).getPropertyValue("--px-" + key).trim();
    if (!c && import.meta.env.DEV) console.warn(`Missing color token --px-${key}`);
    colors.set(key, c);
  }
  return c;
}

/** Frames side by side on one canvas, one canvas pixel per art pixel. */
export function toCanvas(frames: Painter[]): HTMLCanvasElement {
  const { w, h } = frames[0];
  const c = document.createElement("canvas");
  c.width = w * frames.length;
  c.height = h;
  const g = c.getContext("2d")!;
  const first = new Map<Painter, number>();
  frames.forEach((f, n) => {
    // A pose that comes back is copied, not painted again.
    const seen = first.get(f);
    if (seen !== undefined) return g.drawImage(c, seen * w, 0, w, h, n * w, 0, w, h);
    first.set(f, n);
    f.px.forEach((k, i) => {
      if (!k) return;
      g.fillStyle = color(k);
      g.fillRect(n * w + (i % w), Math.floor(i / w), 1, 1);
    });
  });
  return c;
}

export interface Strip {
  url: string;
  w: number;
  h: number;
  n: number;
  ms: number;
  /** Kept so the browser has it ready to show: a new strip never blinks in. */
  img: HTMLImageElement;
}
const strips = new Map<string, Strip>();
function strip(key: string, make: () => { ms: number; frames: Painter[] }): Strip {
  let s = strips.get(key);
  if (!s) {
    if (strips.size > 400) strips.clear();
    const { ms, frames } = make();
    const url = toCanvas(frames).toDataURL();
    const img = new Image();
    img.src = url;
    s = { url, w: frames[0].w, h: frames[0].h, n: frames.length, ms, img };
    strips.set(key, s);
  }
  return s;
}

/** A pet animation as a canvas, for the mini-game. */
export function petSheet(look: PetLook, anim: AnimId) {
  const { ms, frames } = petFrames(look, anim);
  return { canvas: toCanvas(frames), w: frames[0].w, h: frames[0].h, n: frames.length, ms };
}
export const itemCanvas = (id: string) => toCanvas([drawItem(id)]);

export const petStrip = (look: PetLook, anim: AnimId) => strip(JSON.stringify([look, anim]), () => petFrames(look, anim));
export const itemStrip = (id: string) => strip("item:" + id, () => ({ ms: 0, frames: [drawItem(id)] }));
export const roomStrip = (w: number, h: number, look: RoomLook) => strip("room:" + JSON.stringify([w, h, look]), () => ({ ms: 0, frames: [drawRoom(w, h, look)] }));
/** A moving piece of the room. The same view outside is the same strip in any room. */
export const layerStrip = (l: RoomLayer, look: RoomLook, h: number) => strip("layer:" + JSON.stringify([l.id, h, look.night, look.weather]), () => ({ ms: l.ms, frames: l.frames() }));
export const customStrip = (key: string, ms: number, make: () => Painter[]) => strip(key, () => ({ ms, frames: make() }));
