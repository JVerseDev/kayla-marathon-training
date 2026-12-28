import { ACCESSORIES, CAKE, FEATURED, HOME_ROOM, KIBBLE, RACE_MEDALS, SITTER, DECOR, VASE, YARD, foodById, priceOf, speciesInfo, themeById, themePieces, type RoomPlaces } from "../data/petCatalog";
import { friendById } from "../data/petFriends";
import { claimCoins, levelOf, type TraitId } from "../data/petGoals";
import { ribbonThing } from "../data/petRibbons";
import { isDrawn } from "../design-system/pixel/decor";
import { ACCESSORY_ART, type Slot, type Wear } from "../design-system/pixel/accessories";
import type { StageId } from "../design-system/pixel/compose";
import type { SpeciesId } from "../design-system/pixel/species";
import type { Category } from "../data/types";
import { addDays, diffDays, iso, parseISO } from "./dates";
import { flowersOf, type BedFlower, type VaseWeek } from "./bouquets";
import { trophiesOf, trophyId, type Trophy } from "./arcade";
import { findsOf, type Find } from "./finds";
import { nextDay, homeDay, localHour } from "./homeTime";
import { keepsakesFrom, mondayOf, roadOf, snacksShared, type Road } from "./petRoad";
import { countRibbons, ribbonsOf } from "./ribbons";
import { seeded } from "./seeded";
import { guestsOf, setPlace, type Guests, type Visit } from "./visits";
import { isNewYear } from "./rare";
import { finishedRace, raceWeekOf, type RaceWeek } from "./yard";
import { LATE_DAYS, asEgg, birthdaysOf, giftKey, photoOf, type Birthdays, type PartyPhoto } from "./birthday";

export { localHour, seeded };

/**
 * The pet game's rules. Pure: everything (growth, meters, coins, mood) is worked out from what people
 * did, never stored, so two phones always agree and undoing a workout just lowers what it earned.
 * All the numbers to tune are in the block below.
 */

/* ---------- tuning ---------- */

export const STAGES: Array<{ id: StageId; xp: number; label: string }> = [
  { id: "egg", xp: 0, label: "Egg" },
  // About three days for two people who follow their plans, and never on the first one.
  { id: "baby", xp: 100, label: "Baby" },
  { id: "junior", xp: 330, label: "Junior" },
  { id: "adult", xp: 2600, label: "Adult" },
  { id: "champion", xp: 6500, label: "Champion" },
];
export const STEP_GOAL = 10000;
export const STEP_HALF = 5000;
/** What gives the pet points. The app explains them from this same list (components/pet/PetPoints.tsx). */
export const POINTS = {
  /** Every egg starts with these. */
  start: 6,
  workout: 10,
  long: 16,
  race: 60,
  /** On top of a workout: all of it done, or above & beyond. */
  full: 2,
  extra: 4,
  /** A rest day, checked off. */
  rest: 4,
  steps: 8,
  halfSteps: 3,
  /** Everyone met their goal that day. */
  together: 6,
  /** The share a perfectly steady week adds to all of it. */
  steady: 0.25,
};
export const WELCOME_COINS = 30;
/** Waking hours from a full tummy to an empty one. */
const TUMMY_HOURS = 30;
const HEART_HOURS = 72;
/** Hours with an empty tummy until each step of neglect. */
export const WEAK_H = 24;
export const BAG_H = 48;
/** Then it goes to stay with a friend, until it's cared for again. */
export const LEAVE_H = 72;
/** The tummy and heart that bring it home: a day of free care from two people, or two days from one. */
export const HOME_AT = 40;
const WAKE = 7;
const BED = 22;
const MUD_H = 36;
export const PETS_PER_DAY = 3;
const MAX_TICKETS = 6;
const STEPS_PER_TICKET = 2500;
/** Unopened team chests stay claimable this long. */
const CHEST_DAYS = 7;
const RADIANT_GLOW = 75;
/** Games that pay coins, per person per day. The rest are for fun and records. */
export const PAID_GAMES = 2;
const COINS_PER_GAME = 10;
/** Days a week that count as rest by themselves for someone without a plan. */
const FREE_REST = 2;

/* ---------- shapes ---------- */

