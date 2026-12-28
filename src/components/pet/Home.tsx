import "../../home.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { HOME_MIN, PixelItem, PixelSprite, PixelStrip, cx, decorStrip, isDrawn, layoutOf, passerBy, poseStill, yardLayoutOf, type AnimId, type HomeLayout, type PetLook, type RoomLook } from "../../design-system";
import { pieceBox } from "../../design-system/pixel/decor";
import { SPRITE_H, SPRITE_TOP, SPRITE_W, anchorsOf } from "../../design-system/pixel/species";
import { GuestPlate, IconButton, Meter, PadButton, Pix, RewardBurst, RoomArt, RoomStage, SpeechBubble, YardArt, type RoomArtProps, type RoomLight, type RoomPieces, type RoomPlace, type RoomSize, type RoomView, type YardArtProps } from "../../design-system/pocket";
import { foodById, placesIn, speciesInfo, type SceneId } from "../../data/petCatalog";
import { TOYS } from "../../data/petToys";
import { OWN, type Who } from "../../data/petSounds";
import type { PetState } from "../../lib/pet";
import { MAX_GUESTS, type Visit } from "../../lib/visits";
import { PACE, restingAnim, type Life, type MomentId, type ToySpot } from "../../lib/petLife";
import type { Spot } from "../../lib/seats";
import { clock } from "../../state/pet";
import { play, playOwn, setSound, useSoundOn } from "../../state/sound";
import { useWeather } from "../../state/useWeather";
import { Guests, Parcels, escort, heldBy, placesOf, sceneFor, useGuests } from "./Guests";
import { usePetLife } from "./usePetLife";

/* Home: the pet's room, and the yard beside it, as the screen of the handheld, and the buttons under it. The room's art and its two views are
   Pocket parts (`RoomStage`, `RoomArt`); here the pet moves in, with its bowl, its bubble and whatever waits on the floor. */

/** Milliseconds for one art pixel at the door, like `--pk-t-step`. */
const STEP = 36;
/** The feet of every pet stand on this line of its picture, under the middle. */
const FEET = SPRITE_TOP + 42;
const MID = SPRITE_W / 2;

/** The weather outside the window and how bright the room is, from the clock and the sky where the phone is. */
export function useRoomLook(): { look: RoomLook; light: RoomLight } {
  const { state: weather } = useWeather();
  const hour = clock().getHours();
  const byClock: RoomLight = hour < 5 || hour >= 20 ? "night" : hour < 7 ? "dawn" : hour >= 18 ? "dusk" : "day";
  const night = weather.status === "ready" ? weather.weather.night : byClock === "night";
  // The sun and the clock don't always agree: a dark winter evening, a light summer one.
  const light: RoomLight = night && byClock === "day" ? "dusk" : !night && byClock === "night" ? "dusk" : byClock;
  return { look: { night, weather: weather.status === "ready" ? weather.weather.kind : "partly" }, light };
}

/** Every minute or two something crosses the window. Returns a new number each time, 0 while nothing does. */
function usePasserBy(on: boolean) {
  const [n, set] = useState(0);
  const count = useRef(0);
  useEffect(() => {
    if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
  }, [on]);
  return n;
}

/** Turns the pet's sounds on or off on this phone. Turning them on, the pet says hello. */
export function SoundSwitch({ who }: { who: Who }) {
  const on = useSoundOn();
  return (
    <IconButton
      label={on ? "Turn the sound off" : "Turn the sound on"}
      onClick={() => {
        setSound(!on);
        if (!on) play(who.stage === "egg" ? "knock" : "voice", { who });
      }}
    >
      <Pix name={on ? "sound" : "mute"} />
    </IconButton>
  );
}

