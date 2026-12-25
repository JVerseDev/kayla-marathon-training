import { useSyncExternalStore } from "react";
import { supabase } from "../lib/supabase";
import { currentUserId } from "./session";

/**
 * Write queue to Supabase. UI updates optimistically; each row key ("log:2027-01-03",
 * "checkin:…", "profile") is coalesced so only its latest value is sent. Failed writes
 * retry with backoff, then again when the browser comes back online or on `retryAll()`.
 */

export type SaveState = "idle" | "saving" | "saved" | "offline" | "error";
export interface KeyStatus {
  state: SaveState;
  savedAt?: string;
  error?: string;
}
interface Write {
  table: string;
  row: Record<string, unknown>;
  /** The whole row: added, or put over the old one. */
  onConflict?: string;
  /** Or only these columns, of the row with this id. For rows two people share, so neither undoes the other's change. */
  id?: string;
}
/** Builds the row from the store at flush time, so the newest value always wins. */
type Build = (userId: string) => Write;

const DEBOUNCE = 250;
const BACKOFF = [1000, 4000, 15000];

const pending = new Map<string, Build>();
const failed = new Map<string, Build>();
const inflight = new Set<string>();
let statuses: Record<string, KeyStatus> = {};
let summary = { pending: 0, failed: 0, offline: typeof navigator !== "undefined" && !navigator.onLine };
let attempt = 0;
let flushTimer: number | undefined;
let retryTimer: number | undefined;
const subs = new Set<() => void>();

function emit() {
  const offline = !navigator.onLine;
  const p = pending.size + inflight.size;
  const f = failed.size;
  if (p !== summary.pending || f !== summary.failed || offline !== summary.offline) summary = { pending: p, failed: f, offline };
  subs.forEach((fn) => fn());
}
function setStatus(key: string, s: KeyStatus) {
  statuses = { ...statuses, [key]: s };
}

export function queueWrite(key: string, build: Build) {
  failed.delete(key);
  pending.set(key, build);
  setStatus(key, { state: navigator.onLine ? "saving" : "offline" });
  emit();
  window.clearTimeout(flushTimer);
  flushTimer = window.setTimeout(flush, DEBOUNCE);
}

async function flush() {
  if (!navigator.onLine) {
    pending.forEach((_, k) => setStatus(k, { state: "offline" }));
    emit();
    return;
  }
  const userId = currentUserId();
  const batch = [...pending.entries()].filter(([k]) => !inflight.has(k));
  if (!batch.length) return;
  batch.forEach(([k]) => {
    pending.delete(k);
    inflight.add(k);
  });
  emit();
  let anyFailed = false;
  await Promise.all(
    batch.map(async ([k, build]) => {
      let error: string | null = null;
      if (!userId) error = "You're signed out.";
      else {
        try {
          const w = build(userId);
          const to = supabase.from(w.table);
          const r = await (w.id ? to.update(w.row).eq("id", w.id) : to.upsert(w.row, { onConflict: w.onConflict }));
          if (r.error) error = r.error.message;
        } catch (e) {
          error = e instanceof Error ? e.message : "Network error";
        }
      }
      inflight.delete(k);
      if (pending.has(k)) return; // a newer edit arrived meanwhile; it will be sent next
      if (error) {
        anyFailed = true;
        failed.set(k, build);
        setStatus(k, { state: navigator.onLine ? "error" : "offline", error });
      } else {
        setStatus(k, { state: "saved", savedAt: new Date().toISOString() });
      }
    }),
  );
  if (anyFailed) scheduleRetry();
  else if (!failed.size) attempt = 0;
  if (pending.size) flushTimer = window.setTimeout(flush, DEBOUNCE);
  emit();
}

function scheduleRetry() {
  window.clearTimeout(retryTimer);
  if (attempt >= BACKOFF.length) return; // give up until the user taps Retry or we come back online
  retryTimer = window.setTimeout(retryAll, BACKOFF[attempt++]);
}

/** Re-send everything that failed. */
export function retryAll() {
  window.clearTimeout(retryTimer);
  failed.forEach((b, k) => {
    pending.set(k, b);
    setStatus(k, { state: "saving" });
  });
  failed.clear();
  emit();
  flush();
}

/** Drop queued writes (sign-out, reset). */
export function clearQueue() {
  window.clearTimeout(flushTimer);
  window.clearTimeout(retryTimer);
  pending.clear();
  failed.clear();
  statuses = {};
  attempt = 0;
  emit();
}

/** True when nothing is waiting to be written — safe to refresh from the server. */
export const isIdle = () => !pending.size && !failed.size && !inflight.size;

/** Mark keys as just saved (after a bulk restore that bypassed the queue). */
export function markSaved(keys: string[]) {
  const at = new Date().toISOString();
  keys.forEach((k) => setStatus(k, { state: "saved", savedAt: at }));
  emit();
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    attempt = 0;
    retryAll();
  });
  window.addEventListener("offline", () => {
    pending.forEach((_, k) => setStatus(k, { state: "offline" }));
    emit();
  });
  window.addEventListener("beforeunload", (e) => {
    if (!isIdle()) e.preventDefault(); // "Leave site? Changes may not be saved."
  });
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const IDLE: KeyStatus = { state: "idle" };

/** Save status for one row key. */
export function useSaveStatus(key: string): KeyStatus {
  return useSyncExternalStore(subscribe, () => statuses[key] ?? IDLE);
}
/** All row statuses (for lists). */
export function useSaveStatuses(): Record<string, KeyStatus> {
  return useSyncExternalStore(subscribe, () => statuses);
}
/** Counts for the header indicator. */
export function useSyncSummary() {
  return useSyncExternalStore(subscribe, () => summary);
}