export interface Member {
  id: string;
  name: string;
  /** First day this person's effort counts. */
  joinedOn: string;
}
export interface Home {
  id: string;
  code: string;
  /** IANA timezone the pet lives in, so bedtime is the same on both phones. */
  tz: string;
  startedOn: string;
  members: Member[];
}
export interface PetRow {
  id: string;
  species: SpeciesId;
  name: string;
  adoptedAt: string;
  adoptedOn: string;
  departedAt?: string | null;
}
/** What a pet goes by until it hatches and gets its name. Saved like any other name, so reminders read fine too. */
export const LITTLE_ONE = "Little one";
export const isNamed = (pet: PetRow) => pet.name !== LITTLE_ONE;
/** A name the way it's saved: 16 characters at most. Someone who likes "Little one" gets to keep it. */
export const cleanName = (text: string) => {
  const name = text.trim().slice(0, 16).trim();
  return name === LITTLE_ONE ? "Little One" : name;
};
/**
 * What `item` holds: evolve `stage[:radiant]` · feed food · play `dash:62:3:1` (game, treats, lights, feat: `played` in petPlays.ts reads it, older ones are shorter) · arcade the same, a round just for fun · buy anything in the catalog
 * (amount = price, or `id:price` above `AMOUNT_MAX`) · trade anything on the ribbon shelf (amount = ribbons) ·
 * equip `slot:id` · chest date · cheer who · claim see claimCoins · place `spot:id` · friend `friend:food` · mail the text ·
 * offer the treat's name (amount = price) · retract offer event · redeem offer event · used redeem event ·
 * plate the food for visiting friends · claim `visit:…`, a friend's gift (lib/visits.ts, amount = coins) ·
 * sky `2027-03-02m:fog`, the weather somebody's phone saw while a rare guest waits for it (lib/rare.ts) ·
 * vase the Monday of the week whose flowers stand in it ·
 * birthday `person:MM-DD` · wish `year:person|text`, a birthday card · claim `bday:year:person:look`, the gift (lib/birthday.ts) ·
 * highfive feed entry · comment `entry|text` · uncomment comment event (see lib/feed.ts; these three never change the pet).
 * Old events are replayed forever: add kinds and formats, never change them.
 */
export type EventKind =
  | "evolve" | "feed" | "pet" | "bath" | "play" | "buy" | "equip" | "gift" | "chest" | "sitter" | "cheer"
  | "claim" | "place" | "friend" | "mail" | "offer" | "retract" | "redeem" | "used"
  | "highfive" | "comment" | "uncomment" | "trade" | "plate" | "arcade" | "sky" | "vase" | "birthday" | "wish";
/** The most the database takes as an event's `amount`. */
export const AMOUNT_MAX = 1000;
/** How a purchase is written down, whatever it costs: what goes in `item` and in `amount`. */
export const purchase = (id: string, price: number): [item: string, amount?: number] => (price > AMOUNT_MAX ? [`${id}:${price}`] : [id, price]);
/** The other way around. */
export const bought = (e: Pick<PetEvent, "item" | "amount">): { id: string; price: number } => {
  const [id, big] = (e.item ?? "").split(":");
  return { id, price: Number(big) || (e.amount ?? 0) };
};
export interface PetEvent {
  id: string;
  petId: string;
  userId: string;
  kind: EventKind;
  item?: string;
  amount?: number;
  at: string;
  /** Local date it happened on. */
  day: string;
}
export type ActivityResult = "sprout" | "bloom" | "rainbow" | "clover";
export interface Activity {
  userId: string;
  date: string;
  plan: "session" | "rest" | "none";
  cat?: Category;
  result?: ActivityResult;
  miles: number;
  steps: number;
  /** When the workout was marked done. */
  doneAt?: string;
}
/** A head start. Only the playground ever has one (lib/petTest.ts); the real pet's numbers all come from what people did. */
export interface Boost {
  coins?: number;
  ribbons?: number;
  /** The pet that growth and meters are for; one adopted later starts like any other. */
  petId?: string;
  xp?: number;
  /** Meters at hatching. */
  tummy?: number;
  heart?: number;
  owned?: string[];
  /** Road miles, walked yesterday. */
  miles?: number;
  /** Friends who were invited, and when. */
  visits?: Visit[];
  /** When the Guest Book was emptied. */
  emptied?: number;
  /** The gate is open, for this race. */
  gate?: RaceWeek["id"];
  /** With that: race day itself, or already run and logged. Without it the race is in three days. */
  raceDay?: "today" | "done";
  /** This many weeks were finished before. */
  flowers?: number;
  /** The playground only: its level, its personality, how many steps of every sticker are reached, and how far the week's quests are. */
  level?: number;
  trait?: TraitId;
  stickers?: number;
  quests?: "half" | "done";
}
export interface World {
  home: Home;
  pet: PetRow;
  events: PetEvent[];
  activity: Activity[];
  boost?: Boost;
}

/** `away`: staying with a friend until it's cared for again. `gone`: only pets that left before that rule (the saved row says so). */
export type Mood = "happy" | "ok" | "hungry" | "sad" | "weak" | "leaving" | "asleep" | "egg" | "away" | "gone";
/** One stay with a friend. Epoch ms. */
export interface Trip {
  left: number;
  back?: number;
}

