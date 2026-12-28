import type { AnimId } from "../design-system";
import { ACCESSORY_ART } from "../design-system/pixel/accessories";
import { isDrawn } from "../design-system/pixel/decor";
import { DECOR, PLACES, SPECIES, THEMES, YARD, decorById, sceneOf, spotOf, type SceneId } from "../data/petCatalog";
import type { RaceWeek } from "../lib/yard";
import { STICKERS, type TraitId } from "../data/petGoals";
import type { GameId } from "../data/petGames";
import { FRIENDS, friendById, pairOf } from "../data/petFriends";
import { EVERYDAY_FINDS, STOPS } from "../data/petRoad";
import { duetOn } from "../lib/arcade";
import { addDays, iso, parseISO } from "../lib/dates";
import { commentItem, feedOf } from "../lib/feed";
import type { Twist } from "../lib/games/core";
import { PLAYGROUND } from "../lib/mode";
import { LITTLE_ONE, isNamed, type Activity, type Boost, type PetEvent, type World } from "../lib/pet";
import { arrange, boostFor, type TestMood, type Wanted } from "../lib/petTest";
import type { MomentId } from "../lib/petLife";
import { gameOn, roundItem } from "../lib/petPlays";
import { PLAN } from "../lib/plan";
import { birthdayItem, wishItem } from "../lib/birthday";
import { homeDay } from "../lib/homeTime";
import { midnightOf } from "../lib/people";
import { MAX_GUESTS, guestFor, plateTimeAt, type Visit } from "../lib/visits";
import type { WeatherKind } from "../lib/weather";
import { logStore, persist } from "./log";
import { clock, mirrorActivity, myId, petDo, setClock, setSteps, worldOf, worldState } from "./pet";
import { petStore, type PetData } from "./petStore";
import { forgetFinish, forgetFlowers, forgetFriends, forgetGathering, forgetNewYear, forgetParties, forgetRibbons, forgetRoad, forgetStickers, forgetThem, forgetTricks, markNewYear, markPetSeen, markStickers, tripKey } from "./seenPet";
import { createStore } from "./store";
import { pretendWeather } from "./useWeather";

/** The pet playground's controls (see lib/mode.ts). Everything stays in this browser. */

export const START_COINS = 5000;
interface Playground {
  weather: WeatherKind;
  /** A movement to play right away. */
  play?: AnimId;
  /** Something to do in the room right away: a trick, or a toy to play with. */
  ask?: { moment: MomentId; n: number };
  /** The Arcade as if: another day's machine (no ticket needed), this many lights, this twist. `n` counts up to take you there. */
  /** The pet is on this screen, whatever it would like. */
  where?: SceneId;
  /** Counts up to show the race week's gathering again. */
  gather?: number;
  /** Counts up to start a birthday party right away. */
  party?: number;
  arcade?: { today?: GameId; light?: number; twist?: Twist; n: number };
}
const store = createStore<Playground>({ weather: "clear" });
/** Null everywhere but in the playground. */
export const usePlayground: () => Playground | null = PLAYGROUND ? store.use : () => null;

const save = () => persist("playground", () => ({ table: "pets", row: {}, onConflict: "id" }));
const put = (patch: Partial<PetData>) => petStore.set({ ...petStore.get(), ...patch });

const EMPTY: Omit<PetData, "status"> = { home: undefined, pets: [], events: [], activity: [], boost: { coins: START_COINS } };

