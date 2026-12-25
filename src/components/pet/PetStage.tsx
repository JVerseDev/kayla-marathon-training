import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { PixelItem, PixelSprite, PixelStrip, cx, roomStrip, type AnimId, type PetLook } from "../../design-system";
import type { PetState } from "../../lib/pet";
import { clock } from "../../state/pet";
import { useWeather } from "../../state/useWeather";

const ROOM_H = 60;
/** Biggest whole-number scale that keeps the room at least this many art pixels wide. */
const MIN_ROOM_W = 66;

export type Fx = "hearts" | "crumbs" | "bubbles" | "coins";
export interface Reaction {
  /** Changes for every new reaction. */
  key: number;
  anim: AnimId;
  ms: number;
  fx?: Fx;
  /** Food shown at the pet's mouth. */
  food?: string;
  line?: string;
}

const restingAnim = (s: PetState): AnimId =>
  s.mood === "asleep" ? "sleep" : s.mood === "weak" || s.mood === "leaving" ? "weak" : s.mood === "hungry" || s.mood === "sad" ? "sad" : "idle";

/** The pet in its room. Tapping it is "petting"; `reaction` plays a short performance over the resting animation. */
export function PetStage({ look, state, name, line, reaction, onPet, onReactionEnd, hud, shelf }: {
  look: PetLook;
  state: PetState;
  name: string;
  line: string;
  reaction: Reaction | null;
  onPet: () => void;
  onReactionEnd: () => void;
  hud: ReactNode;
  shelf?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(343);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = Math.max(3, Math.min(6, Math.floor(width / MIN_ROOM_W)));
  const roomW = Math.ceil(width / scale) + 1;

  const { state: weather } = useWeather();
  const hour = clock().getHours();
  const night = weather.status === "ready" ? weather.weather.night : hour < 6 || hour >= 19;
  const kind = weather.status === "ready" ? weather.weather.kind : "partly";

  useEffect(() => {
    if (!reaction) return;
    const t = window.setTimeout(onReactionEnd, reaction.ms);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reaction?.key]);

  const rest = restingAnim(state);
  const lively = rest === "idle" && look.stage !== "egg";
  const { x, moving, left, look: glance } = useWander(lively && !reaction, state.glow, Math.min(22, roomW / 2 - 22));
  const anim: AnimId = reaction?.anim ?? (moving ? "run" : glance && lively ? "look" : rest);

  return (
    <div className="pet-stage" ref={box} style={{ height: ROOM_H * scale }} data-dark={state.asleep || undefined}>
      <PixelStrip className="pet-stage__room" strip={roomStrip(roomW, ROOM_H, { night, weather: kind, bag: state.mood === "leaving" })} scale={scale} still />
      <div className="pet-stage__hud">{hud}</div>
      {line && (
        <p className="pet-bubble" key={line} role="status">
          {line}
        </p>
      )}
      <button
        type="button"
        className="pet-stage__pet"
        aria-label={look.stage === "egg" ? `Warm ${name}'s egg` : `Pet ${name}`}
        onClick={onPet}
        style={{ bottom: 2 * scale, transform: `translateX(calc(-50% + ${x * scale}px))` }}
      >
        <span className="pet-stage__shadow" style={{ width: (look.stage === "baby" ? 18 : 24) * scale, height: 3 * scale }} />
        <PixelSprite look={look} anim={anim} scale={scale} style={left && moving ? { transform: "scaleX(-1)" } : undefined} />
        {reaction?.food && <PixelItem key={reaction.key} id={reaction.food} scale={Math.max(2, scale - 2)} className="pet-stage__food" />}
        {reaction?.fx && <Effects key={"fx" + reaction.key} fx={reaction.fx} />}
        {!reaction && rest === "sleep" && <Zzz />}
        {!reaction && look.radiant && rest === "idle" && <Sparkles />}
      </button>
      {shelf && <div className="pet-stage__shelf" data-left={state.mood === "leaving" || undefined}>{shelf}</div>}
    </div>
  );
}

/** Now and then the pet trots to another spot or looks around. Livelier with more glow. */
function useWander(on: boolean, glow: number, range: number) {
  const [s, set] = useState({ x: 0, moving: false, left: false, look: false });
  useEffect(() => {
    if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set((v) => ({ ...v, moving: false, look: false }));
      return;
    }
    let t: number;
    const plan = () => {
      t = window.setTimeout(() => {
        if (Math.random() < 0.45) {
          set((v) => ({ ...v, look: true }));
          t = window.setTimeout(() => {
            set((v) => ({ ...v, look: false }));
            plan();
          }, 3300);
          return;
        }
        set((v) => {
          const x = Math.round((Math.random() * 2 - 1) * range);
          return { x, moving: Math.abs(x - v.x) > 3, left: x < v.x, look: false };
        });
        t = window.setTimeout(() => {
          set((v) => ({ ...v, moving: false }));
          plan();
        }, 1300);
      }, 9000 - glow * 45 + Math.random() * 4000);
    };
    plan();
    return () => window.clearTimeout(t);
  }, [on, glow, range]);
  return s;
}

const FX_ITEM: Record<Fx, string> = { hearts: "heart", crumbs: "biscuit", bubbles: "", coins: "coin" };
function Effects({ fx }: { fx: Fx }) {
  const n = fx === "bubbles" ? 12 : fx === "crumbs" ? 0 : 6;
  return (
    <span className={cx("pet-fx", `pet-fx--${fx}`)} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ left: `${10 + ((i * 37) % 80)}%`, animationDelay: `${i * 110}ms` }}>
          {FX_ITEM[fx] && <PixelItem id={FX_ITEM[fx]} scale={fx === "hearts" ? 2 : 1} />}
        </i>
      ))}
    </span>
  );
}
const Zzz = () => (
  <span className="pet-zzz" aria-hidden="true">
    <i>z</i>
    <i>z</i>
    <i>Z</i>
  </span>
);
const Sparkles = () => (
  <span className="pet-fx pet-fx--sparkle" aria-hidden="true">
    {[12, 82, 30, 90].map((l, i) => (
      <i key={i} style={{ left: `${l}%`, top: `${[30, 22, 66, 58][i]}%`, animationDelay: `${i * 650}ms` }}>
        <PixelItem id="glow" scale={1} />
      </i>
    ))}
  </span>
);