/** What one person's day gave the pet. */
export interface PersonPoints {
  id: string;
  workout: number;
  rest: number;
  steps: number;
  /** The three together. */
  xp: number;
}
export interface DayScore {
  date: string;
  /** Everyone met their goal. */
  team: boolean;
  glow: number;
  xp: number;
  coins: number;
  /** Where the points came from: these, plus `together`, plus `steady`, make `xp`. */
  people: PersonPoints[];
  together: number;
  steady: number;
}
export interface PetState {
  stage: StageId;
  stageIdx: number;
  radiant: boolean;
  xp: number;
  /** Progress to the next stage, 0–1. */
  progress: number;
  next?: { id: StageId; label: string; xp: number };
  /** Enough XP for the next stage: the evolution scene is waiting. */
  evolveReady: boolean;
  /** The next stage would be the radiant look. */
  radiantNext: boolean;
  tummy: number;
  heart: number;
  glow: number;
  mood: Mood;
  asleep: boolean;
  muddy: boolean;
  /** When the tummy ran (or will run) empty, and when the pet would leave. Epoch ms. */
  emptyAt?: number;
  leavesAt?: number;
  isEmpty: boolean;
  /** Since when it's staying with a friend. Meters stand still meanwhile; food and hugs still count. */
  awayAt?: number;
  /** Every stay with a friend, oldest first. */
  trips: Trip[];
  /** Only a pet that left for good under the old rule has one. */
  departedAt?: number;
  sitterUntil?: number;
  coins: number;
  /** Ribbons left to spend. What earned them: `ribbonsOf` in lib/ribbons.ts. */
  ribbons: number;
  pantry: Record<string, number>;
  owned: Set<string>;
  /** Bought today: it stays on today's shelf, marked as yours. */
  newToday: Set<string>;
  wear: Wear;
  streak: { current: number; best: number };
  teamMiles: number;
  teamSteps: number;
  /** Days since adoption, counting the first. */
  age: number;
  /** Dates with a team chest still to open, oldest first. */
  chests: string[];
  level: number;
  /** Days on which everyone met their goal. */
  teamDays: number;
  room: RoomPlaces;
  road: Road;
  /** The yard: whether it's yours, and the race that opens its gate for everyone. It's also open on birthdays and at New Year. */
  yard: { mine: boolean; race?: RaceWeek; /** Run and logged in the last few days: its finish line can be shown. */ finished?: RaceWeek; open: boolean };
  /** A flower for every week one of you finished, and the weeks to choose from for the vase. */
  flowers: { bed: BedFlower[]; weeks: VaseWeek[] };
  /** What's in the vase: the week somebody chose, else the latest. */
  vase?: VaseWeek;
  /** Friends who visit, their gifts, and the plate that brings them. */
  guests: Guests;
  /** Friends who left a keepsake. */
  keepsakes: string[];
  /** Brought home from walks, oldest first. */
  finds: Find[];
  /** One per mini-game, from everyone's stars. */
  trophies: Trophy[];
  /** Claims already paid (see claimCoins). Levels belong to this pet, the rest to the home. */
  claimed: Set<string>;
  offers: Offer[];
  vouchers: Voucher[];
  birthdays: Birthdays;
  /** One for every birthday you had together, for the wall. */
  photos: PartyPhoto[];
  /** Today for the home: its goals, coins and team chest. */
  today: DayScore;
  /** Today for this pet: what it gained. Its own Glow starts when it arrives, so this can differ from `today`. */
  points: DayScore;
}

/** A real-life treat someone wrote for the other person. */
export interface Offer {
  id: string;
  by: string;
  title: string;
  price: number;
}
export interface Voucher {
  id: string;
  title: string;
  /** Who bought it, and who has to deliver. */
  owner: string;
  from: string;
  day: string;
  usedOn?: string;
}

/* ---------- small helpers ---------- */

const H = 36e5;
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const ms = (s: string) => new Date(s).getTime();

export const giftCoins = (day: string, userId: string) => 1 + Math.floor(seeded(`gift ${day} ${userId}`) * 8);
/** 5–25, with the big ones rarer. */
export const chestCoins = (day: string, homeId: string) => 5 + Math.floor(Math.pow(seeded(`chest ${day} ${homeId}`), 1.7) * 21);

export const isBedtime = (tz: string, t: number) => {
  const h = localHour(tz, t);
  return h >= BED || h < WAKE;
};
/** The next time it turns `hour` o'clock in the home's timezone. */
function nextHour(tz: string, t: number, hour: number) {
  const h = localHour(tz, t);
  return t + (h < hour ? hour - h : 24 - h + hour) * H;
}

type Span = [number, number];
const pausedAt = (t: number, pauses: Span[]) => pauses.find(([a, b]) => t >= a && t < b);

/** Walk forward from `t`, spending waking hours (or any hours) while not paused, until `hours` are used or `until` is reached. */
function spend(tz: string, t: number, until: number, hours: number, pauses: Span[], awakeOnly: boolean): { t: number; used: number } {
  let used = 0;
  for (let guard = 0; t < until && used < hours - 1e-9 && guard < 4000; guard++) {
    const p = pausedAt(t, pauses);
    if (p) {
      t = Math.min(until, p[1]);
      continue;
    }
    if (awakeOnly && isBedtime(tz, t)) {
      t = Math.min(until, nextHour(tz, t, WAKE) + 1);
      continue;
    }
    let end = Math.min(until, t + (hours - used) * H);
    if (awakeOnly) end = Math.min(end, nextHour(tz, t, BED));
    pauses.forEach(([a]) => a > t && (end = Math.min(end, a)));
    used += (end - t) / H;
    t = end + (end === t ? 1 : 0);
  }
  return { t, used };
}

/* ---------- effort ---------- */

