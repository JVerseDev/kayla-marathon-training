import type { GameArt } from "../../../design-system/pixel/gameArt";
import { FIELD } from "../../../lib/games/core";
import { BALL_FROM, FETCH, FETCH_GROUND as G, THROWS, airTime, goalX, isGolden, pathAt, windAt, type FetchState } from "../../../lib/games/fetch";
import { drawPet, image, loop, meadow, night, once, oval, rect, sparkle, type Screen } from "./paint";

export const fetchScreen: Screen<FetchState> = (cast) => {
  const [calm, run, yay, hm] = [cast.sheet("idle"), cast.sheet("run"), cast.sheet("happy"), cast.sheet("look")];
  const [ball, sock, flag] = [cast.item("ball"), cast.art("sock"), cast.art("flag")];
  return (v, s) => {
    meadow(v, G - 4);
    // Throwing back from the other side is the same picture the other way around.
    v.g.save();
    if (s.turned) v.g.translate(FIELD.w + v.ox * 2, 0), v.g.scale(-1, 1);
    const crossing = s.phase === "cross";
    // The target lies flat on the grass, seen from a little above.
    const x = goalX(s);
    if (!crossing) {
      const ring = (share: number, key: string) => oval(v, x, G + 5, s.goal.size * share, Math.max(1.5, 5 * share), key);
      ring(1.08, "ink");
      ring(1, "red");
      ring(FETCH.prize[1][0], "white");
      ring(FETCH.prize[0][0], "red-2");
      image(v, flag, x - 4, G - 15);
      if (s.tree) image(v, cast.art(`tree${s.tree.h}` as GameArt), s.tree.x - 9, G + 1 - s.tree.h);
      // Wind: the sock's side and the number of streaks.
      const wind = windAt(s);
      image(v, sock, wind < 0 ? 42 : 58, 34, wind < 0);
      const strong = Math.ceil(Math.abs(wind) / 10);
      for (let i = 0; i < strong * 3; i++) {
        const k = v.still ? i * 0.3 : s.t * 0.5 + i * 0.29;
        const at = (k % 1) * 130;
        rect(v, wind > 0 ? at : 124 - at, 30 + ((i * 37) % 80), 9, 1, "white");
      }
    }
    const running = s.phase === "fly" || crossing || (s.phase === "aim" && s.petX > 21);
    const sheet = s.phase === "land" ? (s.prize ? yay : hm) : running ? run : calm;
    const frame = s.phase === "land" && s.prize ? loop(sheet, s.t - s.since) : s.phase === "land" ? once(sheet, s.t - s.since) : loop(sheet, s.t);
    drawPet(v, sheet, frame, s.petX, G + 4, s.phase !== "fly" && running);
    if (s.phase === "aim" && (s.pull.x || s.pull.y)) {
      // The band you're pulling, and the first part of the way, without the wind: the rest is up to you.
      const strength = Math.hypot(s.pull.x, s.pull.y);
      for (let k = 0; k < 1; k += 0.03) rect(v, BALL_FROM.x - s.pull.x * k * 0.5 - 1, BALL_FROM.y + s.pull.y * k * 0.5 - 1, 2, 2, "ink");
      oval(v, BALL_FROM.x - s.pull.x * 0.5, BALL_FROM.y + s.pull.y * 0.5, 3, 3, "ink");
      const most = airTime(s.pull) * 0.5;
      let last = { x: BALL_FROM.x, y: BALL_FROM.y };
      for (let t = 0; t < most; t += 0.01) {
        const p = pathAt(s.pull, t);
        if (Math.hypot(p.x - last.x, p.y - last.y) < 9) continue;
        last = p;
        rect(v, p.x - 2, p.y - 2, 5, 5, "ink");
        rect(v, p.x - 1, p.y - 1, 3, 3, strength < FETCH.least ? "white-2" : "red");
      }
    }
    const shiny = isGolden(s) && !crossing;
    const throwBall = (bx: number, by: number) => {
      if (shiny) oval(v, bx, by, 10, 10, "yellow"), oval(v, bx, by, 8, 8, "white");
      image(v, ball, bx - 8, by - 8);
    };
    if (crossing) image(v, ball, s.petX - 18, G - 14);
    else if (s.phase === "land") {
      if (s.prize) {
        throwBall(s.petX, G - 50);
        sparkle(v, s.petX, G - 50, Math.min(1, s.t - s.since), "yellow");
      } else throwBall(s.landX, G);
    } else throwBall(s.ball.x, s.ball.y);
    if (s.phase === "aim" && s.t - s.since < 0.3 && s.n) sparkle(v, BALL_FROM.x, BALL_FROM.y, s.t - s.since);
    if (s.twist === "night" && !crossing) night(v, [{ x, y: G - 2, rx: s.goal.size + 5, ry: 18 }, { x: s.ball.x, y: s.ball.y, rx: 12 }, { x: s.petX, y: G - 16, rx: 20, ry: 24 }], 0.76);
    v.g.restore();
    // Throws left, there and back.
    for (let i = 0; i < THROWS; i++) {
      const at = 60 + (i - (THROWS - 1) / 2) * 9 + (i < FETCH.throws[0] ? -4 : 4);
      oval(v, at, G + 17, 3, 3, "ink");
      oval(v, at, G + 17, 2, 2, i < s.n || (i === s.n && s.phase !== "aim" && !crossing) ? "cream-2" : s.twist === "gold" && FETCH.golden.includes(i) ? "yellow" : "green");
    }
  };
};
