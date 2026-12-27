import { useEffect, useRef, useState } from "react";
import { lengthOf, petStrip, type AnimId, type PetLook } from "../../design-system";
import { PACE, SLIDE_PACE, ZOOM_PACE, gapMs, guestOf, nextMoment, spotFor, toyOf, toySteps, trickOf, trickSteps, type Life, type MomentId, type ToySpot } from "../../lib/petLife";

export interface Act {
  /** What to play instead of resting. */
  anim?: AnimId;
  /** Changes for every new performance, so it starts from the first frame. */
  take: number;
  /** Where the pet stands: art pixels to the right of the middle and in front of its own line, and how long it takes to get there. */
  x: number;
  y: number;
  ms: number;
  /** Pixels to cover: it moves one whole pixel at a time. */
  dist: number;
  left: boolean;
  dream: boolean;
  /** The toy it's sitting in, and the one it's playing with (which is in its picture, not in the room). */
  inside?: string;
  holding?: string;
}
interface Spot {
  x: number;
  y: number;
}
interface Step {
  anim?: AnimId;
  ms: number;
  to?: Spot;
  left?: boolean;
  dream?: boolean;
  inside?: string;
  holding?: string;
  /** Inside a toy: where to jump out to. */
  door?: Spot;
}
const far = (a: Spot, b: Spot) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/**
 * Plays the pet's own little moments, one after another, while `on`. Stops where it stands when something else happens.
 * `range`: how far it may wander, in art pixels from the middle. `put`: something else walked it somewhere while this was
 * off (to its bowl, say); it carries on from there. `spotOf`: where a toy of `life.toys` stands. `ask`: do this next: a
 * trick, or a toy to play with (a new `n` asks again).
 */