/** Rest days count without doing anything; otherwise the workout or 10,000 steps does it. */
export function goalMet(a: Activity | undefined): boolean {
  return !!a && (a.plan === "rest" || !!a.result || a.steps >= STEP_GOAL);
}
function consistency(a: Activity | undefined): number {
  if (!a) return 0;
  if (a.plan === "rest") return 1;
  if (a.result) return a.result === "sprout" ? 0.8 : 1;
  if (a.steps >= STEP_GOAL) return 0.8;
  return a.steps >= STEP_HALF ? 0.4 : 0;
}
export function effort(a: Activity): Omit<PersonPoints, "id"> & { coins: number } {
  let workout = 0;
  let rest = 0;
  let steps = 0;
  let coins = 0;
  if (a.result === "clover") {
    rest = POINTS.rest;
    coins += 3;
  } else if (a.result) {
    workout = a.cat === "race" ? POINTS.race : a.cat === "long" ? POINTS.long : POINTS.workout;
    coins += a.cat === "race" ? 50 : a.cat === "long" ? 15 : 10;
    if (a.result !== "sprout") {
      workout += a.result === "rainbow" ? POINTS.extra : POINTS.full;
      coins += a.result === "rainbow" ? 5 : 3;
    }
  }
  if (a.steps >= STEP_GOAL) {
    steps = POINTS.steps;
    coins += 10;
  } else if (a.steps >= STEP_HALF) {
    steps = POINTS.halfSteps;
    coins += 4;
  }
  return { workout, rest, steps, xp: workout + rest + steps, coins };
}

/**
 * Rest for people without a plan: each week (Monday to Sunday) the first two days that would have been missed count as rest,
 * once they're over. Keys are `userId + date`.
 */
export function freeRestDays(home: Home, activity: Activity[], today: string): Set<string> {
  const by = new Map(activity.map((a) => [a.userId + a.date, a]));
  const out = new Set<string>();
  home.members.forEach((m) => {
    let week = "";
    let used = 0;
    for (let d = parseISO(m.joinedOn), date = iso(d); date < today; d = addDays(d, 1), date = iso(d)) {
      const a = by.get(m.id + date);
      if ((a && a.plan !== "none") || goalMet(a)) continue;
      const mon = mondayOf(date);
      if (mon !== week) (week = mon), (used = 0);
      if (used++ < FREE_REST) out.add(m.id + date);
    }
  });
  return out;
}

/** Every day from `from` to `to`: who met their goal, the 7-day glow and what the day earned. */
function scoreDays(home: Home, activity: Activity[], free: Set<string>, from: string, to: string, today: string): DayScore[] {
  const by = new Map(activity.map((a) => [a.userId + a.date, a]));
  const n = diffDays(parseISO(to), parseISO(from));
  const raw: Array<{ date: string; score: number | null }> = [];
  const out: DayScore[] = [];
  for (let i = 0; i <= n; i++) {
    const date = iso(addDays(parseISO(from), i));
    const here = home.members.filter((m) => m.joinedOn <= date);
    const acts = here.map((m) => by.get(m.id + date));
    const rests = here.map((m) => free.has(m.id + date));
    const mean = here.length ? acts.reduce((s, a, k) => s + (rests[k] ? 1 : consistency(a)), 0) / here.length : 0;
    // Today only counts once there's something to count, so the glow doesn't dip every morning.
    raw.push({ date, score: date === today && mean === 0 ? null : mean });
    const week = raw.slice(-7).filter((r) => r.score !== null);
    // Days before the pet arrived are neutral.
    const missing = Math.max(0, 7 - raw.length);
    const glow = (week.reduce((s, r) => s + r.score!, 0) + missing * 0.6) / (week.length + missing);
    const team = here.length > 0 && acts.every((a, k) => rests[k] || goalMet(a));
    let coins = 0;
    const people = here.map((m, k): PersonPoints => {
      if (!acts[k]) return { id: m.id, workout: 0, rest: 0, steps: 0, xp: 0 };
      const { coins: c, ...points } = effort(acts[k]);
      coins += c;
      return { id: m.id, ...points };
    });
    const together = team ? POINTS.together : 0;
    const plain = people.reduce((s, p) => s + p.xp, together);
    const xp = Math.round(plain * (1 + POINTS.steady * glow));
    out.push({ date, team, glow: Math.round(glow * 100), xp, coins, people, together, steady: xp - plain });
  }
  return out;
}

/* ---------- the whole state ---------- */

const CARE: EventKind[] = ["feed", "pet", "bath", "play", "arcade"];

/**
 * The pet as a phone sees it that hasn't shown the hatching yet: still an egg, ready to go, whatever the other person
 * already did with it. So nobody finds out who's inside, or its name, from a tab icon.
 */
export function stillEgg(world: World, now: number, today: string): { world: World; state: PetState } {
  const mine = (e: PetEvent) => e.petId === world.pet.id;
  const hatched = world.events.find((e) => mine(e) && e.kind === "evolve" && e.item?.startsWith("baby"));
  const state = petState({ ...world, events: world.events.filter((e) => !(mine(e) && e.kind === "evolve")).map((e) => (mine(e) && e.kind === "claim" && e.item?.startsWith("bday:") ? { ...e, item: asEgg(e.item) } : e)) }, now, today);
  return {
    world: { ...world, pet: { ...world.pet, name: LITTLE_ONE }, events: world.events.filter((e) => !(mine(e) && (e.kind === "evolve" || CARE.includes(e.kind)))) },
    state: { ...state, evolveReady: true, progress: 1, radiantNext: !!hatched?.item?.endsWith(":radiant") },
  };
}

