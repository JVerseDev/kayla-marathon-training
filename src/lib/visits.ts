import { NEIGHBOR_LOOK } from "../design-system/pixel/neighbors";
import { FRIENDS, friendById, visitsFor, type Friend } from "../data/petFriends";
import { HOME_ROOM, KIBBLE, accessoryById, decorById, foodById, isFree, keepsPlace, sceneOf, spotOf, type Place, type RoomPlaces, type SceneId } from "../data/petCatalog";
import type { SpeciesId } from "../design-system/pixel/species";
import { homeAt, homeDay, localHour, nextDay } from "./homeTime";
import type { Activity, Home, PetEvent } from "./pet";
import type { Arrival } from "./petRoad";
import { DROUGHT, LAST_CALL, RARE_REST, isNewYear, momentFor, skiesOf, skyItem, standing, type RareWorld, type SkyKind } from "./rare";
import { seeded } from "./seeded";
import { raceWeekOf, yardSince } from "./yard";

/**
 * Who drops by. Pure, like lib/pet.ts: worked out from the plate, what stood in the room and the stops reached, so both
 * phones see the same friends without saving anything. Three visiting times a day; who comes is settled when one begins, or
 * when the plate is filled during it, so moving a toy later changes nothing.
 *
 * Collecting a friend's gift writes its visit down (`giftItem`). Everything before the last one collected is read from
 * those, so tuning the numbers below never rewrites who already came.
 *
 * With a yard, some come for what stands out there, for the tree or for the pond. A rare guest (lib/rare.ts) comes on top of
 * the others, one at a time: a couple counts as one. Whoever is called by a dish goes first, and also comes when another
 * rare guest is already there, so nobody buys it for nothing.
 */

/* ---------- tuning ---------- */

export type TimeId = "m" | "a" | "e";
/** Hours in the home's own timezone. */
export const TIMES: Array<{ id: TimeId; name: string; from: number; to: number }> = [
  { id: "m", name: "morning", from: 7, to: 12 },
  { id: "a", name: "afternoon", from: 12, to: 17 },
  { id: "e", name: "evening", from: 17, to: 22 },
];
/** After this hour the plate is for tomorrow: nobody sets out for the last half hour. */
export const LAST_HOUR = 21.5;
/** Never more than this many at once: the room stays readable. */
export const MAX_GUESTS = 3;
/** Chance of [one, two, three] friends, if anyone is interested. */
const CROWD = { kibble: [0.8, 0.28, 0.05], food: [0.95, 0.55, 0.18] };
/** How much a friend wants to come, by how many of its things are there. */
const WANTS = [0, 1, 1.7, 2.3];
/** A neighbor comes by without a reason, now and then. */
const JUST_BECAUSE = 0.035;
/** Someone new is curious. */
const CURIOUS = 2.5;
/** The neighbor that is your pet's cousin. */
const COUSIN = 1.4;
/** It was here a moment ago. */
const AGAIN = 0.35;
/** Food out but nobody came for this many visiting times: then someone does. */
const PATIENCE = 2;
export const MAX_GIFT = 4;
/** What a rare guest leaves: this, or one more. */
const RARE_GIFT = 5;
/** With a yard, how many of those who came for nothing in particular stay outside. */
const STROLL = 0.4;
const MIN = 60000;
const H = 60 * MIN;

/* ---------- shapes ---------- */