/** Change some things about the pet; the rest stays as it was in `s`. */
export function setPet(change: Partial<Wanted>, s = worldState(petStore.get())) {
  const d = petStore.get();
  const me = myId()!;
  const now = clock();
  const today = iso(now);
  const old = d.pets[0];
  const species = change.species ?? old?.species ?? "golden";
  const suggested = SPECIES.flatMap((x) => x.names);
  const stage = change.stage ?? s?.stage ?? "junior";
  // A new egg has no name yet. A name of your own stays; a suggested one goes with the animal.
  const keeps = !!old && isNamed(old) && change.stage !== "egg" && (old.species === species || !suggested.includes(old.name));
  const want: Wanted = {
    species,
    name: keeps ? old.name : stage === "egg" ? LITTLE_ONE : SPECIES.find((x) => x.id === species)!.names[0],
    stage,
    mood: s && ["ok", "hungry", "sad", "weak", "leaving", "away"].includes(s.mood) ? (s.mood as TestMood) : "happy",
    ready: false,
    radiant: s?.radiant ?? false,
    muddy: s?.muddy ?? false,
    ...change,
  };
  const world: World = worldOf(d) ?? {
    home: { id: "playground", code: "", tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles", startedOn: today, members: [{ id: me, name: "You", joinedOn: today }] },
    pet: { id: "playground-" + now.getTime(), species, name: want.name, adoptedAt: now.toISOString(), adoptedOn: today },
    events: [],
    activity: [],
    boost: d.boost,
  };
  const coins = s?.coins ?? START_COINS;
  const next = arrange({ ...world, boost: { ...world.boost, owned: [...(s?.owned ?? [])] } }, want, me, now.getTime(), today);
  // No growing-up scene for a stage you picked by hand.
  markPetSeen(next.pet.id, want.stage);
  put({ status: "ready", home: next.home, pets: [next.pet, ...d.pets.slice(1)], events: next.events, activity: next.activity, boost: next.boost });
  mirrorActivity();
  put({ boost: boostFor(worldOf(petStore.get())!, want, coins, now.getTime(), today) });
  save();
}

/** As if the other person already hatched it, fed it and gave it a name, and this phone hasn't been opened since. */
export function hatchedElsewhere() {
  setPet({ stage: "baby" });
  markPetSeen(petStore.get().pets[0].id, "egg");
}

const OTHER = "playground-other";
const ranToday = (): Activity => ({ userId: OTHER, date: iso(clock()), plan: "session", cat: "long", result: "bloom", miles: 8, steps: 6200, doneAt: clock().toISOString() });
/** A pretend second person who did a long run today, to see the screens as they are for two. */
export function setTogether(on: boolean) {
  const { home, activity, events } = petStore.get();
  const s = worldState(petStore.get());
  if (!home || !s || s.departedAt) return;
  const today = iso(clock());
  put({
    home: { ...home, members: [...home.members.filter((m) => m.id !== OTHER), ...(on ? [{ id: OTHER, name: PLAN.partner, joinedOn: today }] : [])] },
    activity: [...activity.filter((a) => a.userId !== OTHER), ...(on ? [ranToday()] : [])],
    events: events.filter((e) => e.userId !== OTHER),
  });
  setPet({ ready: s.evolveReady }, s);
}

export function addCoins(n: number) {
  const { boost } = petStore.get();
  put({ boost: { ...boost, coins: (boost?.coins ?? 0) + n } });
  save();
}

export function addRibbons(n: number) {
  const { boost } = petStore.get();
  put({ boost: { ...boost, ribbons: (boost?.ribbons ?? 0) + n } });
  save();
}

/** The next look at the room drops every ribbon again, as if this phone had never shown them. The second person's long run earns one. */
export function dropRibbons() {
  if (!petStore.get().activity.some((a) => a.cat === "long" && a.result)) setTogether(true);
  const home = petStore.get().home;
  if (home) forgetRibbons(home.id);
}
/** Everything that was collected waits again, in the wallet and the Sticker Book. */
export function fillBasket() {
  put({ events: petStore.get().events.filter((e) => e.kind !== "claim") });
  save();
}

/** Every outfit, also the ones you normally have to earn. */
export function ownEverything() {
  const { boost } = petStore.get();
  put({ boost: { ...boost, owned: Object.keys(ACCESSORY_ART) } });
  save();
}
/** Every room piece that has a drawing, and every theme. Trophies have their own buttons: only one metal at a time. */
export function ownRoom() {
  const { boost } = petStore.get();
  const all = [...DECOR.filter((d) => isDrawn(d.id) && !d.id.startsWith("tr-")).map((d) => d.id), ...THEMES.map((t) => t.id), YARD.id];
  put({ boost: { ...boost, owned: [...new Set([...(boost?.owned ?? []), ...all])] } });
  save();
}
/** A pet from before pets came home again: it left for good, and a new egg can be chosen. */
export function leftForGood() {
  const d = petStore.get();
  if (!d.pets[0]) return;
  put({ pets: [{ ...d.pets[0], departedAt: clock().toISOString() }, ...d.pets.slice(1)] });
  save();
}
export function emptyCloset() {
  const { boost, events } = petStore.get();
  put({ boost: { ...boost, owned: [] }, events: events.filter((e) => !["buy", "trade", "equip"].includes(e.kind)) });
  save();
}

export type Part = "morning" | "afternoon" | "evening" | "night";
const HOUR: Record<Part, number> = { morning: 7.5, afternoon: 14, evening: 21.2, night: 23 };
export const partNow = (): Part => {
  const h = clock().getHours();
  return h >= 22 || h < 7 ? "night" : h < 12 ? "morning" : h < 19 ? "afternoon" : "evening";
};
export function setPart(part: Part) {
  const t = clock();
  t.setHours(Math.floor(HOUR[part]), (HOUR[part] % 1) * 60, 0, 0);
  moveClock(t);
}
function moveClock(t: Date) {
  // Read before the clock moves: going back in time, its past is suddenly still to come.
  const s = worldState(petStore.get());
  setClock(t);
  pretend();
  if (s && !s.departedAt) setPet({ ready: s.evolveReady }, s);
}

const SKY: Record<WeatherKind, [label: string, tempF: number]> = { clear: ["Clear", 68], partly: ["Partly cloudy", 64], cloudy: ["Cloudy", 60], fog: ["Foggy", 56], rain: ["Rain", 54], storm: ["Thunderstorms", 55], snow: ["Snow", 30] };
function pretend() {
  const { weather: kind } = store.get();
  const [label, tempF] = SKY[kind];
  const h = clock().getHours();
  pretendWeather({ kind, label, tempF, night: h < 6 || h >= 19, place: "the playground" });
}
export function setWeather(weather: WeatherKind) {
  store.set({ ...store.get(), weather });
  pretend();
}
export const playMove = (play: AnimId) => store.set({ ...store.get(), play });
export const movePlayed = () => store.set({ ...store.get(), play: undefined });
/** The pet goes and plays with this one. It's put in the room first if it isn't there. */
export function playToy(toy: string) {
  const s = worldState(petStore.get());
  const kind = decorById(toy)!.spot;
  const out = decorById(toy)!.outdoor;
  if (out && !s?.yard.mine) ownYard(true);
  const spots = PLACES.filter((p) => spotOf(p) === kind && (out ? sceneOf(p) === "yard" : sceneOf(p) === "room"));
  if (s && !Object.values(s.room).includes(toy)) {
    const { boost } = petStore.get();
    put({ boost: { ...boost, owned: [...new Set([...(boost?.owned ?? []), toy])] } });
    petDo("place", `${spots.find((p) => !s.room[p]) ?? spots[0]}:${toy}`);
  }
  askFor(`toy:${toy}`);
}
export const askFor = (moment: MomentId) => store.set({ ...store.get(), ask: { moment, n: (store.get().ask?.n ?? 0) + 1 } });
export const setArcade = (change: { today?: GameId; light?: number; twist?: Twist }) => store.set({ ...store.get(), arcade: { ...store.get().arcade, ...change, n: (store.get().arcade?.n ?? 0) + 1 } });
/** Rounds from past weeks: one on each of the last `weeks` days this game was up, all of them with three stars. */
export function wonBefore(weeks: number) {
  const d = petStore.get();
  if (!d.pets[0]) return;
  const today = iso(clock());
  const rounds = Array.from({ length: 7 }, (_, i) => iso(addDays(parseISO(today), -1 - i))).flatMap((first) => Array.from({ length: weeks }, (_, w) => iso(addDays(parseISO(first), -7 * w))));
  const had = worldState(d)?.coins ?? 0;
  put({ events: [...d.events.filter((e) => !e.id.startsWith("test-won")), ...rounds.map((day): PetEvent => ({ id: `test-won-${day}`, petId: d.pets[0].id, userId: myId()!, kind: "play", item: roundItem(gameOn(day).id, 200, 1, true), at: `${day}T18:00:00.000Z`, day }))] });
  addCoins(had - (worldState(petStore.get())?.coins ?? 0));
}
export const noTrophies = () => (put({ events: petStore.get().events.filter((e) => e.kind !== "play" && e.kind !== "arcade") }), save());
/** Goes to the coming Sunday, with the bar one good round from full. `alone`: you filled it, and the other one hasn't played yet. */
export function sundayDuet(alone = false) {
  const now = clock();
  const sunday = addDays(now, (7 - now.getDay()) % 7);
  sunday.setHours(14, 0, 0, 0);
  if (now.getDay()) moveClock(sunday);
  const d = petStore.get();
  const world = worldOf(d);
  const bar = world && duetOn(world, iso(clock()));
  const need = bar ? bar.goal - bar.total - (alone ? 0 : 12) : 0;
  if (need > 0) put({ events: [...d.events, { id: `test-duet-${now.getTime()}`, petId: d.pets[0].id, userId: d.home!.members.length > 1 && !alone ? OTHER : myId()!, kind: "play", item: roundItem("trail", need, 1, false), at: clock().toISOString(), day: iso(clock()) }] });
  save();
}

/* ---------- the Sticker Book, tricks and personality ---------- */

/** This level, whatever it grew. `undefined`: back to its own. It shows off its newest trick again. */
export function setLevel(level?: number) {
  const pet = petStore.get().pets[0];
  if (pet) forgetTricks(pet.id);
  setBoost({ level });
}
export const setTrait = (trait?: TraitId) => setBoost({ trait });
export const setQuests = (quests?: "half" | "done") => {
  put({ events: petStore.get().events.filter((e) => !e.item?.startsWith("quest:")) });
  setBoost({ quests });
};
const isSticker = (e: PetEvent) => e.kind === "claim" && !!e.item?.startsWith("sticker:");
/**
 * Every sticker at this step. `empty`: none yet. `loose`: earned, nobody stuck them on. `new`: the other phone did.
 * `full`: all three steps, one from each time it grew.
 */
export function setStickers(how: "empty" | "loose" | "new" | "full" | "own") {
  const d = petStore.get();
  const pet = d.pets[0];
  if (!pet) return;
  const grown = d.events.filter((e) => e.petId === pet.id && e.kind === "evolve").sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const steps = how === "full" ? 3 : how === "new" ? 1 : 0;
  const stuck = grown.length ? STICKERS.flatMap((s) => s.at.slice(0, steps).map((_, i): PetEvent => ({ ...grown[Math.min(i, grown.length - 1)], id: `test-sticker-${s.id}-${i}`, userId: OTHER, kind: "claim", item: `sticker:${s.id}:${i}` }))) : [];
  const had = worldState(d)?.coins ?? 0;
  forgetStickers();
  if (how === "new") markStickers(["none"]);
  put({ events: [...d.events.filter((e) => !isSticker(e)), ...stuck] });
  setBoost({ stickers: { empty: 0, loose: 1, new: 1, full: 3, own: undefined }[how] });
  addCoins(had - (worldState(petStore.get())?.coins ?? 0));
}

/* ---------- friends and the road ---------- */

const guestsNow = () => worldState(petStore.get())?.guests;
const setBoost = (patch: Partial<Boost>) => {
  put({ boost: { ...petStore.get().boost, ...patch } });
  save();
};
/** A visit on a day long ago in the books, so it never gets in the way of the real ones. */
function visit(friend: string, n: number, at: number, until: number, coins: number): Visit {
  const f = friendById(friend)!;
  const room = Object.values(worldState(petStore.get())?.room ?? {});
  const day = iso(addDays(parseISO("2001-01-01"), n));
  return { key: `${day}m:${friend}`, friend, day, time: "m", at, until, thing: f.likes.find((id) => room.includes(id)), food: f.food ?? "-", coins, scene: f.group === "rare" ? "yard" : undefined };
}
/** It walks in, or out again if it's here. A fourth one sends the first home. */
export function inviteFriend(friend: string) {
  const old = petStore.get().boost?.visits ?? [];
  const now = clock().getTime();
  const rare = friendById(friend)!.group === "rare";
  // They only come to the yard.
  if (rare && !worldState(petStore.get())?.yard.open) ownYard(true);
  const here = (guestsNow()?.here ?? []).filter((v) => (friendById(v.friend)!.group === "rare") === rare);
  const stays = here.some((v) => v.friend === friend);
  // One rare guest at a time, and a couple is one.
  const go = stays ? pairOf(friend).map((f) => f.id) : rare ? here.map((v) => v.friend) : here.length >= MAX_GUESTS ? [here[0].friend] : [];
  const next = old.map((v) => (go.includes(v.friend) && v.until > now ? { ...v, until: now } : v));
  if (!stays) pairOf(friend).forEach((f, i) => next.push(visit(f.id, old.length + i, now, now + 2 * 36e5, 3)));
  setBoost({ visits: next });
}
/** Everyone has been here five times. */
export function fillBook() {
  const old = petStore.get().boost?.visits ?? [];
  const now = clock().getTime();
  setBoost({ visits: [...old, ...FRIENDS.flatMap((f) => [f.likes[0] ?? "", "", "", "", ""].map((thing, i) => ({ ...visit(f.id, old.length + FRIENDS.indexOf(f) * 5 + i, now - 864e5, now - 8e7, 0), thing: thing || undefined })))] });
}
export function leaveGifts() {
  const old = petStore.get().boost?.visits ?? [];
  const now = clock().getTime();
  const met = FRIENDS.slice(0, 3);
  setBoost({ visits: [...old, ...met.map((f, i) => visit(f.id, old.length + i, now - 72e5, now - 1000, 3 + (i % 2)))] });
}
/** Nobody has ever been here, on this phone either. */
export function emptyBook() {
  put({ events: petStore.get().events.filter((e) => e.kind !== "plate" && !e.item?.startsWith("visit:")) });
  forgetFriends();
  setBoost({ visits: [], emptied: clock().getTime() });
}
/** Goes on, an hour at most at a time, to just before somebody (or this friend) walks in, so you see it happen. */
function untilSomeone(friend?: string) {
  let t = clock().getTime();
  for (let i = 0; i < 200; i++) {
    const g = guestsNow();
    if (!g) return;
    const next = g.nextAt && g.nextAt - t < 36e5 ? g.nextAt : undefined;
    t = next ? next + 500 : t + 36e5;
    moveClock(new Date(t));
    if (next && guestsNow()?.here.some((v) => v.at === next && (!friend || v.friend === friend))) return moveClock(new Date(next - 1500));
  }
}
/** The next one to walk in, for a toy or for what's on the plate. */
export const nextVisit = () => untilSomeone();
/** Its own food on the plate, as if you had just bought it: whatever stood there is gone. */
export function serve(friend: string) {
  const food = friendById(friend)!.food;
  const s = worldState(petStore.get());
  if (!food || !s) return;
  const { tz } = petStore.get().home!;
  const slot = JSON.stringify(s.guests.plateFor);
  put({ events: petStore.get().events.filter((e) => e.kind !== "plate" || JSON.stringify(plateTimeAt(tz, new Date(e.at).getTime(), "")) !== slot) });
  petDo("plate", food);
  untilSomeone(friend);
}
/** Who can be called with food right now. */
export const canServe = (friend: string) => {
  const s = worldState(petStore.get());
  const g = s && friendById(friend)!.food ? guestFor(friendById(friend)!.food!, s) : undefined;
  return !!g && !g.not;
};
/** Goes to the moment a rare guest comes, by the real rules: the right day and its dish, or something on the pet's face. */
export function rareMoment(what: "newyear" | "friday" | "disguise" | "honey") {
  if (what !== "newyear") ownYard(true);
  const t = clock();
  if (what === "newyear") {
    t.setMonth(0, 4);
    if (t < clock()) t.setFullYear(t.getFullYear() + 1);
  }
  if (what === "friday") t.setDate(t.getDate() + ((5 - t.getDay() + 7) % 7));
  t.setHours(what === "friday" || what === "disguise" ? 18 : 14, 0, 0, 0);
  moveClock(t);
  const [friend, food] = { newyear: ["horang", "tteokguk"], friday: ["nacho", "elote"], disguise: ["hana", ""], honey: ["pooh", "honeypot"] }[what];
  // As if it hadn't been here for a while.
  const drop = (e: PetEvent) => (e.kind === "plate" && (e.day === iso(t) || e.item === food)) || (e.kind === "equip" && !!e.item?.startsWith("face:")) || (e.kind === "claim" && pairOf(friend).some((f) => e.item?.startsWith("visit:") && e.item.includes(`:${f.id}:`)));
  put({ events: petStore.get().events.filter((e) => !drop(e)) });
  if (what === "disguise") {
    setBoost({ owned: [...new Set([...(petStore.get().boost?.owned ?? []), "glasses"])] });
    petDo("equip", "face:glasses");
  }
  if (food) petDo("plate", food);
  untilSomeone(friend);
}
/** New Year at home: ten seconds before midnight, the welcome once more, or the days with Kayla and Jan in the yard. */
export function newYear(what: "count" | "again" | "eve" | "night" | "day") {
  const { tz } = petStore.get().home!;
  const now = clock().getTime();
  // On the first days of January it's this one, else the next.
  const day = homeDay(tz, now);
  const year = Number(day.slice(0, 4)) + (day.slice(5) <= "01-03" ? 0 : 1);
  const midnight = midnightOf(tz, year);
  const H = 36e5;
  forgetNewYear();
  if (what !== "count" && what !== "again") markNewYear(year);
  moveClock(new Date(midnight + { count: -10000, again: 0.2 * H, eve: -9 * H, night: -2.5 * H, day: 14 * H }[what]));
}
/** The yard is yours, or for sale again. */
export function ownYard(on: boolean) {
  const { boost, events } = petStore.get();
  if (!on) put({ events: events.filter((e) => !(e.kind === "buy" && e.item?.startsWith(YARD.id))) });
  setBoost({ owned: [...(boost?.owned ?? []).filter((id) => id !== YARD.id), ...(on ? [YARD.id] : [])] });
}
/** Race week: the gate is open, bought or not. Another race shows the gathering again. */
export function openGate(gate?: RaceWeek["id"], raceDay?: "today" | "done") {
  forgetGathering();
  forgetFinish();
  setBoost({ gate, raceDay });
  if (gate) store.set({ ...store.get(), gather: (store.get().gather ?? 0) + 1 });
}
/** The pet is on its way home from a friend: it runs in, and Kayla and Jan are there. */
export function comeHome() {
  setPet({ mood: "happy" });
  const [host] = worldState(petStore.get())!.guests.met;
  forgetThem();
  markPetSeen(tripKey(petStore.get().pets[0].id), host ? `away:${host}` : "away");
}
/** Whose birthday it is, how many days from now, and whether the other one wrote a card. Without `who` there's none. */
export function setBirthday(who?: "me" | "other", days = 0, card = false) {
  if (who && petStore.get().home!.members.length < 2) setTogether(true);
  const d = petStore.get();
  const now = clock();
  const date = iso(addDays(now, days));
  // The home is at least as old as the birthday, and has known the date from the start.
  const past = d.home!.startedOn < date ? d.home!.startedOn : date;
  forgetParties();
  const events = d.events.filter((e) => !["birthday", "wish"].includes(e.kind) && !(e.kind === "claim" && e.item?.startsWith("bday:")) && e.item !== "bdaycake");
  if (who) {
    const [id, by] = who === "me" ? [myId()!, OTHER] : [OTHER, myId()!];
    const at = new Date(Math.min(now.getTime() - 1000, parseISO(date).getTime() + 9 * 36e5)).toISOString();
    const say = (kind: "birthday" | "wish", userId: string, item: string): PetEvent => ({ id: `test-${kind}-${now.getTime()}`, petId: d.pets[0].id, userId, kind, item, at, day: kind === "wish" && days < 0 ? date : past });
    events.push(say("birthday", id, birthdayItem(id, date.slice(5))));
    if (card) events.push(say("wish", by, wishItem({ key: `${date.slice(0, 4)}:${id.slice(0, 8)}` }, "Happy birthday! Every mile is better with you. Cake first, long run later.")));
  }
  put({ home: { ...d.home!, startedOn: past }, events });
  save();
  store.set({ ...store.get(), party: (store.get().party ?? 0) + 1 });
}
export const petIs = (where?: SceneId) => store.set({ ...store.get(), where });
/** This many weeks were finished. All of their flowers grow in when you next step out. */
export function setFlowers(flowers: number) {
  const home = petStore.get().home;
  if (home) forgetFlowers(home.id);
  setBoost({ flowers: flowers || undefined });
}
export const addMiles = (n: number) => setBoost({ miles: Math.max(0, (petStore.get().boost?.miles ?? 0) + n) });
export function toNextStop() {
  const road = worldState(petStore.get())?.road;
  if (road?.next) addMiles(Math.ceil(road.toNext * 10) / 10);
}
export function restartRoad() {
  forgetRoad();
  setBoost({ miles: 0 });
}
/** The next find you don't have, as if you walked far yesterday. */
export function bringFind() {
  const s = worldState(petStore.get());
  const next = [...EVERYDAY_FINDS, ...STOPS.map((x) => x.find)].filter((id) => !s?.owned.has(id));
  if (next.length) setBoost({ owned: [...(petStore.get().boost?.owned ?? []), next[Math.floor(Math.random() * next.length)]] });
}

/** Brings back the daily things: gift, chest, free kibble, cuddles and six game tickets. */
export function freshDay() {
  const today = iso(clock());
  const had = worldState(petStore.get())?.coins ?? 0;
  const drop = ["gift", "chest", "play", "arcade"];
  put({ events: petStore.get().events.filter((e) => !(e.day === today && drop.includes(e.kind))) });
  setPet({});
  // What those paid stays in your pocket.
  addCoins(had - (worldState(petStore.get())?.coins ?? 0));
  setSteps(today, 12500);
}

/** The pretend second person (`setTogether`) finished today's workout and has something to say about your newest entry. */
export function hearFromPartner() {
  const s = worldState(petStore.get());
  if (!s || s.departedAt) setPet({});
  if (!petStore.get().home!.members.some((m) => m.id === OTHER)) setTogether(true);
  const d = petStore.get();
  const me = myId()!;
  const now = clock();
  const today = iso(now);
  const at = now.toISOString();
  if (!d.activity.some((a) => a.userId === OTHER && a.date === today && a.result)) put({ activity: [...d.activity.filter((a) => a.userId !== OTHER || a.date !== today), ranToday()] });
  const world = worldOf(petStore.get())!;
  const entry = feedOf(world, worldState(petStore.get())!, d.pets, me, today).entries.find((e) => e.who !== OTHER);
  const say = (kind: "highfive" | "comment", item: string): PetEvent => ({ id: `test-${kind}-${now.getTime()}`, petId: d.pets[0].id, userId: OTHER, kind, item, at, day: today });
  if (entry) put({ events: [...petStore.get().events, say("highfive", entry.id), say("comment", commentItem(entry.id, "So proud of you!"))] });
  save();
}

/** Back to choosing an egg, the way it starts for real. */
export function startOver() {
  logStore.set({});
  petStore.set({ status: "none", ...EMPTY });
  save();
}

/** First visit: an awake, grown-enough pet and money to spend, instead of an empty page. */
export function openPlayground(firstVisit: boolean) {
  if (!location.hash) location.hash = "#pet";
  pretend();
  if (!firstVisit) return;
  setPart("afternoon");
  setPet({});
}
