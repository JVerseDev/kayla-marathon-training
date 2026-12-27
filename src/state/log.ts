import { createStore } from "./store";
import { clearQueue, markSaved, queueWrite } from "./sync";
import { currentUserId } from "./session";
import { supabase } from "../lib/supabase";
import { DEMO, PLAYGROUND } from "../lib/mode";
import { setPlan } from "../lib/plan";
import { petStore } from "./petStore";
import type { PlanDay } from "../data/types";
import type { Shell } from "../design-system/pocket/components/Foundations";
import { cachedShell, isShell } from "./look";

export interface LogEntry {
  done?: boolean;
  miles?: number;
  hr?: number;
  rpe?: number;
  notes?: string;
  /** Went above & beyond (extra reps, extra effort) — grows a rainbow flower. */
  bonus?: boolean;
  updatedAt?: string;
}
export interface CheckIn {
  mood?: number;
  energy?: number;
}
export type Theme = "light" | "dark";
export interface Profile {
  /** `null`: follow the phone. */
  theme: Theme | null;
  /** The handheld's color. `null`: teal. */
  shell: Shell | null;
  /** Garden flower states seen on the last Garden visit, keyed by ISO date — drives the new-bloom celebration. */
  gardenSeen: Record<string, string>;
  /** Week bouquets already celebrated: { [week]: "bouquet" | "gold" }. `null` until first Garden visit (then seeded silently). */
  bouquetsSeen: Record<string, string> | null;
  /** Has this person been through the welcome guide? `null`: unknown (demo, or migration 0007 not run yet), so never show it by itself. */
  welcomeSeen: boolean | null;
}

/** Workout log keyed by ISO date — table `workout_logs`. */
export const logStore = createStore<Record<string, LogEntry>>({});
/** Daily mood & energy keyed by ISO date — table `checkins`. */
export const checkinStore = createStore<Record<string, CheckIn>>({});
/** Theme, shell color + garden memory — table `profiles`. */
export const profileStore = createStore<Profile>({ theme: null, shell: cachedShell(), gardenSeen: {}, bouquetsSeen: null, welcomeSeen: null });
/** Is `profiles.shell` there (migration 0008)? Until a loaded row shows it, the app doesn't send it, so saving keeps working. */
let shellColumn = false;
/** Does the shell color reach the account, or only this phone for now? */
export const shellSaves = () => shellColumn;

export const useLog = () => logStore.use();
export const useCheckins = () => checkinStore.use();
export const useProfile = () => profileStore.use();

/** Sync-queue keys, also used by components to show save status. */
export const logKey = (date: string) => "log:" + date;
export const checkinKey = (date: string) => "checkin:" + date;
export const PROFILE_KEY = "profile";

/* ---------- rows ⇄ entries ---------- */

type Row = Record<string, unknown>;
const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));
const clean = <T extends object>(o: T): T => {
  (Object.keys(o) as Array<keyof T>).forEach((k) => o[k] === undefined && delete o[k]);
  return o;
};

const logToRow = (userId: string, date: string, e: LogEntry): Row => ({
  user_id: userId,
  date,
  done: e.done ?? null,
  miles: e.miles ?? null,
  hr: e.hr ?? null,
  rpe: e.rpe ?? null,
  notes: e.notes ?? null,
  bonus: e.bonus ?? null,
});
const rowToLog = (r: Row): LogEntry =>
  clean({
    done: (r.done as boolean | null) ?? undefined,
    miles: num(r.miles),
    hr: num(r.hr),
    rpe: num(r.rpe),
    notes: (r.notes as string | null) ?? undefined,
    bonus: (r.bonus as boolean | null) ?? undefined,
    updatedAt: (r.updated_at as string | null) ?? undefined,
  });
const checkinToRow = (userId: string, date: string, c: CheckIn): Row => ({ user_id: userId, date, mood: c.mood ?? null, energy: c.energy ?? null });
const rowToCheckin = (r: Row): CheckIn => clean({ mood: num(r.mood), energy: num(r.energy) });
const profileToRow = (userId: string, p: Profile): Row => ({
  user_id: userId,
  theme: p.theme,
  garden_seen: p.gardenSeen,
  bouquets_seen: p.bouquetsSeen,
  // Only ever switched on, so another phone that hasn't refreshed can't bring the guide back.
  ...(p.welcomeSeen && { welcome_seen: true }),
  ...(shellColumn && { shell: p.shell }),
});

