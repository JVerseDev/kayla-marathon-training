import { TOYS } from "../data/petToys";
import { spotOf, type Place, type RoomPlaces } from "../data/petCatalog";
import { pieceBox } from "../design-system/pixel/decor";
import type { HomeLayout } from "../design-system/pixel/home";

/**
 * Where friends sit in the room: at the thing they came for, else somewhere free nearby. Pure, so the tests can fill
 * every room with every friend. Nobody sits on the pet's own spot, on each other, on the plate or on the bowl if it can
 * be helped, and the corner buttons stay clear.
 */
export interface Seat {
  /** The feet: middle and floor line, in art pixels of the room. */
  x: number;
  y: number;
  /** Faces left. */
  left: boolean;
  /** Sits in this piece: its front goes over them. */
  inside?: Place;
  /** Plays with this piece, which is in its own picture meanwhile. */
  holds?: Place;
  /** Swims: only what's above the water shows. */
  water?: boolean;
  /** Sits up high: no shadow, and no hopping. */
  perch?: boolean;
}
/** Where a rare guest is, whatever stands around (`stands` in the yard's layout). */
const RARE_SPOT: Record<string, string> = { karl: "fence", duck: "swim", otter: "swim", owl: "branch", tortoise: "grass", mayor: "gate", horang: "pair", kkachi: "pair", hana: "whisper", baek: "whisper", nacho: "lawn", pooh: "lawn" };
/** The second of two who come together stands in the second place. */
const SECOND = new Set(["kkachi", "baek"]);
/** Where the royal couple goes when their place is taken. */
const INSTEAD: Record<string, string> = { pair: "whisper" };
/** Room that's taken before anybody sits down: its middle, the line it stands on, and its size. */
export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Anyone takes about this much room, from the feet up. */
export const BODY = { w: 34, h: 42 };
interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x0: x - w / 2, x1: x + w / 2, y0: y - h, y1: y });
export const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
export const bodyBox = (p: { x: number; y: number }) => box(p.x, p.y, BODY.w, BODY.h);

