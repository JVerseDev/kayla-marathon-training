import { drawPet, type PetLook, type StageId } from "./compose";
import type { DecorArt } from "./decor";
import { NEIGHBOR_LOOK } from "./neighbors";
import { SPRITE_PAD, SPRITE_TOP, SPRITE_W, frameOf } from "./species";

/**
 * Small things that cost nothing: what friends leave after a few visits (`kp-` for the shelf, `ph-` signed photos for the
 * wall) and what walks bring home (`fd-`). Same rules as every room piece (decor.ts), which adds them to its list.
 */
const art = (w: number, h: number, draw: DecorArt["draw"], more: Partial<DecorArt> = {}): DecorArt => ({ w, h, draw, ...more });
const soft = { shade: false } as const;

const photo = (id: string, back: string): DecorArt =>
  art(24, 22, (p) => {
    p.part(p.rect(1, 1, 22, 20), "white");
    p.box(3, 3, 18, 13, back);
    const { species, wear } = NEIGHBOR_LOOK[id];
    const pet = drawPet({ species, stage: "adult", wear }, { eyes: "happy", mouth: "smile" });
    const x0 = SPRITE_PAD + 20 - 9;
    const y0 = SPRITE_TOP + frameOf(species, "adult").eye - 4;
    for (let y = 0; y < 13; y++) for (let x = 0; x < 18; x++) {
      const k = pet.px[(y0 + y) * SPRITE_W + x0 + x];
      if (k) p.dot(3 + x, 3 + y, k);
    }
    // Signed, in one happy line.
    p.dots([[5, 18], [6, 17], [7, 18], [8, 19], [9, 18], [10, 17], [11, 18], [12, 18], [13, 17], [14, 18], [15, 18]], "ink");
    p.dots([[17, 17], [19, 17], [17, 18], [18, 18], [19, 18], [18, 19]], "red");
  });

/**
 * The photo from a birthday party: the pet as it was that day, in its party hat. Who's on it is in the picture's id
 * (`bp-2027-1a2b3c4d@pig.adult.radiant`), like the flowers of the vase.
 */
export const partyPhotoId = (id: string, look: Pick<PetLook, "species" | "stage" | "radiant">) => `${id}@${look.species}.${look.stage}${look.radiant ? ".radiant" : ""}`;
export function partyPhoto(id: string): DecorArt {
  const [species, stage, radiant] = (id.split("@")[1] ?? "capybara.egg").split(".") as [PetLook["species"], StageId, string?];
  return art(24, 22, (p) => {
    p.part(p.rect(1, 1, 22, 20), "yellow");
    p.box(2, 2, 20, 15, "sky");
    p.dots([[3, 4], [20, 3], [4, 8], [19, 7]], "white");
    p.dots([[3, 6], [20, 9]], "pink");
    const egg = stage === "egg";
    const f = frameOf(species, stage === "champion" || egg ? "adult" : stage);
    const pet = drawPet({ species, stage, radiant: !!radiant, wear: egg ? { head: "party" } : {} }, egg ? {} : { eyes: "happy", mouth: "smile" });
    // Close enough to see it smile: the eyes in the middle, and a little hat instead of the big one that wouldn't fit.
    const x0 = SPRITE_PAD + 20 - 10;
    const y0 = SPRITE_TOP + (egg ? 13 : f.eye - 8);
    for (let y = 0; y < 15; y++) for (let x = 0; x < 20; x++) {
      const k = pet.px[(y0 + y) * SPRITE_W + x0 + x];
      if (k) p.dot(2 + x, 2 + y, k);
    }
    if (!egg) {
      const top = Math.max(2, Math.min(5, 2 + 8 - Math.round(f.eye - f.hy + f.hry) - 1));
      p.dots([[11, top], [12, top]], "yellow");
      for (let i = 0; i < 4; i++) p.hline(10 - (i >> 1), top + 1 + i, 4 + (i >> 1) * 2, i === 2 ? "white" : "lilac-2");
      p.hline(8, top + 5, 8, "pink");
    }
    p.box(2, 17, 20, 3, "white");
    p.dots([[4, 18], [5, 18], [7, 18], [8, 18], [9, 18], [11, 18], [12, 18]], "ink");
    p.dots([[17, 17], [19, 17], [17, 18], [18, 18], [19, 18], [18, 19]], "red");
  });
}

