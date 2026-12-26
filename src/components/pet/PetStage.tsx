import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PixelItem, PixelSprite, PixelStrip, cx, layerStrip, passerBy, roomLife, roomStrip, type AnimId, type PetLook, type RoomLook } from "../../design-system";
import { SPRITE_H, SPRITE_TOP, anchorsOf } from "../../design-system/pixel/species";
import { speciesInfo } from "../../data/petCatalog";
import { OWN } from "../../data/petSounds";
import type { PetState } from "../../lib/pet";
import { restingAnim, type Life } from "../../lib/petLife";
import { clock } from "../../state/pet";
import { playOwn } from "../../state/sound";
import { useWeather } from "../../state/useWeather";
import { SoundButton } from "./SoundButton";
import { usePetLife } from "./usePetLife";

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

/** The room by itself: one still picture, with the few things that move on top (`roomLife`). `passer`: number of the bird now crossing the window, 0 for none. */
export function PetRoom({ w, look, scale, passer = 0 }: { w: number; look: RoomLook; scale: number; passer?: number }) {
  const layers = roomLife(w, ROOM_H, look);
  const bird = passer ? passerBy(w, ROOM_H, look) : undefined;
  const [sky] = layers;
  return (
    <div className="pet-stage__room" style={{ width: w * scale, height: ROOM_H * scale }}>
      <PixelStrip strip={roomStrip(w, ROOM_H, { ...look, live: true })} scale={scale} still />
      {(bird ? [...layers, bird] : layers).map((l) => (
        <PixelStrip key={l.id} strip={layerStrip(l, look, ROOM_H)} take={l === bird ? passer : undefined} scale={scale} style={{ left: l.x * scale, top: l.y * scale }} />
      ))}
      {look.weather === "storm" && <i className="pet-stage__glow" style={{ left: sky.x * scale, top: sky.y * scale, width: 17 * scale, height: 17 * scale }} />}
    </div>
  );
}

/**
 * The pet in its room. Left alone it lives its own little life (`life`, see lib/petLife.ts). Tapping it is "petting";
 * `reaction` plays a short performance over whatever it was doing. `paused`: something covers the stage.
 */
export function PetStage({ look, state, life, paused, name, line, reaction, onPet, onReactionEnd, hud, shelf }: {
  look: PetLook;
  state: PetState;
  life: Life;
  paused?: boolean;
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
  const [inView, setInView] = useState(true);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // Nothing plays while the stage is scrolled away.
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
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

  const playing = inView && !paused;
  const rest = restingAnim(life);
  // It stays clear of a gift or chest standing on the right (60 screen pixels; 18 is half a grown pet with its tail).
  const reach = Math.floor(Math.min(22, roomW / 2 - 22));
  const right = shelf ? Math.max(0, Math.min(reach, Math.floor(roomW / 2 - 60 / scale - 18))) : reach;
  const act = usePetLife(playing && !reaction, life, look, [-reach, right]);
  // Once in a while a yawn or a hiccup can be heard, very softly. Stops with the movement.
  useEffect(() => {
    const sound = act.anim && OWN[act.anim];
    if (sound) return playOwn(sound, { species: look.species, stage: look.stage });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act.take, act.anim]);
  const x = Math.min(act.x, right);
  const anim: AnimId = reaction?.anim ?? act.anim ?? rest;
  const going = !reaction && act.dist > 0;
  const room: RoomLook = { night, weather: kind, bag: state.mood === "leaving" };
  const passer = usePasserBy(playing, !!passerBy(roomW, ROOM_H, room));
  // Asleep, the Zzz rises from the top of its curled-up head.
  const head = look.stage === "egg" ? 20 : anchorsOf(look.species, look.stage === "champion" ? "adult" : look.stage).headTop;

  return (
    <div className="pet-stage" ref={box} style={{ height: ROOM_H * scale }} data-dark={state.asleep || undefined} data-paused={!playing || undefined}>
      <PetRoom w={roomW} look={room} scale={scale} passer={passer} />
      <div className="pet-stage__hud">{hud}</div>
      {line && (
        <p className="pet-bubble" key={line} role="status" style={{ "--at": `${x * scale}px` } as CSSProperties}>
          {line}
        </p>
      )}
      <button
        type="button"
        className="pet-stage__pet"
        aria-label={look.stage === "egg" ? (state.evolveReady ? "Help the egg hatch" : "Warm the egg") : `Pet ${name}`}
        onClick={onPet}
        style={{ bottom: 2 * scale, transform: `translateX(calc(-50% + ${x * scale}px))`, transition: act.dist ? `transform ${act.ms}ms steps(${act.dist})` : "none" }}
      >
        <span className="pet-stage__shadow" style={{ width: (look.stage === "baby" ? 18 : 24) * scale, height: 3 * scale }} />
        <PixelSprite look={look} anim={anim} take={reaction ? -reaction.key : act.take} scale={scale} style={act.left && going ? { transform: "scaleX(-1)" } : undefined} />
        {reaction?.food && <PixelItem key={reaction.key} id={reaction.food} scale={Math.max(2, scale - 2)} className="pet-stage__food" />}
        {reaction?.fx && <Effects key={"fx" + reaction.key} fx={reaction.fx} />}
        {!reaction && rest === "sleep" && (
          <span className="pet-zzz" style={{ top: `${((head + 2 + SPRITE_TOP) / SPRITE_H) * 100}%` }} aria-hidden="true">
            {act.dream ? (
              <span className="pet-dream">
                <PixelItem id={speciesInfo(look.species).favorite} scale={Math.max(2, scale - 2)} />
              </span>
            ) : (
              <Zzz />
            )}
          </span>
        )}
        {!reaction && look.radiant && rest === "idle" && <Sparkles />}
      </button>
      <SoundButton who={look} />
      {shelf && <div className="pet-stage__shelf" data-left={state.mood === "leaving" || undefined}>{shelf}</div>}
    </div>
  );
}

/** Every minute or two something crosses the window. Returns a new number each time, 0 while nothing does. */
function usePasserBy(on: boolean, open: boolean) {
  const [n, set] = useState(0);
  const count = useRef(0);
  useEffect(() => {
    if (!on || !open || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: number;
    const wait = () => {
      t = window.setTimeout(() => {
        set(++count.current);
        t = window.setTimeout(() => {
          set(0);
          wait();
        }, 2900);
      }, 60000 + Math.random() * 60000);
    };
    wait();
    return () => {
      window.clearTimeout(t);
      set(0);
    };
  }, [on, open]);
  return n;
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
  <>
    <i>z</i>
    <i>z</i>
    <i>Z</i>
  </>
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
