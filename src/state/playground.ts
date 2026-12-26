import type { AnimId } from "../design-system";
import { ACCESSORY_ART } from "../design-system/pixel/accessories";
import { SPECIES } from "../data/petCatalog";
import type { GameId } from "../data/petGames";
import { iso } from "../lib/dates";
import { commentItem, feedOf } from "../lib/feed";
import { PLAYGROUND } from "../lib/mode";
import { LITTLE_ONE, isNamed, type Activity, type PetEvent, type World } from "../lib/pet";
import { arrange, boostFor, type TestMood, type Wanted } from "../lib/petTest";
import { PLAN } from "../lib/plan";
import type { WeatherKind } from "../lib/weather";
import { logStore, persist } from "./log";
import { clock, mirrorActivity, myId, setClock, setSteps, worldOf, worldState } from "./pet";
import { petStore, type PetData } from "./petStore";
import { markPetSeen } from "./seenPet";
import { createStore } from "./store";
import { pretendWeather } from "./useWeather";

/** The pet playground's controls (see lib/mode.ts). Everything stays in this browser. */

export const START_COINS = 5000;
interface Playground {
  weather: WeatherKind;
  /** A movement to play right away. */
  play?: AnimId;
  /** A mini-game to try, ticket or not. */
  game?: GameId;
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
    mood: s && ["ok", "hungry", "sad", "weak", "leaving"].includes(s.mood) ? (s.mood as TestMood) : "happy",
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

/** Every outfit, also the ones you normally have to earn. */
export function ownEverything() {
  const { boost } = petStore.get();
  put({ boost: { ...boost, owned: Object.keys(ACCESSORY_ART) } });
  save();
}
export function emptyCloset() {
  const { boost, events } = petStore.get();
  put({ boost: { ...boost, owned: [] }, events: events.filter((e) => e.kind !== "buy" && e.kind !== "equip") });
  save();
}

export type Part = "morning" | "afternoon" | "evening" | "night";
const HOUR: Record<Part, number> = { morning: 7.5, afternoon: 14, evening: 21.2, night: 23 };
export const partNow = (): Part => {
  const h = clock().getHours();
  return h >= 22 || h < 7 ? "night" : h < 12 ? "morning" : h < 19 ? "afternoon" : "evening";
};
export function setPart(part: Part) {
  // Read before the clock moves: going back in time, its past is suddenly still to come.
  const s = worldState(petStore.get());
  const t = clock();
  t.setHours(Math.floor(HOUR[part]), (HOUR[part] % 1) * 60, 0, 0);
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
export const tryGame = (game: GameId) => store.set({ ...store.get(), game });
export const gameClosed = () => store.set({ ...store.get(), game: undefined });

/** Brings back the daily things: gift, chest, free kibble, cuddles and six game tickets. */
export function freshDay() {
  const today = iso(clock());
  const had = worldState(petStore.get())?.coins ?? 0;
  const drop = ["gift", "chest", "play"];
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
