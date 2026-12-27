import { PLATE, STACK, THICK, climbed, lean, type StackState } from "../../../lib/games/stack";
import { band, clouds, drawPet, gusts, night, once, oval, rect, sparkle, tall, type Screen, type View } from "./paint";

/** One pancake with its middle at `x` and its top at `y`. */
const cake = (v: View, x: number, y: number, w: number, butter = false, gold = false) => {
  const l = x - w / 2;
  rect(v, l + 1, y, w - 2, THICK, "ink");
  rect(v, l, y + 1, w, THICK - 1, "ink");
  rect(v, l + 1, y + 1, w - 2, THICK - 1, gold ? "yellow" : "gold");
  rect(v, l + 2, y + 1, w - 4, 1, gold ? "white" : "gold-1");
  rect(v, l + 1, y + 4, w - 2, 1, gold ? "orange" : "gold-2");
  if (butter && w > 10) rect(v, x - 3, y + 1, 6, 2, gold ? "red" : "yellow");
};

export const stackScreen: Screen<StackState> = (cast) => {
  const calm = cast.sheet("idle");
  const [yay, hm] = [cast.sheet("victory"), cast.sheet("look")];
  // Little pets stand on higher ground, so the plate is always at the same height.
  const feet = PLATE + 2 + tall(calm);
  let view = 0;
  let endAt = 0;
  return (v, s) => {
    if (s.t < 0.1) (view = 0), (endAt = 0);
    if (s.over && !endAt) endAt = s.t;
    // Follows the stack up, then comes back down to the pet at the end.
    const goal = s.over ? 0 : climbed(s.cakes.length);
    view += (goal - view) * (v.still ? 1 : 0.09);
    const up = Math.round(view);
    band(v, -v.oy, v.h, "sky");
    clouds(v, v.still ? 0 : s.t * 2, 26 + up * 0.4);
    clouds(v, 90, -60 + up * 0.4);
    band(v, feet + up - 1, 80, "green");
    band(v, feet + up - 1, 2, "green-2");
    if (s.twist === "wind") gusts(v, s.t, 1);
    // Where the plate is now: late in a round it moves, and the pet with it.
    const base = 60 + (s.over ? 0 : lean(s, 0));
    // A picnic cloth.
    for (let i = 0; i < 12; i++) rect(v, i * 10, feet + up + 3, 10, 5, i % 2 ? "white" : "red");
    const sheet = s.over ? (s.treats >= 15 ? yay : hm) : calm;
    drawPet(v, sheet, s.over ? once(sheet, s.t - endAt) : 0, base, feet + up);
    oval(v, base, PLATE + 2 + up, 34, 3, "ink");
    oval(v, base, PLATE + 1 + up, 33, 2.5, "white");
    s.cakes.forEach((c, i) => {
      const y = PLATE - (i + 1) * THICK + up;
      if (y < -v.oy - 8 || y > 200) return;
      const at = s.over ? 0 : lean(s, i);
      if (c.small) cake(v, c.small.x + at, y, c.small.w, true);
      else cake(v, c.x + at, y, c.w, c.perfect, c.gold);
    });
    s.crumbs.forEach((c) => {
      const t = s.t - c.at;
      cake(v, c.x + (s.over ? 0 : lean(s, c.row)) + c.side * t * 26, PLATE - (c.row + 1) * THICK + up + t * t * 260 - t * 20, c.w);
    });
    if (s.over) return;
    const { now } = s;
    const rest = PLATE - (s.cakes.length + 1) * THICK + up;
    const drop = now.falling > 0 ? 1 - now.falling / STACK.fall : 0;
    if (s.t >= now.since || v.still) cake(v, now.x, rest - 14 * (1 - drop * drop), now.w, now.kind === "small", now.kind === "gold");
    if (now.kind === "gold" && !v.still) sparkle(v, now.x, rest - 11, (s.t * 1.2) % 1, "white");
    const last = s.pops[s.pops.length - 1];
    if (last?.good && s.streak && s.t - last.at < 0.5) sparkle(v, s.cakes[s.cakes.length - 1].x + lean(s, s.cakes.length - 1), rest + THICK + 2, s.t - last.at, "white");
    // One lamp over the plate: the pancake comes in from the dark.
    if (s.twist === "night") night(v, [{ x: base, y: rest + 10, rx: 38, ry: 30 }]);
  };
};