export interface Visit {
  /** `2027-01-03m:scout`: one friend comes once in each visiting time. */
  key: string;
  friend: string;
  day: string;
  time: TimeId;
  at: number;
  until: number;
  /** What it came for, if that was a thing at home: a piece, or the yard's `tree` or `pond`. */
  thing?: string;
  /** Which screen it's on. Not written down with its gift: nobody asks later. */
  scene?: SceneId;
  food: string;
  coins: number;
}
export interface Plate {
  food: string;
  at: number;
  by: string;
}
export interface Guests {
  /** Everything up to now, oldest first. */
  visits: Visit[];
  /** In the room right now, by when they came. */
  here: Visit[];
  /** Left by friends who are gone again, not collected yet. */
  gifts: Visit[];
  /** When the next one arrives or leaves, if that's settled already. */
  nextAt?: number;
  /** Friends met, in the order they first came. */
  met: string[];
  /** Finished visits. */
  count: Record<string, number>;
  /** Things you've seen each one use, and who had its favorite food here. */
  used: Record<string, string[]>;
  ate: Set<string>;
  /** Coins from every gift that was collected. */
  earned: number;
  /** Every food that ever went on the plate. */
  plates: string[];
  /** Friends who left their keepsake. */
  keepsakes: string[];
  /** The plate now (after `LAST_HOUR`: tomorrow's), and which day it's for. */
  plate?: Plate;
  plateDay: string;
  /** The weather worth writing down right now, for a rare guest who's waiting for it. */
  sky: SkyKind[];
  /** This visiting time, `2027-03-02m`. */
  slot?: string;
}

/** What a collected gift is saved as: `visit:<key>:<thing or ->:<food>`, its coins in `amount`. */
export const giftItem = (v: Visit) => `visit:${v.key}:${v.thing ?? "-"}:${v.food}`;
export const maxGift = (friend: string) => (friendById(friend)?.group === "rare" ? RARE_GIFT + 1 : MAX_GIFT);
const readGift = (e: PetEvent): Visit | undefined => {
  const [what, when, friend, thing, food] = (e.item ?? "").split(":");
  const m = /^(\d{4}-\d\d-\d\d)([mae])$/.exec(when ?? "");
  if (what !== "visit" || !m || !friendById(friend)) return;
  const at = new Date(e.at).getTime();
  return { key: `${when}:${friend}`, friend, day: m[1], time: m[2] as TimeId, at, until: at, thing: thing && thing !== "-" ? thing : undefined, food: food || KIBBLE.id, coins: Math.max(0, Math.min(maxGift(friend), e.amount ?? 0)) };
};

export interface VisitWorld {
  home: Home;
  /** The pet that lives here now. */
  pet: string;
  species: SpeciesId;
  /** Oldest first. */
  events: PetEvent[];
  arrivals: Arrival[];
  /** What's yours without counting keepsakes: those come from here. */
  owned: Set<string>;
  /** While the pet was away nobody came. */
  away: Array<{ left: number; back?: number }>;
  /** For the rare guests: what everyone did, and the days on which all of you met your goal. */
  activity: Activity[];
  team: Set<string>;
  /** The playground only: the gate is open. */
  gate?: boolean;
  /** The playground only: these come whatever the plate says. */
  invited?: Visit[];
}
/** The day a plate filled at `t` is for. */
export const plateDayAt = (tz: string, t: number) => (localHour(tz, t) >= LAST_HOUR ? nextDay(homeDay(tz, t)) : homeDay(tz, t));

/* ---------- the plate ---------- */

/** Plates by the day they were for. Real food stays; only kibble can be swapped for something better. */
export function platesOf(tz: string, events: PetEvent[]): Map<string, Plate[]> {
  const out = new Map<string, Plate[]>();
  events.forEach((e) => {
    if (e.kind !== "plate" || !e.item || !foodById(e.item)) return;
    const at = new Date(e.at).getTime();
    const day = plateDayAt(tz, at);
    const list = out.get(day) ?? [];
    if (list.length && (list[list.length - 1].food !== KIBBLE.id || e.item === KIBBLE.id)) return;
    out.set(day, [...list, { food: e.item, at, by: e.userId }]);
  });
  return out;
}

/* ---------- who comes ---------- */

const STANDS: Place[] = ["corner", "big2", "toy1", "toy2", "toy3", "sill", "ybig1", "ybig2", "ytoy1", "ytoy2", "ytoy3"];
/** Always there once there's a yard. */
const OUTDOORS = ["tree", "pond"];
/** Of a couple only the first is asked; the other comes along. */
const RARE = FRIENDS.filter((f, i) => f.group === "rare" && !(f.with && FRIENDS.findIndex((x) => x.id === f.with) < i));
const REGULARS = FRIENDS.filter((f) => f.group !== "rare");

