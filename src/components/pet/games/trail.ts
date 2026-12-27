import type { GameArt } from "../../../design-system/pixel/gameArt";
import { TRAIL_BOX as B, cellMid, type TrailState } from "../../../lib/games/trail";
import { band, drawPet, golden, image, loop, night, once, oval, rect, sparkle, type Screen } from "./paint";

/** Each path has its own colors: what's behind it, the line, and its end. */
const INK = [["yellow", "orange", "red"], ["sky", "teal", "blue-2"]];

export const trailScreen: Screen<TrailState> = (cast) => {
  const [calm, step, yay] = [cast.sheet("idle"), cast.sheet("walk"), cast.sheet("victory")];
  const [stands, walks, cheers] = [cast.friend("stand"), cast.friend("walk"), cast.friend("wave")];
  const [print, faint, shiny, rock, flag] = [cast.art("print"), cast.art("printFaint"), cast.item("glow"), cast.art("rock"), cast.art("flag")];
  let long = 0;
  let grewAt = -9;
  return (v, s) => {
    const now = s.paths.reduce((n, p) => n + p.length, 0);
    if (now !== long) (long = now), (grewAt = s.t);
    band(v, -v.oy, v.h, "green");
    for (let i = 0; i < 26; i++) rect(v, ((i * 47) % (v.w + 10)) - v.ox, ((i * 83) % (v.h + 10)) - v.oy, 2, 3, "green-2");
    // The map: a sheet of paper on the grass.
    rect(v, B.x - 5, B.y - 5, B.size + 10, B.size + 10, "ink");
    rect(v, B.x - 4, B.y - 4, B.size + 8, B.size + 8, "cream");
    const { n, rocks, arrows } = s.map;
    const size = B.size / n;
    for (let c = 0; c < n * n; c++) {
      const { x, y } = cellMid(n, c);
      const [l, t] = [x - size / 2 + 1, y - size / 2 + 1];
      if (rocks.includes(c)) {
        image(v, rock, x - 9, y - 9);
        continue;
      }
      const whose = s.paths.findIndex((p) => p.includes(c));
      rect(v, l, t, size - 2, size - 2, whose >= 0 ? INK[whose][0] : s.map.faint.includes(c) ? "cream" : "white");
      const to = arrows[c];
      if (c === s.map.gold && whose < 0) golden(v, shiny, x, y, s.t);
      else if (to !== undefined) image(v, cast.art(`way${to === c + 1 ? 0 : to === c + n ? 1 : to === c - 1 ? 2 : 3}` as GameArt), x - 6, y - 6);
      else if (whose < 0) image(v, s.map.faint.includes(c) ? faint : print, x - 6, y - 6);
    }
    s.paths.forEach((path, k) => {
      const thin = s.paths.length > 1 && k !== s.who ? 1 : 2;
      path.forEach((c, i) => {
        const p = cellMid(n, c);
        const q = i ? cellMid(n, path[i - 1]) : p;
        rect(v, Math.min(p.x, q.x) - thin, Math.min(p.y, q.y) - thin, Math.abs(p.x - q.x) + thin * 2, Math.abs(p.y - q.y) + thin * 2, INK[k][1]);
      });
      const start = cellMid(n, path[0]);
      image(v, flag, start.x - 4, start.y - 17);
      const end = cellMid(n, path[path.length - 1]);
      oval(v, end.x, end.y, 6, 6, "ink");
      oval(v, end.x, end.y, 5, 5, INK[k][2]);
      rect(v, end.x - 2, end.y - 3, 2, 2, "white");
    });
    const done = s.phase === "solved";
    const moving = s.t - grewAt < 0.6;
    const two = s.paths.length > 1;
    const sheet = done ? yay : moving && !s.who ? step : calm;
    drawPet(v, sheet, done ? once(sheet, s.t - s.since) : loop(sheet, s.t), two ? 40 : 60, B.y - 5);
    if (two) {
      const other = done ? cheers : moving && s.who ? walks : stands;
      drawPet(v, other, loop(other, s.t), 82, B.y - 5, true);
      // Whose path you're drawing.
      const x = s.who ? 82 : 40;
      rect(v, x - 8, B.y - 7, 16, 2, INK[s.who][1]);
    }
    if (done) sparkle(v, 60, B.y - 30, Math.min(1, s.t - s.since), "yellow");
    // The lantern goes along with your finger. Lift it and you see the whole map again.
    if (s.twist === "night" && !s.resting && !done) {
      const end = cellMid(n, s.paths[s.who][s.paths[s.who].length - 1]);
      night(v, [{ x: end.x, y: end.y, rx: 30 }, { x: 60, y: B.y - 28, rx: 56, ry: 30 }], 0.88);
    }
  };
};
