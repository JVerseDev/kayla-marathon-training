import type { AnimId } from "../../../design-system/pixel/motion";
import { beatOf, type CopycatState } from "../../../lib/games/copycat";
import { band, drawPet, image, loop, night, once, oval, rect, sparkle, tall, type Screen } from "./paint";

/** What each move looks like: its button art, the word on it, and the pet's own movement. */
export const DANCES: Array<{ icon: string; label: string; anim: AnimId }> = [
  { icon: "hop", label: "Hop", anim: "happy" },
  { icon: "spin", label: "Spin", anim: "spin" },
  { icon: "bow", label: "Bow", anim: "stretch" },
  { icon: "shake", label: "Shake", anim: "shake" },
];
const STAGE = 158;
const LIGHTS = ["yellow", "teal", "pink", "lilac"];
/** Where they stand when a friend joins in. */
const TWO = [38, 88];

export const copycatScreen: Screen<CopycatState> = (cast) => {
  const calm = cast.sheet("idle");
  const moves = DANCES.map((d) => ({ sheet: cast.sheet(d.anim), icon: cast.item(d.icon), friend: cast.friend("play", d.anim) }));
  const waits = cast.friend("stand");
  const [yay, oops] = [cast.sheet("victory"), cast.sheet("sad")];
  const top = STAGE - Math.max(46, tall(calm));
  return (v, s) => {
    const pair = s.show.some((x) => x.friend) && (s.phase === "ready" || s.phase === "show");
    const [me, other] = pair ? TWO : [60, 0];
    const spot = s.friend ? other : me;
    // A little stage with curtains and spotlights.
    band(v, -v.oy, v.h, "wall-n");
    for (let x = -v.ox - 4; x < v.w; x += 12) rect(v, x, -v.oy, 6, STAGE + v.oy, "wall-2-n");
    const lit = s.move !== undefined ? LIGHTS[s.move] : s.phase === "right" ? "green" : "white";
    for (let y = -v.oy; y < STAGE; y++) {
      const k = (y + v.oy) / (STAGE + v.oy);
      if (y % 2) rect(v, spot - 8 - k * (pair ? 16 : 26), y, 16 + k * (pair ? 32 : 52), 1, "floor-n");
    }
    oval(v, spot, STAGE + 2, pair ? 26 : 38, 7, lit);
    [-1, 1].forEach((side) => {
      const x = side < 0 ? -v.ox : 120 + v.ox - 13;
      rect(v, x, -v.oy, 14, STAGE + v.oy, "red");
      for (let i = 2; i < 14; i += 4) rect(v, x + i, -v.oy, 1, STAGE + v.oy, "red-2");
    });
    for (let x = -v.ox; x < v.w; x += 16) oval(v, x + 8, -v.oy, 9, 9, "red");
    band(v, STAGE + 10, 60, "floor");
    for (let x = -v.ox; x < v.w; x += 14) rect(v, x, STAGE + 10, 1, 60, "floor-2");
    band(v, STAGE + 10, 2, "trim");
    const since = s.t - s.moveAt;
    /** The whole move always fits, however fast the dance gets. */
    const at = (n: number) => Math.min(n - 1, Math.floor((since / (s.phase === "show" ? beatOf(s, s.n) * 0.82 : 0.45)) * n));
    const gold = s.phase === "show" && s.move !== undefined && !s.friend && s.show[s.at]?.k === s.golden;
    if (pair) drawPet(v, s.friend ? moves[s.move!].friend : waits, s.friend ? at(moves[s.move!].friend.n) : loop(waits, s.t), other, STAGE + 4, true);
    if (s.phase === "right" || s.phase === "wrong") {
      const sheet = s.phase === "right" ? yay : oops;
      drawPet(v, sheet, once(sheet, s.t - s.since), 60, STAGE + 4);
      if (s.phase === "right") sparkle(v, 60, STAGE - 24, Math.min(1, s.t - s.since), "yellow");
    } else if (s.move !== undefined && !s.friend) {
      const { sheet } = moves[s.move];
      drawPet(v, sheet, at(sheet.n), me, STAGE + 4);
    } else drawPet(v, calm, loop(calm, s.t), me, STAGE + 4);
    // At night there's one spotlight, on whoever is dancing.
    if (s.twist === "night") night(v, [{ x: spot, y: STAGE - 18, rx: pair ? 24 : 32, ry: 34 }], 0.86);
    if (s.phase === "show" && s.move !== undefined) {
      // The pet thinks of its move. The friend's is in a box, crossed out: not for you.
      const y = top - 36;
      if (s.friend) {
        rect(v, spot - 14, y - 12, 28, 24, "ink");
        rect(v, spot - 13, y - 11, 26, 22, "white-2");
        image(v, moves[s.move].icon, spot - 8, y - 8);
        for (let i = -9; i <= 9; i++) rect(v, spot + i, y + i, 2, 2, "red");
      } else {
        oval(v, spot, y, 15, 13, "ink");
        oval(v, spot, y, 14, 12, gold ? "yellow" : "white");
        oval(v, spot, y + 16, 3, 3, "ink");
        oval(v, spot, y + 16, 2, 2, gold ? "yellow" : "white");
        image(v, moves[s.move].icon, spot - 8, y - 8);
        if (gold) sparkle(v, spot, y, Math.min(1, since * 1.6), "yellow");
      }
    }
    // How far along the dance is. Only the pet's own moves count.
    const w = Math.min(9, 100 / s.n);
    for (let i = 0; i < s.n; i++) {
      const on = s.phase === "echo" || s.phase === "right" ? i < s.done : false;
      rect(v, 60 - (s.n * w) / 2 + i * w, STAGE + 19, w - 2, 5, "ink");
      rect(v, 60 - (s.n * w) / 2 + i * w + 1, STAGE + 20, w - 4, 3, on ? "yellow" : "white-2");
    }
  };
};
