import { configError, supabase } from "../lib/supabase";
import { createStore } from "./store";

export type SessionState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "signedIn"; userId: string; email: string };

const sessionStore = createStore<SessionState>({ status: configError ? "signedOut" : "loading" });

let started = false;
/** Listen to Supabase auth once. Fires INITIAL_SESSION on start (also after a magic-link redirect). */
export function startAuth() {
  if (started || configError) return;
  started = true;
  supabase.auth.onAuthStateChange((_event, s) => {
    const cur = sessionStore.get();
    if (!s?.user) {
      if (cur.status !== "signedOut") sessionStore.set({ status: "signedOut" });
      return;
    }
    // Token refreshes keep the same user — don't churn state (that would reload data).
    if (cur.status === "signedIn" && cur.userId === s.user.id) return;
    sessionStore.set({ status: "signedIn", userId: s.user.id, email: s.user.email ?? "" });
  });
}

export const useSession = () => sessionStore.use();

export function currentUserId(): string | null {
  const s = sessionStore.get();
  return s.status === "signedIn" ? s.userId : null;
}

/** Sends the magic-link email (it also carries a 6-digit code if the email template includes {{ .Token }}). */
export async function signInWithEmail(email: string) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + location.pathname },
  });
  if (error) throw error;
}

/** Signs in with the 6-digit code from the email — handy in the home-screen app, where links open in Safari. */
export async function verifyEmailCode(email: string, token: string) {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
}

/** Email + password sign-in. No email is sent. */
export async function signInWithPassword(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** Set or change the signed-in user's password (accounts made with a sign-in link start without one). */
export async function setPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

/** Work to do while still signed in (e.g. stop this phone's reminders). Problems there never block signing out. */
const leaving: Array<() => Promise<unknown>> = [];
export const beforeSignOut = (f: () => Promise<unknown>) => void leaving.push(f);

export async function signOut() {
  await Promise.all(leaving.map((f) => f().catch(() => {})));
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