export interface HomeStageProps {
  view: RoomView;
  /** Leave out to hide the switch: while arranging, the whole room stays in view. */
  onView?: (v: RoomView) => void;
  pieces: RoomPieces;
  fresh?: { place: RoomPlace; n: number };
  paused?: boolean;
  /** Where the close-up looks, in art pixels from the pet's own spot, and how it's walking there. */
  at?: number;
  /** How far in front of its own line the pet stands. */
  down?: number;
  /** The fronts of the toys somebody sits in, and the toys somebody has taken (not in the room meanwhile). */
  over?: RoomArtProps["over"];
  taken?: RoomArtProps["taken"];
  walk?: { ms: number; steps: number };
  /** How much of the room a tray covers, in screen pixels. */
  covered?: number;
  /** Across the top: who lives here, and the way into the shop. */
  top?: ReactNode;
  /** For the sound switch: whose voice says hello. Without it, no switch. */
  who?: Who;
  /** The room, or the yard with what grows there. */
  scene?: SceneId;
  yard?: Pick<YardArtProps, "flowers" | "growing" | "race" | "open">;
  /** The way to the other screen (`SceneSwitch`), a swipe to it, and the side you just came in from. */
  door?: ReactNode;
  onSwipe?: (dir: 1 | -1) => void;
  enter?: "left" | "right";
  /** Another light than the hour's, and nothing over the room at all: for a party. */
  light?: RoomLight;
  /** Another sky than today's. */
  sky?: RoomLook["weather"];
  plain?: boolean;
  /** The picture goes on below the edge by this much (art pixels, for a stage this high): less floor, more sky. */
  sunk?: (h: number) => number;
  children?: (room: RoomSize, l: HomeLayout, /** How much of it lies below the edge (`sunk`). */ below?: number) => ReactNode;
}
const layoutFor = (scene: SceneId, w: number, h: number): HomeLayout => (scene === "yard" ? yardLayoutOf(w, h) : layoutOf(w, h));

/** The room or the yard with its light and weather, on the screen. Whoever is in it comes as `children`, placed in art pixels. */
export function HomeStage({ view, onView, pieces, fresh, paused, at = 0, down = 0, over, taken, walk, covered, top, who, scene = "room", yard, door, onSwipe, enter, light: lamp, sky: weather, plain, sunk, children }: HomeStageProps) {
  const { look: now, light: hour } = useRoomLook();
  const sky = weather ? { ...now, weather } : now;
  const light = lamp ?? hour;
  const look = lamp === "night" ? { ...sky, night: true } : sky;
  const passer = usePasserBy(!paused && scene === "room");
  return (
    <RoomStage
      view={view}
      min={HOME_MIN}
      label={scene === "yard" ? "The yard" : "The pet's room"}
      onSwipe={onSwipe}
      enter={enter}
      paused={paused}
      walk={walk}
      covered={covered}
      focus={({ w, h }) => {
        const l = layoutFor(scene, w, h);
        // The bottom edge of the close-up: far enough under its feet that the bowl and a gift clear the corner buttons.
        return { x: l.pet.x + at, y: l.pet.y + 24 + down };
      }}
      hud={
        plain ? null : <>
          {top && <div className="home-hud home-hud--top">{top}</div>}
          {door}
          <div className="home-hud home-hud--bottom">
            {who ? <SoundSwitch who={who} /> : <span />}
            {onView && (
              <IconButton label={view === "close" ? "Show the whole room" : "Look closer"} aria-pressed={view === "close"} onClick={() => onView(view === "close" ? "whole" : "close")}>
                <Pix name={view === "close" ? "zoomout" : "zoomin"} />
              </IconButton>
            )}
          </div>
        </>
      }
    >
      {(seen) => {
        const more = sunk?.(seen.h) ?? 0;
        const room = more ? { ...seen, h: seen.h + more } : seen;
        if (scene === "yard") {
          const art = (
            <YardArt room={room} pieces={pieces} look={look} light={light} fresh={fresh} over={over} taken={taken} {...yard}>
              {children?.(room, yardLayoutOf(room.w, room.h), more)}
            </YardArt>
          );
          return more ? <div style={{ position: "absolute", inset: "0 0 auto", height: room.h * room.scale }}>{art}</div> : art;
        }
        const l = layoutOf(room.w, room.h);
        return (
          <RoomArt room={room} pieces={pieces} look={look} light={light} fresh={fresh} passer={passer && passerBy(l, look) ? passer : 0} over={over} taken={taken}>
            {children?.(room, l)}
          </RoomArt>
        );
      }}
    </RoomStage>
  );
}

