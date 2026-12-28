import { createStore } from "./store";

/** Pet scenes already watched on this device (never saved to the account, so watching it on one phone leaves it to be watched on the other): `{ [petId]: stage id, or "bye" }`. Each person gets to see each one once. */
const KEY = "sfm27.pet.seen.v1";
const read = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
};
const store = createStore<Record<string, string>>(read());
export const usePetSeen = () => store.use();
/** This phone hasn't shown the egg hatching yet. */
export const missedHatching = (seen: Record<string, string>, petId: string) => (seen[petId] ?? "egg") === "egg";
/** The guide for a new egg (`EggGuide`) opens once for every pet, on each phone. */
const guideOf = (petId: string) => "guide:" + petId;
export const knowsEgg = (seen: Record<string, string>, petId: string) => !!seen[guideOf(petId)];
export const markEggKnown = (petId: string) => markPetSeen(guideOf(petId), "read");
export function markPetSeen(petId: string, what: string) {
  store.set({ ...store.get(), [petId]: what });
  try {
    localStorage.setItem(KEY, JSON.stringify(store.get()));
  } catch {
    /* storage blocked: the scene may play again next time */
  }
}

/**
 * Ribbons this phone has already dropped into the room. Kept as short marks, so a season's worth stays small. `null`:
 * none yet, so the first drop is everything your training earned so far.
 */
const ribbonsOf = (homeId: string) => "ribbons:" + homeId;
const mark = (key: string) => key.replace(/^(\w)\w*:/, "$1").replace(/^(.{11}):(.{4}).*$/, "$1$2");
export function freshRibbons<T extends { key: string }>(seen: Record<string, string>, homeId: string, all: T[]): T[] {
  const known = new Set((seen[ribbonsOf(homeId)] ?? "").split(" "));
  return all.filter((r) => !known.has(mark(r.key)));
}
export const firstRibbons = (seen: Record<string, string>, homeId: string) => seen[ribbonsOf(homeId)] === undefined;
/** Keeps the old marks too: a workout undone and logged again doesn't drop its ribbon twice. */
export const markRibbons = (homeId: string, all: Array<{ key: string }>) => markPetSeen(ribbonsOf(homeId), [...new Set([...(store.get()[ribbonsOf(homeId)] ?? "").split(" "), ...all.map((r) => mark(r.key))])].join(" ").trim());
/** The playground: show them all again. */
export function forgetRibbons(homeId: string) {
  const { [ribbonsOf(homeId)]: _, ...rest } = store.get();
  store.set(rest);
}

/**
 * Friends this phone has introduced, and whose keepsake you've looked at (`<id>+`). Kept without the home's id: friends are
 * the same everywhere, and nobody has two homes.
 */
const FRIENDS = "friends";
const friendMarks = (seen: Record<string, string>) => new Set((seen[FRIENDS] ?? "").split(" "));
export const isIntroduced = (seen: Record<string, string>, id: string) => friendMarks(seen).has(id);
/** Friends with something you haven't looked at: who's new, or whose keepsake just arrived. */
export function newsOf(seen: Record<string, string>, { guests, keepsakes }: { guests: { met: string[] }; keepsakes: string[] }) {
  const known = friendMarks(seen);
  return new Map(guests.met.flatMap((id): Array<[string, { keepsake: boolean }]> => (!known.has(id) ? [[id, { keepsake: false }]] : keepsakes.includes(id) && !known.has(id + "+") ? [[id, { keepsake: true }]] : [])));
}
export const markFriend = (id: string, keepsake = false) => markPetSeen(FRIENDS, [...new Set([...friendMarks(store.get()), id, ...(keepsake ? [id + "+"] : [])])].join(" ").trim());

