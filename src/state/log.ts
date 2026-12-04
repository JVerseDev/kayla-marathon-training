import { createStore } from "./store";
import type { PlanDay } from "../data/types";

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

/** Workout log keyed by ISO date. */
export const logStore = createStore<Record<string, LogEntry>>("sfm27.log.v1", {});
/** Daily mood & energy keyed by ISO date. */
export const checkinStore = createStore<Record<string, CheckIn>>("sfm27.checkin.v1", {});

/** Garden flower states seen on the last Garden visit, keyed by ISO date — drives the new-bloom celebration. */
export const gardenSeenStore = createStore<Record<string, string>>("sfm27.garden.seen.v1", {});

/** Week bouquets already celebrated: { [week]: "bouquet" | "gold" }. `null` until first Garden visit (then seeded silently). */
export const bouquetSeenStore = createStore<Record<string, string> | null>("sfm27.garden.bouquets.v1", null);

export const useLog = () => logStore.use();
export const useCheckins = () => checkinStore.use();

export function entry(log: Record<string, LogEntry>, d: PlanDay): LogEntry {
  return log[d.date] || {};
}

export function setEntry(d: PlanDay, patch: Partial<LogEntry>): boolean {
  const log = logStore.get();
  const next: LogEntry = { ...(log[d.date] || {}), ...patch, updatedAt: new Date().toISOString() };
  (Object.keys(next) as Array<keyof LogEntry>).forEach((k) => next[k] === undefined && delete next[k]);
  return logStore.set({ ...log, [d.date]: next });
}

export function toggleDone(d: PlanDay): boolean {
  return setEntry(d, { done: !logStore.get()[d.date]?.done });
}

export function setCheckIn(date: string, patch: Partial<CheckIn>): boolean {
  const all = checkinStore.get();
  return checkinStore.set({ ...all, [date]: { ...(all[date] || {}), ...patch } });
}

/** Everything saved, for backup. */
export function exportAll(): string {
  return JSON.stringify({ app: "sfm27", version: 1, log: logStore.get(), checkins: checkinStore.get() });
}
export function importAll(text: string): { ok: boolean; days: number; persisted: boolean } {
  const o = JSON.parse(text);
  if (!o || typeof o !== "object" || Array.isArray(o) || typeof o.log !== "object") throw new Error("bad backup");
  const p1 = logStore.set(o.log || {});
  const p2 = checkinStore.set(o.checkins || {});
  return { ok: true, days: Object.keys(o.log || {}).length, persisted: p1 && p2 };
}
export function resetAll() {
  logStore.set({});
  checkinStore.set({});
  gardenSeenStore.set({});
  bouquetSeenStore.set({});
}
