import { TRAIL_BOX as B, cellMid, type TrailState } from "../../../lib/games/trail";
import { band, drawPet, image, loop, once, oval, rect, sparkle, type Screen } from "./paint";

export const trailScreen: Screen<TrailState> = (cast) => {
  const [calm, step, yay] = [cast.sheet("idle"), cast.sheet("walk"), cast.sheet("victory")];
  const [print, rock, flag] = [cast.art("print"), cast.art("rock"), cast.art("flag")];
  let long = 0;
  let grewAt = -9;
  return (v, s) => {
    if (s.path.length !== long) (long = s.path.length), (grewAt = s.t);
    band(v, -v.oy, v.h, "green");
    for (let i = 0; i < 26; i++) rect(v, ((i * 47) % (v.w + 10)) - v.ox, ((i * 83) % (v.h + 10)) - v.oy, 2, 3, "green-2");
    // The map: a sheet of paper on the grass.
    rect(v, B.x - 5, B.y - 5, B.size + 10, B.size + 10, "ink");
    rect(v, B.x - 4, B.y - 4, B.size + 8, B.size + 8, "cream");
    const { n, rocks } = s.map;
    const size = B.size / n;
    for (let c = 0; c < n * n; c++) {
      const { x, y } = cellMid(n, c);
      const [l, t] = [x - size / 2 + 1, y - size / 2 + 1];
      if (rocks.includes(c)) {
        image(v, rock, x - 9, y - 9);
        continue;
      }
      const been = s.path.includes(c);
      rect(v, l, t, size - 2, size - 2, been ? "yellow" : "white");
      if (!been) image(v, print, x - 6, y - 6);
    }
    s.path.forEach((c, i) => {
      const p = cellMid(n, c);
      const q = i ? cellMid(n, s.path[i - 1]) : p;
      rect(v, Math.min(p.x, q.x) - 2, Math.min(p.y, q.y) - 2, Math.abs(p.x - q.x) + 4, Math.abs(p.y - q.y) + 4, "orange");
    });
    const start = cellMid(n, s.path[0]);
    image(v, flag, start.x - 4, start.y - 17);
    const end = cellMid(n, s.path[s.path.length - 1]);
    oval(v, end.x, end.y, 6, 6, "ink");
    oval(v, end.x, end.y, 5, 5, "red");
    rect(v, end.x - 2, end.y - 3, 2, 2, "white");
    const done = s.phase === "solved";
    const sheet = done ? yay : s.t - grewAt < 0.6 ? step : calm;
    drawPet(v, sheet, done ? once(sheet, s.t - s.since) : loop(sheet, s.t), 60, B.y - 5);
    if (done) sparkle(v, 60, B.y - 30, Math.min(1, s.t - s.since), "yellow");
  };
};
