import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cx } from "../../cx";
import { PixelStrip } from "../../pixel/PixelSprite";
import { glows, pieceBox } from "../../pixel/decor";
import { glassOf, homeLife, layoutOf, passerBy, type HomeLayout, type RoomLook } from "../../pixel/home";
import { useSwipe } from "../useSwipe";
import { decorStrip, homeStrip, layerStrip } from "../../pixel/render";

/* The pet's room: the screen it shows on (`RoomStage`) and the room itself with everything placed in it (`RoomArt`).
   The yard beside it is in Yard.tsx, and shares the stage and everything about pieces. */

export type RoomView = "whole" | "close";
/** The room as it's drawn right now: its size in art pixels, and how many screen pixels one of them takes. */
export interface RoomSize {
  w: number;
  h: number;
  scale: number;
  view: RoomView;
}

export interface RoomStageProps {
  /** `whole`: all of the room at once. `close`: near the pet; drag to look around. */
  view: RoomView;
  /** The smallest room, in art pixels. A screen too small for it at two screen pixels each lets the page scroll. */
  min: { w: number; h: number };
  /** The least a close-up shows, in art pixels. */
  near?: { w: number; h: number };
  /** What the close-up looks at, in art pixels: `x` its middle, `y` the lowest line that must stay in view. */
  focus: (room: { w: number; h: number }) => { x: number; y: number };
  /** While that walks: the view goes along, in the same time and one art pixel at a time. */
  walk?: { ms: number; steps: number };
  /** This many screen pixels at the bottom are covered by a tray: the whole room slides up, so its front stays in view. */
  covered?: number;
  /** Something covers the room: everything in it holds still. */
  paused?: boolean;
  label: string;
  /** A finger's swipe sideways, while all of the room is in view: to what lies beside it. Close up, a finger looks around. */
  onSwipe?: (dir: 1 | -1) => void;
  /** It was just stepped into from this side: it opens from there, once. */
  enter?: "left" | "right";
  /** Stays put over the room: a name, coins, buttons. */
  hud?: ReactNode;
  children: (room: RoomSize) => ReactNode;
}

const lim = (v: number, max: number) => Math.max(0, Math.min(max, v));

/**
 * The room as the handheld's screen. It fills its place, keeps every art pixel square, and has two views. In the close-up
 * it follows what `focus` names, a finger drags it around, and a moment after letting go it comes back.
 */
