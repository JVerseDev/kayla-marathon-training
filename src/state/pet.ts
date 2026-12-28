import { useEffect, useMemo, useState } from "react";
import { DAYS, PLAN, actual, dayIndexOf } from "../lib/plan";
import { bloomState, isGrown } from "../lib/garden";
import { addDays, diffDays, iso, parseISO } from "../lib/dates";
import { LITTLE_ONE, cleanName, petState, purchase, stillEgg, type Activity, type ActivityResult, type EventKind, type Home, type PetEvent, type PetRow, type PetState, type World } from "../lib/pet";
import { ribbonThing } from "../data/petRibbons";
import { freeWorkout } from "../lib/freeDays";
import type { SpeciesId } from "../design-system/pixel/species";
import { DEMO, PLAYGROUND } from "../lib/mode";
import { friendlyError, supabase } from "../lib/supabase";
import { logStore, persist } from "./log";
import { petStore, type PetData } from "./petStore";
import { missedHatching, usePetSeen } from "./seenPet";
import { currentUserId } from "./session";
import { isIdle } from "./sync";

/**
 * The shared pet. Reads: `loadPet` fills petStore. Writes: small append-only events plus one
 * `activity_days` row per person and day, through the same save queue as the workout log.
 * The partner only ever sees `activity_days`: never notes, heart rate or effort ratings.
 */

const DEMO_USER = "me";
export const myId = () => (DEMO ? DEMO_USER : currentUserId());
const uuid = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
const todayISO = () => iso(clock());

/** The game's clock. Only the playground can move it; there it survives a reload, or the pet's past would be in the future. */
const SKEW_KEY = "sfm27.playground.clock.v1";
let skew = PLAYGROUND ? readSkew() : 0;
function readSkew() {
  try {
    return Number(localStorage.getItem(SKEW_KEY)) || 0;
  } catch {
    return 0;
  }
}
export const clock = () => new Date(Date.now() + skew);
export function setClock(to: Date) {
  if (!PLAYGROUND) return;
  skew = to.getTime() - Date.now();
  try {
    localStorage.setItem(SKEW_KEY, String(skew));
  } catch {
    /* storage blocked: the clock is right again after a reload */
  }
  petStore.set({ ...petStore.get() });
  mirrorActivity();
}

/* ---------- rows ---------- */

type Row = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined ? undefined : String(v));

const rowToPet = (r: Row): PetRow => ({ id: r.id as string, species: r.species as SpeciesId, name: r.name as string, adoptedAt: r.adopted_at as string, adoptedOn: r.adopted_on as string, departedAt: str(r.departed_at) ?? null });
const rowToEvent = (r: Row): PetEvent => ({
  id: r.id as string,
  petId: r.pet_id as string,
  userId: r.user_id as string,
  kind: r.kind as EventKind,
  item: str(r.item),
  amount: r.amount === null ? undefined : Number(r.amount),
  at: r.at as string,
  day: r.day as string,
});
const rowToActivity = (r: Row): Activity => ({
  userId: r.user_id as string,
  date: r.date as string,
  plan: r.plan as Activity["plan"],
  cat: str(r.cat) as Activity["cat"],
  result: str(r.result) as ActivityResult | undefined,
  miles: Number(r.miles ?? 0),
  steps: Number(r.steps ?? 0),
  doneAt: str(r.done_at),
});

/* ---------- load ---------- */

const PAGE = 1000;
/** Server time of the newest event we have, so refreshes only fetch what's new. */
let newestEvent = "";
/** When the last full load finished. */
/** Counts changes made on this phone, so a refresh never undoes one that happened while it was loading. */
let edits = 0;

/** Missing table / function: the pet migrations haven't been run yet. */
const notSetUp = (e: { code?: string; message?: string }) => ["42P01", "42883", "PGRST205", "PGRST202"].includes(e.code ?? "");

