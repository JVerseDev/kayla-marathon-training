import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PixelStrip, cx, decorStrip, guestStrip, type FriendAnim, type HomeLayout } from "../../design-system";
import { NEIGHBOR_LOOK } from "../../design-system/pixel/neighbors";
import { SPRITE_H, SPRITE_TOP, SPRITE_W } from "../../design-system/pixel/species";
import { SpeechBubble, type RoomPieces, type RoomPlace, type RoomSize } from "../../design-system/pocket";
import { friendById, talksOf } from "../../data/petFriends";
import { TOYS } from "../../data/petToys";
import { seatsFor, type Seat, type Spot } from "../../lib/seats";
import type { SceneId } from "../../data/petCatalog";
import type { Visit } from "../../lib/visits";
import { OnFloor } from "./Home";

/* Friends in the room. Who's here is worked out in lib/visits.ts and where they sit in lib/seats.ts; this lets them walk
   in, play, say hello and walk out again. What they leave waits on the floor until somebody taps it. */

const FEET = SPRITE_TOP + 42;
const MID = SPRITE_W / 2;
/** Gifts shown on the floor at once. The rest wait in the wallet. */
const GIFTS = 3;
const HELLO = 2800;
/** Crowns and antlers: what they say goes above those. */
const TALL: Record<string, number> = { horang: 10, kkachi: 10, elk: 8, mayor: 6 };

export interface Stay {
  v: Visit;
  phase: "in" | "here" | "out";
  anim: FriendAnim;
  /** Changes for every new movement, so it starts from its first frame. */
  take: number;
  /** What it's saying, and who answers what when it's done. */
  says?: string;
  then?: [friend: string, text: string];
}
const wave = (s: Stay, says: string, then?: Stay["then"]): Stay => ({ ...s, anim: "wave", take: s.take + 1, says, then });
const quiet = (s: Stay): Stay => ({ ...s, says: undefined, then: undefined });
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The animal's own move for the thing it came for: neighbors know all of them. */
const moveFor = (v: Visit) => (v.thing ? TOYS[v.thing]?.moves[0] : undefined);
const strip = (s: Stay, hat?: boolean) => guestStrip(s.v.friend, s.phase === "here" ? s.anim : "walk", moveFor(s.v), hat);

/** The screen a friend or its gift is on. When the gate has closed again, what was left outside waits indoors. */
export const sceneFor = (v: Visit, open: boolean): SceneId => (open ? (v.scene ?? "room") : "room");

const ESCORT = "escort:";
const isEscort = (v: Visit) => v.key.startsWith(ESCORT);
/** Not a visit of its own: it brings the pet to the door, leaves nothing and counts for nothing. */
export const escort = (friend: string): Visit => ({ key: ESCORT + friend, friend, day: "", time: "m", at: 0, until: 0, food: "", coins: 0 });