export function petState({ home, pet, events, activity, boost }: World, now: number, today: string): PetState {
  const all = [...events].sort((a, b) => ms(a.at) - ms(b.at) || (a.id < b.id ? -1 : 1)).filter((e) => ms(e.at) <= now + 5 * 60000);
  const mine = all.filter((e) => e.petId === pet.id);
  // By the clock at home, so both phones start the party together.
  const birthdays = birthdaysOf(home, all, homeDay(home.tz, now));
  /** Days with a party, and the parties whose cake was cut. */
  const partyDays = new Map(birthdays.all.flatMap((b) => Array.from({ length: LATE_DAYS + 1 }, (_, i): [string, string] => [iso(addDays(parseISO(b.date), i)), b.key])));
  const slices = new Set<string>();
  const hatch = mine.find((e) => e.kind === "evolve" && e.item?.startsWith("baby"));
  const pauses: Span[] = all.filter((e) => e.kind === "sitter").map((e) => [ms(e.at), ms(e.at) + SITTER.days * 24 * H]);

  /* meters: replay care in order, letting them drain in between */
  const head = boost?.petId === pet.id ? boost : undefined;
  let tummy = head?.tummy ?? 70;
  let heart = head?.heart ?? 70;
  let emptySince: number | undefined;
  // Nothing sets this any more: a pet that runs out of food goes away and comes back.
  const departedAt = pet.departedAt ? ms(pet.departedAt) : undefined;
  let awayAt: number | undefined;
  const trips: Trip[] = [];
  let lastBath = 0;
  let lastWorkout = 0;
  if (hatch) {
    let t = ms(hatch.at);
    const petted = new Map<string, number>();
    const kibbled = new Set<string>();
    const leaveAt = () => spend(home.tz, emptySince!, Infinity, LEAVE_H, pauses, false).t;
    const drain = (to: number) => {
      if (to <= t) return;
      if (awayAt !== undefined) return void (t = to);
      if (emptySince === undefined) {
        const r = spend(home.tz, t, to, (tummy / 100) * TUMMY_HOURS, pauses, true);
        tummy = clamp(tummy - (r.used / TUMMY_HOURS) * 100);
        if (tummy < 0.01) {
          tummy = 0;
          emptySince = r.t;
        }
      }
      const weakFrom = emptySince === undefined ? Infinity : spend(home.tz, emptySince, Infinity, WEAK_H, pauses, false).t;
      const slow = spend(home.tz, t, Math.min(to, Math.max(t, weakFrom)), Infinity, pauses, false).used;
      const fast = weakFrom < to ? spend(home.tz, Math.max(t, weakFrom), to, Infinity, pauses, false).used : 0;
      heart = clamp(heart - ((slow + fast * 2) / HEART_HOURS) * 100);
      t = to;
    };
    type Beat = { at: number; e?: PetEvent };
    const beats: Beat[] = [
      ...mine.filter((e) => CARE.includes(e.kind) || e.kind === "cheer").map((e) => ({ at: ms(e.at), e })),
      ...activity.filter((a) => a.doneAt && a.result && a.result !== "clover").map((a) => ({ at: ms(a.doneAt!) })),
    ]
      .filter((b) => b.at >= t && b.at <= now)
      .sort((a, b) => a.at - b.at);
    /** Off to a friend, if it has been empty for long enough by then. */
    const goes = (by: number) => {
      if (awayAt !== undefined || departedAt !== undefined || emptySince === undefined) return;
      const at = leaveAt();
      if (at > by) return;
      awayAt = at;
      trips.push({ left: at });
    };
    const comes = (at: number) => {
      if (awayAt === undefined || tummy < HOME_AT || heart < HOME_AT) return;
      trips[trips.length - 1].back = at;
      awayAt = undefined;
    };
    for (const b of beats) {
      drain(b.at);
      goes(b.at);
      if (departedAt !== undefined && departedAt <= b.at) break;
      const e = b.e;
      if (!e) {
        heart = clamp(heart + 14);
        lastWorkout = b.at;
      } else if (e.kind === "feed") {
        const f = foodById(e.item ?? "");
        const key = e.userId + e.day;
        if (!f || (f.id === KIBBLE.id && kibbled.has(key))) continue;
        // One slice for each party.
        if (f.id === CAKE.id && (!partyDays.has(e.day) || slices.has(partyDays.get(e.day)!) || !slices.add(partyDays.get(e.day)!))) continue;
        if (f.id === KIBBLE.id) kibbled.add(key);
        tummy = clamp(tummy + f.tummy);
        emptySince = undefined;
        heart = clamp(heart + f.heart + (f.id === speciesInfo(pet.species).favorite ? 15 : 0));
      } else if (e.kind === "pet") {
        const key = e.userId + e.day;
        const n = petted.get(key) ?? 0;
        petted.set(key, n + 1);
        if (n < PETS_PER_DAY) heart = clamp(heart + 6);
      } else if (e.kind === "bath") {
        heart = clamp(heart + (lastWorkout > lastBath ? 20 : 3));
        lastBath = b.at;
      } else heart = clamp(heart + (e.kind === "play" || e.kind === "arcade" ? 12 : 4));
      comes(b.at);
    }
    if (departedAt === undefined) {
      drain(now);
      goes(now);
    }
  }

  /* growth */
  const lastDay = departedAt !== undefined ? min(iso(new Date(departedAt)), today) : today;
  const free = freeRestDays(home, activity, today);
  const petDays = scoreDays(home, activity, free, min(pet.adoptedOn, lastDay), lastDay, today);
  const xp = POINTS.start + (head?.xp ?? 0) + petDays.reduce((s, d) => s + d.xp, 0);
  const evolved = mine.filter((e) => e.kind === "evolve");
  const stageIdx = evolved.reduce((m, e) => Math.max(m, STAGES.findIndex((s) => s.id === e.item?.split(":")[0])), 0);
  const stage = STAGES[stageIdx];
  const next = STAGES[stageIdx + 1];
  const latest = evolved.find((e) => e.item?.split(":")[0] === stage.id);
  const since = latest?.day ?? pet.adoptedOn;
  const during = petDays.filter((d) => d.date >= since);
  const avgGlow = during.length ? during.reduce((s, d) => s + d.glow, 0) / during.length : 0;
  const glow = petDays[petDays.length - 1]?.glow ?? 60;

  /* coins, pantry and closet belong to the home, so they outlive a pet */
  const homeDays = scoreDays(home, activity, free, min(home.startedOn, today), today, today);
  let coins = WELCOME_COINS + (boost?.coins ?? 0) + homeDays.reduce((s, d) => s + d.coins, 0);
  const pantry: Record<string, number> = {};
  const owned = new Set<string>(boost?.owned);
  const newToday = new Set<string>();
  const earnedRibbons = ribbonsOf(home, activity, today);
  let ribbons = (boost?.ribbons ?? 0) + countRibbons(earnedRibbons);
  const once = new Set<string>();
  const opened = new Set<string>();
  const first = (key: string) => !once.has(key) && !!once.add(key);
  const claimed = new Set<string>();
  const photos: PartyPhoto[] = [];
  const games = new Map<string, number>();
  const offers = new Map<string, Offer>();
  const vouchers = new Map<string, Voucher>();
  all.forEach((e) => {
    const n = e.amount ?? 0;
    if (e.kind === "gift" && first("gift" + e.userId + e.day)) coins += giftCoins(e.day, e.userId);
    if (e.kind === "chest" && e.item && first("chest" + e.item)) {
      opened.add(e.item);
      coins += chestCoins(e.item, home.id);
    }
    if (e.kind === "play") {
      const key = e.userId + e.day;
      const played = games.get(key) ?? 0;
      games.set(key, played + 1);
      if (played < PAID_GAMES) coins += clamp(n, 0, COINS_PER_GAME);
    }
    if (e.kind === "claim" && e.item?.startsWith("bday:")) {
      // Both phones may have opened it, each with its own photo: the first one counts.
      const photo = photoOf(e.item, home);
      if (!photo || !first("claim" + giftKey(e.item))) return;
      coins += claimCoins(e.item);
      claimed.add(giftKey(e.item));
      photos.push(photo);
      owned.add(photo.id);
      return;
    }
    if (e.kind === "claim" && e.item && !e.item.startsWith("visit:") && first("claim" + e.item + (e.item.startsWith("level:") ? e.petId : ""))) {
      coins += claimCoins(e.item);
      if (!e.item.startsWith("level:") || e.petId === pet.id) claimed.add(e.item);
    }
    if (e.kind === "offer" && e.item) offers.set(e.id, { id: e.id, by: e.userId, title: e.item, price: clamp(Math.round(n), 1, 5000) });
    if (e.kind === "redeem" && e.item) {
      const o = offers.get(e.item);
      if (o) {
        coins -= o.price;
        vouchers.set(e.id, { id: e.id, title: o.title, owner: e.userId, from: o.by, day: e.day });
      }
    }
    if (e.kind === "used" && e.item) {
      const v = vouchers.get(e.item);
      if (v && !v.usedOn) v.usedOn = e.day;
    }
    if (e.kind === "sitter") coins -= SITTER.price;
    if (e.kind === "buy" && e.item) {
      const { id, price } = bought(e);
      if (foodById(id)) {
        coins -= price;
        pantry[id] = (pantry[id] ?? 0) + 1;
      } else if (!owned.has(id)) {
        // Both bought the same hat at once: only pay for one.
        coins -= price;
        owned.add(id);
        if (e.day === today) newToday.add(id);
        if (themeById(id)) themePieces(id).forEach((d) => owned.add(d.id));
      }
    }
    if (e.kind === "trade" && e.item && ribbonThing(e.item) && !owned.has(e.item)) {
      ribbons -= n;
      owned.add(e.item);
      if (e.day === today) newToday.add(e.item);
    }
    const eaten = e.kind === "feed" ? e.item : e.kind === "friend" ? e.item?.split(":")[1] : undefined;
    if (eaten && eaten !== KIBBLE.id && eaten !== CAKE.id) pantry[eaten] = Math.max(0, (pantry[eaten] ?? 0) - 1);
  });
  // Taken off the shelf. Vouchers already bought stay good.
  all.forEach((e) => e.kind === "retract" && e.item && offers.delete(e.item));
  const since0 = activity.filter((a) => a.date >= home.startedOn && a.date <= today);
  const teamMiles = since0.reduce((s, a) => s + a.miles, 0);

  /* care streak: any care, by anyone, each day */
  const careDays = [...new Set(mine.filter((e) => CARE.includes(e.kind)).map((e) => e.day))].sort();
  const streak = runs(careDays, today);

  /* earned, not bought */
  if (since0.some((a) => a.cat === "long" && a.result)) owned.add("bandana");
  if (teamMiles >= 100) owned.add("cap100");
  if (streak.best >= 7) owned.add("streakbow");
  if (all.some((e) => e.kind === "evolve" && e.item?.startsWith("champion"))) owned.add("laurel");
  since0.forEach((a) => a.cat === "race" && a.result && RACE_MEDALS[a.date] && owned.add(RACE_MEDALS[a.date]));

  const road = roadOf(home, activity, today, boost?.miles);
  road.arrivals.forEach((a) => a.stop.souvenir && owned.add(a.stop.souvenir));
  const finds = findsOf(home, activity, road.arrivals, today);
  finds.forEach((f) => owned.add(f.id));
  const trophies = trophiesOf(all);
  trophies.forEach((t) => t.metal && owned.add(trophyId(t.game, t.metal)));

  /* finished weeks grow a flower, and the first one brings the vase */
  const flowers = flowersOf(earnedRibbons, activity);
  if (boost?.flowers) pretend(flowers, boost.flowers, today);
  if (flowers.weeks.length) owned.add(VASE);
  const picked = all.reduce<string | undefined>((m, e) => (e.kind === "vase" && flowers.weeks.some((w) => w.monday === e.item) ? e.item : m), undefined);

  /* the yard, and the race week that opens it for everyone */
  const race = boost?.gate ? { date: boost.raceDay ? today : nextDay(today, 3), id: boost.gate, name: boost.gate === "napa" ? "Napa Valley" : "San Francisco", done: boost.raceDay === "done" } : raceWeekOf(activity, today);
  const yard = { mine: owned.has(YARD.id), race, finished: boost?.gate ? (race?.done ? race : undefined) : finishedRace(activity, today), open: owned.has(YARD.id) || !!race || birthdays.today.length > 0 || isNewYear(today) };

  /* friends: who comes depends on what's yours, and some leave something */
  const guests = guestsOf({ home, pet: pet.id, species: pet.species, events: all, arrivals: road.arrivals, owned, away: departedAt === undefined ? trips : [...trips, { left: departedAt }], invited: boost?.visits, activity, team: new Set(homeDays.filter((d) => d.team).map((d) => d.date)), gate: !!boost?.gate, playing: !!boost, emptied: boost?.emptied }, now);
  coins += guests.earned;
  guests.plates.forEach((food) => food !== KIBBLE.id && (pantry[food] = Math.max(0, (pantry[food] ?? 0) - 1)));
  const keepsakes = [...new Set([...guests.keepsakes, ...keepsakesFrom(snacksShared(all)).map((f) => f.id)])];
  keepsakes.forEach((id) => owned.add(friendById(id)!.keepsake));

  /* the room belongs to the home, too */
  const room: RoomPlaces = { ...HOME_ROOM };
  all.forEach((e) => e.kind === "place" && e.item && setPlace(room, e.item, owned));

  const wear: Wear = {};
  mine.forEach((e) => {
    if (e.kind !== "equip" || !e.item) return;
    const [slot, id] = e.item.split(":");
    if (id && owned.has(id) && ACCESSORIES.some((a) => a.id === id && a.slot === slot)) wear[slot as Slot] = id;
    else delete wear[slot as Slot];
  });

  /* what comes next if nobody feeds it */
  let emptyAt: number | undefined;
  let leavesAt: number | undefined;
  if (hatch && departedAt === undefined && awayAt === undefined) {
    emptyAt = emptySince ?? spend(home.tz, now, Infinity, (tummy / 100) * TUMMY_HOURS, pauses, true).t;
    leavesAt = spend(home.tz, emptyAt, Infinity, LEAVE_H, pauses, false).t;
  }
  const hungryFor = emptySince === undefined ? 0 : spend(home.tz, emptySince, now, Infinity, pauses, false).used;
  const asleep = !!hatch && awayAt === undefined && isBedtime(home.tz, now);
  const mood: Mood =
    departedAt !== undefined ? "gone"
    : !hatch ? "egg"
    : awayAt !== undefined ? "away"
    : hungryFor >= BAG_H ? "leaving"
    : hungryFor >= WEAK_H ? "weak"
    : asleep ? "asleep"
    : tummy < 20 ? "hungry"
    : heart < 20 ? "sad"
    : heart >= 60 && tummy >= 40 ? "happy"
    : "ok";
  const sitter = pausedAt(now, pauses);

  return {
    stage: stage.id,
    stageIdx,
    radiant: !!latest?.item?.endsWith(":radiant"),
    xp,
    progress: next ? clamp((xp - stage.xp) / (next.xp - stage.xp), 0, 1) : 1,
    next,
    evolveReady: !!next && xp >= next.xp && departedAt === undefined && awayAt === undefined,
    radiantNext: avgGlow >= RADIANT_GLOW && stageIdx > 0,
    tummy: Math.round(tummy),
    heart: Math.round(heart),
    glow,
    mood,
    asleep,
    muddy: !!hatch && lastWorkout > lastBath && now - lastWorkout < MUD_H * H,
    emptyAt,
    leavesAt,
    isEmpty: emptySince !== undefined,
    awayAt,
    trips,
    departedAt,
    sitterUntil: sitter?.[1],
    coins: Math.max(0, coins),
    ribbons: Math.max(0, ribbons),
    pantry,
    owned,
    newToday,
    wear,
    streak,
    teamMiles,
    teamSteps: since0.reduce((s, a) => s + a.steps, 0),
    age: diffDays(parseISO(lastDay), parseISO(min(pet.adoptedOn, lastDay))) + 1,
    chests: homeDays.filter((d) => d.team && !opened.has(d.date) && diffDays(parseISO(today), parseISO(d.date)) < CHEST_DAYS).map((d) => d.date),
    today: homeDays[homeDays.length - 1],
    points: petDays[petDays.length - 1],
    level: boost?.level ?? levelOf(xp),
    teamDays: homeDays.filter((d) => d.team).length,
    room,
    road,
    yard,
    flowers,
    vase: flowers.weeks.find((w) => w.monday === picked) ?? flowers.weeks[flowers.weeks.length - 1],
    guests,
    keepsakes,
    finds,
    trophies,
    claimed,
    offers: [...offers.values()],
    vouchers: [...vouchers.values()],
    birthdays,
    photos,
  };
}