export async function loadPet(): Promise<void> {
  if (DEMO) {
    mirrorActivity();
    return;
  }
  const uid = currentUserId();
  if (!uid) return;
  try {
    const h = await supabase.from("home_members").select("home_id").eq("user_id", uid).maybeSingle();
    if (h.error) throw h.error;
    if (!h.data) {
      petStore.set({ status: "none", pets: [], events: [], activity: [] });
      return;
    }
    const homeId = (h.data as Row).home_id as string;
    const cur = petStore.get();
    const same = cur.status === "ready" && cur.home?.id === homeId;
    if (!same) newestEvent = "";
    const editsBefore = edits;
    const [home, members, pets, activity] = await Promise.all([
      supabase.from("homes").select("*").eq("id", homeId).single(),
      supabase.from("home_members").select("*").eq("home_id", homeId).order("joined_on"),
      supabase.from("pets").select("*").eq("home_id", homeId).order("adopted_at", { ascending: false }),
      supabase.from("activity_days").select("*").order("date", { ascending: false }).limit(PAGE),
    ]);
    const err = home.error || members.error || pets.error || activity.error;
    if (err) throw err;
    const events = new Map((same ? cur.events : []).map((e) => [e.id, e]));
    // A few minutes of overlap in case two saves landed out of order.
    const from = newestEvent ? new Date(new Date(newestEvent).getTime() - 5 * 60000).toISOString() : "1970-01-01T00:00:00Z";
    for (let page = 0; ; page++) {
      const r = await supabase.from("pet_events").select("*").eq("home_id", homeId).gt("created_at", from).order("created_at").order("id").range(page * PAGE, page * PAGE + PAGE - 1);
      if (r.error) throw r.error;
      (r.data as Row[]).forEach((x) => {
        events.set(x.id as string, rowToEvent(x));
        if ((x.created_at as string) > newestEvent) newestEvent = x.created_at as string;
      });
      if (r.data.length < PAGE) break;
    }
    const hr = home.data as Row;
    const info: Home = {
      id: homeId,
      code: hr.code as string,
      tz: hr.tz as string,
      startedOn: hr.started_on as string,
      members: (members.data as Row[]).map((m) => ({ id: m.user_id as string, name: m.name as string, joinedOn: m.joined_on as string })),
    };
    let petRows = (pets.data as Row[]).map(rowToPet);
    let days = (activity.data as Row[]).map(rowToActivity);
    if (same) {
      const mine = petStore.get();
      mine.events.forEach((e) => events.has(e.id) || events.set(e.id, e));
      if (edits !== editsBefore || !isIdle()) {
        // Something of mine is newer than what was fetched: keep my version of my things.
        petRows = petRows.map((p) => mine.pets.find((m) => m.id === p.id) ?? p);
        days = [...days.filter((a) => a.userId !== uid), ...mine.activity.filter((a) => a.userId === uid)];
      }
    }
    petStore.set({ status: "ready", home: info, pets: petRows, events: [...events.values()], activity: days });
    mirrorActivity();
  } catch (e) {
    const x = e as { code?: string; message?: string };
    const cur = petStore.get();
    if (notSetUp(x)) petStore.set({ ...cur, status: "off" });
    else if (cur.status !== "ready") petStore.set({ ...cur, status: "error", error: friendlyError(x.message ?? e) });
    // Otherwise keep showing what we have; the next refresh tries again.
  }
}

/* ---------- writes ---------- */

const set = (patch: Partial<PetData>) => {
  edits++;
  petStore.set({ ...petStore.get(), ...patch });
};

function saveEvent(e: PetEvent) {
  const homeId = petStore.get().home!.id;
  persist("petev:" + e.id, (uid) => ({
    table: "pet_events",
    row: { id: e.id, home_id: homeId, pet_id: e.petId, user_id: uid, kind: e.kind, item: e.item ?? null, amount: e.amount ?? null, at: e.at, day: e.day },
    onConflict: "id",
  }));
}

export const currentPet = (d: PetData = petStore.get()) => d.pets[0];

/** Record something you did with the pet. Shows right away; saves in the background. */
export function petDo(kind: EventKind, item?: string, amount?: number) {
  const d = petStore.get();
  const pet = currentPet(d);
  const me = myId();
  if (!d.home || !pet || !me) return;
  const e: PetEvent = { id: uuid(), petId: pet.id, userId: me, kind, item, amount, at: clock().toISOString(), day: todayISO() };
  set({ events: [...d.events, e] });
  saveEvent(e);
}

/** Buy something for coins, at the price that's on it right now. */
export const buyThing = (id: string, price: number) => petDo("buy", ...purchase(id, price));
/** Take something from the ribbon shelf. */
export const tradeFor = (id: string) => petDo("trade", id, ribbonThing(id)!.ribbons);

