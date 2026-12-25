import { DECOR, KIBBLE, SETS, SPOTS, THEMES, decorById, isFree, speciesInfo, spotOf, type Place } from "../data/petCatalog";
import { LEVEL_XP, STICKERS, TRICKS, claimCoins, stickerById, type StatId, type Sticker, type TraitId } from "../data/petGoals";
import { addDays, diffDays, iso, parseISO } from "./dates";
import { PETS_PER_DAY, STEP_GOAL, freeRestDays, goalMet, isBedtime, localHour, type Activity, type PetEvent, type PetState, type World } from "./pet";
import { played } from "./petPlays";
import { keepsakesFrom, mondayOf } from "./petRoad";
import { seeded } from "./seeded";

/**
 * Levels, stickers, team quests, relays and personality. Pure, like lib/pet.ts.
 * House rules: never ask for more than the plan, rest counts like running, nothing compares the two people, nothing expires.
 */

const ms = (s: string) => new Date(s).getTime();
const MIN = 60000;

/** Everyone's activity since the home started, up to today. */
const since = ({ home, activity }: World, today: string) => activity.filter((a) => a.date >= home.startedOn && a.date <= today);
const worked = (a: Activity) => !!a.result && a.result !== "clover";

/** `relay:40` → 40. */
const score = (e: PetEvent, game: "relay") => (e.kind === "play" && e.item?.startsWith(game + ":") ? Number(e.item.split(":")[1]) || 0 : undefined);

/* ---------- levels ---------- */

export const levelProgress = (xp: number) => (xp % LEVEL_XP) / LEVEL_XP;
export const tricksAt = (level: number) => TRICKS.filter((t) => t.level <= level);

/* ---------- relay ---------- */

export const RELAY_LEGS = 2;
const RELAY_FIRST_TARGET = 16;

export interface Relay {
  day: string;
  /** One leg each, in the order they ran. Someone alone runs both. */
  legs: Array<{ userId: string; score: number }>;
  total: number;
  /** A little under how the team usually does. */
  target: number;
  done: boolean;
  won: boolean;
}
/** Every relay so far, oldest first. */
export function relays({ home, events }: World): Relay[] {
  const solo = home.members.length < 2;
  const by = new Map<string, Relay["legs"]>();
  [...events]
    .filter((e) => score(e, "relay") !== undefined)
    .sort((a, b) => ms(a.at) - ms(b.at) || (a.id < b.id ? -1 : 1))
    .forEach((e) => {
      const legs = by.get(e.day) ?? [];
      if (legs.length < RELAY_LEGS && (solo || !legs.some((l) => l.userId === e.userId))) legs.push({ userId: e.userId, score: score(e, "relay")! });
      by.set(e.day, legs);
    });
  const recent: number[] = [];
  return [...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, legs]) => {
    const total = legs.reduce((s, l) => s + l.score, 0);
    const target = relayTarget(recent);
    const done = legs.length === RELAY_LEGS;
    if (done) recent.push(total);
    return { day, legs, total, target, done, won: done && total >= target };
  });
}
const relayTarget = (totals: number[]) => {
  const last = totals.slice(-5);
  return last.length ? Math.max(4, Math.floor((last.reduce((s, n) => s + n, 0) / last.length) * 0.9)) : RELAY_FIRST_TARGET;
};
/** Today's relay, started or not. */
export function relayOn(world: World, day: string): Relay {
  const all = relays(world);
  return all.find((r) => r.day === day) ?? { day, legs: [], total: 0, target: relayTarget(all.filter((r) => r.done && r.day < day).map((r) => r.total)), done: false, won: false };
}

/* ---------- stickers ---------- */

