import { BALLOON_X, GATE_W, GULL_SPEED, ahead, balloonDist, gateMid, snackY, type BalloonState } from "../../../lib/games/balloon";
import { rolling } from "../../../lib/games/core";
import { band, clouds, drawPet, golden, image, loop, night, oval, rect, sparkle, tall, type Screen, type View } from "./paint";

const SEA = 186;

/** One tower of the bridge, from `y` down to the water. */
const tower = (v: View, x: number, y: number) => {
  const l = x - GATE_W / 2;
  const h = SEA + 6 - y;
  rect(v, l - 1, y - 1, GATE_W + 2, h, "ink");
  rect(v, l, y, GATE_W, h, "sky");
  rect(v, l, y, 6, h, "red");
  rect(v, l + GATE_W - 6, y, 6, h, "red");
  rect(v, l + 4, y, 2, h, "red-2");
  rect(v, l + GATE_W - 2, y, 2, h, "red-2");
  for (let b = y; b < SEA; b += 22) {
    rect(v, l, b, GATE_W, 5, "red");
    rect(v, l, b + 5, GATE_W, 1, "red-2");
    rect(v, l + 6, b + 6, GATE_W - 12, 1, "ink");
  }
};
/** Rain clouds piled up to the top of the screen, the lowest one reaching down to `y`. */
const storm = (v: View, x: number, y: number) => {
  const puffs: Array<[number, number, number, number]> = [];
  for (let b = y - 7, i = 0; b > -v.oy - 12; b -= 13, i++) {
    const side = i % 2 ? 1 : -1;
    puffs.push([x - side * 5, b, 11, 7], [x + side * 7, b - 4, 9, 6]);
  }
  puffs.forEach(([a, b, rx, ry]) => oval(v, a, b, rx + 1, ry + 1, "ink"));
  puffs.forEach(([a, b, rx, ry]) => oval(v, a, b, rx, ry, "sky-g"));
  // Light from above on every puff.
  puffs.forEach(([a, b, rx], i) => i % 2 === 0 && oval(v, a - 1, b - 3, rx * 0.55, 2, "white"));
};

export const balloonScreen: Screen<BalloonState> = (cast) => {
  const calm = cast.sheet("idle");
  const wow = cast.sheet("jump");
  const [envelope, basket, gull, gull2, treat] = [cast.art("envelope"), cast.art("basket"), cast.art("gull"), cast.art("gull2"), cast.treat];
  const gold = cast.item("glow");
  const head = tall(calm);
  return (v, s) => {
    const { drift } = s;
    const far = balloonDist(drift, s.t);
    const at = (when: number, extra = 0) => BALLOON_X + ahead(drift, when, s.t, extra);
    band(v, -v.oy, SEA + v.oy, "sky");
    clouds(v, v.still ? 0 : far * 0.12, 40);
    // Hills across the bay.
    for (let i = 0; i < 9; i++) oval(v, ((((i * 40 - (v.still ? 0 : far * 0.2)) % 360) + 360) % 360) - 60 - v.ox, SEA + 2, 30, 14 + (i % 3) * 5, "hill");
    band(v, SEA, 60, "teal");
    for (let i = 0; i < 14; i++) rect(v, ((((i * 23 - far * 0.8) % 322) + 322) % 322) - 60 - v.ox, SEA + 3 + (i % 3) * 5, 7, 1, "white");
    // The bridge's cable swings from tower to tower.
    s.gates.forEach((g, i) => {
      const n = s.gates[i + 1];
      if (!n) return;
      const [x0, x1, y0, y1] = [at(g.at), at(n.at), gateMid(g, s.t) + g.gap / 2 + 2, gateMid(n, s.t) + n.gap / 2 + 2];
      for (let x = Math.max(x0, -v.ox); x < Math.min(x1, v.w); x += 1) {
        const k = (x - x0) / (x1 - x0);
        const y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 26;
        if (y > SEA - 6) continue;
        rect(v, x, y, 1, 2, "red-2");
        if (Math.round(x + far) % 9 === 0) rect(v, x, y, 1, SEA - 6 - y, "red-2");
      }
      rect(v, x0, SEA - 6, x1 - x0, 3, "red");
    });
    s.gates.forEach((g) => {
      const x = at(g.at);
      if (x > v.w || x < -v.ox - 30) return;
      const mid = gateMid(g, s.t);
      tower(v, x, mid + g.gap / 2);
      storm(v, x, mid - g.gap / 2);
    });
    s.snacks.forEach((n) => {
      if (n.got) return;
      const y = snackY(n, s.t);
      if (n.gold) golden(v, gold, at(n.at), y, s.t);
      else image(v, treat, at(n.at) - 8, y - 8);
    });
    s.gulls.forEach((g) => image(v, Math.floor(s.t * 6) % 2 ? gull : gull2, at(g.at, GULL_SPEED) - 9, g.y - 6));
    const gust = s.gusts.find((g) => s.t >= g.at && s.t < g.till);
    if (gust)
      for (let i = 0; i < 9; i++) {
        const k = ((s.t * 1.6 + i * 0.37) % 1) * 200;
        rect(v, (i * 29) % 124, gust.dir > 0 ? k : 200 - k, 1, 10, "white");
      }
    const y = Math.round(s.y);
    const dark = () => {
      if (s.twist !== "night") return;
      night(v, [{ x: BALLOON_X, y: y - 24, rx: 30, ry: 44 }]);
      // Stars at the edges of every gap: the way through.
      s.gates.forEach((g) => {
        const x = at(g.at);
        if (x > v.w || x < -v.ox - 30) return;
        [-1, 1].forEach((side) => {
          const edge = gateMid(g, s.t) + (side * g.gap) / 2;
          for (let i = -1; i <= 1; i++) rect(v, x + i * 8 - 1, edge - 1, i ? 2 : 3, i ? 2 : 3, "yellow");
        });
      });
      s.gulls.forEach((g) => rect(v, at(g.at, GULL_SPEED) - 5, g.y - 1, 2, 2, "white"));
    };
    if (s.t < s.safeTill && !(Math.floor(s.t * 12) % 2)) return dark();
    // Balloon, ropes, pet, basket. Only the pet's top shows over the rim.
    image(v, envelope, BALLOON_X - 22, y - 70);
    [-8, 8].forEach((x) => rect(v, BALLOON_X + x, y - 29, 1, 34, "ink"));
    v.g.save();
    v.g.beginPath();
    v.g.rect(0, 0, v.w, y + 6 + v.oy);
    v.g.clip();
    const up = s.vy < -20;
    drawPet(v, up ? wow : calm, up ? 0 : loop(calm, s.t), BALLOON_X, y - 23 + Math.min(head, 46));
    v.g.restore();
    image(v, basket, BALLOON_X - 17, y + 3);
    if (rolling(s) && !v.still) sparkle(v, BALLOON_X, y - 10, (s.t * 1.4) % 1, "yellow");
    dark();
  };
};