/** Keeps track of who's in the room. `on`: somebody is looking, so friends really walk in and out. */
export function useGuests(here: Visit[], on: boolean) {
  // Friends are simply there when you come in. Whoever brings the pet home walks in with it.
  const [stays, set] = useState<Stay[]>(() => here.map((v, i) => ({ v, phase: isEscort(v) && !still() ? "in" : "here", anim: i % 2 ? "stand" : "play", take: 0 })));
  const ids = here.map((v) => v.key).join();
  const first = useRef(true);
  /** How often each one was greeted: a new line every time. */
  const greeted = useRef<Record<string, number>>({});
  useEffect(() => {
    if (first.current) return void (first.current = false);
    const walk = on && !still();
    set((old) => [
      ...old.flatMap((s): Stay[] => {
        const now = here.find((v) => v.key === s.v.key);
        return now ? [{ ...s, v: now, phase: s.phase === "out" ? "here" : s.phase }] : walk && s.phase !== "out" ? [{ ...quiet(s), phase: "out" }] : [];
      }),
      ...here.filter((v) => !old.some((s) => s.v.key === v.key)).map((v): Stay => ({ v, phase: walk ? "in" : "here", anim: "play", take: 0 })),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
  const change = (key: string, to: (s: Stay) => Partial<Stay> | null) =>
    set((old) =>
      old.flatMap((s) => {
        if (s.v.key !== key) return [s];
        const c = to(s);
        return c ? [{ ...s, ...c }] : [];
      }),
    );
  return {
    stays,
    /** The walk is over: it's here, or gone. */
    walked: (key: string) => change(key, (s) => (s.phase === "out" ? null : s.phase === "in" ? { phase: "here", anim: "play", take: s.take + 1 } : {})),
    /** The movement is over: on to the next. */
    next: (key: string) => {
      const move = (s: Stay): Stay => {
        const busy = !!s.v.thing;
        const r = Math.random();
        const anim: FriendAnim = s.anim === "stand" ? (r < (busy ? 0.7 : 0.3) ? "play" : r > 0.9 ? "rest" : "stand") : "stand";
        return { ...quiet(s), anim, take: s.take + 1 };
      };
      set((old) => {
        const then = old.find((s) => s.v.key === key)?.then;
        return old.map((s) => (s.v.key === key ? move(s) : then && s.v.friend === then[0] && s.phase === "here" ? wave(s, then[1]) : s));
      });
    },
    /** One at a time: whoever spoke before is quiet again. */
    hello: (key: string) => {
      const friend = stays.find((s) => s.v.key === key && s.phase === "here")?.v.friend;
      if (!friend) return;
      const all = talksOf(friend);
      const mine = all.filter(([[who]]) => who === friend);
      const n = greeted.current[friend] ?? 0;
      greeted.current[friend] = n + 1;
      const [[, says], answer] = mine[n % mine.length];
      set((old) => old.map((s) => (s.v.key === key ? wave(s, says, answer) : quiet(s))));
    },
  };
}
export type GuestPlay = ReturnType<typeof useGuests>;

/** What friends are doing with the room's pieces right now, for `RoomArt`. */
export function heldBy(stays: Stay[], pieces: RoomPieces) {
  const over: Array<{ place: RoomPlace; from: number }> = [];
  const taken: RoomPlace[] = [];
  stays.forEach(({ v, phase, anim }) => {
    const toy = v.thing ? TOYS[v.thing] : undefined;
    const place = (Object.keys(pieces) as RoomPlace[]).find((p) => pieces[p] === v.thing);
    if (!toy || !place || phase !== "here") return;
    if (toy.how === "in") over.push({ place, from: toy.front ?? 0 });
    // Only neighbors have the toy in their own picture.
    if (toy.how === "with" && NEIGHBOR_LOOK[v.friend] && anim === "play") taken.push(place);
  });
  return { over, taken };
}

/** Everyone's seat: friends first, then the gifts of those who left. */
export function placesOf(l: HomeLayout, pieces: RoomPieces, stays: Stay[], gifts: Visit[], keep?: Spot[]) {
  const left = gifts.slice(-GIFTS);
  const seats = seatsFor(l, pieces, [...stays.map((s) => ({ thing: s.v.thing, friend: s.v.friend })), ...left.map((v) => ({ thing: v.thing, friend: v.friend, gift: true }))], keep);
  return { seats: seats.slice(0, stays.length), parcels: left.map((v, i) => ({ v, seat: seats[stays.length + i] })) };
}

export function Guests({ room, stays, seats, play, on, petLine, hat, onHello }: { /** On a birthday everyone wears one. */ hat?: boolean; room: RoomSize; stays: Stay[]; seats: Seat[]; play: GuestPlay; on: boolean; /** The line the pet stands on: who's nearer to you stands in front of it. */ petLine: number; onHello: (v: Visit) => void }) {
  return (
    <>
      {stays
        .map((s, i) => ({ s, seat: seats[i] }))
        .filter((x) => x.seat)
        .sort((a, b) => a.seat.y - b.seat.y)
        .map(({ s, seat }) => (
          <Guest key={s.v.key} room={room} s={s} seat={seat} on={on} front={seat.y > petLine} play={play} hat={hat} onHello={onHello} />
        ))}
    </>
  );
}

/** How far a swimmer sits in the water, and how much of the box above it can be seen. */
const DEEP = 9;
export function Guest({ room, s, seat, on, front, play, hat, onHello }: { hat?: boolean; room: RoomSize; s: Stay; seat: Seat; on: boolean; front: boolean; play: GuestPlay; onHello: (v: Visit) => void }) {
  const f = friendById(s.v.friend)!;
  const art = strip(s, hat);
  const { key } = s.v;
  const px = room.scale;
  const fromLeft = seat.x < room.w / 2;
  const dist = Math.round(fromLeft ? seat.x + 26 : room.w - seat.x + 26);
  useEffect(() => {
    if (!on || (still() && !s.says)) return;
    // A walk ends by itself (`onAnimationEnd`); this is for a page that was in the background meanwhile.
    const ms = s.phase !== "here" ? dist * 36 + 1500 : s.says ? HELLO : art.n * art.ms * (s.anim === "play" ? 2 : s.anim === "rest" ? 3 : 1);
    const t = window.setTimeout(() => (s.phase === "here" ? play.next(key) : play.walked(key)), ms);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, s.phase, s.take, key]);
  const inward = s.phase === "in" ? fromLeft : !fromLeft;
  // Drawn looking right; at a toy it faces the toy.
  const flip = s.phase === "here" ? seat.left : !inward;
  const by = seat.water ? "water" : seat.perch && s.v.friend !== "karl" ? "air" : undefined;
  const box: CSSProperties = seat.water ? { clipPath: `inset(-60px -60px ${(SPRITE_H - FEET) * px}px -60px)` } : {};
  const say = Math.max(82, Math.min(room.w * px - 82, seat.x * px));
  return (
    <>
      <div className="home-guest__box" style={{ ...box, left: (seat.x - MID) * px, top: (seat.y - FEET) * px, width: SPRITE_W * px, height: SPRITE_H * px, zIndex: front ? 1 : undefined }}>
      <div
        className={cx("home-guest", s.phase !== "here" && `is-${s.phase}`)}
        data-by={by}
        style={{ left: 0, top: (seat.water ? DEEP : 0) * px, width: SPRITE_W * px, height: SPRITE_H * px, "--_down": `${(seat.water ? 34 : 44) * px}px`, "--_from": `${(fromLeft ? -dist : dist) * px}px`, "--_n": dist } as CSSProperties}
        onAnimationEnd={(e) => e.target === e.currentTarget && play.walked(key)}
      >
        {!seat.inside && !seat.water && !seat.perch && <span className="home-pet__shadow" style={{ width: 22 * px, height: 3 * px, bottom: (SPRITE_H - FEET - 2) * px }} />}
        <PixelStrip strip={art} take={s.take} scale={px} style={flip ? { transform: "scaleX(-1)" } : undefined} />
        <button type="button" className="home-guest__tap" style={{ left: (MID - 15) * px, top: (FEET - 38) * px, width: 30 * px, height: 38 * px }} disabled={s.phase !== "here"} aria-label={`Say hello to ${f.short}`} onClick={() => onHello(s.v)} />
      </div>
      </div>
      {s.says && (
        <div className="home-say home-guest__say" key={"say" + s.take} role="status" data-stay style={{ left: say, bottom: (room.h - seat.y + 44 + (TALL[f.id] ?? 0)) * px }}>
          <SpeechBubble>{s.says}</SpeechBubble>
        </div>
      )}
    </>
  );
}

/** Little pouches where friends sat. One tap takes them all. */
export function Parcels({ room, parcels, front, onTake }: { front?: boolean; room: RoomSize; parcels: Array<{ v: Visit; seat: Seat }>; onTake: (from: { x: number; y: number }) => void }) {
  return (
    <>
      {parcels.map(({ v, seat }) => (
        <OnFloor key={v.key} room={room} x={seat.x} y={seat.y} w={14} h={14} className={cx("home-parcel", front && "is-front")}>
          <button type="button" className="home-goodie" onClick={() => onTake(seat)} aria-label={`A gift from ${friendById(v.friend)!.short}`}>
            <PixelStrip strip={decorStrip("parcel")} scale={room.scale} />
          </button>
        </OnFloor>
      ))}
    </>
  );
}