function stats(world: World, state: PetState, today: string): Record<StatId, number> {
  const { home, pet, events } = world;
  const acts = since(world, today);
  const free = freeRestDays(home, world.activity, today);
  const of = (k: PetEvent["kind"]) => events.filter((e) => e.kind === k);
  const logged = acts.filter(worked);
  const feeds = of("feed");
  const favorite = speciesInfo(pet.species).favorite;
  const pair = home.members.length > 1;
  /** Dates on which every member passes `test`. */
  const together = (test: (a: Activity) => boolean) => {
    if (!pair) return 0;
    const n = new Map<string, number>();
    acts.forEach((a) => test(a) && n.set(a.date, (n.get(a.date) ?? 0) + 1));
    return [...n.values()].filter((v) => v >= home.members.length).length;
  };
  const isRest = (a: Activity) => a.plan === "rest" && (a.date < today || a.result === "clover");
  // Free rest days often have no row of their own.
  const restKeys = new Set([...acts.filter(isRest).map((a) => a.userId + a.date), ...[...free].filter((k) => k.slice(-10) >= home.startedOn)]);
  const restDates = new Map<string, number>();
  restKeys.forEach((k) => restDates.set(k.slice(-10), (restDates.get(k.slice(-10)) ?? 0) + 1));
  const petted = new Map<string, number>();
  of("pet").forEach((e) => petted.set(e.userId + e.day, (petted.get(e.userId + e.day) ?? 0) + 1));
  const games = events.flatMap((e) => played(e) ?? []);
  const done = logged.filter((a) => a.doneAt).map((a) => ({ who: a.userId, date: a.date, at: ms(a.doneAt!) }));
  const snacks = new Map<string, Set<string>>();
  feeds.forEach((e) => e.item && e.item !== KIBBLE.id && snacks.set(e.day + e.item, (snacks.get(e.day + e.item) ?? new Set()).add(e.userId)));
  const spots = new Set(Object.entries(state.room).flatMap(([place, id]) => (id && !isFree(decorById(id)!) ? [spotOf(place as Place)] : [])));
  return {
    baths: of("bath").length,
    equips: of("equip").filter((e) => e.item?.split(":")[1]).length,
    cheers: of("cheer").length,
    letters: of("mail").length,
    placed: of("place").length,
    miles: Math.floor(state.teamMiles + 1e-6),
    sessions: logged.length,
    longs: logged.filter((a) => a.cat === "long").length,
    types: new Set(logged.map((a) => a.cat)).size,
    races: logged.filter((a) => a.cat === "race").length,
    rests: restKeys.size,
    recoveries: logged.filter((a) => a.cat === "recovery").length,
    restTogether: pair ? [...restDates.values()].filter((n) => n >= home.members.length).length : 0,
    tenK: acts.filter((a) => a.steps >= STEP_GOAL).length,
    tenKTogether: together((a) => a.steps >= STEP_GOAL),
    steps: state.teamSteps,
    careDays: new Set([...feeds, ...of("pet"), ...of("bath"), ...of("play")].map((e) => e.day)).size,
    cuddles: [...petted.values()].reduce((s, n) => s + Math.min(PETS_PER_DAY, n), 0),
    favorites: feeds.filter((e) => e.item === favorite && e.petId === pet.id).length,
    foods: new Set(feeds.map((e) => e.item)).size,
    level: state.level,
    teamDays: state.teamDays,
    relays: relays(world).filter((r) => r.done).length,
    gameBest: Math.max(0, ...games.map((g) => g.treats ?? 0)),
    gameKinds: new Set(games.map((g) => g.game)).size,
    postcards: state.road.arrivals.length,
    keepsakes: keepsakesFrom(state.snacks).length,
    sets: SETS.filter((s) => s.items.every((id) => state.owned.has(id))).length,
    themes: THEMES.filter((t) => state.owned.has(t.id)).length,
    spots: SPOTS.filter((s) => spots.has(s)).length,
    inSync: done.some((a, i) => done.some((b, k) => k > i && a.who !== b.who && a.date === b.date && Math.abs(a.at - b.at) <= 10 * MIN)) ? 1 : 0,
    sleepy: of("pet").some((e) => isBedtime(home.tz, ms(e.at))) ? 1 : 0,
    bubbles: of("bath").some((e) => done.some((d) => ms(e.at) >= d.at && ms(e.at) - d.at <= 30 * MIN)) ? 1 : 0,
    twins: [...snacks.values()].some((who) => who.size > 1) ? 1 : 0,
    exact26: games.some((g) => g.treats === 26) ? 1 : 0,
    dressed: Object.values(state.wear).filter(Boolean).length,
  };
}