/** How it's doing, for the reminder service. Never the name: this phone may not know the newest one yet. */
function savePet(id: string) {
  persist("pet:" + id, () => {
    const d = petStore.get();
    const s = id === currentPet(d)?.id ? worldState(d) : null;
    return {
      table: "pets",
      id,
      row: {
        departed_at: d.pets.find((x) => x.id === id)!.departedAt ?? null,
        ...(s && {
          stage: s.stage,
          evolve_ready: s.evolveReady,
          tummy_empty_at: s.emptyAt ? new Date(s.emptyAt).toISOString() : null,
          leaves_at: s.leavesAt ? new Date(s.leavesAt).toISOString() : null,
        }),
      },
    };
  });
}

/** The name is Kayla's to give and to change (`canPick`), whatever a screen offers. */
export function renamePet(text: string) {
  if (!canPick()) return;
  const d = petStore.get();
  const pet = currentPet(d);
  const name = cleanName(text);
  if (!pet || !name || name === pet.name) return;
  set({ pets: d.pets.map((p) => (p.id === pet.id ? { ...p, name } : p)) });
  persist("petname:" + pet.id, () => ({ table: "pets", id: pet.id, row: { name: petStore.get().pets.find((p) => p.id === pet.id)!.name } }));
}

const fail = (e: { message?: string } | null) => {
  if (e) throw new Error(friendlyError(e.message ?? ""));
};

/** Only Kayla's side chooses a pet, names it when it hatches, and changes its name later. (The public demo has one visitor, who does.) */
export const canPick = () => (DEMO && !PLAYGROUND) || PLAN.picksPet;

/** Start a new egg (and the home, the first time). It gets its name when it hatches. Throws a readable error. */
export async function adopt(species: SpeciesId): Promise<void> {
  if (!canPick()) throw new Error(`${PLAN.partner} chooses the pet.`);
  const now = clock();
  const day = iso(now);
  const pet: PetRow = { id: uuid(), species, name: LITTLE_ONE, adoptedAt: now.toISOString(), adoptedOn: day, departedAt: null };
  const d = petStore.get();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles";
  if (DEMO) {
    const home = d.home ?? { id: "demo", code: "", tz, startedOn: day, members: [{ id: DEMO_USER, name: "You", joinedOn: day }] };
    set({ status: "ready", home, pets: [pet, ...d.pets] });
    mirrorActivity();
    persist("pet:" + pet.id, () => ({ table: "pets", row: {}, onConflict: "id" }));
    return;
  }
  let homeId = d.home?.id;
  if (!homeId) {
    const r = await supabase.rpc("create_home", { p_name: PLAN.athlete, p_tz: tz, p_day: day });
    fail(r.error);
    homeId = r.data as string;
  }
  const r = await supabase.from("pets").insert({ id: pet.id, home_id: homeId, species, name: pet.name, adopted_at: pet.adoptedAt, adopted_on: pet.adoptedOn });
  // Someone else adopted a moment earlier: just show their egg.
  if (r.error && r.error.code !== "23505") fail(r.error);
  await loadPet();
}

/** Move in with someone by their code. `leave` gives up a home you're alone in, and its pet. */
export async function joinHome(code: string, leave = false): Promise<void> {
  const r = await supabase.rpc("join_home", { p_code: code.trim().toUpperCase(), p_name: PLAN.athlete, p_day: todayISO(), p_leave: leave });
  fail(r.error);
  await loadPet();
}

/* ---------- activity: my log, as the pet sees it ---------- */

const saveActivity = (a: Activity) =>
  persist("act:" + a.date, (uid) => ({
    table: "activity_days",
    // Steps are left out on purpose: the Shortcut may have saved newer ones.
    row: { user_id: uid, date: a.date, plan: a.plan, cat: a.cat ?? null, result: a.result ?? null, miles: a.miles, done_at: a.doneAt ?? null },
    onConflict: "user_id,date",
  }));

