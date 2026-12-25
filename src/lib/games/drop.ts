import { STEP, base, clamp, clean, dice, ouch, ramp, win, type Base, type Dice, type Game } from "./core";

/** Snack Drop. Slide the pet under the snacks and away from the soap bubbles. */
export const DROP = {
  /** Fall speed, at the start and from `full` seconds on. */
  fall: [84, 175],
  full: 45,
  /** Seconds between things. */
  every: [0.8, 0.38],
  /** How many of them are soap. */
  soap: [0.42, 0.55],
  /** How fast the pet can go. */
  dash: 250,
  safe: 1.2,
};
export const DROP_GROUND = 182;
/** Things are caught between these heights. */
const MOUTH = [144, 172];
const REACH = { snack: 14, gold: 14, soap: 14 };
const EDGE = [16, 104];

export interface Falling {
  kind: "snack" | "gold" | "soap";
  /** Second it gets to the pet's mouth. */
  at: number;
  x: number;
  speed: number;
  /** Sways this far each side. */
  sway: number;
  done?: boolean;
}
export interface DropState extends Base {
  x: number;
  /** Where the pet wants to be. */
  to: number;
  /** Which way it's going, for the drawing. */
  dir: number;
  things: Falling[];
  next: number;
  /** Where the last snack lands, and when. */
  last: { at: number; x: number };
  wait: Falling[];
  dice: Dice;
}

export const fallY = (o: Falling, t: number) => MOUTH[0] - (o.at - t) * o.speed;
export const fallX = (o: Falling, t: number) => o.x + o.sway * Math.sin((t - o.at) * 2.6);

function lay(s: DropState) {
  const { dice: d } = s;
  const at = s.next;
  const hard = at / DROP.full;
  const every = ramp(DROP.every[0], DROP.every[1], hard) * d.between(0.85, 1.15);
  const speed = ramp(DROP.fall[0], DROP.fall[1], hard);
  const soap = at > 4 && d.roll() < ramp(DROP.soap[0], DROP.soap[1], hard);
  if (soap) s.wait.push({ kind: "soap", at, x: 0, speed: speed * 0.85, sway: 0 });
  else {
    // Close enough to the last snack to be reachable.
    const far = Math.min(88, (at - s.last.at) * 120);
    const x = clamp(d.between(s.last.x - far, s.last.x + far), EDGE[0] + 2, EDGE[1] - 2);
    // Soap comes down right beside the way between two snacks, or on it: wait for it to pass, or hurry by.
    s.wait.forEach((b) => {
      const way = s.last.x + ((x - s.last.x) * (b.at - s.last.at)) / (at - s.last.at);
      const beside = way + (d.roll() < 0.5 ? -1 : 1) * d.between(22, 40);
      s.things.push({ ...b, x: d.roll() < 0.55 ? way : beside < 8 || beside > 112 ? 2 * way - beside : beside });
    });
    s.wait = [];
    s.things.push({ kind: at > 12 && d.roll() < 0.09 ? "gold" : "snack", at, x, speed, sway: hard > 0.25 && d.roll() < 0.5 ? d.between(4, 10) : 0 });
    s.last = { at, x };
  }
  s.next = at + every;
}

export const drop: Game<DropState> = {
  start(seed) {
    const s: DropState = { ...base("Slide to catch the snacks!"), x: 60, to: 60, dir: 0, things: [], next: 2.4, last: { at: 0.8, x: 60 }, wait: [], dice: dice("drop" + seed) };
    while (s.next < 10) lay(s);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    if (i.ax) s.to = clamp(s.x + i.ax * 20, EDGE[0], EDGE[1]);
    else if (i.held) s.to = clamp(i.x, EDGE[0], EDGE[1]);
    const move = clamp(s.to - s.x, -DROP.dash * STEP, DROP.dash * STEP);
    s.x += move;
    s.dir = Math.abs(move) > 0.2 ? Math.sign(move) : 0;
    while (s.next < s.t + 6) lay(s);
    for (const o of s.things) {
      if (o.done) continue;
      const y = fallY(o, s.t);
      if (y < MOUTH[0]) continue;
      const near = Math.abs(fallX(o, s.t) - s.x) < REACH[o.kind];
      if (near && o.kind === "soap") {
        o.done = true;
        if (s.t >= s.safeTill && ouch(s, s.x, MOUTH[0] - 8, DROP.safe)) return;
      } else if (near) {
        o.done = true;
        clean(s, s.x, MOUTH[0] - 20);
        win(s, o.kind === "gold" ? 2 : 1, s.x, MOUTH[0] - 6);
      } else if (y > MOUTH[1]) {
        o.done = true;
        if (o.kind !== "soap") s.streak = 0;
      }
    }
    s.things = s.things.filter((o) => fallY(o, s.t) < 230 && !(o.done && fallY(o, s.t) < MOUTH[1]));
  },
};
