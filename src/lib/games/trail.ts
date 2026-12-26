import { FIELD, STEP, base, cue, dice, pop, type Base, type Dice, type Game } from "./core";

/** Trail Map. One path over every paw print, on three maps. Every map starts from a finished path, so it can always be solved. */
export const TRAIL = {
  /** Paw prints a side, and rocks. */
  maps: [
    { n: 4, rocks: 2 },
    { n: 5, rocks: 4 },
    { n: 6, rocks: 7 },
  ],
  /** Treats for solving it, and the bonus for not stepping back. */
  prize: [4, 6, 8],
  bonus: [7, 10, 13],
  /** What each step back takes off the bonus. */
  back: 2,
  rest: 1.5,
};
/** Where the map is drawn. */
export const TRAIL_BOX = { x: 6, y: 62, size: 108 };

export interface TrailMap {
  n: number;
  rocks: number[];
  /** A way to do it, from the start. */
  answer: number[];
}
export interface TrailState extends Base {
  phase: "draw" | "solved";
  since: number;
  level: number;
  map: TrailMap;
  path: number[];
  /** Bonus treats still to win on this map. */
  bonus: number;
  /** The last move was a step back, so the next one is free. */
  backing: boolean;
  keyAt: number;
  dice: Dice;
}

const beside = (n: number, c: number) => [c % n ? c - 1 : -1, c % n < n - 1 ? c + 1 : -1, c - n, c + n].filter((v) => v >= 0 && v < n * n);
export const cellAt = (n: number, x: number, y: number) => {
  const size = TRAIL_BOX.size / n;
  const cx = Math.floor((x - TRAIL_BOX.x) / size);
  const cy = Math.floor((y - TRAIL_BOX.y) / size);
  return cx < 0 || cy < 0 || cx >= n || cy >= n ? -1 : cy * n + cx;
};
export const cellMid = (n: number, c: number) => {
  const size = TRAIL_BOX.size / n;
  return { x: TRAIL_BOX.x + ((c % n) + 0.5) * size, y: TRAIL_BOX.y + (Math.floor(c / n) + 0.5) * size };
};

/** A random path over the whole square: start with a snake, then keep re-tying one of its ends. */
function wander(n: number, d: Dice): number[] {
  let path = Array.from({ length: n * n }, (_, i) => (Math.floor(i / n) % 2 ? (Math.floor(i / n) + 1) * n - 1 - (i % n) : i));
  for (let k = 0; k < n * n * 6; k++) {
    if (d.roll() < 0.5) path.reverse();
    const near = beside(n, path[0]).filter((c) => c !== path[1]);
    const j = path.indexOf(d.pick(near));
    path = [...path.slice(0, j).reverse(), ...path.slice(j)];
  }
  return path;
}
/** How often someone just wandering about would solve it: lower is trickier. */
function luck({ n, rocks, answer }: TrailMap, d: Dice): number {
  let won = 0;
  for (let k = 0; k < 40; k++) {
    const been = new Set([...rocks, answer[0]]);
    let at = answer[0];
    for (;;) {
      const free = beside(n, at).filter((c) => !been.has(c));
      if (!free.length) break;
      at = d.pick(free);
      been.add(at);
    }
    if (been.size === n * n) won++;
  }
  return won;
}
/** The trickiest of a few tries. */
export function drawMap(level: number, d: Dice): TrailMap {
  const { n, rocks } = TRAIL.maps[level];
  let best: TrailMap | undefined;
  let least = Infinity;
  for (let k = 0; k < 4; k++) {
    const whole = wander(n, d);
    const head = Math.floor(d.roll() * (rocks + 1));
    const answer = whole.slice(head, n * n - (rocks - head));
    const map = { n, answer, rocks: whole.filter((c) => !answer.includes(c)) };
    const easy = luck(map, d);
    if (easy < least) (least = easy), (best = map);
  }
  return best!;
}

const open = (s: TrailState, level: number) => {
  s.level = level;
  s.map = drawMap(level, s.dice);
  s.path = [s.map.answer[0]];
  s.bonus = TRAIL.bonus[level];
  s.backing = false;
  s.phase = "draw";
  s.since = s.t;
  s.hint = `Map ${level + 1} of ${TRAIL.maps.length}`;
};
/** Steps onto a neighbor, or back to a spot already on the path. */
function visit(s: TrailState, c: number) {
  const { n, rocks } = s.map;
  const been = s.path.indexOf(c);
  if (been === s.path.length - 1) return false;
  if (been >= 0) {
    s.path = s.path.slice(0, been + 1);
    if (!s.backing) s.bonus = Math.max(0, s.bonus - TRAIL.back);
    s.backing = true;
    tread(s);
    return true;
  }
  if (rocks.includes(c) || !beside(n, s.path[s.path.length - 1]).includes(c)) return false;
  s.path.push(c);
  s.backing = false;
  tread(s);
  return true;
}
/** The fuller the map, the higher the note; a step back goes down again. Left foot, right foot. */
const tread = (s: TrailState) => cue(s, "step", Math.floor((s.path.length / s.map.answer.length) * 4) + (s.path.length % 2));

export const trail: Game<TrailState> = {
  start(seed) {
    const s = { ...base(""), hearts: 0, keyAt: 0, dice: dice("trail" + seed) } as unknown as TrailState;
    open(s, 0);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    if (s.phase === "solved") {
      if (s.t - s.since < TRAIL.rest) return;
      if (s.level + 1 >= TRAIL.maps.length) s.over = true;
      else open(s, s.level + 1);
      return;
    }
    const { n, rocks } = s.map;
    if ((i.ax || i.ay) && s.t >= s.keyAt) {
      const end = s.path[s.path.length - 1];
      const to = i.ax ? end + i.ax : end + i.ay * n;
      if (beside(n, end).includes(to)) visit(s, to);
      s.keyAt = s.t + 0.2;
    } else if (!i.ax && !i.ay) s.keyAt = 0;
    if (i.held && !i.key) {
      const c = cellAt(n, i.x, i.y);
      if (c >= 0) {
        // Back to a spot on the path only by touching it or by going back one step, so a wobble never undoes much.
        const been = s.path.indexOf(c);
        if (been >= 0 ? i.tap || been === s.path.length - 2 : true) {
          // A quick finger may have skipped a few squares: walk there, longer way first.
          for (let k = 0; k < n && s.path[s.path.length - 1] !== c; k++) {
            const end = s.path[s.path.length - 1];
            const dx = (c % n) - (end % n);
            const dy = Math.floor(c / n) - Math.floor(end / n);
            if (been >= 0) {
              visit(s, c);
              break;
            }
            if (Math.abs(dx) + Math.abs(dy) > 3) break;
            const ways = [dx ? end + Math.sign(dx) : -1, dy ? end + Math.sign(dy) * n : -1];
            if (Math.abs(dy) > Math.abs(dx)) ways.reverse();
            const way = ways.find((w) => w >= 0 && !s.path.includes(w) && !rocks.includes(w));
            if (way === undefined || !visit(s, way)) break;
          }
        }
      }
    }
    if (s.path.length + rocks.length < n * n) return;
    const got = TRAIL.prize[s.level] + s.bonus;
    s.treats += got;
    s.streak++;
    pop(s, FIELD.w / 2, TRAIL_BOX.y - 6, "+" + got);
    s.phase = "solved";
    s.since = s.t;
    s.hint = "You found the way!";
    cue(s, "solved");
  },
};