/** Something standing on the floor: `x` is its middle, `y` the line it stands on, in art pixels. */
export function OnFloor({ room, x, y, w, h, className, children, style }: { room: RoomSize; x: number; y: number; w: number; h: number; className?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <span className={cx("home-thing", className)} style={{ left: Math.round(x - w / 2) * room.scale, top: (y - h) * room.scale, width: w * room.scale, height: h * room.scale, ...style }}>
      {children}
    </span>
  );
}

export type Fx = "hearts" | "bubbles";
export interface Reaction {
  /** Holds this frame of `anim` instead of playing it: for whoever asked for less movement. */
  still?: number;
  /** Changes for every new reaction. */
  key: number;
  anim: AnimId;
  ms: number;
  fx?: Fx;
  line?: string;
}
/** A meal on its way: the food lands in the bowl, the pet walks over, then eats. */
export interface Meal {
  key: number;
  food: string;
  step: "drop" | "walk" | "eat";
}
/** Coins flying out of a gift or a chest that was just opened. */
export interface Burst {
  key: number;
  from: "gift" | "chest" | "friends";
  text: string;
}

export interface PetHomeProps extends Pick<HomeStageProps, "view" | "onView" | "pieces" | "fresh" | "top" | "covered" | "scene" | "yard" | "door" | "onSwipe" | "enter"> {
  look: PetLook;
  state: PetState;
  life: Life;
  name: string;
  /** Its bubble hangs this much higher (in art pixels), over the heads of whoever kneels beside it. */
  sayUp?: number;
  /** What it says. `stay`: it matters, so the bubble doesn't fade. */
  line: string;
  stay?: boolean;
  reaction: Reaction | null;
  onPet: () => void;
  onReactionEnd: () => void;
  meal?: Meal | null;
  /** The meal moves on: the pet reached its bowl (`eat`), or the food landed (`walk`). */
  onMeal?: (next: "walk" | "eat") => void;
  /** On this screen. When that changes it walks out of the door, or in; `walksIn`: it's on its way in when the screen opens. */
  here?: boolean;
  walksIn?: boolean;
  /** It has just walked in. */
  onCame?: () => void;
  /** It just came home: it walks in from the side once, then `onArrived`. */
  arriving?: boolean;
  /** Somebody it missed is waiting: it runs. */
  runsIn?: boolean;
  onArrived?: () => void;
  paused?: boolean;
  /** Arranging the room: the pet stays, but only the places can be tapped. */
  arranging?: boolean;
  /** Being dressed: it stands in its own place and waits. */
  still?: boolean;
  gift?: () => void;
  chest?: { label: string; open: () => void };
  burst?: Burst | null;
  /** The plate for friends. Without it there is none. */
  onPlate?: () => void;
  /** Somebody tapped a friend, or the gifts friends left. */
  onHello?: (v: Visit) => void;
  onGifts?: () => void;
  /** Friends who walked the pet home, for a moment. */
  escorts?: string[];
  /** Do this now: a trick, or (from the playground) a toy to play with. */
  ask?: { moment: MomentId; n: number };
  /** Kept free of friends and gifts: somebody else stands there. `hush`: they're speaking, so the pet listens. */
  keep?: (l: HomeLayout) => Spot[];
  hush?: boolean;
  /** Behind the pet and its guests: everybody who came for race week, or Kayla and Jan. */
  behind?: (room: RoomSize, l: HomeLayout) => ReactNode;
  children?: (room: RoomSize, l: HomeLayout) => ReactNode;
}
const stillness = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The pet at home. Left alone it lives its own little life (`life`, see lib/petLife.ts). Tapping it is "petting";
 * `reaction` plays a short performance over whatever it was doing.
 */
