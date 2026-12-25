import { useEffect, useRef, useState } from "react";
import { lengthOf, petStrip, type AnimId, type PetLook } from "../../design-system";
import { PACE, ZOOM_PACE, gapMs, nextMoment, type Life, type MomentId } from "../../lib/petLife";

export interface Act {
  /** What to play instead of resting. */
  anim?: AnimId;
  /** Changes for every new performance, so it starts from the first frame. */
  take: number;
  /** Where the pet stands: art pixels from the middle, and how long it takes to get there. */
  x: number;
  ms: number;
  /** Pixels to cover: it moves one whole pixel at a time. */
  dist: number;
  left: boolean;
  dream: boolean;
}
interface Step {
  anim?: AnimId;
  ms: number;
  to?: number;
  dream?: boolean;
}

/**
 * Plays the pet's own little moments, one after another, while `on`. Stops where it stands when something else happens.
 * `range`: how far it may wander, in art pixels from the middle.
 */
export function usePetLife(on: boolean, life: Life, look: PetLook, range: [left: number, right: number]): Act {
  const [act, setAct] = useState<Act>({ take: 0, x: 0, ms: 0, dist: 0, left: false, dream: false });
  const last = useRef<MomentId | undefined>(undefined);
  const x = useRef(0);
  const now = useRef({ life, look, range });
  now.current = { life, look, range };
  // Only these change what it might do; the rest is read when the next moment is picked.
  const key = `${life.stage} ${life.mood} ${life.ready}`;

  useEffect(() => {
    if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let trip: { from: number; to: number; start: number; ms: number } | null = null;

    const walk = (to: number, anim: AnimId, pace: number): Step => ({ anim, to, ms: Math.round((Math.abs(to - x.current) / pace) * 1000) });
    const play = (steps: Step[]) => {
      const [s, ...rest] = steps;
      if (!s) {
        trip = null;
        setAct((a) => ({ ...a, anim: undefined, dream: false, ms: 0 }));
        return plan();
      }
      const from = x.current;
      const to = s.to ?? from;
      x.current = to;
      trip = to === from ? null : { from, to, start: performance.now(), ms: s.ms };
      setAct((a) => ({ anim: s.anim, take: a.take + 1, x: to, ms: s.ms, dist: Math.abs(to - from), left: to < from, dream: !!s.dream }));
      timer = window.setTimeout(() => play(rest), s.ms);
    };
    const stepsFor = (m: MomentId): Step[] => {
      const { look, life, range: [lo, hi] } = now.current;
      const right = x.current > (lo + hi) / 2;
      if (m === "dream") return [{ ms: 4500, dream: true }];
      if (m === "go") {
        // Somewhere clearly else.
        let to = Math.round(lo + Math.random() * (hi - lo));
        if (Math.abs(to - x.current) < 8) to = right ? Math.max(lo, x.current - 12) : Math.min(hi, x.current + 12);
        return [walk(to, "walk", PACE[life.stage])];
      }
      if (m === "zoom") {
        const [a, b] = right ? [lo, hi] : [hi, lo];
        const back = Math.round((lo + hi) / 2);
        const ms = (a: number, b: number) => Math.round((Math.abs(a - b) / ZOOM_PACE) * 1000);
        return [walk(a, "run", ZOOM_PACE), { anim: "run", to: b, ms: ms(a, b) }, { anim: "run", to: a, ms: ms(b, a) }, { anim: "run", to: back, ms: ms(a, back) }, { anim: "happy", ms: lengthOf(look, "happy") }];
      }
      return [{ anim: m, ms: lengthOf(look, m) }];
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
        if (m !== "dream") petStrip(look, m === "go" ? "walk" : m === "zoom" ? "run" : m);
        timer = window.setTimeout(() => {
          last.current = m;
          play(stepsFor(m));
        }, wait * 0.6);
      }, wait * 0.4);
    };
    plan();
    return () => {
      window.clearTimeout(timer);
      if (trip) {
        const t = Math.min(1, (performance.now() - trip.start) / Math.max(1, trip.ms));
        x.current = Math.round(trip.from + (trip.to - trip.from) * t);
      }
      setAct((a) => ({ ...a, anim: undefined, dream: false, x: x.current, ms: 0 }));
    };
  }, [on, key]);
  return act;
}