export function guestsOf({ home, pet, species, events, arrivals, owned, away, invited, activity, team, gate }: VisitWorld, now: number): Guests {
  const { tz } = home;
  const plates = platesOf(tz, events);
  const today = homeDay(tz, now);
  const plateDay = plateDayAt(tz, now);

  const met: string[] = [];
  const metOn = new Map<string, string>();
  const count: Record<string, number> = {};
  const used: Record<string, string[]> = {};
  const ate = new Set<string>();
  const have = new Set(owned);
  const meet = (v: Visit) => {
    if (!metOn.has(v.friend)) {
      met.push(v.friend);
      metOn.set(v.friend, v.day);
    }
    if (v.thing && !(used[v.friend] ??= []).includes(v.thing)) used[v.friend].push(v.thing);
    if (friendById(v.friend)!.food === v.food) ate.add(v.friend);
  };
  const finish = (v: Visit) => {
    count[v.friend] = (count[v.friend] ?? 0) + 1;
    if (count[v.friend] >= visitsFor(friendById(v.friend)!)) have.add(friendById(v.friend)!.keepsake);
  };

  /* what was collected is written down */
  const order = (v: Visit) => v.day + "mae".indexOf(v.time);
  const collected = new Map<string, Visit>();
  events.forEach((e) => {
    if (e.kind !== "claim") return;
    const v = readGift(e);
    if (v && !collected.has(v.key)) collected.set(v.key, v);
  });
  const book = [...collected.values()].sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : a.at - b.at));
  const last = book[book.length - 1];
  const settled = last ? order(last) : "";
  /** Whose gift was collected without the other one's: they were both here. `coins`: what the other one left. */
  const alongWith = (list: Visit[], coins: (v: Visit, other: string) => number): Visit[] =>
    list.flatMap((v) => {
      const other = friendById(v.friend)!.with;
      const key = `${v.day}${v.time}:${other}`;
      return other && !list.some((x) => x.key === key) ? [{ ...v, key, friend: other, coins: coins(v, other) }] : [];
    });
  const written0 = book.filter((v) => order(v) < settled);
  const visits: Visit[] = [...written0, ...alongWith(written0, () => 0)].sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : 0));
  visits.forEach((v) => {
    meet(v);
    finish(v);
  });

  /* the room as it was, a step at a time */
  const room: RoomPlaces = { ...HOME_ROOM };
  const moves = events.filter((e) => e.kind === "place" && e.item);
  let moved = 0;
  const roomAt = (t: number) => {
    for (; moved < moves.length && new Date(moves[moved].at).getTime() <= t; moved++) setPlace(room, moves[moved].item!, have);
    return room;
  };

  /* every visiting time since then */
  const first = [...plates.keys()].sort()[0];
  const since = yardSince(events, owned);
  const races = new Map<string, boolean>();
  const race = (day: string) => {
    if (!races.has(day)) races.set(day, !!gate || !!raceWeekOf(activity, day));
    return races.get(day)!;
  };
  /* a disguise: something on its face, from one change of clothes to the next */
  const faces = events.filter((e) => e.kind === "equip" && e.petId === pet && e.item?.startsWith("face:")).map((e) => ({ at: new Date(e.at).getTime(), on: accessoryById(e.item!.slice(5))?.slot === "face" }));
  const disguised = (from: number, to: number) => {
    const before = faces.filter((f) => f.at <= from).pop();
    return before?.on ? from : faces.find((f) => f.on && f.at > from && f.at < to)?.at;
  };
  const rareWorld: RareWorld = { home, activity, team, skies: skiesOf(events), race, disguised };
  /** The last day each rare guest was here. */
  const lastDay = new Map<string, string>();
  visits.forEach((v) => lastDay.set(v.friend, v.day));
  const rested = (id: string, day: string, days: number) => {
    const last = lastDay.get(id);
    return !last || last <= nextDay(day, -days);
  };
  const dry = (id: string, day: string) => {
    const from = lastDay.get(id) ?? (since ? homeDay(tz, since) : since === 0 ? "" : day);
    return from <= nextDay(day, -DROUGHT);
  };
  const rareCoins = (day: string, time: TimeId, id: string) => RARE_GIFT + Math.floor(seeded(`rare ${home.id} ${day}${time} ${id} coins`) * 2);
  /** The rare guest of this visiting time, if the moment of one is there. */
  const rareIn = (day: string, time: TimeId, at: number, to: number, food: string, plate: Plate[]): Visit[] => {
    // At New Year the gate is open for the royal couple alone.
    const all = (since !== undefined && at >= since) || race(day);
    if (!all && !isNewYear(day)) return [];
    const then: RoomPlaces = { ...roomAt(at) };
    const list = RARE.flatMap((f) => {
      const mayor = f.id === "mayor";
      if (!all && f.id !== "horang") return [];
      if (!rested(f.id, day, mayor ? 1 : (f.rest ?? RARE_REST))) return [];
      const m = momentFor(f.id, rareWorld, { day, time, from: at, to, drought: dry(f.id, day), plates: plate });
      if (!m || m.at === Infinity) return [];
      let t = Math.max(at, m.at);
      if (m.needs) {
        // What it needs may be put out a little later: then it comes a little later, too.
        const r: RoomPlaces = { ...then };
        let i = moved;
        const upTo = (t: number) => {
          for (; i < moves.length && new Date(moves[i].at).getTime() <= t; i++) setPlace(r, moves[i].item!, have);
        };
        upTo(t);
        while (!standing(r).some(m.needs)) {
          if (i >= moves.length) return [];
          t = new Date(moves[i].at).getTime();
          if (t > to) return [];
          upTo(t);
        }
      }
      if (t > to - LAST_CALL || t > now) return [];
      // The first moment wins, so nobody who already came is swapped for somebody else. At the same time: who you haven't
      // met, then who hasn't been here the longest. The Mayor takes the afternoon.
      const rank = mayor ? (time === "a" ? "0" : "9") : lastDay.has(f.id) ? "2" + lastDay.get(f.id) : "1";
      return [{ f, t, rank }];
    }).sort((a, b) => a.t - b.t || (a.rank < b.rank ? -1 : 1));
    const visit = ({ f, t }: (typeof list)[number]): Visit => {
      const roll = (what: string) => seeded(`rare ${home.id} ${day}${time} ${f.id} ${what}`);
      const come = t + (2 + roll("wait") * 6) * MIN;
      return {
        key: `${day}${time}:${f.id}`, friend: f.id, day, time, food: f.called ? f.food : food, scene: "yard",
        at: Math.round(come), until: Math.round(Math.min(to, come + (1 + roll("stay")) * H)), coins: rareCoins(day, time, f.id),
      };
    };
    const called = list.find((x) => x.f.called);
    const chance = list.find((x) => !x.f.called);
    const guest = called && visit(called);
    const other = chance && visit(chance);
    // Who was here before the dish was put out stays.
    const come = [...(other && (!called || other.at < called.t) ? [other] : []), ...(guest ? [guest] : [])];
    return come.flatMap((v) => [v, ...alongWith([v], (_, id) => rareCoins(day, time, id))]);
  };

  let before = visits.filter((v) => last && v.day === last.day && friendById(v.friend)!.group !== "rare").slice(-MAX_GUESTS).map((v) => v.friend);
  let quiet = 0;
  let next: number | undefined;
  const soon = (t: number) => t > now && (next = Math.min(next ?? Infinity, t));
  if (first)
    for (let day = last && last.day > first ? last.day : first; day <= today; day = nextDay(day)) {
      const plate = plates.get(day);
      if (!plate) continue;
      for (const time of TIMES) {
        const slot = day + "mae".indexOf(time.id);
        if (slot < settled) continue;
        const from = homeAt(tz, day, time.from);
        const to = homeAt(tz, day, time.to);
        const at = Math.max(from, plate[0].at);
        if (at > now) break;
        const written = book.filter((v) => order(v) === slot);
        // Filled at the very end of it: they come next time.
        if (at > to - 30 * MIN && !written.length) continue;
        if (away.some((s) => at >= s.left && at < (s.back ?? Infinity))) continue;
        const food = [...plate].reverse().find((p) => p.at <= at)!.food;
        const start = !met.length;
        const yard = since !== undefined && at >= since;
        const list = choose({ yard, home, species, day, time: time.id, at, late: at > from, to, food, room: roomAt(at), arrivals, met: metOn, before, sure: start || quiet >= PATIENCE, start });
        // Whoever left a gift that was collected was here, even if the numbers above have changed since.
        const all = [...list.map((v) => collected.get(v.key) ? { ...v, ...collected.get(v.key)!, at: v.at, until: v.until } : v), ...written.filter((w) => !list.some((v) => v.key === w.key))].sort((a, b) => a.at - b.at);
        const usual = all.filter((v) => friendById(v.friend)!.group !== "rare");
        before = usual.map((v) => v.friend);
        quiet = usual.length ? 0 : quiet + 1;
        // Once one was written down, no other takes its place; who was called by a dish still comes.
        const noted = all.filter((v) => !usual.includes(v));
        const more = alongWith(noted, (v, id) => rareCoins(v.day, v.time, id));
        const rare = rareIn(day, time.id, at, to, food, plate).filter((v) => !noted.length || friendById(v.friend)!.called || noted.some((x) => x.key === v.key || friendById(x.friend)!.with === v.friend));
        // As worked out, but with the coins that were written down.
        const coming = [...noted, ...more, ...rare.filter((v) => ![...noted, ...more].some((x) => x.key === v.key))].map((v) => {
          const as = rare.find((x) => x.key === v.key);
          return as ? { ...as, coins: v.coins } : v;
        });
        [...usual, ...coming].sort((a, b) => a.at - b.at).forEach((v) => {
          soon(v.at);
          soon(v.until);
          if (v.at > now) return;
          visits.push(v);
          meet(v);
          lastDay.set(v.friend, v.day);
          if (v.until <= now) finish(v);
        });
      }
    }

  /* weather somebody is waiting for */
  const nowIn = TIMES.find((x) => localHour(tz, now) >= x.from && localHour(tz, now) < x.to);
  const slot = nowIn && today + nowIn.id;
  const sky: SkyKind[] = [];
  if (slot && plates.has(today) && (since !== undefined || race(today))) {
    const report = (id: string, kind: SkyKind) => {
      if (!rested(id, today, RARE_REST)) return;
      const seen = [kind, ...(dry(id, today) ? ["gray" as const] : [])].filter((k) => !rareWorld.skies.has(skyItem(slot, k)) && !sky.includes(k));
      sky.push(...seen);
    };
    if (nowIn.id === "m") report("karl", "fog");
    report("duck", "rain");
  }

  invited?.forEach((v) => {
    soon(v.at);
    soon(v.until);
    if (v.at > now || visits.some((x) => x.key === v.key)) return;
    visits.push(v);
    meet(v);
    if (v.until <= now) finish(v);
  });

  return {
    visits,
    here: visits.filter((v) => v.at <= now && v.until > now),
    gifts: visits.filter((v) => v.until <= now && v.coins > 0 && !collected.has(v.key)),
    nextAt: next,
    met,
    count,
    used,
    ate,
    earned: book.reduce((t, v) => t + v.coins, 0),
    plates: [...plates.values()].flat().map((p) => p.food),
    keepsakes: FRIENDS.filter((f) => (count[f.id] ?? 0) >= visitsFor(f)).map((f) => f.id),
    plate: plates.get(plateDay)?.slice(-1)[0],
    plateDay,
    sky,
    slot,
  };
}