/** Copy workouts (since the home started, plus the next two weeks of plan) into activity rows. */
export function mirrorActivity() {
  const d = petStore.get();
  const me = myId();
  if (d.status !== "ready" || !d.home || !me) return;
  const log = logStore.get();
  const today = parseISO(todayISO());
  const todayIdx = dayIndexOf(today);
  const by = new Map(d.activity.filter((a) => a.userId === me).map((a) => [a.date, a]));
  const changed: Activity[] = [];
  const start = parseISO(d.home.startedOn);
  for (let i = 0; i <= diffDays(today, start) + 14; i++) {
    const at = addDays(start, i);
    const date = iso(at);
    const day = DAYS[dayIndexOf(at)];
    const old = by.get(date);
    let what: Pick<Activity, "plan" | "cat" | "result" | "miles">;
    if (day) {
      const bloom = bloomState(log, day, todayIdx);
      const result = isGrown(bloom) || bloom === "clover" ? (bloom as ActivityResult) : undefined;
      what = { plan: day.cat === "rest" ? "rest" : "session", cat: day.cat, result, miles: result && day.miles > 0 ? actual(log, day) : 0 };
    } else {
      // Outside the plan only what was logged matters.
      if (at > today || (!log[date]?.done && !old?.result)) continue;
      what = freeWorkout(log[date]);
    }
    const next: Activity = { userId: me, date, ...what, steps: old?.steps ?? 0, doneAt: what.result ? (old?.doneAt ?? clock().toISOString()) : undefined };
    const same = old && old.plan === next.plan && old.cat === next.cat && old.result === next.result && Math.abs(old.miles - next.miles) < 0.005 && !!old.doneAt === !!next.doneAt;
    if (!same) changed.push(next);
  }
  if (!changed.length) return;
  const dates = new Set(changed.map((c) => c.date));
  set({ activity: [...d.activity.filter((a) => a.userId !== me || !dates.has(a.date)), ...changed] });
  changed.forEach(saveActivity);
}
logStore.subscribe(mirrorActivity);

/** Type steps in by hand. */
export function setSteps(date: string, steps: number) {
  const d = petStore.get();
  const me = myId();
  if (!me) return;
  const n = Math.max(0, Math.min(100000, Math.round(steps)));
  const old = d.activity.find((a) => a.userId === me && a.date === date) ?? { userId: me, date, plan: "none" as const, miles: 0, steps: 0 };
  set({ activity: [...d.activity.filter((a) => a !== old), { ...old, steps: n }] });
  persist("steps:" + date, (uid) => ({ table: "activity_days", row: { user_id: uid, date, steps: n, steps_source: "manual" }, onConflict: "user_id,date" }));
}

/* ---------- reading it ---------- */

export function worldOf(d: PetData): World | null {
  const pet = currentPet(d);
  return d.status === "ready" && d.home && pet ? { home: d.home, pet, events: d.events, activity: d.activity, boost: d.boost } : null;
}
export function worldState(d: PetData): PetState | null {
  const w = worldOf(d);
  return w && petState(w, clock().getTime(), todayISO());
}

export interface PetView {
  data: PetData;
  /** On a phone that hasn't watched it hatch, these two still show an egg (`stillEgg`). */
  world: World | null;
  state: PetState | null;
  /** How it's really doing. */
  real: PetState | null;
  now: number;
  today: string;
}

/** The pet as of now; recalculates when something happens and once a minute. */
export function usePet(): PetView {
  const data = petStore.use();
  const seen = usePetSeen();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 60000);
    return () => window.clearInterval(t);
  }, []);
  const view = useMemo(() => {
    const now = clock().getTime();
    const today = todayISO();
    const world = worldOf(data);
    const real = world && petState(world, now, today);
    const early = world && real && real.stage !== "egg" && !real.departedAt && !world.pet.departedAt && missedHatching(seen, world.pet.id);
    return { data, ...(early ? stillEgg(world, now, today) : { world, state: real }), real, now, today };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, tick, seen]);
  // A friend comes or goes on the second, not on the minute.
  const next = view.state?.guests.nextAt;
  useEffect(() => {
    if (!next) return;
    const wait = next - clock().getTime();
    if (wait > 60000) return;
    const t = window.setTimeout(() => setTick((n) => n + 1), Math.max(0, wait) + 50);
    return () => window.clearTimeout(t);
  }, [next, view.now]);
  return view;
}

let savedSnap = "";

/**
 * Runs once, in App: keeps the reminder service's copy fresh. A pet that runs out of food goes to stay with a friend and
 * comes back (`awayAt` in lib/pet.ts), so nothing is written down as left any more.
 */
export function usePetKeeper({ real: state, world }: PetView) {
  const gone = state?.departedAt;
  const snap = world && state && !gone ? [world.pet.id, state.stage, state.evolveReady, Math.round((state.emptyAt ?? 0) / 6e5), Math.round((state.leavesAt ?? 0) / 6e5), state.awayAt ? "away" : ""].join() : "";
  useEffect(() => {
    if (DEMO || !snap || snap === savedSnap || !world) return;
    savedSnap = snap;
    savePet(world.pet.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap]);
}