/* ---------- demo (public page): this browser only ---------- */

const DEMO_KEY = PLAYGROUND ? "sfm27.playground.v1" : "sfm27.demo.v1";

/** Demo: fill the stores from localStorage. */
export function loadDemo() {
  try {
    const o = JSON.parse(localStorage.getItem(DEMO_KEY) || "{}");
    logStore.set(o.log ?? {});
    checkinStore.set(o.checkins ?? {});
    profileStore.set({ theme: null, shell: null, gardenSeen: {}, bouquetsSeen: null, welcomeSeen: null, ...o.profile });
    if (o.pet) petStore.set(o.pet);
  } catch {
    /* unreadable — start fresh */
  }
}

function saveDemo(keys: string[]) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify({ log: logStore.get(), checkins: checkinStore.get(), profile: profileStore.get(), pet: petStore.get() }));
    markSaved(keys);
  } catch {
    /* storage full or blocked — the demo keeps working in memory */
  }
}

/** Save one row: to this browser in the demo, otherwise through the Supabase write queue. */
export function persist(key: string, build: Parameters<typeof queueWrite>[1]) {
  if (DEMO) saveDemo([key]);
  else queueWrite(key, build);
}

/* ---------- load ---------- */

/** Fetch everything for the signed-in user and fill the stores. Throws on failure. */
export async function loadAll(): Promise<void> {
  const [l, c, p] = await Promise.all([
    supabase.from("workout_logs").select("*"),
    supabase.from("checkins").select("*"),
    supabase.from("profiles").select("*").maybeSingle(),
  ]);
  const err = l.error || c.error || p.error;
  if (err) throw new Error(err.message);
  const log: Record<string, LogEntry> = {};
  (l.data as Row[]).forEach((r) => (log[r.date as string] = rowToLog(r)));
  const checkins: Record<string, CheckIn> = {};
  (c.data as Row[]).forEach((r) => (checkins[r.date as string] = rowToCheckin(r)));
  const pr = p.data as Row | null;
  setPlan(pr?.plan); // read-only here: the app never writes `plan`
  shellColumn = !!pr && "shell" in pr;
  logStore.set(log);
  checkinStore.set(checkins);
  profileStore.set({
    theme: pr?.theme === "light" || pr?.theme === "dark" ? pr.theme : null,
    // The account's pick wins. Without one (or without the column), this phone's own last pick stays.
    shell: isShell(pr?.shell) ? pr.shell : cachedShell(),
    gardenSeen: (pr?.garden_seen as Record<string, string>) ?? {},
    bouquetsSeen: (pr?.bouquets_seen as Record<string, string> | null) ?? null,
    // Closed on this phone while this was loading? Then it stays closed.
    welcomeSeen: profileStore.get().welcomeSeen || ((pr?.welcome_seen as boolean | undefined) ?? null),
  });
}

/** Forget the in-memory data (sign-out). */
export function clearLocal() {
  clearQueue();
  setPlan("sf27");
  logStore.reset();
  checkinStore.reset();
  profileStore.reset();
  petStore.reset();
}

/* ---------- writes (optimistic, queued) ---------- */

export function entry(log: Record<string, LogEntry>, d: Pick<PlanDay, "date">): LogEntry {
  return log[d.date] || {};
}

/** Any day with a date: one of the plan, or one after it (lib/freeDays.ts). */
type LogDay = Pick<PlanDay, "date">;

export function setEntry(d: LogDay, patch: Partial<LogEntry>) {
  const log = logStore.get();
  const next = clean<LogEntry>({ ...(log[d.date] || {}), ...patch, updatedAt: new Date().toISOString() });
  logStore.set({ ...log, [d.date]: next });
  persist(logKey(d.date), (uid) => ({
    table: "workout_logs",
    row: logToRow(uid, d.date, logStore.get()[d.date] || {}),
    onConflict: "user_id,date",
  }));
}

export function toggleDone(d: LogDay) {
  setEntry(d, { done: !logStore.get()[d.date]?.done });
}