export interface StickerState {
  sticker: Sticker;
  value: number;
  /** Steps reached: 0 = not yet, up to `at.length`. Never goes back down once claimed. */
  tier: number;
  /** The number to aim for next. */
  next?: number;
  /** Reached but not collected yet. */
  waiting: number[];
}
export function stickerBook(world: World, state: PetState, today: string): StickerState[] {
  const have = stats(world, state, today);
  const pair = world.home.members.length > 1;
  return STICKERS.filter((s) => pair || !s.pair).map((sticker) => {
    const value = have[sticker.stat];
    const steps = sticker.at.map((n, i) => ({ i, claimed: state.claimed.has(`sticker:${sticker.id}:${i}`), reached: value >= n }));
    const tier = steps.reduce((m, s) => (s.claimed || s.reached ? Math.max(m, s.i + 1) : m), 0);
    return { sticker, value, tier, next: sticker.at[tier], waiting: steps.filter((s) => s.reached && !s.claimed).map((s) => s.i) };
  });
}

/* ---------- team quests: three each Monday ---------- */

export interface Quest {
  /** `2027-01-04:0`, the part after `quest:` in a claim. */
  id: string;
  label: string;
  have: number;
  need: number;
  done: boolean;
}
/** When nobody has a plan: workouts per person in a full week. Deliberately modest. */
const NO_PLAN_SESSIONS = 3;

export function questsFor(world: World, monday: string, today: string): Quest[] {
  const { home, pet, activity, events } = world;
  const sunday = iso(addDays(parseISO(monday), 6));
  const start = home.startedOn > monday ? home.startedOn : monday;
  if (start > sunday) return [];
  const pair = home.members.length > 1;
  const inWeek = (d: string) => d >= start && d <= sunday;
  const acts = activity.filter((a) => inWeek(a.date));
  const past = acts.filter((a) => a.date <= today);
  const ev = events.filter((e) => inWeek(e.day));
  const count = (k: PetEvent["kind"], test: (e: PetEvent) => boolean = () => true) => ev.filter((e) => e.kind === k && test(e)).length;
  const pick = <T,>(what: string, from: T[]) => from[Math.floor(seeded(`quest ${what} ${home.id} ${monday}`) * from.length)];
  type Draft = Omit<Quest, "id" | "done">;

  /* training: a bit less than what's planned, so one missed day never spoils it */
  const planned = acts.filter((a) => a.plan === "session");
  const days = diffDays(parseISO(sunday), parseISO(start)) + 1;
  const idle = home.members.filter((m) => m.joinedOn <= sunday && !acts.some((a) => a.userId === m.id && a.plan !== "none")).length;
  // Someone without a plan can help, but never raises what's asked.
  const expected = planned.length || idle * Math.floor((NO_PLAN_SESSIONS * days) / 7);
  const sessions = past.filter(worked).length;
  const train: Draft[] = [];
  if (planned.length && !idle) {
    const need = Math.max(1, Math.floor(planned.length * 0.8));
    train.push({ label: `Finish ${need} of your ${planned.length} planned workouts`, have: sessions, need });
    if (planned.some((a) => a.cat === "long")) train.push({ label: "Finish a long run", have: past.filter((a) => a.cat === "long" && a.result).length, need: 1 });
  } else {
    const need = Math.max(1, Math.floor(expected * 0.8));
    train.push({ label: need === 1 ? "Finish a workout" : `Finish ${need} workouts${pair ? " between you" : ""}`, have: sessions, need });
  }

  /* rest or steps: only rest in a race week */
  const race = planned.some((a) => a.cat === "race");
  const free = freeRestDays(home, activity, today);
  const restKeys = new Set([...past.filter((a) => a.plan === "rest" && (a.date < today || a.result === "clover")).map((a) => a.userId + a.date), ...[...free].filter((k) => inWeek(k.slice(-10)))]);
  const restNeed = Math.max(1, Math.min(pair ? 3 : 2, acts.filter((a) => a.plan === "rest").length || home.members.length));
  const easy: Draft[] = [{ label: restNeed === 1 ? "Take a rest day" : `Enjoy ${restNeed} rest days${pair ? " between you" : ""}`, have: restKeys.size, need: restNeed }];
  if (!race) {
    const tens = pair && days >= 5 ? 2 : 1;
    easy.push({ label: tens === 1 ? "Reach 10,000 steps once" : `Reach 10,000 steps on ${tens} days`, have: past.filter((a) => a.steps >= STEP_GOAL).length, need: tens });
    const goals = Math.min(3, Math.ceil(days / 3));
    const met = [...Array(days).keys()].map((i) => iso(addDays(parseISO(start), i))).filter((d) => d <= today && home.members.filter((m) => m.joinedOn <= d).every((m) => free.has(m.id + d) || goalMet(past.find((a) => a.userId === m.id && a.date === d)))).length;
    easy.push({ label: goals === 1 ? "Meet the daily goal once" : `Meet the daily goal${pair ? " together" : ""} on ${goals} days`, have: met, need: goals });
  }

  /* fun */
  const favorite = speciesInfo(pet.species).favorite;
  const fun: Draft[] = [
    { label: "Serve its favorite snack", have: count("feed", (e) => e.item === favorite), need: 1 },
    { label: "Give 6 cuddles", have: count("pet"), need: 6 },
    { label: "Give it 2 baths", have: count("bath"), need: 2 },
    { label: "Play 3 mini-games", have: count("play", (e) => !!played(e)), need: 3 },
    { label: "Change its outfit", have: count("equip"), need: 1 },
  ];
  if (pair)
    fun.push(
      { label: "Send 2 high-fives", have: count("cheer"), need: 2 },
      { label: "Finish a relay", have: relays(world).filter((r) => r.done && inWeek(r.day)).length, need: 1 },
      { label: "Send a letter", have: count("mail"), need: 1 },
    );
  return [pick("train", train), pick("easy", easy), pick("fun", fun)].map((q, i) => ({ ...q, id: `${monday}:${i}`, have: Math.min(q.have, q.need), done: q.have >= q.need }));
}