export function usePetLife(on: boolean, life: Life, look: PetLook, range: [left: number, right: number], put?: { current: number | null }, spotOf?: (toy: string) => ToySpot | undefined, ask?: { moment: MomentId; n: number }): Act {
  const [act, setAct] = useState<Act>({ take: 0, x: 0, y: 0, ms: 0, dist: 0, left: false, dream: false });
  const last = useRef<MomentId | undefined>(undefined);
  const at = useRef<Spot>({ x: 0, y: 0 });
  /** In a toy: the way out. */
  const door = useRef<Spot | null>(null);
  const now = useRef({ life, look, range, spotOf });
  now.current = { life, look, range, spotOf };
  // Only these change what it might do; the rest is read when the next moment is picked.
  const key = `${life.stage} ${life.mood} ${life.ready}`;
  const asked = useRef(0);

  useEffect(() => {
    if (!on) return;
    if (put && put.current !== null) {
      at.current = { x: put.current, y: 0 };
      door.current = null;
      put.current = null;
      setAct((a) => ({ ...a, ...at.current, ms: 0, dist: 0, inside: undefined }));
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let trip: { from: Spot; to: Spot; start: number; ms: number } | null = null;

    const walk = (to: Spot, anim: AnimId, pace: number, from = at.current): Step => ({ anim, to, ms: Math.round((far(from, to) / pace) * 1000) });
    const play = (steps: Step[], then: () => void = plan) => {
      const [s, ...rest] = steps;
      if (!s) {
        trip = null;
        setAct((a) => ({ ...a, anim: undefined, dream: false, ms: 0, inside: undefined, holding: undefined, left: false }));
        return then();
      }
      const from = at.current;
      const to = s.to ?? from;
      at.current = to;
      door.current = s.door ?? null;
      const dist = far(from, to);
      trip = dist ? { from, to, start: performance.now(), ms: s.ms } : null;
      setAct((a) => ({ anim: s.anim, take: a.take + 1, ...to, ms: s.ms, dist, left: s.left ?? to.x < from.x, dream: !!s.dream, inside: s.inside, holding: s.holding }));
      timer = window.setTimeout(() => play(rest, then), s.ms);
    };
    /** Out of the toy it's in, and back to its own line. */
    const wayBack = (): Step[] => {
      const { look, life, range: [lo, hi] } = now.current;
      const out = door.current;
      const from = out ?? at.current;
      if (!out && !from.y) return [];
      return [...(out ? [{ anim: "leap" as const, to: out, ms: lengthOf(look, "leap") }] : []), walk({ x: Math.max(lo, Math.min(hi, from.x)), y: 0 }, "walk", PACE[life.stage], from)];
    };
    const visit = (toy: string): Step[] => {
      const { look, life, range: [lo, hi], spotOf } = now.current;
      const spot = spotOf?.(toy);
      if (!spot) return [];
      let here = at.current;
      let door = here;
      const steps = toySteps(toy, spot, here).map((s): Step => {
        const from = here;
        here = s.to ?? here;
        if (s.move === "walk") door = here;
        const more = { door: s.inside ? door : undefined, left: s.left, inside: s.inside ? toy : undefined, holding: s.hidden ? toy : undefined };
        return s.move === "walk" ? { ...walk(here, "walk", PACE[life.stage], from), ...more } : { anim: s.move, to: s.to, ms: lengthOf(look, s.move), ...more };
      });
      return [...steps, walk({ x: Math.max(lo, Math.min(hi, here.x)), y: 0 }, "walk", PACE[life.stage], here)];
    };
    const stepsFor = (m: MomentId): Step[] => {
      const { look, life, range: [lo, hi] } = now.current;
      const { x } = at.current;
      const right = x > (lo + hi) / 2;
      const line = (x: number): Spot => ({ x, y: 0 });
      const toy = toyOf(m);
      if (toy) return visit(toy);
      const guest = guestOf(m);
      if (guest) {
        const to = spotFor(guest.how as "greet" | "watch", guest.x, x, [lo, hi]);
        const left = guest.x < to;
        const moves: AnimId[] = guest.how === "greet" ? ["happy", "tailwag"] : ["curious", "look"];
        return [...(to === x ? [] : [walk(line(to), "walk", PACE[life.stage])]), ...moves.map((anim): Step => ({ anim, ms: lengthOf(look, anim), left }))];
      }
      const trick = trickOf(m);
      if (trick) {
        let here = x;
        return trickSteps(trick.id, x, [lo, hi]).map(({ move, to }): Step => {
          const from = line(here);
          here = to ?? here;
          if (to === undefined) return { anim: move, ms: lengthOf(look, move) };
          return move === "walk" ? walk(line(to), "walk", PACE[life.stage], from) : { ...walk(line(to), move, SLIDE_PACE, from), left: false };
        });
      }
      if (m === "dream") return [{ ms: 4500, dream: true }];
      if (m === "go") {
        // Somewhere clearly else.
        let to = Math.round(lo + Math.random() * (hi - lo));
        if (Math.abs(to - x) < 8) to = right ? Math.max(lo, x - 12) : Math.min(hi, x + 12);
        return [walk(line(to), "walk", PACE[life.stage])];
      }
      if (m === "zoom") {
        const [a, b] = right ? [lo, hi] : [hi, lo];
        const back = Math.round((lo + hi) / 2);
        return [walk(line(a), "run", ZOOM_PACE), walk(line(b), "run", ZOOM_PACE, line(a)), walk(line(a), "run", ZOOM_PACE, line(b)), walk(line(back), "run", ZOOM_PACE, line(a)), { anim: "happy", ms: lengthOf(look, "happy") }];
      }
      const anim = m as AnimId;
      return [{ anim, ms: lengthOf(look, anim) }];
    };
    const plan = () => {
      const { life, look } = now.current;
      const m = nextMoment(life, last.current);
      if (!m) {
        timer = window.setTimeout(plan, 20000);
        return;
      }
      const wait = gapMs(life);
      // Draw it while nothing is happening, so it starts without a hitch.
      timer = window.setTimeout(() => {
        if (m !== "dream" && !toyOf(m) && !guestOf(m)) petStrip(look, trickOf(m)?.anim ?? (m === "go" ? "walk" : m === "zoom" ? "run" : (m as AnimId)));
        timer = window.setTimeout(() => {
          last.current = m;
          play(stepsFor(m));
        }, wait * 0.6);
      }, wait * 0.4);
    };
    const wish = ask && ask.n !== asked.current ? ask : undefined;
    if (wish) asked.current = wish.n;
    const next = () => (wish ? play(stepsFor(wish.moment)) : plan());
    const back = wayBack();
    if (back.length) play(back, next);
    else next();
    return () => {
      window.clearTimeout(timer);
      if (trip) {
        const t = Math.min(1, (performance.now() - trip.start) / Math.max(1, trip.ms));
        const { from, to } = trip;
        at.current = { x: Math.round(from.x + (to.x - from.x) * t), y: Math.round(from.y + (to.y - from.y) * t) };
      }
      // It stays in the toy it's in; the next thing it does by itself starts with getting out.
      setAct((a) => ({ ...a, ...at.current, anim: undefined, dream: false, ms: 0, dist: 0, left: false, holding: undefined, inside: door.current ? a.inside : undefined }));
    };
  }, [on, key, ask?.n]);
  return act;
}
