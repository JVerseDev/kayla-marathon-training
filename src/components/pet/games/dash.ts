import { DASH_GROUND as G, DASH_X, dashDist, obstacleX, type DashState } from "../../../lib/games/dash";
import { rolling } from "../../../lib/games/core";
import { drawPet, image, loop, meadow, oval, rect, sparkle, type Screen } from "./paint";

const PET = DASH_X + 20;

export const dashScreen: Screen<DashState> = (cast) => {
  const run = cast.sheet("run");
  const jump = cast.sheet("jump");
  const [hurdle, tall, back, bough, ball, treat] = [cast.art("hurdle"), cast.art("tall"), cast.art("treeBack"), cast.art("bough"), cast.item("ball"), cast.treat];
  return (v, s) => {
    const dist = dashDist(s.p);
    meadow(v, G, dist);
    const seen = s.things.map((o) => ({ o, x: DASH_X + obstacleX(o, s.p) - dist })).filter(({ x }) => x < v.w && x > -v.ox - 80);
    seen.forEach(({ o, x }) => {
      if (o.kind === "branch") image(v, back, x - 24, G - 98);
      if (o.kind === "puddle") {
        oval(v, x + o.w / 2, G + 5, o.w / 2 + 3, 5, "blue");
        oval(v, x + o.w / 2, G + 4, o.w / 2, 3, "teal");
        rect(v, x + o.w * 0.3, G + 3, o.w * 0.25, 1, "white");
        rect(v, x + o.w * 0.6, G + 5, o.w * 0.15, 1, "white");
      }
    });
    s.snacks.forEach((o) => !o.got && image(v, treat, DASH_X + o.x - dist - 8, G - o.y - 8));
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
  };
};
