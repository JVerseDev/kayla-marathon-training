import type { Category } from "../data/types";
import { addDays, fmtMi, iso, parseISO } from "./dates";
import { STAGES, STEP_GOAL, type Activity, type PetEvent, type PetRow, type PetState, type Trip, type World } from "./pet";
import { mondayOf } from "./petRoad";

/**
 * The shared feed behind the bell. Pure: entries are worked out from what both phones already have (`activity_days`, pets and
 * their events), never stored, so undoing a workout takes its entry away. Only high-fives and comments are saved, as events
 * that point at an entry's `id`. Ids are saved forever: never change how they're built.
 *
 * Quiet on purpose: one workout entry per person per day, and no rest days, care, shopping, games, stickers or levels.
 */

export const FEED_DAYS = 14;
export const FEED_MAX = 30;
export const COMMENT_MAX = 120;

export interface Comment {
  id: string;
  by: string;
  text: string;
  at: string;
  day: string;
}
export interface FeedEntry {
  id: string;
  kind: "workout" | "race" | "steps" | "week" | "egg" | "grown" | "home" | "left" | "birthday";
  /** Whose achievement it is. Pet news belongs to both. */
  who?: string;
  /** I did this, so it isn't news to me. */
  mine: boolean;
  cat?: Category;
  text: string;
  detail?: string;
  day: string;
  fives: string[];
  comments: Comment[];
}
/** Shown on top for as long as it's true. */
export interface CareNote {
  id: string;
  text: string;
  day: string;
}
export interface Feed {
  care?: CareNote;
  entries: FeedEntry[];
}

const short = (id: string) => id.slice(0, 8);
const ms = (s?: string | null) => (s ? new Date(s).getTime() : 0);

const DID: Partial<Record<Category, string>> = {
  easy: "finished an easy run",
  long: "finished a long run",
  quality: "finished hills and tempo",
  speed: "finished speed and tempo",
  recovery: "finished a recovery workout",
  pilates: "finished Pilates",
  strength: "finished strength training",
  race: "finished a race!",
};

type Draft = Omit<FeedEntry, "fives" | "comments"> & { at: number };
const trained = (a: Activity) => !!a.result && a.result !== "clover";

function ofDay(a: Activity, name: string, me: string): Draft | null {
  const walked = a.steps >= STEP_GOAL;
  if (!trained(a) && !walked) return null;
  const base = { id: `run:${a.date}:${short(a.userId)}`, who: a.userId, mine: a.userId === me, day: a.date, at: ms(a.doneAt) };
  const steps = `${a.steps.toLocaleString("en-US")} steps`;
  if (!trained(a)) return { ...base, kind: "steps", text: `${name} reached ${STEP_GOAL.toLocaleString("en-US")} steps`, detail: a.steps > STEP_GOAL ? steps : undefined };
  const detail = [a.miles > 0 && `${fmtMi(a.miles)} mi`, a.result === "rainbow" && "above & beyond", walked && steps].filter(Boolean).join(" · ");
  return { ...base, kind: a.cat === "race" ? "race" : "workout", cat: a.cat, text: `${name} ${(a.cat && DID[a.cat]) ?? "finished a workout"}`, detail: detail || undefined };
}

/** Weeks (Monday to Sunday) with every planned workout done. Weeks we only know a part of don't count. */
function weeksOf(days: Activity[], name: string, me: string, today: string): Draft[] {
  const weeks = new Map<string, Activity[]>();
  days.forEach((a) => {
    const mon = mondayOf(a.date);
    weeks.set(mon, [...(weeks.get(mon) ?? []), a]);
  });
  return [...weeks].flatMap(([mon, list]): Draft[] => {
    const planned = list.filter((a) => a.plan === "session").sort((a, b) => (a.date < b.date ? -1 : 1));
    if (list.length < 7 || list.some((a) => a.plan === "none") || !planned.length || !planned.every(trained)) return [];
    const last = planned[planned.length - 1];
    if (last.date > today) return [];
    const who = last.userId;
    return [{ id: `week:${mon}:${short(who)}`, kind: "week", who, mine: who === me, text: `${name} finished every workout ${mon === mondayOf(today) ? "this" : "that"} week`, detail: `${planned.length} of ${planned.length} done`, day: last.date, at: Math.max(...planned.map((a) => ms(a.doneAt))) + 1 }];
  });
}

function ofPet(pet: PetRow, events: PetEvent[], me: string, trips: Trip[] = []): Draft[] {
  const id = (what: string) => `pet:${short(pet.id)}:${what}`;
  const out: Draft[] = [{ id: id("egg"), kind: "egg", mine: true, text: "A new egg came home", day: pet.adoptedOn, at: ms(pet.adoptedAt) }];
  // Both phones may have saved the same step: the first one counts.
  const grown = new Set<string>();
  events
    .filter((e) => e.petId === pet.id && e.kind === "evolve")
    .sort((a, b) => ms(a.at) - ms(b.at))
    .forEach((e) => {
      const stage = STAGES.find((s) => s.id === e.item?.split(":")[0]);
      if (!stage || grown.has(stage.id)) return;
      grown.add(stage.id);
      const text = stage.id === "baby" ? `${pet.name} hatched!` : `${pet.name} grew into ${/^[aeiou]/i.test(stage.label) ? "an" : "a"} ${stage.label.toLowerCase()}!`;
      out.push({ id: id(stage.id), kind: "grown", mine: e.userId === me, text, day: e.day, at: ms(e.at) });
    });
  // Leaving isn't news (the note on top says it while it lasts); coming home is.
  trips.forEach((t, n) => t.back && out.push({ id: id("home" + (n + 1)), kind: "home", mine: false, text: `${pet.name} came home`, detail: "Fed, hugged and back in its room", day: iso(new Date(t.back)), at: t.back }));
  if (pet.departedAt) out.push({ id: id("left"), kind: "left", mine: false, text: `${pet.name} packed its bag and moved on`, day: iso(new Date(pet.departedAt)), at: ms(pet.departedAt) });
  return out;
}

