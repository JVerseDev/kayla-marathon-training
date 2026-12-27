import { DASH_GROUND as G, DASH_X, dashDist, obstacleX, type DashState } from "../../../lib/games/dash";
import { rolling } from "../../../lib/games/core";
import { drawPet, golden, gusts, image, loop, meadow, night, oval, rect, sparkle, type Screen } from "./paint";

const PET = DASH_X + 20;

export const dashScreen: Screen<DashState> = (cast) => {
  const run = cast.sheet("run");
  const jump = cast.sheet("jump");
  const [hurdle, tall, back, bough, ball, treat] = [cast.art("hurdle"), cast.art("tall"), cast.art("treeBack"), cast.art("bough"), cast.item("ball"), cast.treat];
  const gold = cast.item("glow");
  return (v, s) => {
    const { pace } = s;
    const dist = dashDist(pace, s.p);
    meadow(v, G, dist);
    if (s.twist === "wind") gusts(v, s.t, -1);
    const seen = s.things.map((o) => ({ o, x: DASH_X + obstacleX(pace, o, s.p) - dist })).filter(({ x }) => x < v.w && x > -v.ox - 80);
    // A stream runs right across the path, with a flat stone in the middle.
    seen.forEach(({ o, x }) => {
      if (o.kind !== "stream" || !o.stone) return;
      const next = s.things[s.things.indexOf(o) + 1];
      const [from, to] = [DASH_X + obstacleX(pace, next, s.p) - dist, x + o.w];
      const end = from + next.w;
      rect(v, x - 3, G + 1, end - x + 6, 60, "blue");
      rect(v, x - 1, G + 2, end - x + 2, 60, "teal");
      for (let i = 0; i < 9; i++) rect(v, x + ((i * 37 + (v.still ? 0 : s.t * 14)) % (end - x - 6)), G + 6 + ((i * 5) % 28), 5, 1, "white");
      const mid = (from + to) / 2;
      const half = (from - to) / 2;
      oval(v, mid, G + 7, half, 7, "ink");
      oval(v, mid, G + 6, half - 1, 6, "stone-2");
      oval(v, mid, G + 4, half - 2, 4, "stone");
      rect(v, mid - half * 0.5, G + 2, half * 0.5, 1, "white");
    });
    seen.forEach(({ o, x }) => {
      if (o.kind === "branch") image(v, back, x - 24, G - 98);
      if (o.kind === "puddle") {
        oval(v, x + o.w / 2, G + 5, o.w / 2 + 3, 5, "blue");
        oval(v, x + o.w / 2, G + 4, o.w / 2, 3, "teal");
        rect(v, x + o.w * 0.3, G + 3, o.w * 0.25, 1, "white");
        rect(v, x + o.w * 0.6, G + 5, o.w * 0.15, 1, "white");
      }
    });
    s.snacks.forEach((o) => {
      if (o.got) return;
      const x = DASH_X + o.x - dist;
      if (o.gold) golden(v, gold, x, G - o.y, s.t);
      else image(v, treat, x - 8, G - o.y - 8);
    });
    const air = s.y > 0;
    // Blinks while it can't be hurt again.
    if (s.t >= s.safeTill || Math.floor(s.t * 12) % 2) drawPet(v, air ? jump : run, air ? (s.vy > 0 ? 0 : 1) : loop(run, s.t), PET, G - s.y);
    if (rolling(s) && !v.still) sparkle(v, PET, G - s.y - 24, (s.t * 1.4) % 1, "yellow");
    seen.forEach(({ o, x }) => {
      if (o.kind === "hurdle") image(v, hurdle, x - 3, G - 14);
      if (o.kind === "tall") image(v, tall, x - 3, G - 32);
      if (o.kind === "ball") image(v, ball, x - 3, G - 13 - (v.still ? 0 : Math.abs(Math.sin(s.t * 9)) * 3));
      if (o.kind === "branch") image(v, bough, x - 16, G - 90);
    });
    if (s.twist === "night") {
      // The pet's lantern, and a light on whatever comes next.
      const next = seen.find(({ o }) => !o.done);
      night(v, [{ x: PET + 4, y: G - 20 - s.y, rx: 26 }, ...(next ? [{ x: next.x + next.o.w / 2, y: G - 22, rx: Math.max(22, next.o.w / 2 + 8), ry: 32 }] : [])]);
    }
  };
};
