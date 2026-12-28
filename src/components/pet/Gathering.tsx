import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { crowdOf, type YardLayout } from "../../design-system";
import type { RoomSize } from "../../design-system/pocket";
import { FRIENDS } from "../../data/petFriends";
import { seeded } from "../../lib/seeded";
import type { Visit } from "../../lib/visits";
import { voiceOf } from "./GuestBook";
import { Guest, useGuests } from "./Guests";

/* Race week in the yard: everybody you've met comes to cheer. The first time you step out they walk in one after another
   under confetti, once on each phone; for the rest of the week a dozen of them stand around. Only for show: no gifts, no
   coins, so whoever misses it loses nothing. */

/** This many stand around at a time, once the gathering is over. */
const DOZEN = 12;
/** Milliseconds between two friends coming in, and how long everyone is there before some go again. */
const NEXT = 260;
const ALL_HERE = 6500;
export const inCrowd = (friend: string): Visit => ({ key: "crowd:" + friend, friend, day: "", time: "m", at: 0, until: 0, food: "", coins: 0 });
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Who stands around now: others every hour, the same on both phones. */
export function dozenOf(friends: string[], hour: string) {
  if (friends.length <= DOZEN) return friends;
  const some = new Set([...friends].sort((a, b) => seeded(`crowd ${hour} ${a}`) - seeded(`crowd ${hour} ${b}`)).slice(0, DOZEN));
  return friends.filter((id) => some.has(id));
}

export const Confetti = ({ room }: { room: RoomSize }) => (
  <span className="home-confetti" aria-hidden="true">
    {Array.from({ length: 36 }, (_, i) => (
      <i key={i} data-c={i % 6} style={{ left: `${(i * 37 + 5) % 100}%`, width: room.scale * (i % 3 ? 2 : 3), height: room.scale * 2, "--_h": `${room.h * room.scale}px`, "--_n": room.h, "--_x": `${((i % 5) - 2) * 9}px`, animationDelay: `${(i * 210) % 3400}ms` } as CSSProperties} />
    ))}
  </span>
);

export function Gathering({ hat, room, l, friends, hour, big, paused, two, onDone }: { /** Also somebody's birthday. */ hat?: boolean; room: RoomSize; l: YardLayout; /** Everybody who's free: met, and not on a visit of their own. */ friends: string[]; hour: string; /** The first time: they come in one by one. */ big: boolean; paused?: boolean; /** Kayla and Jan among them: the line they stand on, and the ground nobody else takes. */ two?: { y: number; keep: Array<{ x: number; y: number; w: number }>; people: ReactNode }; onDone: () => void }) {
  // In the order of the Guest Book, and in the same spot for as long as you look.
  const all = useMemo(() => (big ? FRIENDS.map((f) => f.id).filter((id) => friends.includes(id)) : dozenOf(friends, hour)), []); // eslint-disable-line react-hooks/exhaustive-deps
  // The dozen who stay are spread out over all the places, so nobody is left standing in a clump.
  const order = useMemo(() => {
    const rest = dozenOf(all, hour);
    const seat = new Map(rest.map((id, i) => [Math.floor((i * all.length) / rest.length), id]));
    const others = all.filter((id) => !rest.includes(id));
    return all.map((_, i) => seat.get(i) ?? others.shift()!);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const spots = crowdOf(l, all.length, two?.keep);
  const [playing, setPlaying] = useState(big && !calm());
  const [n, setN] = useState(playing ? 0 : all.length);
  const [skipped, setSkipped] = useState(false);
  const some = useMemo(() => (playing || !big ? all : dozenOf(all, hour)), [playing]); // eslint-disable-line react-hooks/exhaustive-deps
  const stays = useGuests((playing ? all.slice(0, n) : some).map(inCrowd), !paused && !skipped);
  const end = () => {
    setPlaying(false);
    onDone();
  };
  useEffect(() => {
    if (!playing || paused) return;
    const t = window.setTimeout(() => (n < all.length ? setN(n + 1) : end()), n < all.length ? NEXT : ALL_HERE);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, paused, n]);
  // With less movement they're simply all there, and that's the gathering.
  useEffect(() => {
    if (big && !playing && !skipped) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const folk = stays.stays
    .map((s) => ({ s, seat: spots[order.indexOf(s.v.friend)] }))
    .filter((x) => x.seat)
    .sort((a, b) => a.seat.y - b.seat.y);
  const guest = ({ s, seat }: (typeof folk)[number]) => (
    <Guest key={s.v.key} room={room} s={s} seat={seat} on={!paused} front={seat.y > l.pet.y + 8} play={stays} hat={hat} onHello={() => (stays.hello(s.v.key), voiceOf(s.v.friend))} />
  );
  return (
    <>
      {folk.filter((x) => two && x.seat.y < two.y).map(guest)}
      {two?.people}
      {folk.filter((x) => !two || x.seat.y >= two.y).map(guest)}
      {playing && (
        <>
          <Confetti room={room} />
          <button
            type="button"
            className="home-skip"
            aria-label="Everybody is here"
            onClick={() => {
              setSkipped(true);
              setN(all.length);
              end();
            }}
          />
        </>
      )}
    </>
  );
}