/** One `place` event: there's one of each piece, so putting it somewhere else moves it. */
export function setPlace(room: RoomPlaces, item: string, owned: Set<string>) {
  const [place, asked] = item.split(":") as [Place, string];
  // A trophy that has grown since: the new one stands where the old one was put.
  const id = asked?.startsWith("tr-") ? ([1, 2, 3].map((n) => asked.replace(/\d$/, String(n))).find((x) => owned.has(x)) ?? asked) : asked;
  const d = id ? decorById(id) : undefined;
  const outside = sceneOf(place) === "yard";
  if (d && d.spot === spotOf(place) && (isFree(d) || owned.has(id)) && (outside ? owned.has("yard") : !d.outdoor)) {
    (Object.keys(room) as Place[]).forEach((p) => room[p] === id && delete room[p]);
    room[place] = id;
  } else if (!id && !keepsPlace(place)) delete room[place];
}

interface Scene {
  home: Home;
  /** There's a yard, with its tree and its pond. */
  yard: boolean;
  species: SpeciesId;
  day: string;
  time: TimeId;
  /** When it's settled, and when this visiting time ends. */
  at: number;
  to: number;
  /** The plate was filled in the middle of it. */
  late: boolean;
  food: string;
  room: RoomPlaces;
  arrivals: Arrival[];
  met: Map<string, string>;
  before: string[];
  /** Someone comes for certain. */
  sure: boolean;
  /** The very first plate. */
  start: boolean;
}
function choose(s: Scene): Visit[] {
  const roll = (what: string) => seeded(`visit ${s.home.id} ${s.day}${s.time} ${what}`);
  const out = new Set([...Object.values(s.room), ...(s.yard ? OUTDOORS : [])]);
  // Only one friend at a time on each toy; a lawn has room for everyone.
  const stands = new Set([...STANDS.flatMap((p) => s.room[p] ?? []), ...OUTDOORS]);
  const outside = new Set([...(Object.keys(s.room) as Place[]).filter((p) => sceneOf(p) === "yard").map((p) => s.room[p]!), ...OUTDOORS]);
  const reached = new Set(s.arrivals.filter((a) => a.date < s.day).map((a) => a.stop.friend));
  let news = [...s.met.values()].includes(s.day);
  const taken = new Set<string>();
  const list: Visit[] = [];
  const thingsFor = (f: Friend) => [...f.likes, ...(s.yard && f.outdoors ? [f.outdoors] : [])].filter((id) => out.has(id) && !taken.has(id));
  const crowd = s.food === KIBBLE.id ? CROWD.kibble : CROWD.food;
  for (let n = 0; n < MAX_GUESTS; n++) {
    const all = REGULARS.filter((f) => (f.group === "neighbor" || reached.has(f.id)) && !list.some((v) => v.friend === f.id) && !(news && !s.met.has(f.id))).map((f) => {
      const reasons = thingsFor(f).length + Number(f.food === s.food);
      const wants = (reasons ? WANTS[Math.min(3, reasons)] : f.group === "neighbor" ? JUST_BECAUSE : 0) * (s.met.has(f.id) ? 1 : CURIOUS) * (NEIGHBOR_LOOK[f.id]?.species === s.species ? COUSIN : 1) * (s.before.includes(f.id) ? AGAIN : 1);
      return { f, wants };
    });
    const sum = all.reduce((t, x) => t + x.wants, 0);
    const comes = (n === 0 && s.sure) || roll("room" + n) < crowd[n] * (sum / (sum + 0.6));
    if (!comes || !sum) break;
    // The more it wants to, the more likely it's first through the door.
    const { f } = all.filter((x) => x.wants).map((x) => ({ ...x, luck: -Math.log(1 - roll(x.f.id)) / x.wants })).sort((a, b) => a.luck - b.luck)[0];
    const things = thingsFor(f);
    const thing = things[Math.floor(roll("thing" + f.id) * things.length)];
    if (thing && stands.has(thing)) taken.add(thing);
    if (!s.met.has(f.id)) news = true;
    const wait = s.start && !n ? 20000 + roll("wait" + n) * 25000 : s.late ? (3 + roll("wait" + n) * 15 + n * 14) * MIN : roll("wait" + n) * 2.2 * H;
    const at = Math.min(s.to - 25 * MIN, s.at + wait);
    const until = Math.min(s.to, at + (1 + roll("stay" + n) * 2) * H);
    list.push({ key: `${s.day}${s.time}:${f.id}`, friend: f.id, day: s.day, time: s.time, at: Math.round(at), until: Math.round(until), thing, scene: s.yard && (thing ? outside.has(thing) : roll("stroll" + f.id) < STROLL) ? "yard" : "room", food: s.food, coins: (s.food === KIBBLE.id ? 1 : 3) + Math.floor(roll("coins" + n) * 2) });
  }
  return list;
}
