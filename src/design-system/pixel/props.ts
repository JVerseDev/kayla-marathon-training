import type { PropId } from "./species";

/** Small things that show up while a pet moves: a ball, a bird, a drop of water. Letters map to palette keys. */
export const PROPS: Record<PropId, { rows: string[]; map: Record<string, string> }> = {
  ball: { rows: ["..kkk..", ".kttwk.", "kttwwtk", "ktwwttk", "kwwttsk", ".kttsk.", "..kkk.."], map: { k: "ink", t: "teal", s: "teal-2", w: "white" } },
  // The two toys that move while the pet plays: the same pictures as in the room (decor.ts).
  toyball: { rows: ["..kkkkk..", ".kyyyrrk.", "kywyyrrrk", "kyyyyrrrk", "kyyyywbbk", "krrrwwbbk", "krrrrbbdk", ".krrrbdk.", "..kkkkk.."], map: { k: "ink", y: "yellow", r: "red", b: "blue", d: "blue-2", w: "white" } },
  toyball2: { rows: ["..kkkkk..", ".krrrbbk.", "krwrrbbbk", "krrrrbbdk", "krrrwwyyk", "kbbbwyyyk", "kbbbbyyyk", ".kbbbyyk.", "..kkkkk.."], map: { k: "ink", y: "yellow", r: "red", b: "blue", d: "blue-2", w: "white" } },
  yarn: { rows: ["..kkkkk..", ".kpppdpk.", "kpwpdppdk", "kppdppdpk", "kpdppdppk", "kdppdpppk", "kppdppdpk", ".kdppdpk.", "..kkkkk.."], map: { k: "ink", p: "pink", d: "pink-2", w: "white" } },
  yarn2: { rows: ["..kkkkk..", ".kpdpppk.", "kpwpdppdk", "kdpppdppk", "kpdpppdpk", "kppdpppdk", "kdppdpppk", ".kpppdpk.", "..kkkkk.."], map: { k: "ink", p: "pink", d: "pink-2", w: "white" } },
  // Balls that fly up out of the ball pit.
  pit: { rows: [".rr...", ".rr.tt", "yy..tt", "yy...."], map: { r: "red", t: "teal", y: "yellow" } },
  pit2: { rows: ["..pp..", "gg..yy", "gg..yy"], map: { p: "pink", g: "green", y: "yellow" } },
  bamboo: { rows: ["......kk...", "kkkkkkggk..", "gggkgggkgkk", "sssksssksgk", "kkkkkkkkkk."], map: { k: "ink", g: "green", s: "green-2" } },
  bamboo2: { rows: [".....kk...", "kkkkkggk..", "gkgggkgkk.", "skssskssgk", "kkkkkkkkk."].map((r) => r.slice(0, 10)), map: { k: "ink", g: "green", s: "green-2" } },
  bamboo3: { rows: ["..kk...", "kkkggk.", "ggkgkk.", "sskssgk", "kkkkkk."], map: { k: "ink", g: "green", s: "green-2" } },
  bird: { rows: ["..kkkk..", ".kbbbbk.", "okbkbbk.", ".kbbbbkk", ".kwwbbbk", "..kwwbk.", "...kkk.."], map: { k: "ink", b: "blue", w: "white", o: "orange" } },
  bird2: { rows: ["..kkkkk.", ".kbbbsk.", "okbkbssk", ".kbbbssk", ".kwwbbk.", "..kkkk.."], map: { k: "ink", b: "blue", s: "blue-2", w: "white", o: "orange" } },
  puff: { rows: [".ww...", "wwwww.", ".wwwww", "...ww."], map: { w: "white" } },
  puff2: { rows: ["w..w.", "..w.w", ".w..."], map: { w: "white" } },
  drops: { rows: [".b.", "bbw", "bbb", ".b."], map: { b: "blue", w: "white" } },
  drops2: { rows: ["b.", "bb"], map: { b: "blue" } },
  glint: { rows: [".w.", "www", ".w."], map: { w: "white" } },
  glint2: { rows: ["..w..", "..w..", "wwwww", "..w..", "..w.."], map: { w: "white" } },
  hic: { rows: ["k...k...k", ".k..k..k."], map: { k: "ink" } },
  rumble: { rows: [".kk..kk.", "k..kk..k"], map: { k: "ink" } },
  fly: { rows: ["pp.pp", "pypyp", ".pkp.", ".pkp."], map: { p: "lilac", y: "yellow", k: "ink" } },
  fly2: { rows: [".p.p.", ".pkp.", ".pkp.", "..k.."], map: { p: "lilac", k: "ink" } },
  tap: { rows: ["k..", ".k.", "...", "kk."], map: { k: "ink" } },
};
