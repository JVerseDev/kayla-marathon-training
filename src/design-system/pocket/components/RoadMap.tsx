import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "../../cx";
import { PixelStrip } from "../../pixel/PixelSprite";
import { customStrip } from "../../pixel/render";
import { ROAD_H, ROAD_STOPS, ROAD_W, TRAIL, drawRoadMap } from "../../pixel/road";

export interface RoadMapStop {
  /** One of the stops drawn on the map (`ROAD_STOPS`). */
  id: string;
  name: string;
  miles: number;
  reached: boolean;
  /** A postcard that wasn't read yet. */
  isNew?: boolean;
  /** What you brought home from there. */
  art?: ReactNode;
}
/** Stretches of road done, and how far along the next one (0 to 1). */
export interface RoadPlace {
  leg: number;
  part: number;
}
export interface RoadMapProps {
  stops: RoadMapStop[];
  at: RoadPlace;
  /** Where it was when you last looked: it walks from there. Leave out to stand still. */
  from?: RoadPlace;
  /** Whoever is on the road. `left`: it's heading that way. */
  children: (walking: boolean, left: boolean) => ReactNode;
  onOpen: (id: string) => void;
  onArrived?: () => void;
}

const STEPS = TRAIL.flat();
const stepAt = ({ leg, part }: RoadPlace) => {
  const before = TRAIL.slice(0, leg).reduce((n, t) => n + t.length, 0);
  return Math.min(STEPS.length - 1, before + Math.floor(part * (TRAIL[leg]?.length ?? 0)));
};
/** The longest walk takes this many ticks, however far it is. */
const TICKS = 70;
const TICK = 45;
const dots = (list: typeof STEPS, ox: number) => list.map(([x, y]) => `M${x + ox - 1} ${y - 1}h2v2h-2z`).join("");

/**
 * A tall map that scrolls by itself and opens where the pet is. The pet walks what's new since last time, and the map
 * follows until you touch it. A stop you've reached is a button; one ahead only says its name and how far it is.
 */
export function RoadMap({ stops, at, from, children, onOpen, onArrived }: RoadMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => setWidth(el.clientWidth);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = width >= 620 ? 3 : 2;
  const w = Math.ceil(width / scale);
  const ox = Math.floor((w - ROAD_W) / 2);

  const to = stepAt(at);
  const [last, setStep] = useState(() => (from && !matchMedia("(prefers-reduced-motion: reduce)").matches ? Math.min(to, stepAt(from)) : to));
  // Only ever forward: a map that starts over stands where it is.
  const step = Math.min(last, to);
  if (last > to) setStep(to);
  const walking = step < to;
  const arrived = useRef(onArrived);
  arrived.current = onArrived;
  useEffect(() => {
    if (step >= to) return arrived.current?.();
    const by = Math.max(1, Math.ceil((to - step) / TICKS));
    const t = window.setInterval(() => setStep((s) => Math.min(to, s + by)), TICK);
    return () => window.clearInterval(t);
    // Only when a walk begins or ends: `by` is settled at its start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walking, to]);

  const [x, y] = STEPS[step];
  const [px] = STEPS[Math.max(0, step - 1)];
  // The map follows the pet, unless you're looking around yourself.
  const free = useRef(false);
  useLayoutEffect(() => {
    if (!free.current && width) box.current!.scrollTop = y * scale - box.current!.clientHeight * 0.55;
  }, [y, scale, width]);

  const [done, ahead] = useMemo(() => [dots(STEPS.slice(0, step + 1), ox), dots(STEPS.slice(step + 1), ox)], [step, ox]);
  const spots = new Map(ROAD_STOPS.map((s) => [s.id, s]));
  return (
    <div className="pk-road" ref={box} tabIndex={0} role="group" aria-label="The map" onPointerDown={() => (free.current = true)} onWheel={() => (free.current = true)}>
      {width > 0 && (
        <div className="pk-road__land" style={{ height: ROAD_H * scale }}>
          <PixelStrip strip={customStrip(`road:${w}`, 0, () => [drawRoadMap(w)])} scale={scale} />
          <svg className="pk-road__trail" viewBox={`0 0 ${w} ${ROAD_H}`} width={w * scale} height={ROAD_H * scale} shapeRendering="crispEdges" aria-hidden="true">
            <path d={ahead} className="pk-road__ahead" />
            <path d={done} className="pk-road__done" />
          </svg>
          {stops.map((s) => {
            const p = spots.get(s.id);
            if (!p) return null;
            const place = { left: (p.x + ox) * scale, top: p.y * scale };
            const label = (
              <span className="pk-road__name">
                <b>{s.name}</b>
                {!s.reached && <small>{s.miles.toLocaleString()} mi</small>}
              </span>
            );
            const look = cx("pk-road__stop", p.below && "pk-road__stop--below", s.reached && "is-reached");
            return s.reached ? (
              <button key={s.id} type="button" className={look} style={place} onClick={() => onOpen(s.id)} aria-label={`${s.name}: ${s.isNew ? "a new postcard" : "read the postcard"}`}>
                <span className="pk-road__badge">
                  {s.art}
                  {s.isNew && <i className="pk-iconbtn__dot" aria-hidden="true" />}
                </span>
                {label}
              </button>
            ) : (
              <span key={s.id} className={look} style={place}>
                <span className="pk-road__badge" />
                {label}
              </span>
            );
          })}
          <span className="pk-road__pet" style={{ left: (x + ox) * scale, top: y * scale }}>
            {children(walking, x < px)}
          </span>
        </div>
      )}
    </div>
  );
}