export function RoomStage({ view, min, near = { w: 66, h: 80 }, focus, walk, covered = 0, paused, label, onSwipe, enter, hud, children }: RoomStageProps) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 355, h: 440 });
  const [inView, setInView] = useState(true);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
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

  const whole = Math.max(2, Math.min(Math.floor(size.w / min.w), Math.floor(size.h / min.h)));
  const close = Math.max(whole + 1, Math.min(6, Math.floor(size.w / near.w), Math.floor(size.h / near.h)));
  const scale = view === "close" ? close : whole;
  const w = Math.max(min.w, Math.ceil(size.w / whole));
  const h = Math.max(min.h, Math.ceil(size.h / whole));
  // What the screen shows, in art pixels.
  const vw = size.w / scale;
  const vh = size.h / scale;

  /** How far a finger has moved the close-up away from what it follows. */
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [returning, setReturning] = useState(false);
  const f = focus({ w, h });
  const home = view === "close" ? { x: lim(f.x - vw / 2, w - vw), y: lim(f.y - vh, h - vh) } : { x: (w - vw) / 2, y: (h - vh) / 2 + covered / scale };
  const cam = view === "close" ? { x: lim(home.x + pan.x, w - vw), y: lim(home.y + pan.y, h - vh) } : home;

  const drag = useRef<{ id: number; x: number; y: number; from: { x: number; y: number }; moved: boolean } | null>(null);
  const back = useRef(0);
  const swallow = useRef(false);
  const now = useRef({ home, cam, scale, w, h, vw, vh });
  now.current = { home, cam, scale, w, h, vw, vh };
  useEffect(() => () => window.clearTimeout(back.current), []);
  // Another view starts where it belongs.
  const [zoom, setZoom] = useState<{ n: number; k: number; x: number; y: number } | null>(null);
  const last = useRef({ view, scale });
  // A tray opens or closes: the room slides there, unless it's changing its view anyway.
  const under = useRef(covered);
  useLayoutEffect(() => {
    if (under.current === covered) return;
    under.current = covered;
    if (last.current.view === view) setReturning(true);
  }, [covered, view]);
  useLayoutEffect(() => {
    const from = last.current;
    last.current = { view, scale };
    if (from.view === view) return;
    window.clearTimeout(back.current);
    setPan({ x: 0, y: 0 });
    setReturning(false);
    const c = now.current;
    setZoom((z) => ({ n: (z?.n ?? 0) + 1, k: from.scale / scale, x: (f.x - c.home.x) * scale, y: (f.y - 20 - c.home.y) * scale }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const swipe = useSwipe(view === "whole" ? onSwipe : undefined);
  const down = (e: ReactPointerEvent) => {
    swipe.onPointerDown(e);
    if (view !== "close" || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: { x: now.current.cam.x - now.current.home.x, y: now.current.cam.y - now.current.home.y }, moved: false };
  };
  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 8) return;
      d.moved = true;
      box.current!.setPointerCapture(d.id);
      window.clearTimeout(back.current);
      setReturning(false);
      setDragging(true);
    }
    const c = now.current;
    // Never further than the room goes.
    setPan({ x: lim(c.home.x + d.from.x - dx / c.scale, c.w - c.vw) - c.home.x, y: lim(c.home.y + d.from.y - dy / c.scale, c.h - c.vh) - c.home.y });
  };
  const up = (e: ReactPointerEvent) => {
    if (e.type === "pointercancel") swipe.onPointerCancel();
    else swipe.onPointerUp(e);
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    // Letting go over the pet is not a tap on it.
    swallow.current = true;
    window.setTimeout(() => (swallow.current = false), 0);
    setDragging(false);
    back.current = window.setTimeout(() => {
      setReturning(true);
      setPan({ x: 0, y: 0 });
    }, 1800);
  };

  const still = paused || !inView;
  return (
    <div
      ref={box}
      className="pk-room"
      role="group"
      aria-label={label}
      data-view={view}
      data-swipe={(view === "whole" && !!onSwipe) || undefined}
      data-paused={still || undefined}
      data-dragging={dragging || undefined}
      // On the very smallest phones the front of the floor is cut, so that nothing has to scroll.
      style={{ minHeight: (min.h - 24) * 2, minWidth: min.w * 2 }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={(e) => {
        swipe.onClickCapture(e);
        if (!swallow.current) return;
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <div className="pk-room__zoom" data-zoom={zoom ? (zoom.n % 2 ? "a" : "b") : undefined} data-enter={(!zoom && enter) || undefined} style={zoom ? ({ "--_k": zoom.k, transformOrigin: `${Math.round(zoom.x)}px ${Math.round(zoom.y)}px` } as CSSProperties) : undefined}>
        <div
          className="pk-room__world"
          onTransitionEnd={(e) => e.target === e.currentTarget && setReturning(false)}
          style={{
            width: w * scale,
            height: h * scale,
            transform: `translate(${-Math.round(cam.x * scale)}px, ${-Math.round(cam.y * scale)}px)`,
            transition: dragging ? "none" : returning ? "transform var(--pk-t-pop) var(--pk-ease)" : walk?.steps && view === "close" ? `transform ${walk.ms}ms steps(${walk.steps})` : "none",
          }}
        >
          {children({ w, h, scale, view })}
        </div>
      </div>
      {hud}
    </div>
  );
}

export type RoomPlace = keyof HomeLayout["places"];
export type RoomPieces = Partial<Record<RoomPlace, string>>;
/** How bright the room is. Anything but `day` lays a tint over it; at `night` the lamps shine through. */
export type RoomLight = "dawn" | "day" | "dusk" | "night";
/** Back to front. Wallpaper and floor are part of the room's own picture. */
const ORDER: RoomPlace[] = ["rug", "wall", "wall2", "shelf1", "shelf2", "shelf3", "lights", "corner", "big2", "toy1", "toy2", "toy3", "sill", "ybig1", "ybig2", "ytoy1", "ytoy2", "ytoy3"];
const at = (scale: number, x: number, y: number): CSSProperties => ({ left: x * scale, top: y * scale });

type Placed = { place: RoomPlace; id: string; b: NonNullable<ReturnType<typeof pieceBox>> };
/** The pieces that stand in this layout, back to front. */
export const placedIn = (l: HomeLayout, pieces: RoomPieces): Placed[] =>
  ORDER.flatMap((place) => {
    const id = pieces[place];
    const b = id ? pieceBox(l, place, id) : undefined;
    return id && b ? [{ place, id, b }] : [];
  });
/** Every piece as its own little picture, so one can drop in, shine at night or be swapped without redrawing the rest. */
export function Pieces({ room, placed, fresh, taken }: Pick<RoomArtProps, "room" | "fresh" | "taken"> & { placed: Placed[] }) {
  return placed.map(({ place, id, b }) => {
    const drop = fresh?.place === place;
    return (
      <span key={drop ? `${place} ${id} ${fresh.n}` : `${place} ${id}`} className={cx("pk-room__part pk-room__piece", `pk-room__piece--${place}`, drop && "is-fresh")} style={{ ...at(room.scale, b.x, b.y), visibility: taken?.includes(place) ? "hidden" : undefined }}>
        <PixelStrip strip={decorStrip(id, room.w)} scale={room.scale} />
        {drop && place !== "lights" && <i className="pk-room__dust" aria-hidden="true" />}
      </span>
    );
  });
}
/** The time of day over all of it, and the lamps that shine through at night. */
export function Light({ room, placed, light }: { room: RoomSize; placed: Placed[]; light: RoomLight }) {
  if (light === "day") return null;
  return (
    <>
      <i className="pk-room__tint" data-light={light} aria-hidden="true" />
      {light === "night" &&
        placed
          .filter((p) => glows(p.id))
          .map(({ place, id, b }) => (
            <span key={"lamp " + place} className="pk-room__part pk-room__lamp" style={at(room.scale, b.x, b.y)}>
              {place !== "lights" && <i className="pk-room__halo" aria-hidden="true" />}
              <PixelStrip strip={decorStrip(id, room.w)} scale={room.scale} />
            </span>
          ))}
    </>
  );
}
/** The front of a piece somebody sits in, over them. */
export function Fronts({ room, placed, light, over }: { room: RoomSize; placed: Placed[]; light: RoomLight; over: RoomArtProps["over"] }) {
  return placed
    .filter((p) => over?.some((o) => o.place === p.place))
    .map(({ place, id, b }) => (
      <span key={"over " + place} className="pk-room__part pk-room__over" data-lit={light !== "day" || undefined} style={{ ...at(room.scale, b.x, b.y), clipPath: `inset(${over!.find((o) => o.place === place)!.from * room.scale}px 0 0 0)` }} aria-hidden="true">
        {/* The room's light lies under whoever is in the room, so this part gets it separately. */}
        {light !== "day" && (
          <svg width="0" height="0">
            <filter id="pk-room-light" colorInterpolationFilters="sRGB">
              <feFlood style={{ floodColor: `var(--px-light-${light})` }} />
              <feBlend in="SourceGraphic" mode="multiply" />
              <feComposite operator="in" in2="SourceGraphic" />
            </filter>
          </svg>
        )}
        <PixelStrip strip={decorStrip(id, room.w)} scale={room.scale} />
      </span>
    ));
}

export interface RoomArtProps {
  room: RoomSize;
  /** What's where, by the ids of `pixel/decor`. A piece without a drawing is left out. */
  pieces: RoomPieces;
  look: RoomLook;
  light?: RoomLight;
  /** The piece that was just put down: it drops into its place. A new `n` plays it again. */
  fresh?: { place: RoomPlace; n: number };
  /** Number of the bird now crossing the window, 0 for none. */
  passer?: number;
  /** Somebody sits in these pieces: each picture from row `from` down is drawn once more, over them. */
  over?: Array<{ place: RoomPlace; from: number }>;
  /** Somebody took these pieces: their place is empty until they're put back. */
  taken?: RoomPlace[];
  /** Whoever lives here, and whatever stands in front: placed in art pixels times `room.scale`. */
  children?: ReactNode;
}

/** The room with everything placed in it. One still picture for wall, floor, window and shelf, then the pieces. */
export function RoomArt({ room, pieces, look, light = "day", fresh, passer = 0, over, taken, children }: RoomArtProps) {
  const { w, h, scale } = room;
  const l = layoutOf(w, h);
  const layers = homeLife(l, look);
  const bird = passer ? passerBy(l, look) : undefined;
  const sky = `${look.night} ${look.weather}`;
  const glass = glassOf(l);
  const placed = placedIn(l, pieces);
  return (
    <>
      <PixelStrip className="pk-room__part" strip={homeStrip(w, h, pieces.wallpaper ?? "wp-home", pieces.floor ?? "fl-home", look)} scale={scale} still />
      {layers
        .filter((x) => x.id === "light")
        .map((x) => (
          <PixelStrip key={x.id} className="pk-room__part" strip={layerStrip(x, `${sky} ${w} ${h}`)} scale={scale} style={at(scale, x.x, x.y)} />
        ))}
      <Pieces room={room} placed={placed.filter((p) => p.place !== "sill")} fresh={fresh} taken={taken} />
      <Light room={room} placed={placed} light={light} />
      {[...layers.filter((x) => x.id !== "light"), ...(bird ? [bird] : [])].map((x) => (
        <PixelStrip key={x.id} className="pk-room__part" strip={layerStrip(x, sky)} take={x === bird ? passer : undefined} scale={scale} style={at(scale, x.x, x.y)} />
      ))}
      {/* The sill is in front of the glass, and whatever falls or flies past is behind it. */}
      <Pieces room={room} placed={placed.filter((p) => p.place === "sill")} fresh={fresh} taken={taken} />
      {look.weather === "storm" && <i className="pk-room__flash" aria-hidden="true" style={{ ...at(scale, glass.x, glass.y), width: glass.w * scale, height: glass.h * scale }} />}
      {children}
      <Fronts room={room} placed={placed} light={light} over={over} />
    </>
  );
}