const min = (a: string, b: string) => (a < b ? a : b);

/** For the playground: flowers from this many weeks nobody ran. */
function pretend(flowers: PetState["flowers"], n: number, today: string) {
  const kinds: BedFlower["kind"][] = ["buttercup", "rose", "tulip", "sprig", "daisy", "star"];
  for (let i = 0; i < n; i++) {
    const monday = mondayOf(iso(addDays(parseISO(today), -7 * (i + 1))));
    const kind = kinds[Math.floor(seeded("bed" + i) * 6)];
    const gold = seeded("gold" + i) < 0.4;
    flowers.bed.unshift({ key: "test:" + i, monday, kind, gold });
    if (!flowers.weeks.some((w) => w.monday === monday)) flowers.weeks.unshift({ monday, kinds: [kind, ...kinds.slice(i % 3, (i % 3) + 3 + (i % 3))], gold });
  }
}

/** Current run (ending today or yesterday) and the best run of consecutive dates. */
function runs(days: string[], today: string) {
  let best = 0;
  let run = 0;
  let prev: string | undefined;
  days.forEach((d) => {
    run = prev && diffDays(parseISO(d), parseISO(prev)) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  });
  return { current: prev && diffDays(parseISO(today), parseISO(prev)) <= 1 ? run : 0, best };
}

