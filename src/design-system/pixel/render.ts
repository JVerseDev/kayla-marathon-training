import { drawPet, petFrames, type PetLook, portraitOf } from "./compose";
import { friendFrames, type FriendAnim } from "./friends";
import { drawItem } from "./items";
import { NEIGHBOR_LOOK } from "./neighbors";
import { moveOf, type AnimId } from "./motion";
import { pairFrames, personFrames, personHatch, type PairAnim, type PairLook, type PersonAnim, type PersonLook } from "./people";
import { Painter } from "./painter";
import { decorFrames, drawTile } from "./decor";
import { drawHome, type RoomLayer, type RoomLook } from "./home";
import { drawBed, drawCloud, drawFog, drawYardGround, drawYardSky, yardLayoutOf } from "./yard";
import { drawFlower, FLOWER } from "./flowers";
import type { Species } from "../notebook/Flower";
import { drawSticker } from "./stickers";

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
/** The same for someone who visits. `move`: what a neighbor does, since it has a pet's body and knows all its moves. */
export function friendSheet(id: string, anim: FriendAnim, move?: AnimId) {
  const look = NEIGHBOR_LOOK[id];
  if (look) return petSheet({ stage: "adult", ...look }, move ?? AS_PET[anim]);
  const { ms, frames } = friendFrames(id, anim);
  return { canvas: toCanvas(frames), w: frames[0].w, h: frames[0].h, n: frames.length, ms };
}
export const itemCanvas = (id: string) => toCanvas([drawItem(id)]);

const portraits = new Map<string, ReturnType<typeof portraitOf>>();
/** Where to cut a small square picture of the pet, so all of it is in there. */
export function portrait(look: PetLook, anim: AnimId) {
  const key = JSON.stringify([look, anim]);
  let p = portraits.get(key);
  if (!p) portraits.set(key, (p = portraitOf(look, anim)));
  return p;
}
export const petStrip = (look: PetLook, anim: AnimId) => strip(JSON.stringify([look, anim]), () => petFrames(look, anim));
/** The pet standing still: one picture, for a shelf full of outfits. */
export const petStill = (look: PetLook) => strip("still:" + JSON.stringify(look), () => ({ ms: 0, frames: [drawPet(look, moveOf(look, "idle").frames[0])] }));
export const itemStrip = (id: string) => strip("item:" + id, () => ({ ms: 0, frames: [drawItem(id)] }));
/** A neighbor does what a pet does; these are the closest to a road friend's five loops. */
const AS_PET: Record<FriendAnim, AnimId> = { stand: "idle", walk: "walk", play: "happy", rest: "nap", wave: "happy" };
/** Anyone who visits. `move`: what a neighbor does with this very thing, since it has a pet's body and knows all its moves. */
/** `hat`: on a birthday. */
export function guestStrip(id: string, anim: FriendAnim, move?: AnimId, hat = false): Strip {
  const look = NEIGHBOR_LOOK[id];
  if (look) return petStrip({ stage: "adult", ...look, wear: hat ? { ...look.wear, head: "party" } : look.wear }, (anim === "play" && move) || AS_PET[anim]);
  return strip(`friend:${id}:${anim}:${hat}`, () => friendFrames(id, anim, hat));
}
/** One guest standing still: for the Guest Book. */
export const guestStill = (id: string): Strip => {
  const look = NEIGHBOR_LOOK[id];
  return look ? petStill({ stage: "adult", ...look }) : strip("friend:" + id, () => ({ ms: 0, frames: [friendFrames(id, "stand").frames[0]] }));
};
/* Kayla and Jan (people.ts): one of them, the two of them in one picture, and at the hatching. From the side they look to the right. */
export const personStrip = (look: PersonLook, anim: PersonAnim) => strip(`person:${anim}:${JSON.stringify(look)}`, () => personFrames(look, anim));
export const pairStrip = (look: PairLook, anim: PairAnim) => strip(`pair:${anim}:${JSON.stringify(look)}`, () => pairFrames(look, anim));
export const personHatchStrip = (look: PersonLook, step: "wait" | "open" | "out") => strip(`person:hatch:${step}:${JSON.stringify(look)}`, () => personHatch(look, step));
/** The room without its pieces: wall, floor, window and shelf. */
export const homeStrip = (w: number, h: number, wallpaper: string, floor: string, look: RoomLook) =>
  strip(`home:${w}:${h}:${wallpaper}:${floor}:${look.night}:${look.weather}`, () => ({ ms: 0, frames: [drawHome(w, h, wallpaper, floor, look)] }));
/* The yard, in two pictures so the clouds can pass between them, and its flowers, clouds and fog. */
export const yardSkyStrip = (w: number, h: number, look: RoomLook) => strip(`yardsky:${w}:${h}:${look.night}:${look.weather}`, () => ({ ms: 0, frames: [drawYardSky(w, h, look)] }));
export const yardStrip = (w: number, h: number, look: RoomLook, race: "napa" | "sf" | "race" | undefined, open: boolean) => strip(`yard:${w}:${h}:${look.night}:${race}:${open}`, () => ({ ms: 0, frames: [drawYardGround(w, h, look, race, open)] }));
export const bedStrip = (w: number, h: number, flowers: Array<{ kind: Species; gold: boolean } | null>) => strip(`bed:${w}:${h}:${flowers.map((f) => (f ? f.kind[0] + f.kind[1] + (f.gold ? "*" : "") : "-")).join("")}`, () => ({ ms: 0, frames: [drawBed(yardLayoutOf(w, h), flowers)] }));
export const flowerStrip = (kind: Species, gold: boolean) => strip(`flower:${kind}:${gold}`, () => {
  const p = new Painter(FLOWER.w, FLOWER.h);
  drawFlower(p, kind, gold);
  return { ms: 0, frames: [p] };
});
export const cloudStrip = (i: number, look: RoomLook) => strip(`cloud:${i}:${look.night}`, () => ({ ms: 0, frames: [drawCloud(i, look)] }));
export const fogStrip = (w: number, look: RoomLook, i: number) => strip(`fog:${w}:${i}:${look.night}`, () => ({ ms: 0, frames: [drawFog(w, look, i)] }));
/** One piece of the room. `w`: how wide a string of lights hangs. */
export const decorStrip = (id: string, w = 60) => strip(`decor:${id}:${w}`, () => decorFrames(id, w));
/** A piece as it shows in a tray: wallpaper and floors as a swatch. */
export const tileStrip = (id: string) => strip("tile:" + id, () => ({ ms: 0, frames: [drawTile(id)] }));
/** A moving piece of the room. `key` says what it depends on: the same view outside is the same strip in any room. */
export const layerStrip = (l: RoomLayer, key: string) => strip(`layer:${l.id}:${key}`, () => ({ ms: l.ms, frames: l.frames() }));
export const customStrip = (key: string, ms: number, make: () => Painter[]) => strip(key, () => ({ ms, frames: make() }));
/** One moment of a movement, standing still: a trick on the pet's page. */
export const poseStill = (look: PetLook, anim: AnimId, at: number) => strip(`pose:${at}:${JSON.stringify([look, anim])}`, () => ({ ms: 0, frames: [drawPet(look, moveOf(look, anim).frames[at])] }));
/** A sticker with this pet on it. `metal`: 1 bronze, 2 silver, 3 gold. */
export const stickerStill = (id: string, look: PetLook, metal: number) => strip(`sticker:${id}:${metal}:${JSON.stringify(look)}`, () => ({ ms: 0, frames: [drawSticker(id, look, metal)] }));
