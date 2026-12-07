import { createClient } from "@supabase/supabase-js";
import { DEMO } from "./mode";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Set when the env vars are missing; the boot screen shows it instead of the app. */
export const configError =
  !url || !key ? "Supabase isn't set up yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, then restart npm run dev." : null;

/**
 * The one Supabase client. The auth session is the only thing supabase-js keeps
 * in localStorage; all app data lives in Supabase tables.
 */
export const supabase = createClient(url || "http://localhost:54321", key || "missing-key", {
  // The demo never signs in or calls Supabase; keep the client inert there (no session, no refresh timers).
  auth: DEMO
    ? { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    : { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
});

/** Plain-language message for a failed Supabase/network call. */
export function friendlyError(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  if (!m || /failed to fetch|networkerror|load failed|network request failed/i.test(m))
    return "Couldn't reach the server. Check your connection and try again.";
  if (/rate limit|too many/i.test(m)) return "Too many tries. Wait a minute, then try again.";
  if (/invalid login credentials/i.test(m)) return "That email and password don't match. Check them, or email yourself a sign-in link instead.";
  if (/email not confirmed/i.test(m)) return "This account isn't confirmed yet. Email yourself a sign-in link instead.";
  if (/should be different from the old password/i.test(m)) return "That's already your password. Pick a new one.";
  if (/password should be at least|weak password|password is too weak/i.test(m)) return "That password is too short or too simple. Try a longer one.";
  if (/token has expired|invalid.*(otp|token)|otp.*(expired|invalid)/i.test(m)) return "That code is wrong or has expired. Check the latest email, or resend.";
  return m;
}
