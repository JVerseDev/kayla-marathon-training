import { drawPet, type PetLook } from "./compose";
import { drawItem } from "./items";
import { moveOf, type AnimId } from "./motion";
import { Painter } from "./painter";
import { SPRITE_PAD, SPRITE_TOP } from "./species";

/**
 * The pictures in the Sticker Book: a round badge with the pet standing in front of it, ears and all, and one small thing
 * that says what it's for. What each sticker asks is in data/petGoals.ts, by the same id.
 */
export interface StickerArt {
  /** What the pet is doing, and which frame of that movement. */
  pose: AnimId;
  at: number;
  /** An item (items.ts). It stands at the pet's feet, on the right unless it says otherwise. */
  thing: string;
  side?: "left" | "head";
  /** The color behind it. */
  back: string;
}
export const STICKER_ART: Record<string, StickerArt> = {
  bath: { pose: "bath", at: 13, thing: "soap", back: "sky" },
  outfit: { pose: "proud", at: 4, thing: "hanger", back: "candy" },
  cheer1: { pose: "wave", at: 2, thing: "hand", side: "left", back: "yellow" },
  letter1: { pose: "admire", at: 9, thing: "letter", back: "grove" },
  room1: { pose: "happy", at: 2, thing: "sitter", back: "lilac" },

  miles: { pose: "run", at: 0, thing: "shoe", back: "grass" },
  sessions: { pose: "warmup", at: 1, thing: "flame", back: "shell" },
  longs: { pose: "jog", at: 3, thing: "banana", back: "blue" },
  types: { pose: "sidebend", at: 4, thing: "ball", back: "straw" },
  race: { pose: "victory", at: 9, thing: "medal", back: "red" },
  ribbons: { pose: "proud", at: 7, thing: "ribbon", side: "left", back: "sand" },

  rests: { pose: "sleep", at: 4, thing: "pillow", back: "wall-n" },
  recoveries: { pose: "stretch", at: 4, thing: "leafy", back: "glass-2" },
  resttogether: { pose: "laze", at: 3, thing: "cocoa", back: "terra-1" },
  tenk: { pose: "walk", at: 1, thing: "paw", back: "green" },
  tenktogether: { pose: "dance", at: 1, thing: "paws", back: "rug" },
  million: { pose: "look", at: 11, thing: "map", back: "tile-2" },

  caredays: { pose: "eat", at: 1, thing: "tummy", back: "orange" },
  cuddles: { pose: "cuddle", at: 3, thing: "heart", back: "rug-2" },
  favorite: { pose: "eat", at: 3, thing: "cupcake", back: "teal" },
  foods: { pose: "sniff", at: 11, thing: "pretzel", back: "grove-2" },
  level: { pose: "curious", at: 3, thing: "glow", side: "left", back: "lilac-2" },

  teamdays: { pose: "happy", at: 3, thing: "chest", back: "hill" },
  cheers: { pose: "wave", at: 5, thing: "pennant", side: "left", back: "sky" },
  relays: { pose: "dance", at: 5, thing: "note", back: "straw-2" },
  dash: { pose: "pounce", at: 13, thing: "biscuit", back: "pink" },
  games: { pose: "wave", at: 3, thing: "arcade", side: "left", back: "space" },
  trophies: { pose: "sidebend", at: 12, thing: "trophy", side: "left", back: "moon" },

  postcards: { pose: "glance", at: 10, thing: "postcard", back: "sand-2" },
  friends: { pose: "tailwag", at: 6, thing: "plate", back: "tatami-2" },
  finds: { pose: "sniff", at: 3, thing: "shell", back: "blue" },
  keepsakes: { pose: "splash", at: 14, thing: "gift", back: "wall-2" },

  sets: { pose: "twirl", at: 32, thing: "shop", back: "board-2" },
  theme: { pose: "admire", at: 4, thing: "roller", back: "candy-2" },
  spots: { pose: "bow", at: 5, thing: "lamp", side: "left", back: "wall-2-n" },

  insync: { pose: "jog", at: 0, thing: "stopwatch", back: "teal" },
  sleepy: { pose: "sleep", at: 0, thing: "moon", back: "space" },
  bubbles: { pose: "splash", at: 1, thing: "duck", back: "sky" },
  twins: { pose: "eat", at: 4, thing: "apple", back: "grass-2" },
  exact26: { pose: "victory", at: 10, thing: "milestone", back: "gold" },
  dressed: { pose: "proud", at: 9, thing: "crown", side: "head", back: "red-2" },
};

/** One picture, in art pixels. Shown at twice that. */
export const STICKER_W = 48;
export const STICKER_H = 56;
const MIDDLE = STICKER_W / 2;
/** The line its feet stand on, low in the badge. */
const FLOOR = 51;
/** Bronze, silver, gold. */
const RIM: Array<[face: string, shade: string]> = [["ginger", "ginger-2"], ["metal", "metal-2"], ["yellow", "yellow-2"]];

const copy = (to: Painter, from: Painter, dx: number, dy: number) =>
  from.px.forEach((k, i) => {
    const x = (i % from.w) + dx;
    const y = Math.floor(i / from.w) + dy;
    if (k && x >= 0 && y >= 0 && x < to.w && y < to.h) to.px[y * to.w + x] = k;
  });
const topOf = (p: Painter) => p.px.findIndex(Boolean) / p.w;

/** `metal`: 1 bronze, 2 silver, 3 gold. */
export function drawSticker(id: string, look: PetLook, metal: number): Painter {
  const art = STICKER_ART[id];
  const p = new Painter(STICKER_W, STICKER_H);
  const [face, shade] = RIM[Math.max(0, Math.min(2, metal - 1))];
  p.part(p.ell(MIDDLE, 35, 20.4, 19.4), face, { shade, depth: 2 });
  p.patch(p.ell(MIDDLE, 35, 18, 17), "ink");
  p.patch(p.ell(MIDDLE, 35, 17, 16), art.back);
  // Light from the top left, as everywhere.
  p.patch(p.minus(p.ell(MIDDLE, 35, 17, 16), p.ell(MIDDLE + 1, 36, 17, 16)), "white");
  p.dots([[10, 26], [11, 25], [9, 28]], "white");
  const { frames } = moveOf(look, art.pose);
  const pet = drawPet(look, frames[art.at % frames.length]);
  copy(p, pet, MIDDLE - SPRITE_PAD - 20, FLOOR - SPRITE_TOP - 42);
  const item = drawItem(art.thing);
  if (art.side === "head") copy(p, item, MIDDLE - 8, Math.max(0, Math.floor(topOf(pet)) + FLOOR - SPRITE_TOP - 42 - 9));
  else copy(p, item, art.side === "left" ? 1 : STICKER_W - 17, STICKER_H - 16);
  return p;
}