export function setCheckIn(date: string, patch: Partial<CheckIn>) {
  const all = checkinStore.get();
  checkinStore.set({ ...all, [date]: { ...(all[date] || {}), ...patch } });
  persist(checkinKey(date), (uid) => ({
    table: "checkins",
    row: checkinToRow(uid, date, checkinStore.get()[date] || {}),
    onConflict: "user_id,date",
  }));
}

/** Update the profile row. Skips the write when nothing actually changed. */
export function setProfile(patch: Partial<Profile>) {
  const cur = profileStore.get();
  const next = { ...cur, ...patch };
  if (JSON.stringify(next) === JSON.stringify(cur)) return;
  profileStore.set(next);
  persist(PROFILE_KEY, (uid) => ({ table: "profiles", row: profileToRow(uid, profileStore.get()), onConflict: "user_id" }));
}

/* ---------- backup / restore / reset ---------- */

/** Everything logged, as backup text (same format as the localStorage era). */
export function exportAll(): string {
  return JSON.stringify({ app: "sfm27", version: 1, log: logStore.get(), checkins: checkinStore.get() });
}

function requireUser(): string {
  const uid = currentUserId();
  if (!uid) throw new Error("You're signed out. Sign in and try again.");
  return uid;
}

/** Upload a backup to Supabase (merges over existing days). Throws "bad backup" for unreadable text. */
export async function importAll(text: string): Promise<{ days: number }> {
  let o: { log?: Record<string, LogEntry>; checkins?: Record<string, CheckIn> };
  try {
    o = JSON.parse(text);
  } catch {
    throw new Error("bad backup");
  }
  if (!o || typeof o !== "object" || Array.isArray(o) || typeof o.log !== "object") throw new Error("bad backup");
  const isDate = (k: string) => /^\d{4}-\d{2}-\d{2}$/.test(k);
  const log = Object.entries(o.log || {}).filter(([k]) => isDate(k));
  const checkins = Object.entries(o.checkins || {}).filter(([k]) => isDate(k));
  if (DEMO) {
    logStore.set({ ...logStore.get(), ...Object.fromEntries(log) });
    checkinStore.set({ ...checkinStore.get(), ...Object.fromEntries(checkins) });
    saveDemo([...log.map(([k]) => logKey(k)), ...checkins.map(([k]) => checkinKey(k))]);
    return { days: log.length };
  }
  const uid = requireUser();
  const [a, b] = await Promise.all([
    log.length ? supabase.from("workout_logs").upsert(log.map(([k, e]) => logToRow(uid, k, e)), { onConflict: "user_id,date" }) : { error: null },
    checkins.length ? supabase.from("checkins").upsert(checkins.map(([k, c]) => checkinToRow(uid, k, c)), { onConflict: "user_id,date" }) : { error: null },
  ]);
  const err = a.error || b.error;
  if (err) throw new Error(err.message);
  await loadAll();
  markSaved([...log.map(([k]) => logKey(k)), ...checkins.map(([k]) => checkinKey(k))]);
  return { days: log.length };
}

/** Erase every logged day, check-in and garden memory for this account (keeps the theme and shell color). */
export async function resetAll(): Promise<void> {
  if (DEMO) {
    logStore.set({});
    checkinStore.set({});
    profileStore.set({ ...profileStore.get(), gardenSeen: {}, bouquetsSeen: {} });
    saveDemo([]);
    return;
  }
  const uid = requireUser();
  clearQueue();
  const [a, b, c] = await Promise.all([
    supabase.from("workout_logs").delete().eq("user_id", uid),
    supabase.from("checkins").delete().eq("user_id", uid),
    supabase.from("profiles").upsert(profileToRow(uid, { ...profileStore.get(), gardenSeen: {}, bouquetsSeen: {} }), { onConflict: "user_id" }),
  ]);
  const err = a.error || b.error || c.error;
  if (err) {
    await loadAll().catch(() => {}); // show what's really left
    throw new Error(err.message);
  }
  logStore.set({});
  checkinStore.set({});
  profileStore.set({ ...profileStore.get(), gardenSeen: {}, bouquetsSeen: {} });
}