/* ---------- what one person can still do today ---------- */

export function myDay(world: World, me: string, today: string) {
  const ev = world.events.filter((e) => e.userId === me && e.day === today);
  const n = (k: EventKind) => ev.filter((e) => e.kind === k).length;
  const act = world.activity.find((a) => a.userId === me && a.date === today);
  const tickets = Math.min(MAX_TICKETS, 1 + Math.floor((act?.steps ?? 0) / STEPS_PER_TICKET));
  return {
    kibble: !ev.some((e) => e.kind === "feed" && e.item === KIBBLE.id && e.petId === world.pet.id),
    pets: Math.max(0, PETS_PER_DAY - ev.filter((e) => e.kind === "pet" && e.petId === world.pet.id).length),
    gift: n("gift") === 0,
    cheer: n("cheer") === 0,
    tickets: Math.max(0, tickets - n("play") - n("arcade")),
    /** Games left today that pay coins. */
    paidGames: Math.max(0, PAID_GAMES - n("play")),
    /** 0 once the day's last ticket is in. */
    stepsToTicket: tickets < MAX_TICKETS ? STEPS_PER_TICKET - ((act?.steps ?? 0) % STEPS_PER_TICKET) : 0,
  };
}

const off = (price: number) => Math.round((price * 0.75) / 5) * 5;

