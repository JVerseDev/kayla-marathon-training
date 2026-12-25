import { DEMO } from "../lib/mode";
import { friendlyError, supabase } from "../lib/supabase";
import { beforeSignOut, currentUserId } from "./session";

/**
 * Phone reminders (Web Push). This device's address is saved in `push_subscriptions`;
 * the `nudge` Edge Function decides what to send and when (supabase/functions/nudge/decide.ts).
 */

const VAPID = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) ?? "";

/** install = iPhone Safari tab: reminders only work from the Home Screen app. */
export type PushState = "off" | "on" | "denied" | "install" | "unsupported";

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const registration = () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
async function current(): Promise<PushSubscription | null> {
  if (!canPush() || Notification.permission !== "granted") return null;
  return (await registration()).pushManager.getSubscription();
}

export async function pushState(): Promise<PushState> {
  if (DEMO || !VAPID) return "unsupported";
  if (!canPush()) return isIOS() && !isInstalled() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  return (await current()) ? "on" : "off";
}

const bytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function save(sub: PushSubscription) {
  const j = sub.toJSON();
  return supabase.from("push_subscriptions").upsert(
    {
      endpoint: sub.endpoint,
      user_id: currentUserId(),
      p256dh: j.keys!.p256dh,
      auth: j.keys!.auth,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles",
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: "endpoint" },
  );
}

/** Call straight from a tap: iPhones only show the permission question then. */
export async function enablePush(): Promise<PushState> {
  const p = await Notification.requestPermission();
  if (p !== "granted") return p === "denied" ? "denied" : "off";
  await registration();
  const reg = await navigator.serviceWorker.ready;
  const opts = { userVisibleOnly: true, applicationServerKey: bytes(VAPID) };
  let sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe(opts));
  let r = await save(sub);
  if (r.error) {
    // This device's address may belong to another account that used it before: get a fresh one.
    await sub.unsubscribe();
    sub = await reg.pushManager.subscribe(opts);
    r = await save(sub);
  }
  if (r.error) {
    await sub.unsubscribe();
    throw new Error(friendlyError(r.error.message));
  }
  return "on";
}

export async function disablePush(): Promise<PushState> {
  const sub = await current();
  if (sub) {
    const r = await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    if (r.error) throw new Error(friendlyError(r.error.message));
    await sub.unsubscribe();
  }
  return "off";
}

/** The app was opened: ignored reminders start counting from zero, and the icon badge goes away. */
export async function touchPush(): Promise<void> {
  if (DEMO || !VAPID || !currentUserId()) return;
  try {
    const sub = await current();
    if (!sub) return;
    void (navigator as { clearAppBadge?: () => Promise<void> }).clearAppBadge?.().catch(() => {});
    await save(sub);
  } catch {
    /* not important: it runs again next time the app opens */
  }
}

/** Sends a reminder to this account's devices right now. */
export async function testPush(): Promise<void> {
  const r = await supabase.functions.invoke("nudge", { body: { test: true } });
  if (r.error) throw new Error("The reminder service didn't answer. It may not be set up yet.");
  if (!(r.data as { sent?: number })?.sent) throw new Error("No reminder went out. Turn reminders off and on, then try again.");
}

if (!DEMO) beforeSignOut(disablePush);
