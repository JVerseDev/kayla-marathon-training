import { useEffect, useRef } from "react";
import type { PetLook } from "../../../design-system";
import type { GameId } from "../../../data/petGames";
import { RULES, layoutOf } from "../../../lib/games";
import { FIELD, STEP, clamp, type Base, type Game, type Setup } from "../../../lib/games/core";
import { handOf } from "../../../lib/games/demo";
import { castOf, type Painting } from "./paint";
import { screenOf } from "./screens";

/** The part of the field worth seeing on a wide, low screen: where its middle is, in field pixels. The balloon goes everywhere, so the view follows it. */
const MIDDLE: Record<GameId, number | ((s: Base) => number)> = {
  dash: 148,
  stack: 118,
  balloon: (s) => (s as unknown as { y: number }).y - 12,
  copycat: 128,
  fetch: 148,
  drop: 148,
  trail: 92,
};
/** Seconds before it starts over. */
const LAP = 14;

export interface AttractProps {
  game: GameId;
  day: string;
  setup: Setup;
  look: PetLook;
  friend: string;
  paused?: boolean;
}
/** What runs on a machine's screen while nobody plays: your own pet, in this week's twist. Slow enough for a phone's battery, and one still picture with reduced motion. */
export function Attract({ game, day, setup, look, friend, paused }: AttractProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef(paused);
  stop.current = paused;
  const { light, twist } = setup;
  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const rules = RULES[game] as unknown as Game<Base>;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let paint: Painting<Base>;
    let s: Base;
    let hand: ReturnType<typeof handOf>;
    let mid = 0;
    const again = () => {
      paint = screenOf(game)(castOf(look, friend));
      s = rules.start(layoutOf(game, day, 0), { light, twist });
      hand = handOf(game);
      mid = 0;
    };
    const step = (secs: number) => {
      for (let left = secs; left >= STEP && !s.over; left -= STEP) rules.step(s, hand(s));
      s.cues.length = 0;
    };
    const draw = () => {
      const m = MIDDLE[game];
      const to = typeof m === "number" ? m : m(s);
      mid = mid ? mid + (to - mid) * 0.12 : to;
      g.imageSmoothingEnabled = false;
      paint({ g, w: c.width, h: c.height, ox: Math.floor((c.width - FIELD.w) / 2), oy: Math.round(clamp(c.height / 2 - mid, c.height - FIELD.h, 0)), still }, s);
    };
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = box.current!;
      if (!w || !h) return;
      // At least the whole width of the field, tall enough to see what's going on, and sharp on every screen.
      const dots = window.devicePixelRatio || 1;
      const scale = Math.max(1, Math.floor(Math.min(w / FIELD.w, h / 78) * dots) / dots);
      c.width = Math.ceil(w / scale);
      c.height = Math.min(FIELD.h, Math.ceil(h / scale));
      c.style.width = `${c.width * scale}px`;
      c.style.height = `${c.height * scale}px`;
      draw();
    };
    again();
    if (still) step(3);
    const watch = new ResizeObserver(fit);
    watch.observe(box.current!);
    fit();
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // Thirty pictures a second are plenty for a show.
      if (now - last < 30) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      if (stop.current) return;
      if (s.over || s.t > LAP) again();
      step(dt + STEP / 2);
      draw();
    };
    if (!still) raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  }, [game, day, light, twist, look, friend]);
  return (
    <div ref={box} className="arcade__show" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