function careOf(pet: PetRow, s: PetState, today: string): CareNote | undefined {
  if (pet.departedAt || s.stage === "egg" || s.departedAt) return undefined;
  if (s.mood === "away") return { id: `care:${short(pet.id)}:away:${today}`, text: `${pet.name} is staying with a friend. Food and hugs bring it home.`, day: today };
  const level = s.mood === "leaving" ? "bag" : s.mood === "weak" ? "weak" : s.tummy < 20 ? "hungry" : undefined;
  if (!level) return undefined;
  const text = { bag: `${pet.name} packed a little bag. A meal will make it stay.`, weak: `${pet.name} feels weak and needs a meal.`, hungry: `${pet.name} is hungry.` }[level];
  return { id: `care:${short(pet.id)}:${level}:${today}`, text, day: today };
}

/**
 * `world` and `state` as this phone may see them: before it has watched the hatching they still show an egg (`stillEgg`),
 * which keeps the hatching, and anything said about it, out of the feed too. `all`: from the first day on, for looking back.
 */
export function feedOf(world: World, state: PetState, pets: PetRow[], me: string, today: string, all = false): Feed {
  const from = iso(addDays(parseISO(today), 1 - FEED_DAYS));
  const drafts: Draft[] = world.home.members.flatMap((m) => {
    const name = m.id === me ? "You" : m.name;
    const days = world.activity.filter((a) => a.userId === m.id);
    return [...days.map((a) => ofDay(a, name, me)).filter((x) => x !== null), ...weeksOf(days, name, me, today)];
  });
  pets.forEach((p) => drafts.push(...(p.id === world.pet.id ? ofPet(world.pet, world.events, me, state.trips) : ofPet(p, world.events, me))));

  // On top for the whole day.
  state.birthdays.all.forEach((b) => b.in <= 0 && drafts.push({ id: `bday:${b.date}:${short(b.who)}`, kind: "birthday", who: b.who, mine: b.who === me, text: b.who === me ? "Happy birthday to you!" : `It's ${b.name}'s birthday!`, day: b.date, at: Infinity }));

  const fives = new Map<string, Set<string>>();
  const said = new Map<string, Comment[]>();
  const removed = new Set(world.events.filter((e) => e.kind === "uncomment").map((e) => `${e.userId} ${e.item}`));
  [...world.events]
    .sort((a, b) => ms(a.at) - ms(b.at))
    .forEach((e) => {
      if (e.kind === "highfive" && e.item) fives.set(e.item, (fives.get(e.item) ?? new Set()).add(e.userId));
      if (e.kind !== "comment" || !e.item || removed.has(`${e.userId} ${e.id}`)) return;
      const cut = e.item.indexOf("|");
      if (cut < 0) return;
      const id = e.item.slice(0, cut);
      said.set(id, [...(said.get(id) ?? []), { id: e.id, by: e.userId, text: e.item.slice(cut + 1), at: e.at, day: e.day }]);
    });

  const entries = drafts
    .filter((d) => (all || d.day >= from) && d.day <= today)
    .sort((a, b) => (a.day === b.day ? b.at - a.at || (a.id < b.id ? -1 : 1) : a.day < b.day ? 1 : -1))
    .slice(0, all ? undefined : FEED_MAX)
    .map(({ at: _, ...d }): FeedEntry => ({ ...d, fives: [...(fives.get(d.id) ?? [])], comments: said.get(d.id) ?? [] }));
  return { care: careOf(world.pet, state, today), entries };
}

/** What a comment is saved as. */
export const commentItem = (entry: string, text: string) => `${entry}|${text.trim().slice(0, COMMENT_MAX)}`;

/** Everything in the feed that is news to me, and the day it's from. With `today`, only what's from the last two weeks: also a new comment on something older. */
export function newsFor(feed: Feed, me: string, today?: string): Array<{ id: string; day: string }> {
  const from = today ? iso(addDays(parseISO(today), 1 - FEED_DAYS)) : "";
  return [
    ...(feed.care ? [feed.care] : []),
    ...feed.entries.flatMap((e) => [
      ...(e.mine ? [] : [e]),
      ...e.fives.filter((by) => by !== me).map((by) => ({ id: `five:${e.id}:${short(by)}`, day: e.day })),
      ...e.comments.filter((c) => c.by !== me),
    ]),
  ]
    .filter((x) => x.day >= from)
    .map(({ id, day }) => ({ id, day }));
}
