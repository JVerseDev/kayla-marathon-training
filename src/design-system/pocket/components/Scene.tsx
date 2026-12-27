import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PixelStrip } from "../../pixel/PixelSprite";
import { customStrip } from "../../pixel/render";
import { SCENE_H, TILE, drawDrifter, drawScene, sceneDrifters, sceneLights, sceneTiles, type SceneLayer, type SceneLook } from "../../pixel/scene";

const keyOf = (l: SceneLook) => `${l.weather} ${l.night}`;
const layer = (l: SceneLayer, look: SceneLook) => customStrip(`scene ${l.id} ${keyOf(look)}`, l.ms, l.frames);

export interface BaySceneProps extends SceneLook {
  /** Words for the open sky, at most three lines. They stay in the upper half. */
  children?: ReactNode;
  /** Whoever stands on the headland at the right. Gets the size of one art pixel. */
  actor?: (scale: number) => ReactNode;
  /** Holds everything still, for when something covers the page. */
  paused?: boolean;
}

/** The bay with its bridge, under the weather of the moment. As wide as its place; every art pixel stays square. */
export function BayScene({ night, weather, children, actor, paused }: BaySceneProps) {
  const box = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(343);
  const [inView, setInView] = useState(true);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);
  const look: SceneLook = { night, weather };
  const scale = width >= 640 ? 3 : 2;
  const w = Math.ceil(width / scale);
  const lights = sceneLights(w, look);
  return (
    <section ref={box} className="pk-bay" data-night={night || undefined} data-paused={paused || !inView || undefined} style={{ height: SCENE_H * scale }}>
      <div className="pk-bay__art" aria-hidden="true">
        <PixelStrip strip={customStrip(`scene ${w} ${keyOf(look)}`, 0, () => [drawScene(w, look)])} scale={scale} still />
        {lights && <PixelStrip strip={layer(lights, look)} scale={scale} style={{ left: lights.x * scale, top: lights.y * scale }} />}
        {sceneDrifters(look).map((d, i) => (
          <PixelStrip
            key={d.id + i}
            className="pk-bay__drift"
            strip={customStrip(`scene ${d.id} ${keyOf(look)}`, 0, () => [drawDrifter(d.id, look)])}
            scale={scale}
            still
            style={{ top: d.y * scale, "--_from": `${-d.w * scale}px`, "--_to": `${w * scale}px`, "--_n": w + d.w, "--_at": d.from } as CSSProperties}
          />
        ))}
        {sceneTiles(look).map((t) => (
          <span key={t.id} className={`pk-bay__tiles pk-bay__tiles--${t.id}`} style={{ top: t.y * scale }}>
            {Array.from({ length: Math.ceil(w / TILE) }, (_, i) => (
              <PixelStrip key={i} strip={layer(t, look)} scale={scale} />
            ))}
          </span>
        ))}
      </div>
      {children && <div className="pk-bay__words">{children}</div>}
      {actor && <div className="pk-bay__actor">{actor(scale)}</div>}
    </section>
  );
}