export function seatsFor(l: HomeLayout, room: RoomPlaces, who: Array<{ thing?: string; friend?: string; /** A gift left behind, much smaller. */ gift?: boolean }>, keep: Spot[] = []): Seat[] {
  const edge = 17;
  const places = (Object.keys(room) as Place[]).filter((p) => l.places[p]);
  const petBox = box(l.pet.x, l.pet.y, 36, 44);
  const plate = box(l.later.plate.x, l.later.plate.y, 24, 16);
  const bowl = l.bowl ? box(l.bowl.x, l.bowl.y, 16, 12) : box(-99, -99, 1, 1);
  // The buttons for sound and the close-up lie over the front corners.
  const low = l.h - 30;
  const deep = l.h - l.floor >= 92;
  const free: Array<[x: number, y: number]> = [
    [19, l.floor + 38], [l.w - 19, l.floor + 38],
    ...(deep ? ([[21, low], [l.w - 21, low], [l.pet.x - 32, l.h - 12], [l.pet.x + 32, l.h - 12], [l.pet.x, l.h - 8]] as Array<[number, number]>) : ([[l.pet.x - 30, l.h - 8], [l.pet.x + 30, l.h - 8]] as Array<[number, number]>)),
  ];
  const taken: Box[] = keep.map((k) => box(k.x, k.y, k.w, k.h));
  const blocked = (s: { x: number; y: number }) => keep.some((k) => overlap(box(k.x, k.y, k.w, k.h), bodyBox(s)) > 260);
  const out: Seat[] = new Array(who.length);
  const put = (i: number, s: Seat) => {
    out[i] = s;
    taken.push(who[i].gift ? box(s.x, s.y, 14, 14) : bodyBox(s));
  };
  const at = who.map(({ thing }) => {
    const place = places.find((p) => room[p] === thing);
    const b = place && thing ? pieceBox(l, place, thing) : undefined;
    return { place, b, toy: thing ? TOYS[thing] : undefined };
  });
  who.forEach((w, i) => {
    const place = (w.friend && RARE_SPOT[w.friend]) || w.thing || "";
    const second = w.friend && SECOND.has(w.friend) ? 1 : 0;
    const usual = l.stands?.[place]?.[second];
    const stand = usual && !usual.water && !usual.perch && blocked(l.stands![place].length > 1 ? { x: (l.stands![place][0].x + l.stands![place][1].x) / 2, y: usual.y } : usual) ? l.stands?.[INSTEAD[place] ?? ""]?.[second] : usual;
    // A gift is left on the ground below, never in the water or up a tree.
    if (stand && !(w.gift && (stand.water || stand.perch))) put(i, { left: false, ...stand });
  });
  // Whoever sits in or on something has no choice, so they go first.
  who.forEach((w, i) => {
    const { place, b, toy } = at[i];
    if (out[i] || w.gift || !place || !b || !toy || (toy.how !== "in" && toy.how !== "on")) return;
    put(i, { x: Math.round(b.x + b.w / 2) + (toy.dx ?? 0), y: b.y + b.h - (toy.up ?? 0), left: false, inside: toy.how === "in" ? place : undefined });
  });
  who.forEach((w, i) => {
    if (out[i]) return;
    const { place, b, toy } = at[i];
    const mid = b ? Math.round(b.x + b.w / 2) : l.pet.x;
    const spots: Array<Seat & { near: number }> = free.map(([x, y]) => ({ x, y, left: mid < x, near: 6 }));
    const onFloor = b && place && ["toy", "corner"].includes(spotOf(place));
    if (b && onFloor && toy) {
      const gap = toy.away ?? Math.round(b.w / 2) + 14;
      ([-1, 1] as const).forEach((s) => spots.push({ x: mid + s * gap, y: Math.min(l.h - 8, b.y + b.h + (b.w > 30 ? 8 : 0)), left: s > 0, near: 0, holds: toy.how === "with" ? place : undefined }));
    }
    // Something big to stand in front of, a little to its side.
    if (b && onFloor) spots.push({ x: mid + (mid < l.pet.x ? -4 : 4), y: Math.min(l.h - 6, b.y + b.h + 12), left: mid > l.pet.x, near: 3 });
    const size = w.gift ? 14 : BODY.w;
    const cost = (s: Seat & { near: number }) => {
      const me = w.gift ? box(s.x, s.y, 14, 14) : bodyBox(s);
      const corner = s.y > low + 2 && (s.x < 26 + size / 2 || s.x > l.w - 26 - size / 2) ? 400 : 0;
      return overlap(me, petBox) * 3 + taken.reduce((t, x) => t + overlap(me, x) * 2, 0) + (overlap(me, plate) + overlap(me, bowl)) * 1.5 + corner + s.near * 12 + Math.abs(s.x - mid) * 0.6;
    };
    const lo = w.gift ? 9 : edge;
    const best = spots.map((s) => ({ ...s, x: Math.max(lo, Math.min(l.w - lo, s.x)) })).sort((p, q) => cost(p) - cost(q))[0];
    const { near: _, ...seat } = best;
    put(i, seat);
  });
  return out;
}

/** Where friends stand to look at the sky: at both sides and in front, so the two by the fence and the pet can be seen. */
export function watchSpots(l: HomeLayout, n: number): Seat[] {
  const { w, h, pet } = l;
  const deep = h - pet.y >= 66;
  const spots: Array<[number, number]> = [
    [20, pet.y - 2], [w - 20, pet.y - 2],
    ...((deep ? [[w * 0.25, pet.y + 30], [w * 0.75, pet.y + 30], [20, pet.y + 46], [w - 20, pet.y + 46], [w * 0.5, pet.y + 48]] : [[w * 0.27, h - 8], [w * 0.73, h - 8]]) as Array<[number, number]>),
  ];
  return spots.slice(0, n).map(([x, y]) => ({ x: Math.round(x), y: Math.round(y), left: x > w / 2 }));
}

/** Where guests stand at a party: a row along the wall, some at the sides, the rest in front. The pet and its cake keep the middle, and `two` people the wall behind them. */
export function partySpots(l: HomeLayout, n: number, two?: boolean): Seat[] {
  const { w, h, floor } = l;
  const front = Math.min(h - 6, floor + 72);
  const wall: Array<[number, number]> = two ? [] : [[w * 0.31, floor + 9], [w * 0.63, floor + 10]];
  const spots: Array<[number, number]> = [
    [w * 0.13, floor + 14], [w * 0.87, floor + 14], ...wall,
    [18, floor + 38], [w - 18, floor + 38], [w * 0.3, front], [w * 0.72, front],
    // On a tall screen the two who stood by the wall find a place in front instead.
    ...((two && h - front >= 26 ? [[w * 0.13, front + 22], [w * 0.87, front + 22]] : []) as Array<[number, number]>),
  ];
  if (two) n = Math.min(n, spots.length);
  return Array.from({ length: n }, (_, i) => spots[i % spots.length]).map(([x, y]) => ({ x: Math.round(x), y: Math.round(y), left: x > w / 2 }));
}