export const KEEPSAKE_ART: Record<string, DecorArt> = {
  "ph-scout": photo("scout", "sky"),
  "ph-rosie": photo("rosie", "grass"),
  "ph-dumpling": photo("dumpling", "candy"),
  "ph-angus": photo("angus", "sky"),
  "ph-tubs": photo("tubs", "teal"),
  "ph-noodle": photo("noodle", "lilac"),
  "ph-chai": photo("chai", "glass"),
  "ph-juniper": photo("juniper", "sky"),

  /* ---------- from friends on the road ---------- */
  "kp-feather": art(12, 17, (p) => {
    // Standing in a little pot of ink, as feathers do.
    p.part(p.ell(7, 6.4, 2.8, 5.8, 2, 16), "green");
    p.patch(p.limb(8.6, 1.6, 5, 12, 0.5), "green-2");
    p.dots([[9, 2], [8, 3]], "yellow");
    p.part(p.rect(2, 11.6, 7, 4.4), "coal-1", { shade: "coal" });
    p.dot(3, 13, "metal");
  }),
  "kp-leaf": art(14, 15, (p) => {
    p.part(p.or(p.ell(7, 6.4, 5.4, 4.6, 2, -24), p.poly([[9, 1], [13, 1], [12, 6]])), "green");
    p.patch(p.limb(11, 2.6, 3.4, 11, 0.5), "green-2");
    p.dots([[7, 4], [9, 6], [5, 7], [7, 9]], "green-2");
    p.dots([[3, 11], [2, 12], [2, 13]], "bark");
    p.hline(4, 13, 7, "white-2");
  }),
  "kp-clover": art(13, 16, (p) => {
    p.patch(p.limb(6.5, 7, 6.5, 13, 0.6), "green-2");
    p.part(p.or(p.ell(4.2, 3.8, 2.4, 2.4), p.ell(8.8, 3.8, 2.4, 2.4), p.ell(4.2, 8, 2.4, 2.4), p.ell(8.8, 8, 2.4, 2.4)), "green");
    p.dots([[6, 5], [6, 6], [5, 5], [7, 6]], "grass");
    p.part(p.rect(3, 12, 7, 3), "terra", soft);
    p.hline(3, 12, 7, "terra-1");
  }),
  "kp-beachball": art(13, 13, (p) => {
    const m = p.part(p.ell(6.5, 6.5, 5.5, 5.5), "white");
    p.patch(p.poly([[6.5, 6.5], [0, 0], [6, 0]]), "red", m);
    p.patch(p.poly([[6.5, 6.5], [13, 1], [13, 7]]), "blue", m);
    p.patch(p.poly([[6.5, 6.5], [0, 13], [0, 7]]), "yellow", m);
    p.patch(p.poly([[6.5, 6.5], [6, 13], [12, 13]]), "teal", m);
    p.box(6, 6, 2, 2, "white");
  }),
  "kp-spoon": art(9, 17, (p) => {
    p.part(p.or(p.ell(4.5, 4.4, 2.9, 3.6), p.rect(4, 7, 1.6, 7)), "metal");
    p.dots([[3, 3], [3, 4]], "white");
    p.part(p.rect(1.6, 13.6, 6, 2.2), "bark", soft);
    p.dots([[7, 1], [8, 2]], "white");
  }),
  "kp-honey": art(13, 15, (p) => {
    p.part(p.ell(6.5, 9, 5, 5, 3), "yellow", { depth: 2 });
    p.part(p.rect(2.4, 2, 8.2, 2.4), "red", soft);
    p.box(3, 8, 7, 4, "cream");
    p.stamp(4, 9, ["o.o.o", ".ooo."], { o: "orange" });
    p.dots([[10, 5], [10, 6], [10, 7]], "yellow-2");
  }),
  "kp-vase": art(12, 17, (p) => {
    p.vline(4, 6, 5, "green-2");
    p.vline(8, 6, 5, "green-2");
    p.vline(6, 5, 6, "green-2");
    p.part(p.ell(3.4, 5.2, 2, 2), "lilac", soft);
    p.part(p.ell(8.6, 5.2, 2, 2), "yellow", soft);
    p.part(p.ell(6, 3, 2.2, 2.2), "pink", soft);
    p.dots([[3, 5], [8, 5], [5, 3], [6, 3]], "white");
    p.part(p.poly([[3, 10], [9, 10], [8, 13], [9, 16], [3, 16], [4, 13]]), "teal");
  }),
  "kp-egg": art(12, 14, (p) => {
    p.part(p.ell(6, 6.6, 3.8, 5), "cream");
    p.dots([[5, 4], [8, 6], [4, 7], [7, 9], [6, 6], [5, 10]], "bark");
    p.part(p.or(p.ell(6, 11.4, 5, 1.7), p.rect(2, 10, 8, 2)), "straw");
    p.dots([[2, 11], [5, 12], [8, 11], [10, 12], [6, 10]], "bark");
  }),
  "kp-bobber": art(11, 16, (p) => {
    p.vline(5, 0, 4, "ink");
    const m = p.part(p.ell(5.5, 8, 4.4, 4.6), "white");
    p.patch(p.rect(0, 0, 11, 8), "red", m);
    p.dots([[3, 5], [3, 6]], "white");
    p.part(p.rect(1.4, 13, 8.2, 2), "bark", soft);
  }),
  "kp-fog": art(12, 16, (p) => {
    const m = p.part(p.or(p.ell(6, 9.6, 4.8, 5), p.rect(3, 4, 6, 4)), "glass", { shade: "glass-2" });
    p.patch(p.or(p.ell(5, 11.4, 3.6, 2), p.ell(7.6, 10, 2.4, 1.8)), "white", m);
    p.patch(p.ell(6, 13, 3.4, 1.2), "sky-g", m);
    p.dots([[3, 7], [3, 8]], "white");
    p.part(p.rect(3.4, 1.4, 5.2, 3), "log", soft);
  }),
  "kp-boot": art(13, 14, (p) => {
    p.part(p.or(p.rect(3, 1, 5, 10), p.ell(7.6, 10, 4.4, 2.6)), "yellow");
    p.box(3, 3, 5, 1, "yellow-2");
    p.part(p.rect(2, 11.4, 10, 1.8), "blue", soft);
    p.dots([[4, 5], [4, 6]], "white");
  }),
  "kp-moon": art(13, 15, (p) => {
    p.part(p.minus(p.ell(6, 6.4, 5, 5.2), p.ell(8.8, 5, 4, 4.2)), "moon", { shade: "yellow" });
    p.dots([[9, 4], [10, 7]], "yellow");
    p.part(p.rect(2.4, 12, 8.2, 2), "log", soft);
  }),
  "kp-stones": art(14, 14, (p) => {
    p.part(p.ell(7, 11.4, 5.8, 2), "stone");
    p.part(p.ell(6.6, 7.6, 4.2, 1.9), "metal");
    p.part(p.ell(7.2, 4, 2.8, 1.7), "stone");
    p.dots([[9, 1], [10, 0]], "green");
  }),
  "kp-clam": art(14, 13, (p) => {
    p.part(p.or(p.ell(7, 5, 5.8, 4.2), p.poly([[4, 7], [10, 7], [8.6, 10], [5.4, 10]])), "shell");
    [4, 7, 10].forEach((x) => p.vline(x - 1, 3, 4, "shell-2"));
    p.part(p.ell(7, 11, 5.4, 1.4), "shell-2", soft);
    p.dot(7, 10, "white");
  }),
  "kp-citykey": art(15, 14, (p) => {
    p.part(p.rect(1, 1, 13, 12), "red", soft);
    p.box(2, 2, 11, 10, "red-2");
    p.outline = "red-2";
    p.part(p.minus(p.ell(4.6, 7, 2.6, 2.6), p.ell(4.6, 7, 1, 1)), "yellow", soft);
    p.outline = "ink";
    p.box(7, 6, 6, 2, "yellow");
    p.dots([[10, 8], [12, 8], [12, 9]], "yellow");
  }),
  "kp-seal": art(13, 15, (p) => {
    // A turtle sits on it, as on every good seal.
    p.part(p.rect(2, 9, 9, 5), "yellow", { shade: "yellow-2" });
    p.part(p.or(p.ell(6.5, 6.4, 3.8, 3), p.ell(10.4, 5.4, 1.6, 1.4)), "yellow", { shade: "yellow-2" });
    p.dots([[5, 5], [7, 5], [6, 6]], "yellow-2");
    p.dots([[3, 11], [5, 11], [7, 11], [9, 11]], "wine");
    p.hline(2, 13, 9, "wine");
  }),
  "kp-cookbook": art(13, 15, (p) => {
    p.part(p.rect(2, 1.4, 9.4, 12), "blue", { shade: "blue-2" });
    p.vline(3, 2, 11, "blue-2");
    p.dots([[3, 3], [3, 6], [3, 9], [3, 12]], "white");
    p.box(5, 3, 5, 5, "cream");
    p.stamp(5, 4, [".w.w.", "ooooo", ".ooo."], { w: "metal-2", o: "red" });
    p.hline(5, 10, 5, "cream-2");
  }),
  "kp-watch": art(12, 17, (p) => {
    p.dots([[6, 0], [7, 1], [8, 2], [7, 3]], "yellow-2");
    p.part(p.ell(6, 9.6, 4.8, 4.8), "yellow", { shade: "yellow-2" });
    p.patch(p.ell(6, 9.6, 3.4, 3.4), "white");
    p.part(p.rect(5, 3.4, 2, 1.6), "yellow", soft);
    p.dots([[6, 7], [6, 8], [6, 9], [7, 10]], "ink");
    p.part(p.rect(3, 14.4, 6, 1.6), "plum", soft);
  }),
  "kp-ticket": art(16, 14, (p) => {
    p.part(p.poly([[4, 1], [15, 3.4], [13.4, 9.6], [2.4, 7]]), "suit", { shade: "suit-2" });
    p.part(p.minus(p.rect(1, 5, 13, 7.6), p.or(p.ell(1, 8.8, 1.2, 1.2), p.ell(14, 8.8, 1.2, 1.2))), "cream");
    p.vline(10, 6, 6, "cream-2");
    p.stamp(3, 7, [".ttttt", "tcttct", "tttttt", ".k..k."], { t: "wine", c: "cream", k: "ink" });
    p.dots([[12, 7], [12, 9], [12, 11]], "suit");
  }),
  "kp-belt": art(17, 12, (p) => {
    p.part(p.rect(1, 3.4, 15, 5), "red", { shade: "red-2" });
    p.part(p.ell(8.5, 6, 5, 4.8), "yellow", { shade: "yellow-2" });
    p.stamp(6, 4, ["..r..", "rrrrr", ".rrr.", "r...r"], { r: "red" });
    p.dots([[2, 5], [14, 5], [6, 2]], "white");
  }),
  "kp-pot": art(14, 14, (p) => {
    // Tipped over, to be sure.
    p.part(p.ell(8.4, 8, 4.8, 4.8, 2.6), "pot", { shade: "pot-2" });
    p.patch(p.and(p.ell(8.4, 8, 4.8, 4.8, 2.6), p.rect(10, 0, 6, 14)), "terra-2");
    p.part(p.ell(3.4, 8, 1.8, 4.4), "terra", { shade: "terra-2" });
    p.patch(p.ell(3.4, 8, 1.4, 3.6), "bark-2");
    p.dots([[2, 12], [3, 12], [4, 12], [5, 12]], "yellow");
    p.dots([[7, 5], [8, 5]], "pot-1");
  }),
  "kp-wing": art(16, 14, (p) => {
    // Folded from one sheet of paper.
    p.part(p.or(p.poly([[7.4, 7], [1, 1], [1, 8]]), p.poly([[8.6, 7], [15, 1], [15, 8]])), "orange");
    p.part(p.or(p.poly([[7.4, 7.4], [2, 9.4], [5, 13]]), p.poly([[8.6, 7.4], [14, 9.4], [11, 13]])), "yellow");
    p.box(7, 4, 2, 8, "ink");
    p.dots([[6, 2], [9, 2], [6, 3], [9, 3]], "ink");
    p.dots([[2, 4], [13, 4], [3, 6], [12, 6]], "white");
  }),

  /* ---------- found anywhere ---------- */
  "fd-pebble": art(11, 8, (p) => {
    p.part(p.ell(5.5, 4.4, 4.6, 2.8, 2.4), "stone", { depth: 2 });
    p.dots([[3, 3], [4, 3], [4, 2]], "white");
  }),
  "fd-cap": art(11, 11, (p) => {
    p.part(p.or(p.ell(5.5, 5.5, 4.4, 4.4), p.rect(1.4, 3, 8.2, 5), p.rect(3, 1.4, 5, 8.2)), "red");
    p.patch(p.ell(5.5, 5.5, 2.8, 2.8), "cream");
    p.stamp(4, 4, ["r.r", "rrr", ".r."], { r: "red" });
  }),
  "fd-button": art(11, 11, (p) => {
    p.part(p.ell(5.5, 5.5, 4.5, 4.5), "blue");
    p.patch(p.minus(p.ell(5.5, 5.5, 3.4, 3.4), p.ell(5.5, 5.5, 2.6, 2.6)), "blue-2");
    p.dots([[4, 4], [6, 4], [4, 6], [6, 6]], "ink");
    p.dot(3, 2, "white");
  }),
  "fd-leaf": art(14, 14, (p) => {
    p.part(p.poly([[7, 1], [8.8, 4.4], [12.8, 3.6], [11, 7], [12.6, 9], [8.6, 9.6], [7, 11.4], [5.4, 9.6], [1.4, 9], [3, 7], [1.2, 3.6], [5.2, 4.4]]), "red");
    p.vline(7, 4, 6, "red-2");
    p.dots([[5, 7], [6, 8], [9, 7], [8, 8]], "red-2");
    p.dots([[7, 11], [7, 12], [6, 13]], "bark");
  }),
  "fd-marble": art(10, 10, (p) => {
    const m = p.part(p.ell(5, 5, 4, 4), "glass");
    p.patch(p.limb(2, 7, 8, 3, 1), "teal", m);
    p.patch(p.limb(3.4, 8, 8.4, 5, 0.6), "lilac", m);
    p.dots([[3, 2], [3, 3]], "white");
  }),
  "fd-key": art(10, 16, (p) => {
    p.part(p.or(p.minus(p.ell(5, 4, 3.4, 3), p.ell(5, 4, 1.2, 1)), p.rect(4.4, 6.4, 1.6, 8), p.rect(5.6, 10, 2.4, 1.4), p.rect(5.6, 12.6, 3, 1.4)), "gold", { shade: "gold-2" });
  }),
  "fd-penny": art(10, 10, (p) => {
    p.part(p.ell(5, 5, 4, 4), "terra");
    p.stamp(4, 3, [".1.", "11.", ".1.", "111"], { 1: "terra-1" });
    p.dot(2, 3, "white");
  }),
  "fd-lace": art(15, 11, (p) => {
    p.part(p.or(p.minus(p.ell(4, 3.8, 3, 2.6), p.ell(4, 3.8, 1.4, 1)), p.minus(p.ell(11, 3.8, 3, 2.6), p.ell(11, 3.8, 1.4, 1)), p.rect(6.4, 3, 2.4, 2.4), p.limb(7, 5, 4, 9, 0.7), p.limb(8, 5, 11, 9, 0.7)), "teal", soft);
  }),
  "fd-stick": art(15, 12, (p) => {
    p.part(p.or(p.limb(2, 10, 12.6, 2, 1), p.limb(7, 6, 6, 2, 0.8), p.limb(9.4, 4.4, 13, 6, 0.7)), "bark", { shade: "bark-2" });
    p.part(p.ell(5.4, 1.9, 1.7, 1.1, 2, -20), "green", soft);
  }),
  "fd-snail": art(13, 11, (p) => {
    p.part(p.or(p.ell(6, 5.4, 4.8, 4.4), p.poly([[8, 9.8], [12, 9.8], [10, 5]])), "terra-1", { shade: "terra" });
    p.stamp(3, 3, [".ooo..", "o...o.", "o.o.o.", "o.oo..", ".o...."], { o: "terra-2" });
  }),
  "fd-pin": art(14, 8, (p) => {
    p.part(p.or(p.minus(p.ell(3.4, 4, 2.6, 2.6), p.ell(3.4, 4, 1, 1)), p.rect(3, 1.6, 8, 1.2), p.rect(3, 5.4, 8, 1.2), p.ell(11, 4, 2, 3)), "metal", soft);
    p.dots([[11, 2], [12, 4]], "white");
  }),
  "fd-star": art(13, 13, (p) => {
    p.part(p.poly([[6.5, 0.8], [8.4, 4.4], [12.4, 5], [9.4, 7.8], [10.2, 12], [6.5, 9.8], [2.8, 12], [3.6, 7.8], [0.6, 5], [4.6, 4.4]]), "yellow");
    p.dots([[6, 4], [6, 5], [7, 6], [5, 7]], "yellow-2");
    p.dots([[5, 6], [8, 6]], "white");
  }),

  /* ---------- found along the road ---------- */
  "fd-ticket": art(16, 11, (p) => {
    p.part(p.minus(p.rect(1, 1.4, 14, 8), p.or(p.ell(1, 5.5, 1.2, 1.2), p.ell(15, 5.5, 1.2, 1.2))), "cream");
    p.vline(11, 3, 5, "cream-2");
    p.stamp(3, 3, ["..b...", ".bbb..", "bbbbbb", ".bbbb."], { b: "blue" });
    p.dots([[13, 3], [13, 5], [13, 7]], "red");
  }),
  "fd-frond": art(12, 17, (p) => {
    p.patch(p.limb(6, 3, 6, 15, 0.6), "green-2");
    [4, 7, 10, 13].forEach((y, i) => {
      const r = [1.7, 2.4, 2.8, 2.2][i];
      p.part(p.or(p.ell(5.4 - r, y, r, 1.1, 2, 24), p.ell(6.8 + r, y, r, 1.1, 2, -24)), "green", soft);
    });
    p.part(p.ell(6.4, 2, 1.3, 1.4), "grass", soft);
  }),
  "fd-oyster": art(14, 11, (p) => {
    p.part(p.ell(7, 5.6, 5.8, 4.2, 2, -10), "stone", { depth: 2 });
    p.patch(p.ell(7, 5, 4.2, 2.8, 2, -10), "white");
    p.patch(p.ell(7.4, 5.4, 3, 1.8), "candy");
    p.box(8, 4, 2, 2, "white");
    p.dot(9, 5, "lilac");
  }),
  "fd-driftwood": art(16, 11, (p) => {
    p.part(p.or(p.poly([[1, 6.4], [6, 5.4], [15, 6.6], [14, 9.6], [2, 9.8]]), p.limb(9, 6.6, 12, 1.6, 1), p.limb(5, 7, 3.4, 3.4, 0.9)), "stone", { shade: "stone-2" });
    p.hline(3, 8, 5, "stone-2");
    p.hline(9, 7, 4, "stone-2");
    p.box(7, 7, 2, 2, "bark");
  }),
  "fd-obsidian": art(13, 13, (p) => {
    const m = p.part(p.poly([[6, 1], [11, 4], [12, 10], [7, 12], [1.6, 10], [2.4, 5]]), "coal", { shade: "coal-2" });
    p.patch(p.poly([[6, 1], [8, 6], [3, 7]]), "coal-1", m);
    p.dots([[5, 3], [5, 4], [4, 5], [9, 7], [10, 8]], "metal");
    p.dot(6, 3, "white");
  }),
  "fd-pine": art(14, 15, (p) => {
    p.part(p.or(p.poly([[7, 0.6], [10, 5], [4, 5]]), p.poly([[7, 3], [12, 9], [2, 9]]), p.poly([[7, 6], [13, 12.4], [1, 12.4]])), "green-2", soft);
    p.dots([[7, 3], [6, 5], [8, 6], [5, 8], [9, 9], [4, 11], [7, 10], [10, 11]], "green");
    p.part(p.rect(6, 12.4, 2, 2), "bark", soft);
    p.part(p.ell(4.4, 11.4, 1.5, 1.9), "bark", soft);
  }),
  "fd-cork": art(10, 13, (p) => {
    p.part(p.rect(1.6, 1.4, 6.8, 10), "straw", { shade: "straw-2", depth: 2 });
    p.patch(p.rect(2, 8, 6, 3), "lilac-2");
    p.dots([[3, 3], [6, 4], [4, 6], [7, 6]], "bark");
  }),
  "fd-granite": art(14, 11, (p) => {
    p.part(p.poly([[4, 1.4], [10, 1], [13, 5], [12, 9.8], [2, 9.8], [1, 5]]), "concrete", { depth: 2 });
    p.dots([[4, 4], [8, 3], [10, 6], [6, 7], [3, 7]], "coal-1");
    p.dots([[6, 3], [9, 5], [4, 6]], "white");
  }),
  "fd-jade": art(12, 11, (p) => {
    p.part(p.ell(6, 5.6, 4.8, 4, 2.6, -12), "grove", { depth: 2 });
    p.dots([[4, 3], [5, 3], [3, 4]], "white");
    p.hline(5, 6, 3, "grass");
  }),
  "fd-urchin": art(13, 12, (p) => {
    p.dots([[6, 0], [2, 2], [10, 2], [0, 6], [12, 6], [2, 9], [10, 9]], "lilac-2");
    p.part(p.ell(6.5, 6.2, 4.8, 4.2), "lilac", { depth: 2 });
    p.dots([[6, 3], [6, 5], [6, 7], [4, 4], [8, 4], [3, 6], [9, 6]], "white");
  }),
  "fd-wax": art(13, 10, (p) => {
    p.part(p.rect(1, 2.4, 11, 6), "candy", { depth: 2 });
    p.patch(p.rect(3, 2.4, 6, 6), "teal");
    p.stamp(4, 4, ["..w.", ".w.w", "w..."], { w: "white" });
  }),
  "fd-seeds": art(14, 10, (p) => {
    ([[4, 6.4, -30], [10, 6.4, 30], [7, 3.6, 0]] as const).forEach(([x, y, a]) => {
      p.part(p.ell(x, y, 2, 2.9, 2, a), "horn", { shade: "horn-2" });
      p.dot(x, y - 1, "white");
    });
  }),
  "fd-token": art(12, 12, (p) => {
    p.part(p.ell(6, 6, 5, 5), "gold", { shade: "gold-2" });
    p.patch(p.minus(p.ell(6, 6, 4.2, 4.2), p.ell(6, 6, 3.4, 3.4)), "gold-2");
    p.stamp(3, 4, ["rrrrrr", "rwrrwr", "rrrrrr", ".k..k."], { r: "red", w: "white", k: "ink" });
  }),
};
