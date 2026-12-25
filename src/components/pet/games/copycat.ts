import type { AnimId } from "../../../design-system/pixel/motion";
import { beatOf, type CopycatState } from "../../../lib/games/copycat";
import { band, drawPet, image, loop, once, oval, rect, sparkle, type Screen } from "./paint";

/** What each move looks like: its button art, the word on it, and the pet's own movement. */
export const DANCES: Array<{ icon: string; label: string; anim: AnimId }> = [
  { icon: "hop", label: "Hop", anim: "happy" },
  { icon: "spin", label: "Spin", anim: "spin" },
  { icon: "bow", label: "Bow", anim: "stretch" },
  { icon: "shake", label: "Shake", anim: "shake" },
];
const STAGE = 158;
const LIGHTS = ["yellow", "teal", "pink", "lilac"];

export const copycatScreen: Screen<CopycatState> = (cast) => {
  const calm = cast.sheet("idle");
  const moves = DANCES.map((d) => ({ sheet: cast.sheet(d.anim), icon: cast.item(d.icon) }));
  const [yay, oops] = [cast.sheet("victory"), cast.sheet("sad")];
  return (v, s) => {
    // A little stage with curtains and spotlights.
    band(v, -v.oy, v.h, "wall-n");
    for (let x = -v.ox - 4; x < v.w; x += 12) rect(v, x, -v.oy, 6, STAGE + v.oy, "wall-2-n");
    const lit = s.move !== undefined ? LIGHTS[s.move] : s.phase === "right" ? "green" : "white";
    for (let y = -v.oy; y < STAGE; y++) {
      const k = (y + v.oy) / (STAGE + v.oy);
      if (y % 2) rect(v, 60 - 8 - k * 26, y, 16 + k * 52, 1, "floor-n");
    }
    oval(v, 60, STAGE + 2, 38, 7, lit);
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
    if (s.phase === "right" || s.phase === "wrong") {
      const sheet = s.phase === "right" ? yay : oops;
      drawPet(v, sheet, once(sheet, s.t - s.since), 60, STAGE + 4);
      if (s.phase === "right") sparkle(v, 60, STAGE - 24, Math.min(1, s.t - s.since), "yellow");
    } else if (s.move !== undefined) {
      // The whole move always fits, however fast the dance gets.
      const { sheet, icon } = moves[s.move];
      const span = s.phase === "show" ? beatOf(s.n) * 0.82 : 0.45;
      drawPet(v, sheet, Math.min(sheet.n - 1, Math.floor((since / span) * sheet.n)), 60, STAGE + 4);
      if (s.phase === "show") {
        oval(v, 60, 76, 15, 13, "ink");
        oval(v, 60, 76, 14, 12, "white");
        oval(v, 60, 92, 3, 3, "ink");
        oval(v, 60, 92, 2, 2, "white");
        image(v, icon, 52, 68);
      }
    } else drawPet(v, calm, loop(calm, s.t), 60, STAGE + 4);
    // How far along the dance is.
    const w = Math.min(9, 100 / s.n);
    for (let i = 0; i < s.n; i++) {
      const on = s.phase === "echo" || s.phase === "right" ? i < s.done : false;
      rect(v, 60 - (s.n * w) / 2 + i * w, STAGE + 19, w - 2, 5, "ink");
      rect(v, 60 - (s.n * w) / 2 + i * w + 1, STAGE + 20, w - 4, 3, on ? "yellow" : "white-2");
    }
  };
};
