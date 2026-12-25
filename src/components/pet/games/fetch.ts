import { BALL_FROM, FETCH, FETCH_GROUND as G, airTime, goalX, pathAt, type FetchState } from "../../../lib/games/fetch";
import { drawPet, image, loop, meadow, once, oval, rect, sparkle, type Screen } from "./paint";

export const fetchScreen: Screen<FetchState> = (cast) => {
  const [calm, run, yay, hm] = [cast.sheet("idle"), cast.sheet("run"), cast.sheet("happy"), cast.sheet("look")];
  const [ball, sock, flag] = [cast.item("ball"), cast.art("sock"), cast.art("flag")];
  return (v, s) => {
    meadow(v, G - 4);
    // The target lies flat on the grass, seen from a little above.
    const x = goalX(s);
    const ring = (share: number, key: string) => oval(v, x, G + 5, s.goal.size * share, Math.max(1.5, 5 * share), key);
    ring(1.08, "ink");
    ring(1, "red");
    ring(FETCH.prize[1][0], "white");
    ring(FETCH.prize[0][0], "red-2");
    image(v, flag, x - 4, G - 15);
    // Wind: the sock's side and the number of streaks.
    image(v, sock, s.wind < 0 ? 42 : 58, 34, s.wind < 0);
    const strong = Math.ceil(Math.abs(s.wind) / 10);
    for (let i = 0; i < strong * 3; i++) {
      const k = v.still ? i * 0.3 : s.t * 0.5 + i * 0.29;
      const at = (k % 1) * 130;
      rect(v, s.wind > 0 ? at : 124 - at, 30 + ((i * 37) % 80), 9, 1, "white");
    }
    const running = s.phase === "fly" || (s.phase === "aim" && s.petX > 21);
    const sheet = s.phase === "land" ? (s.prize ? yay : hm) : running ? run : calm;
    const frame = s.phase === "land" && s.prize ? loop(sheet, s.t - s.since) : s.phase === "land" ? once(sheet, s.t - s.since) : loop(sheet, s.t);
    drawPet(v, sheet, frame, s.petX, G + 4, s.phase === "aim" && running);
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
    if (s.phase === "land") {
      if (s.prize) {
        image(v, ball, s.petX - 8, G - 58);
        sparkle(v, s.petX, G - 50, Math.min(1, s.t - s.since), "yellow");
      } else image(v, ball, s.landX - 8, G - 8);
    } else image(v, ball, s.ball.x - 8, s.ball.y - 8);
    if (s.phase === "aim" && s.t - s.since < 0.3 && s.n) sparkle(v, BALL_FROM.x, BALL_FROM.y, s.t - s.since);
    // Throws left.
    for (let i = 0; i < FETCH.throws; i++) {
      oval(v, 60 + (i - 2.5) * 9, G + 17, 3, 3, "ink");
      oval(v, 60 + (i - 2.5) * 9, G + 17, 2, 2, i < s.n || (i === s.n && s.phase !== "aim") ? "cream-2" : "green");
    }
  };
};
