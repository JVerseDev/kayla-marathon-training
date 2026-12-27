import { FIELD, PLAIN, STEP, base, cue, dice, pop, type Base, type Dice, type Game } from "./core";

/** Trail Map. Paths over every paw print, on four maps; the last one has two. Every map starts from a finished path, so it can always be solved. */
export const TRAIL = {
  /** Paw prints a side, and rocks, with this many lights. The last map is for two. */
  maps: [
    [{ n: 4, rocks: 2 }, { n: 5, rocks: 4 }, { n: 6, rocks: 7 }, { n: 5, rocks: 3 }],
    [{ n: 5, rocks: 3 }, { n: 5, rocks: 4 }, { n: 6, rocks: 7 }, { n: 6, rocks: 6 }],
    [{ n: 5, rocks: 4 }, { n: 6, rocks: 6 }, { n: 6, rocks: 8 }, { n: 6, rocks: 7 }],
    [{ n: 5, rocks: 4 }, { n: 6, rocks: 7 }, { n: 7, rocks: 10 }, { n: 6, rocks: 8 }],
    [{ n: 6, rocks: 7 }, { n: 6, rocks: 8 }, { n: 7, rocks: 11 }, { n: 7, rocks: 11 }],
  ],
  /** One-way prints, by lights. */
  arrows: [0, 0, 2, 3, 4],
  /** How many maps to draw before keeping the trickiest. */
  tries: 4,
  /** Treats for solving it, and the bonus for not stepping back. */
  prize: [3, 3, 4, 5],
  bonus: [6, 8, 10, 10],
  /** What each step back takes off the bonus. */
  back: 2,
  rest: 1.5,
  /** A windy week blows some prints faint: step on them or don't. */
  faint: [1, 1, 2, 2],
  /** A golden week: treats for ending on the golden print, from the third map on. */
  gold: 2,
  goldFrom: 2,
  /** Maps without a step back for the star. */
  feat: 2,
};
/** Where the map is drawn. */
export const TRAIL_BOX = { x: 6, y: 62, size: 108 };