/* ---------- the basket: everything earned and not collected yet ---------- */

export interface Reward {
  /** The claim to record. */
  item: string;
  label: string;
  coins: number;
}
export function basket(world: World, state: PetState, today: string): Reward[] {
  if (state.stage === "egg") return [];
  const out: Reward[] = [];
  const add = (item: string, label: string) => !state.claimed.has(item) && out.push({ item, label, coins: claimCoins(item) });
  for (let l = 2; l <= state.level; l++) add(`level:${l}`, TRICKS.find((t) => t.level === l) ? `Level ${l}: learned “${TRICKS.find((t) => t.level === l)!.name}”` : `Level ${l}`);
  for (let m = mondayOf(world.home.startedOn); m <= today; m = iso(addDays(parseISO(m), 7))) {
    const qs = questsFor(world, m, today);
    qs.forEach((q) => q.done && add("quest:" + q.id, q.label));
    if (qs.length && qs.every((q) => q.done)) add(`quest:${m}:all`, "All three team quests");
  }
  stickerBook(world, state, today).forEach((s) => s.waiting.forEach((i) => add(`sticker:${s.sticker.id}:${i}`, `Sticker: ${s.sticker.name}`)));
  relays(world).forEach((r) => r.won && add("relay:" + r.day, "Relay prize"));
  return out;
}

/* ---------- personality ---------- */

/** Set when it became an adult, from how it was raised until then. */
export function traitOf(world: World): TraitId | undefined {
  const { home, pet, events, activity } = world;
  const grown = events.filter((e) => e.petId === pet.id && e.kind === "evolve" && e.item?.startsWith("adult")).sort((a, b) => ms(a.at) - ms(b.at))[0];
  if (!grown) return undefined;
  const ev = events.filter((e) => e.petId === pet.id && ms(e.at) < ms(grown.at));
  const acts = activity.filter((a) => a.date >= pet.adoptedOn && a.date < grown.day);
  const days = Math.max(1, diffDays(parseISO(grown.day), parseISO(pet.adoptedOn)));
  const each = days * home.members.length;
  const runs = acts.filter((a) => worked(a) && a.doneAt);
  const n = (k: PetEvent["kind"]) => ev.filter((e) => e.kind === k).length;
  // Each is 1 for a typical home, so whatever stands out most wins.
  const lean: Record<TraitId, number> = {
    earlybird: runs.length ? runs.filter((a) => localHour(home.tz, ms(a.doneAt!)) < 10).length / runs.length / 0.5 : 0,
    explorer: acts.filter((a) => a.steps >= STEP_GOAL).length / each / 0.35,
    player: n("play") / each / 0.6,
    napper: 1,
    foodie: ev.filter((e) => e.kind === "feed" && e.item !== KIBBLE.id).length / days / 0.7,
    cuddler: n("pet") / each / 1.8,
  };
  return (Object.keys(lean) as TraitId[]).sort((a, b) => lean[b] - lean[a] || seeded(pet.id + a) - seeded(pet.id + b))[0];
}

/** Everything in the catalog that can be placed right now. */
export const placeable = (state: PetState) => DECOR.filter((d) => isFree(d) || state.owned.has(d.id));
export { stickerById };
