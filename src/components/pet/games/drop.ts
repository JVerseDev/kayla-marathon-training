import { fallX, fallY, type DropState } from "../../../lib/games/drop";
import { rolling } from "../../../lib/games/core";
import { drawPet, image, loop, meadow, oval, sparkle, tall, type Screen } from "./paint";

/** Height the pet's head reaches, whatever its age. */
const HEAD = 144;

export const dropScreen: Screen<DropState> = (cast) => {
  const [calm, run] = [cast.sheet("idle"), cast.sheet("run")];
  const feet = HEAD + tall(calm);
  const snacks = [cast.treat, cast.item("cupcake"), cast.item("apple"), cast.item("pancakes"), cast.item("smoothie")];
  const [gold, bubble] = [cast.item("glow"), cast.art("bubble")];
  return (v, s) => {
    meadow(v, feet - 3);
    s.things.forEach((o) => {
      if (o.done && o.kind === "soap") return;
      const [x, y] = [fallX(o, s.t), fallY(o, s.t)];
      if (o.done && y < feet - 10) return;
      if (y > feet + 6) return;
      if (o.kind === "gold") oval(v, x, y, 9, 9, "white");
      image(v, o.kind === "soap" ? bubble : o.kind === "gold" ? gold : snacks[Math.floor(o.at * 7) % snacks.length], x - (o.kind === "soap" ? 9 : 8), y - 8);
    });
    if (s.t < s.safeTill && !(Math.floor(s.t * 12) % 2)) return;
    const moving = s.dir !== 0;
    drawPet(v, moving ? run : calm, loop(moving ? run : calm, s.t), s.x, feet, s.dir < 0);
    if (rolling(s) && !v.still) sparkle(v, s.x, feet - 24, (s.t * 1.4) % 1, "yellow");
  };
};