export interface TrailMap {
  n: number;
  rocks: number[];
  /** Prints nobody has to step on. */
  faint: number[];
  /** One-way prints: from this one you can only go to that one. */
  arrows: Record<number, number>;
  /** A way to do it: one path, or two. */
  answers: number[][];
  /** Where the golden print is, if there is one. */
  gold?: number;
}
export interface TrailState extends Base {
  phase: "draw" | "solved";
  since: number;
  level: number;
  map: TrailMap;
  /** One path for the pet, and on the last map one for its friend. */
  paths: number[][];
  /** Whose path is being drawn. */
  who: number;
  /** Bonus treats still to win on this map. */
  bonus: number;
  /** Maps solved without stepping back. */
  spotless: number;
  /** The last move was a step back, so the next one is free. */
  backing: boolean;
  /** The finger is up: at night the lantern shows everything. */
  resting: boolean;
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
function luck({ n, rocks, answers, arrows, faint }: TrailMap, d: Dice): number {
  let won = 0;
  for (let k = 0; k < 40; k++) {
    const been = new Set([...rocks, ...answers.map((a) => a[0])]);
    for (const a of answers) {
      let at = a[0];
      for (;;) {
        const free = beside(n, at).filter((c) => !been.has(c) && (arrows[at] === undefined || arrows[at] === c));
        if (!free.length) break;
        at = d.pick(free);
        been.add(at);
      }
    }
    if (Array.from({ length: n * n }, (_, c) => c).every((c) => been.has(c) || faint.includes(c))) won++;
  }
  return won;
}
/** The trickiest of a few tries. */
export function drawMap(level: number, d: Dice, light = 1, twist: TrailState["twist"] = "plain"): TrailMap {
  const { n, rocks } = TRAIL.maps[light - 1][level];
  let best: TrailMap | undefined;
  let least = Infinity;
  for (let k = 0; k < TRAIL.tries; k++) {
    const whole = wander(n, d);
    const head = Math.floor(d.roll() * (rocks + 1));
    const way = whole.slice(head, n * n - (rocks - head));
    // Two paths: one way cut in the middle. Both start at an outer end and meet somewhere inside.
    const cut = level === TRAIL.maps[0].length - 1 ? Math.round(way.length * d.between(0.38, 0.62)) : 0;
    const answers = cut ? [way.slice(0, cut), way.slice(cut).reverse()] : [way];
    const spare = whole.filter((c) => !way.includes(c));
    // Faint prints lie where rocks would be, so nobody needs them, but it isn't plain to see.
    const faint = twist === "wind" ? spare.splice(0, TRAIL.faint[level]) : [];
    const arrows: Record<number, number> = {};
    for (let a = 0; a < TRAIL.arrows[light - 1]; a++) {
      const path = d.pick(answers);
      const at = 2 + Math.floor(d.roll() * (path.length - 4));
      if (path[at + 1] !== undefined) arrows[path[at]] = path[at + 1];
    }
    const map: TrailMap = { n, answers, rocks: spare, faint, arrows, gold: twist === "gold" && level >= TRAIL.goldFrom ? answers[0][answers[0].length - 1] : undefined };
    const easy = luck(map, d);
    if (easy < least) (least = easy), (best = map);
  }
  return best!;
}

const open = (s: TrailState, level: number) => {
  s.level = level;
  s.map = drawMap(level, s.dice, s.light, s.twist);
  s.paths = s.map.answers.map((a) => [a[0]]);
  s.who = 0;
  s.bonus = TRAIL.bonus[level];
  s.backing = false;
  s.phase = "draw";
  s.since = s.t;
  const { gold, faint, arrows } = s.map;
  s.hint =
    s.paths.length > 1 ? "Two paths: one each. Together, every print"
    : faint.length ? `Map ${level + 1}: skip the faint prints if you like`
    : gold !== undefined ? `Map ${level + 1}: end on gold for ${TRAIL.gold} more`
    : Object.keys(arrows).length ? `Map ${level + 1}: arrows only go one way`
    : `Map ${level + 1} of ${TRAIL.maps[0].length}`;
};
/** Steps onto a neighbor, or back to a spot already on the path. */
function visit(s: TrailState, c: number) {
  const { n, rocks, arrows } = s.map;
  const path = s.paths[s.who];
  const been = path.indexOf(c);
  if (been === path.length - 1) return false;
  if (been >= 0) {
    s.paths[s.who] = path.slice(0, been + 1);
    if (!s.backing) s.bonus = Math.max(0, s.bonus - TRAIL.back);
    s.backing = true;
    tread(s);
    return true;
  }
  const end = path[path.length - 1];
  if (rocks.includes(c) || !beside(n, end).includes(c) || s.paths.some((p) => p.includes(c)) || (arrows[end] !== undefined && arrows[end] !== c)) return false;
  path.push(c);
  s.backing = false;
  tread(s);
  return true;
}
const covered = (s: TrailState) => s.paths.reduce((n, p) => n + p.length, 0);
/** The fuller the map, the higher the note; a step back goes down again. Left foot, right foot. */
const tread = (s: TrailState) => cue(s, "step", Math.floor((covered(s) / (s.map.n ** 2 - s.map.rocks.length)) * 4) + (covered(s) % 2));

export const trail: Game<TrailState> = {
  start(seed, setup = PLAIN) {
    const s = { ...base("", setup), hearts: 0, keyAt: 0, spotless: 0, resting: true, dice: dice("trail" + seed) } as unknown as TrailState;
    open(s, 0);
    return s;
  },
  step(s, i) {
    s.t += STEP;
    s.resting = !i.held;
    if (s.phase === "solved") {
      if (s.t - s.since < TRAIL.rest) return;
      if (s.level + 1 >= TRAIL.maps[0].length) s.over = true;
      else open(s, s.level + 1);
      return;
    }
    const { n, rocks, faint } = s.map;
    // Space changes whose path the arrow keys draw.
    if (i.tap && i.key && s.paths.length > 1) (s.who = 1 - s.who), (s.backing = false);
    if ((i.ax || i.ay) && s.t >= s.keyAt) {
      const path = s.paths[s.who];
      const end = path[path.length - 1];
      const to = i.ax ? end + i.ax : end + i.ay * n;
      if (beside(n, end).includes(to)) visit(s, to);
      s.keyAt = s.t + 0.2;
    } else if (!i.ax && !i.ay) s.keyAt = 0;
    if (i.held && !i.key) {
      const c = cellAt(n, i.x, i.y);
      if (c >= 0) {
        // Touching the other path picks it up; so does touching a print right beside its end when this one can't get there.
        if (i.tap && s.paths.length > 1) {
          const other = 1 - s.who;
          const [mine, its] = [s.paths[s.who], s.paths[other]];
          const near = (p: number[]) => beside(n, p[p.length - 1]).includes(c);
          if (its.includes(c) || (!mine.includes(c) && !near(mine) && near(its))) (s.who = other), (s.backing = false);
        }
        const path = () => s.paths[s.who];
        // Back to a spot on the path only by touching it or by going back one step, so a wobble never undoes much.
        const been = path().indexOf(c);
        if (been >= 0 ? i.tap || been === path().length - 2 : true) {
          // A quick finger may have skipped a few squares: walk there, longer way first.
          for (let k = 0; k < n && path()[path().length - 1] !== c; k++) {
            const end = path()[path().length - 1];
            const dx = (c % n) - (end % n);
            const dy = Math.floor(c / n) - Math.floor(end / n);
            if (been >= 0) {
              visit(s, c);
              break;
            }
            if (Math.abs(dx) + Math.abs(dy) > 3) break;
            const ways = [dx ? end + Math.sign(dx) : -1, dy ? end + Math.sign(dy) * n : -1];
            if (Math.abs(dy) > Math.abs(dx)) ways.reverse();
            const way = ways.find((w) => w >= 0 && !s.paths.some((p) => p.includes(w)) && !rocks.includes(w));
            if (way === undefined || !visit(s, way)) break;
          }
        }
      }
    }
    const been = new Set(s.paths.flat());
    if (Array.from({ length: n * n }, (_, c) => c).some((c) => !been.has(c) && !rocks.includes(c) && !faint.includes(c))) return;
    const clean = s.bonus === TRAIL.bonus[s.level];
    if (clean && ++s.spotless >= TRAIL.feat) s.feat = true;
    const shiny = s.map.gold !== undefined && s.paths.some((p) => p[p.length - 1] === s.map.gold);
    const got = TRAIL.prize[s.level] + s.bonus + (shiny ? TRAIL.gold : 0);
    s.treats += got;
    s.streak++;
    pop(s, FIELD.w / 2, TRAIL_BOX.y - 6, "+" + got);
    s.phase = "solved";
    s.since = s.t;
    s.hint = shiny ? "Right onto the gold!" : "You found the way!";
    cue(s, "solved");
  },
};
