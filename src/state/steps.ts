import { friendlyError, supabase } from "../lib/supabase";
import { currentUserId } from "./session";

/**
 * Apple Health → steps. A web app can't read Apple Health, so an Apple Shortcut sends the day's
 * steps to the `ingest_steps` function with a private key (supabase/migrations/0005_steps.sql).
 */
export const SHORTCUT_NAME = "Pet steps";
/** Runs the Shortcut from the app (iPhone only). */
export const RUN_SHORTCUT = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}`;
/** iCloud link to the ready-made Shortcut, once someone has built and shared it. */
export const SHORTCUT_LINK = (import.meta.env.VITE_STEPS_SHORTCUT_URL as string | undefined) || "";
export const STEPS_URL = `${import.meta.env.VITE_SUPABASE_URL ?? ""}/rest/v1/rpc/ingest_steps`;
export const PUBLIC_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "";

const check = (e: { message?: string } | null) => {
  if (e) throw new Error(friendlyError(e.message ?? ""));
};

export interface StepKey {
  createdAt: string;
  lastUsedAt?: string;
}
/** Whether this account has a key, and when the Shortcut last used it. */
export async function getStepKey(): Promise<StepKey | null> {
  const r = await supabase.from("step_keys").select("created_at,last_used_at").maybeSingle();
  check(r.error);
  return r.data ? { createdAt: r.data.created_at as string, lastUsedAt: (r.data.last_used_at as string | null) ?? undefined } : null;
}
/** Makes a key, replacing any old one. It can only be shown this once. */
export async function newStepKey(): Promise<string> {
  const r = await supabase.rpc("new_step_key");
  check(r.error);
  return r.data as string;
}
/** Starts over: removes the key, so the old Shortcut stops working. Steps already saved stay. */
export async function resetStepKey(): Promise<void> {
  const uid = currentUserId();
  if (!uid) throw new Error("You're signed out. Sign in and try again.");
  const r = await supabase.from("step_keys").delete().eq("user_id", uid);
  check(r.error);
}