export function PetHome({ look, state, life, name, line, stay, reaction, onPet, onReactionEnd, meal, onMeal, arriving, runsIn, onArrived, paused, arranging, still, gift, chest, burst, onPlate, onHello, onGifts, escorts, ask, here = true, walksIn, onCame, behind, keep, hush, sayUp = 0, pieces, children, ...stage }: PetHomeProps) {
  const egg = look.stage === "egg";
  const scene = stage.scene ?? "room";
  const [phase, setPhase] = useState<"here" | "in" | "out" | "gone">(() => (!here ? "gone" : walksIn && !stillness() ? "in" : "here"));
  useEffect(() => {
    if (!reaction) return;
    const t = window.setTimeout(onReactionEnd, reaction.ms);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reaction?.key]);

  /** How far it may wander, read from the room once it's drawn. */
  const reach = useRef(20);
  const bowlAt = useRef(16);
  const put = useRef<number | null>(null);
  /** Walked somewhere on an errand: it stays there until its own life takes over again. */
  const [stand, setStand] = useState<{ x: number; ms: number; dist: number; left: boolean } | null>(null);
  const rest = restingAnim(life);
  /** Just walked in: the bag is still beside it. */
  const [unpacking, setUnpacking] = useState(false);
  useEffect(() => {
    if (!reaction) setUnpacking(false);
  }, [reaction]);
  const busy = !!reaction || !!meal || !!arriving || phase !== "here";
  const lifeOn = !paused && !busy && !still;
  // Which toys stand here, and where. Read from the room once it's drawn, like the rest.
  const toys = placesIn(scene).flatMap((place) => (pieces[place] && TOYS[pieces[place]] && isDrawn(pieces[place]) ? [{ place, id: pieces[place] }] : []));
  const layout = useRef<HomeLayout | null>(null);
  const placeOf = (id: string) => toys.find((t) => t.id === id)?.place;
  const spotOf = (id: string): ToySpot | undefined => {
    const l = layout.current;
    const place = placeOf(id);
    const b = l && place && pieceBox(l, place, id);
    if (!b) return;
    // The window sill is out of reach: it looks up from its own line.
    return { x: Math.round(b.x + b.w / 2) - l.pet.x, y: place === "sill" ? 0 : b.y + b.h - l.pet.y, w: b.w, room: [16 - l.pet.x, l.w - 16 - l.pet.x] };
  };
  const { guests } = state;
  const visits = guests.here.filter((v) => sceneFor(v, state.yard.open) === scene);
  // While you arrange the room, friends step out for a moment.
  const visiting = !arranging;
  const friends = useGuests(escorts?.length && scene === "room" ? [...escorts.filter((id) => !guests.here.some((v) => v.friend === id)).map(escort), ...visits].slice(0, MAX_GUESTS) : visits, !paused && visiting);
  const stays = visiting ? friends.stays : [];
  const held = heldBy(stays, pieces);
  const parcelAt = useRef({ x: 0, y: 0 });
  const [beside, setBeside] = useState<NonNullable<Life["guests"]>>([]);
  // A toy with a friend on it is the friend's for now.
  const inUse = new Set(stays.map((g) => g.v.thing));
  const act = usePetLife(lifeOn, { ...life, guests: beside, toys: toys.map((t) => t.id).filter((id) => !inUse.has(id)) }, look, [-reach.current, reach.current], put, spotOf, ask);
  // Where friends are, as the pet sees them: read from the room once it's drawn.
  const sitting = stays.filter((g) => g.phase === "here").map((g) => g.v.key).join();
  useEffect(() => {
    const l = layout.current;
    if (!l) return;
    const { seats } = placesOf(l, pieces, stays, []);
    setBeside(stays.flatMap(({ v, phase }, i) => (phase === "here" ? [{ x: seats[i].x - l.pet.x, known: guests.visits.some((o) => o.friend === v.friend && o.key !== v.key) }] : [])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sitting]);
  // Once in a while a yawn or a hiccup can be heard, very softly. Stops with the movement.
  useEffect(() => {
    const sound = act.anim && OWN[act.anim];
    if (sound) return playOwn(sound, { species: look.species, stage: look.stage });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act.take, act.anim]);

  const x = stand?.x ?? act.x;
  const y = stand ? 0 : act.y;
  const spot = useRef({ x, y });
  spot.current = { x, y };
  // Through the door: out from wherever it is, in to its own spot.
  const was = useRef(here);
  const cameIn = () => {
    setPhase("here");
    onCame?.();
  };
  useEffect(() => {
    if (was.current === here) return;
    was.current = here;
    if (here) {
      put.current = 0;
      setStand({ x: 0, ms: 0, dist: 0, left: false });
      if (stillness()) cameIn();
      else setPhase("in");
    } else if (stillness()) setPhase("gone");
    else {
      const { x, y } = spot.current;
      setStand({ x, ms: Math.abs(y) * STEP, dist: Math.abs(y), left: false });
      setPhase("out");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here]);
  useEffect(() => {
    if (walksIn && phase === "here") onCame?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const crossing = phase === "in" || phase === "out";
  // The walk ends by itself (`onAnimationEnd`); this is for a page that was in the background meanwhile.
  useEffect(() => {
    if (!crossing || paused) return;
    const t = window.setTimeout(() => (phase === "in" ? cameIn() : setPhase("gone")), 6000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused]);
  // The food has landed: off to the bowl, at the pet's own pace.
  useEffect(() => {
    if (meal?.step !== "walk") return;
    const to = bowlAt.current;
    const from = spot.current;
    const dist = Math.max(Math.abs(to - from.x), Math.abs(from.y));
    put.current = to;
    if (!dist || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStand({ x: to, ms: 0, dist: 0, left: false });
      onMeal?.("eat");
      return;
    }
    const ms = Math.round((dist / PACE[look.stage]) * 1000);
    setStand({ x: to, ms, dist, left: to < from.x });
    const t = window.setTimeout(() => onMeal?.("eat"), ms);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meal?.key, meal?.step]);
  useEffect(() => {
    if (stand && lifeOn && act.x === stand.x) setStand(null);
  }, [stand, lifeOn, act.x]);
  // With reduced motion nothing drops or walks in, so nothing would ever end: go on right away.
  useEffect(() => {
    if (meal?.step === "drop" && matchMedia("(prefers-reduced-motion: reduce)").matches) onMeal?.("walk");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meal?.key, meal?.step]);
  useEffect(() => {
    if (!arriving || !matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setUnpacking(true);
    onArrived?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arriving]);

  const walking = meal?.step === "walk" && !!stand?.dist;
  const going = !reaction && !walking && !crossing && act.dist > 0;
  const anim: AnimId = reaction?.anim ?? (arriving && runsIn ? "run" : walking || arriving || crossing ? "walk" : (act.anim ?? rest));
  // The door is on the right of the room and on the left of the yard.
  const mirrored = crossing ? (scene === "room") === (phase === "in") : walking ? stand!.left : !reaction && act.left;
  const inside = stand ? undefined : act.inside;
  const insideAt = inside && placeOf(inside);
  const move = walking ? stand! : going ? act : null;
  // Asleep, the Zzz rises from the top of its curled-up head.
  const head = (look.stage === "egg" ? 20 : anchorsOf(look.species, look.stage === "champion" ? "adult" : look.stage).headTop) + SPRITE_TOP;
  const asleep = !reaction && rest === "sleep";
  const says = reaction?.line ?? line;

  return (
    <HomeStage {...stage} pieces={pieces} paused={paused} at={phase === "gone" ? 0 : x} down={phase === "gone" ? 0 : y} over={[...held.over, ...(insideAt ? [{ place: insideAt, from: TOYS[inside!].front ?? 0 }] : [])]} taken={[...held.taken, ...(act.holding && !stand ? [placeOf(act.holding)!] : [])]} walk={move ? { ms: move.ms, steps: move.dist } : undefined} who={look}>
      {(room, l) => {
        const s = room.scale;
        reach.current = l.reach;
        layout.current = l;
        if (l.bowl) bowlAt.current = l.bowl.x - l.pet.x - 14;
        const { seats, parcels } = placesOf(l, pieces, stays, visiting ? guests.gifts.filter((v) => sceneFor(v, state.yard.open) === scene) : [], keep?.(l));
        const from = burst && (burst.from === "friends" ? parcelAt.current : l[burst.from]);
        /** Gifts on the floor: the ones behind the pet's line never lie over its bubble. */
        const left = (front: boolean) =>
          onGifts &&
          !arranging && (
            <Parcels
              room={room}
              parcels={parcels.filter((p) => p.seat.y > l.pet.y === front)}
              front={front}
              onTake={(at) => {
                parcelAt.current = at;
                onGifts();
              }}
            />
          );
        const door = scene === "room" ? l.w - l.pet.x - x + 26 : l.pet.x + x + 26;
        return (
          <>
            {behind?.(room, l)}
            <Guests room={room} stays={stays} seats={seats} play={friends} on={!paused} petLine={l.pet.y} hat={state.birthdays.today.length > 0} onHello={(v) => (friends.hello(v.key), onHello?.(v))} />
            {left(false)}
            {state.mood === "leaving" && (
              <OnFloor room={room} x={l.bag.x} y={l.bag.y} w={15} h={14}>
                <PixelStrip strip={decorStrip("bag")} scale={s} />
              </OnFloor>
            )}
            {phase !== "gone" && <div
              className={cx("home-pet", (arriving || phase === "in") && "is-arriving", phase === "out" && "is-leaving")}
              data-asleep={asleep || undefined}
              style={
                {
                  left: (l.pet.x - MID) * s,
                  top: (l.pet.y - FEET) * s,
                  width: SPRITE_W * s,
                  height: SPRITE_H * s,
                  transform: `translate(${x * s}px, ${y * s}px)`,
                  // In front of its bowl when it comes forward.
                  zIndex: y > 10 ? 1 : undefined,
                  transition: move ? `transform ${move.ms}ms steps(${move.dist})` : phase === "out" && stand?.dist ? `transform ${stand.ms}ms steps(${stand.dist})` : "none",
                  "--_from": crossing ? `${(scene === "room" ? door : -door) * s}px` : `${-(l.pet.x + 30) * s}px`,
                  "--_n": crossing ? door : Math.round((l.pet.x + 30) / (runsIn ? 2 : 1)),
                } as CSSProperties
              }
              onAnimationEnd={(e) => {
                if (e.target !== e.currentTarget) return;
                if (phase === "in") return cameIn();
                if (phase === "out") return setPhase("gone");
                setUnpacking(true);
                onArrived?.();
              }}
            >
              {/* Home from a friend's: the bag comes along, and stands beside it while it says hello. */}
              {(arriving || (unpacking && !!reaction)) && (
                <span className="home-thing" style={{ left: (MID - 25) * s, top: (FEET - 13) * s }}>
                  <PixelStrip strip={decorStrip("bag")} scale={s} />
                </span>
              )}
              <span className="home-pet__shadow" style={{ width: (look.stage === "baby" || egg ? 18 : 24) * s, height: 3 * s, bottom: (SPRITE_H - FEET - 2) * s }} />
              <button type="button" className="home-pet__body" disabled={arranging} aria-label={egg ? (state.evolveReady ? "Help the egg hatch" : "Warm the egg") : `Pet ${name}`} onClick={onPet}>
                {reaction?.still !== undefined ? <PixelStrip strip={poseStill(look, reaction.anim, reaction.still)} scale={s} /> : <PixelSprite look={look} anim={anim} take={reaction ? -reaction.key : walking ? -1 : act.take} scale={s} style={mirrored ? { transform: "scaleX(-1)" } : undefined} />}
              </button>
              {reaction?.fx && <Effects key={"fx" + reaction.key} fx={reaction.fx} />}
              {asleep && (
                <span className="home-zzz" style={{ top: (head + 2) * s }} aria-hidden="true">
                  {act.dream ? (
                    <span className="home-dream">
                      <PixelItem id={speciesInfo(look.species).favorite} scale={Math.max(2, s - 1)} />
                    </span>
                  ) : (
                    <>
                      <i>z</i>
                      <i>z</i>
                      <i>Z</i>
                    </>
                  )}
                </span>
              )}
              {!reaction && look.radiant && rest === "idle" && <Sparkles />}
              {says && !hush && !arranging && !arriving && !crossing && !stays.some((g) => g.says) && (
                <div className="home-say" key={says} role="status" data-stay={stay || !!reaction?.line || undefined} style={{ bottom: (SPRITE_H - head + 3 + sayUp) * s }}>
                  <SpeechBubble>{says}</SpeechBubble>
                </div>
              )}
            </div>}
            {!egg && l.bowl && (
              <OnFloor room={room} x={l.bowl.x} y={l.bowl.y} w={16} h={9} className="home-bowl">
                <PixelStrip strip={decorStrip("bowl")} scale={s} />
                {meal && (
                  <span key={meal.key} className={cx("home-bowl__food", meal.step === "eat" && "is-eaten")} onAnimationEnd={(e) => e.animationName === "pk-room-drop" && meal.step === "drop" && onMeal?.("walk")}>
                    <PixelItem id={meal.food} scale={s} />
                  </span>
                )}
              </OnFloor>
            )}
            {onPlate && (
              <OnFloor room={room} x={l.later.plate.x} y={l.later.plate.y} w={24} h={22} className="home-plate">
                <GuestPlate scale={s} food={guests.plate?.food} onPick={onPlate} disabled={arranging} label={guests.plate ? `The plate for friends: ${foodById(guests.plate.food)!.name}` : "Fill the plate for friends"} />
              </OnFloor>
            )}
            {left(true)}
            {gift && !arranging && (
              <OnFloor room={room} x={l.gift.x} y={l.gift.y} w={16} h={16}>
                <button type="button" className="home-goodie" onClick={gift} aria-label="Open your daily gift">
                  <PixelItem id="gift" scale={s} />
                </button>
              </OnFloor>
            )}
            {chest && !arranging && (
              <OnFloor room={room} x={l.chest.x} y={l.chest.y} w={16} h={16}>
                <button type="button" className="home-goodie" onClick={chest.open} aria-label={chest.label}>
                  <PixelItem id="chest" scale={s} />
                </button>
              </OnFloor>
            )}
            {burst && from && (
              <OnFloor room={room} x={from.x} y={from.y - 8} w={0} h={0} className="home-burst">
                <RewardBurst take={burst.key} text={burst.text} />
              </OnFloor>
            )}
            {children?.(room, l)}
          </>
        );
      }}
    </HomeStage>
  );
}

function Effects({ fx }: { fx: Fx }) {
  const n = fx === "bubbles" ? 12 : 6;
  return (
    <span className={cx("home-fx", `home-fx--${fx}`)} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ left: `${10 + ((i * 37) % 80)}%`, animationDelay: `${i * 110}ms` }}>
          {fx === "hearts" && <PixelItem id="heart" scale={2} />}
        </i>
      ))}
    </span>
  );
}
const Sparkles = () => (
  <span className="home-fx home-fx--sparkle" aria-hidden="true">
    {[12, 82, 30, 90].map((l, i) => (
      <i key={i} style={{ left: `${l}%`, top: `${[30, 22, 66, 58][i]}%`, animationDelay: `${i * 650}ms` }}>
        <PixelItem id="glow" scale={1} />
      </i>
    ))}
  </span>
);

/* ---------- under the room ---------- */

/** The three bars, small, side by side. One button: the numbers are on the pet's page. */
export function MeterRow({ state, tummy = state.tummy, eating, onOpen }: { state: PetState; /** Shown instead of the real one while a meal is on its way. */ tummy?: number; eating?: boolean; onOpen: () => void }) {
  return (
    <button type="button" className={cx("home-meters", eating && "is-eating")} onClick={onOpen} aria-label={`Tummy ${Math.round(tummy)}, heart ${Math.round(state.heart)}, glow ${Math.round(state.glow)} out of 100. Open the pet's page`}>
      <Meter size="sm" icon={<PixelItem id="tummy" scale={1} />} label="Tummy" value={tummy} color="var(--px-orange)" low={tummy < 20} />
      <Meter size="sm" icon={<PixelItem id="heart" scale={1} />} label="Heart" value={state.heart} color="var(--px-pink)" />
      <Meter size="sm" icon={<PixelItem id="glow" scale={1} />} label="Glow" value={state.glow} color="var(--px-yellow)" />
    </button>
  );
}

export { PadButton };
