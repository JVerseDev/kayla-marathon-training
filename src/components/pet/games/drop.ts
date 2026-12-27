import { DROP, fallX, fallY, hidden, type DropState } from "../../../lib/games/drop";
import { rolling } from "../../../lib/games/core";
import { drawPet, golden, gusts, image, loop, meadow, night, sparkle, tall, type Screen } from "./paint";

/** Height the pet's head reaches, whatever its age. */
const HEAD = 144;

export const dropScreen: Screen<DropState> = (cast) => {
  const [calm, run] = [cast.sheet("idle"), cast.sheet("run")];
  const feet = HEAD + tall(calm);
  const snacks = [cast.treat, cast.item("cupcake"), cast.item("apple"), cast.item("pancakes"), cast.item("smoothie")];
  const [gold, bubble] = [cast.item("glow"), cast.art("bubble")];
  const bag = cast.art("bag");
  return (v, s) => {
    meadow(v, feet - 3);
    if (s.twist === "wind") gusts(v, s.t, 1), gusts(v, s.t + 0.7, -1);
    s.things.forEach((o) => {
      if (o.done && o.kind === "soap") return;
      const [x, y] = [fallX(o, s.t), fallY(o, s.t)];
      if (o.done && y < feet - 10) return;
      if (y > feet + 6) return;
      if (hidden(o, s.t)) return image(v, bag, x - 9, y - 10);
      if (o.bag && y < DROP.bag.open + 26) sparkle(v, x, y, (y - DROP.bag.open) / 40, "straw");
      if (o.kind === "gold") return golden(v, gold, x, y, s.t);
      image(v, o.kind === "soap" ? bubble : snacks[Math.floor(o.at * 7) % snacks.length], x - (o.kind === "soap" ? 9 : 8), y - 8);
    });
    const moving = s.dir !== 0;
    if (s.t >= s.safeTill || Math.floor(s.t * 12) % 2) drawPet(v, moving ? run : calm, loop(moving ? run : calm, s.t), s.x, feet, s.dir < 0);
    if (rolling(s) && !v.still) sparkle(v, s.x, feet - 24, (s.t * 1.4) % 1, "yellow");
    // Lanterns on the grass: what falls lights up on its way down.
    if (s.twist === "night") night(v, [{ x: 60, y: 176, rx: 60 + v.ox, ry: 84 }], 0.72);
  };
};
