import type { SpeciesId, StageId } from "../design-system";
import { addDays, iso, parseISO } from "./dates";
import { STAGES, petState, type Activity, type Boost, type EventKind, type PetEvent, type World } from "./pet";

/**
 * For the playground: a made-up past that puts the pet exactly where you want it. From there the real rules take over.
 * Pure, so `npm test` can check every combination.
 */
export type TestMood = "happy" | "ok" | "hungry" | "sad" | "weak" | "leaving" | "away";
export interface Wanted {
  species: SpeciesId;
  name: string;
  stage: StageId;
  mood: TestMood;
  /** Enough growth for the next stage: the button to watch it grow appears. */
  ready: boolean;
  /** A bright coat now, and a steady enough week for one at the next stage. */
  radiant: boolean;
  muddy: boolean;
}

/** Meters when it hatched, and how many hours ago that was. */
const START: Record<TestMood, { tummy: number; heart: number; hours: number }> = {
  happy: { tummy: 90, heart: 90, hours: 0.02 },
  ok: { tummy: 60, heart: 48, hours: 0.02 },
  hungry: { tummy: 14, heart: 60, hours: 0.02 },
  sad: { tummy: 70, heart: 12, hours: 0.02 },
  weak: { tummy: 0, heart: 80, hours: 26 },
  leaving: { tummy: 0, heart: 90, hours: 50 },
  away: { tummy: 0, heart: 90, hours: 73 },
};
const CARE: EventKind[] = ["evolve", "feed", "pet", "bath", "play", "arcade", "sitter"];
const DAYS_TOGETHER = 9;

/** Keeps what was bought and worn; forgets care and growth. */
export function arrange(w: World, want: Wanted, me: string, now: number, today: string): World {
  const past = iso(addDays(parseISO(today), -DAYS_TOGETHER));
  const { hours, tummy, heart } = START[want.mood];
  // The run that makes it muddy also cheers it up (+14).
  const meters = { tummy, heart: want.muddy ? Math.max(0, heart - 14) : heart };
  const hatched = now - hours * 36e5;
  const at = (t: number) => new Date(t).toISOString();
  const kept = w.events.filter((e) => !CARE.includes(e.kind)).map((e) => (Date.parse(e.at) > now ? { ...e, at: at(now) } : e));
  const evolved = STAGES.slice(1, STAGES.findIndex((s) => s.id === want.stage) + 1).map(
    (s, i): PetEvent => ({ id: `test-${s.id}`, petId: w.pet.id, userId: me, kind: "evolve", item: s.id === want.stage && want.radiant ? `${s.id}:radiant` : s.id, at: at(hatched + i), day: iso(new Date(hatched)) }),
  );
  const bath: PetEvent[] = want.muddy || want.stage === "egg" ? [] : [{ id: "test-bath", petId: w.pet.id, userId: me, kind: "bath", at: at(now - 1000), day: today }];
  const days = w.home.members.flatMap(({ id: userId }) =>
    Array.from({ length: DAYS_TOGETHER }, (_, i): Activity => {
      const date = iso(addDays(parseISO(today), i - DAYS_TOGETHER));
      if (userId === me && want.muddy && i === DAYS_TOGETHER - 1) return { userId, date, plan: "session", cat: "easy", result: "bloom", miles: 4, steps: 0, doneAt: at(now - 500) };
      return want.radiant ? { userId, date, plan: "rest", miles: 0, steps: 0 } : { userId, date, plan: "none", miles: 0, steps: 5000 };
    }),
  );
  return {
    home: { ...w.home, startedOn: today, members: w.home.members.map((m) => ({ ...m, joinedOn: past })) },
    pet: { ...w.pet, species: want.species, name: want.name, adoptedOn: past, adoptedAt: at(now - DAYS_TOGETHER * 864e5), departedAt: null },
    events: [...kept, ...evolved, ...bath],
    activity: [...w.activity.filter((a) => a.date >= today), ...days],
    boost: { ...w.boost, ...meters, petId: w.pet.id },
  };
}

/** The head start that gives exactly these coins, and the right growth for the stage. */
export function boostFor(w: World, want: Pick<Wanted, "stage" | "ready">, coins: number, now: number, today: string): Boost {
  const i = STAGES.findIndex((s) => s.id === want.stage);
  const [from, to] = [STAGES[i].xp, STAGES[i + 1]?.xp];
  const xp = to === undefined ? from + 800 : want.ready ? to : Math.round(from + (to - from) * (i ? 0.35 : 0.6));
  const MANY = 1e6;
  const s = petState({ ...w, boost: { ...w.boost, xp: 0, coins: MANY } }, now, today);
  return { ...w.boost, xp: xp - s.xp, coins: MANY + coins - s.coins };
}