/** Three things at 25% off, new every day and the same for both people: only what wasn't in the home yet that morning. */
export function dailySpecials(day: string, state: Pick<PetState, "owned" | "newToday">): Record<string, number> {
  const pool = [...ACCESSORIES.filter((a) => ACCESSORY_ART[a.id]), ...DECOR.filter((d) => isDrawn(d.id))]
    .filter((x) => x.price && (!("outdoor" in x && x.outdoor) || state.owned.has(YARD.id)) && (!state.owned.has(x.id) || state.newToday.has(x.id)))
    .sort((a, b) => seeded(day + a.id) - seeded(day + b.id));
  return Object.fromEntries(pool.slice(0, 3).map((x) => [x.id, off(x.price!)]));
}

/** This month's front shelf, 25% off. Everything on it is sold all year at its full price. */
export function monthlyShelf(day: string): Record<string, number> {
  return Object.fromEntries(
    (FEATURED[Number(day.slice(5, 7))] ?? []).flatMap((id) => {
      const price = priceOf(id);
      return price ? [[id, off(price)]] : [];
    }),
  );
}
/** Everything that's cheaper today. The shop, Decorate and Dress all ask here, so a price is the same everywhere. */
export const salesOn = (day: string, state: Pick<PetState, "owned" | "newToday">): Record<string, number> => ({ ...monthlyShelf(day), ...dailySpecials(day, state) });