/** The road as this phone last showed it: how far the pet had walked, and the postcards you've read. */
const ROAD = "road";
export interface RoadSeen {
  miles: number;
  stops: string[];
}
export function roadSeen(seen: Record<string, string>): RoadSeen {
  const [miles, ...stops] = (seen[ROAD] ?? "0").split(" ");
  return { miles: Number(miles) || 0, stops };
}
export function markRoad(change: { miles?: number; stop?: string }) {
  const was = roadSeen(store.get());
  markPetSeen(ROAD, [change.miles ?? was.miles, ...new Set([...was.stops, ...(change.stop ? [change.stop] : [])])].join(" "));
}
/** Stickers this phone has shown in the book (`miles:0`). `undefined`: it hasn't opened the book yet, so nothing in it is news. */
const STICKERS = "stickers";
export const shownStickers = (seen: Record<string, string>) => (seen[STICKERS] === undefined ? undefined : new Set(seen[STICKERS].split(" ")));
export const markStickers = (steps: string[]) => markPetSeen(STICKERS, [...new Set([...(shownStickers(store.get()) ?? []), ...steps])].join(" ").trim());
/** Flowers of the yard's bed this phone has seen grow in, kept as short marks like the ribbons. */
const bedOf = (homeId: string) => "flowers:" + homeId;
export function newFlowers(seen: Record<string, string>, homeId: string, bed: Array<{ key: string }>): string[] {
  const known = new Set((seen[bedOf(homeId)] ?? "").split(" "));
  return bed.filter((f) => !known.has(mark(f.key))).map((f) => f.key);
}
export const markFlowers = (homeId: string, bed: Array<{ key: string }>) => markPetSeen(bedOf(homeId), [...new Set([...(store.get()[bedOf(homeId)] ?? "").split(" "), ...bed.map((f) => mark(f.key))])].join(" ").trim());
/** The race week whose gathering this phone has watched. */
const GATHERED = "gathered";
export const hasGathered = (seen: Record<string, string>, race: string) => seen[GATHERED] === race;
export const markGathered = (race: string) => markPetSeen(GATHERED, race);
/** Birthday parties this phone has watched, and the card it has opened (its event: a changed one is a new one). */
const partyOf = (key: string) => "party:" + key;
const cardOf = (key: string) => "card:" + key;
export const sawParty = (seen: Record<string, string>, key: string) => !!seen[partyOf(key)];
export const markParty = (key: string) => markPetSeen(partyOf(key), "seen");
export const sawCard = (seen: Record<string, string>, key: string, id: string) => seen[cardOf(key)] === id;
export const markCard = (key: string, id: string) => markPetSeen(cardOf(key), id);
/** The new year this phone has welcomed, and the last day it saw Kayla and Jan in the yard. */
const NEW_YEAR = "newyear";
const THEM = "people";
export const sawNewYear = (seen: Record<string, string>, year: number) => Number(seen[NEW_YEAR] ?? 0) >= year;
export const markNewYear = (year: number) => markPetSeen(NEW_YEAR, String(year));
export const sawThem = (seen: Record<string, string>, day: string) => seen[THEM] === day;
export const markThem = (day: string) => markPetSeen(THEM, day);
/** This phone has seen the pet gone: when it's back, it walks in once here too (`Away`). */
export const tripKey = (petId: string) => "trip:" + petId;
/** The last race whose finish line this phone has watched, by its day. */
const FINISH = "finish";
export const sawFinish = (seen: Record<string, string>, race: string) => (seen[FINISH] ?? "") >= race;
export const markFinish = (race: string) => markPetSeen(FINISH, race);
/** How many of its tricks a pet has shown off on this phone. */
const tricksOf = (petId: string) => "tricks:" + petId;
export const tricksShown = (seen: Record<string, string>, petId: string) => Number(seen[tricksOf(petId)]) || 0;
export const markTricks = (petId: string, n: number) => markPetSeen(tricksOf(petId), String(n));
/* The playground: as if this phone had never seen any of it. */
const forget = (key: string) => {
  const { [key]: _, ...rest } = store.get();
  store.set(rest);
};
export const forgetFriends = () => forget(FRIENDS);
export const forgetRoad = () => forget(ROAD);
export const forgetGathering = () => forget(GATHERED);
export const forgetNewYear = () => (forget(NEW_YEAR), forget(THEM));
export const forgetFinish = () => (forget(FINISH), forget(THEM));
export const forgetThem = () => forget(THEM);
export const forgetFlowers = (homeId: string) => forget(bedOf(homeId));
export const forgetStickers = () => forget(STICKERS);
export const forgetTricks = (petId: string) => forget(tricksOf(petId));
export const forgetParties = () => store.set(Object.fromEntries(Object.entries(store.get()).filter(([k]) => !/^(party|card):/.test(k))));
