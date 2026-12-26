/**
 * The reminder service. Two ways in:
 *  - the schedule (supabase/nudge-cron.example.sql) with the `x-nudge-secret` header: checks everyone who turned reminders on;
 *  - the app's "Send a test" button, signed in: sends one to that person's own devices.
 * Deploy: supabase functions deploy nudge --no-verify-jwt   (it checks callers itself, below)
 * Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, NUDGE_SECRET (node scripts/vapid.mjs) and APP_URL.
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import { decide, localTime, type Input } from "./decide.ts";
import { send, type Target, type Vapid } from "./webpush.ts";

const env = (k: string) => {
  const v = Deno.env.get(k);
  if (!v) throw new Error(`Missing secret ${k}`);
  return v;
};
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const date = (v: string | null | undefined) => (v ? new Date(v) : undefined);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
    const appUrl = env("APP_URL").replace(/\/*$/, "/");
    const vapid: Vapid = { publicKey: env("VAPID_PUBLIC_KEY"), privateKey: env("VAPID_PRIVATE_KEY"), subject: appUrl };

    /** Sends to every device; true if at least one accepted it. Forgets devices that are gone. */
    const deliver = async (devices: Target[], title: string, body: string, page = "pet") => {
      // "web_push: 8030" lets newer iPhones show it even if the app's worker isn't running.
      const message = JSON.stringify({ web_push: 8030, notification: { title, body, navigate: `${appUrl}#${page}`, app_badge: "1" } });
      let ok = false;
      for (const d of devices) {
        try {
          const r = await send(d, message, vapid);
          if (r.ok) ok = true;
          else if (r.gone) await db.from("push_subscriptions").delete().eq("endpoint", d.endpoint);
          else console.error("push refused", new URL(d.endpoint).host, r.status);
        } catch (e) {
          console.error("push failed", new URL(d.endpoint).host, String(e));
        }
      }
      return ok;
    };
    const must = <T>(r: { data: T | null; error: { message: string } | null }): T => {
      if (r.error) throw new Error(r.error.message);
      return r.data as T;
    };

    if (req.headers.get("x-nudge-secret") !== env("NUDGE_SECRET")) {
      const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /i, "");
      const { data } = await db.auth.getUser(token);
      if (!data.user) return reply({ error: "Not allowed" }, 401);
      const mine = must(await db.from("push_subscriptions").select("endpoint,p256dh,auth").eq("user_id", data.user.id));
      return reply({ sent: (await deliver(mine, "It works!", "This is what a gentle reminder looks like.")) ? 1 : 0 });
    }

    const now = new Date();
    const ago = (days: number) => new Date(now.getTime() - days * 864e5).toISOString();
    const subs = must(await db.from("push_subscriptions").select("*").order("last_seen_at", { ascending: false }));
    let sent = 0;
    for (const id of new Set(subs.map((s) => s.user_id as string))) {
      try {
        const devices = subs.filter((s) => s.user_id === id); // most recently used first
        const home = must(await db.from("home_members").select("home_id").eq("user_id", id).maybeSingle()) as { home_id: string } | null;
        if (!home) continue;
        const members = must(await db.from("home_members").select("user_id,name").eq("home_id", home.home_id));
        const ids = members.map((m) => m.user_id as string);
        const [pet, log, activity, events] = await Promise.all([
          db.from("pets").select("*").eq("home_id", home.home_id).is("departed_at", null).maybeSingle(),
          db.from("push_log").select("kind,day,sent_at").eq("user_id", id).gte("sent_at", ago(30)),
          db.from("activity_days").select("*").in("user_id", ids).gte("date", ago(2).slice(0, 10)),
          db.from("pet_events").select("id,user_id,kind,item,day,at").eq("home_id", home.home_id).gte("at", ago(2)),
        ]);
        const p = must(pet);
        const input: Input = {
          now,
          me: { id, tz: devices[0].tz, lastSeenAt: new Date(devices[0].last_seen_at) },
          sent: must(log).map((l) => ({ kind: l.kind, day: l.day, at: new Date(l.sent_at) })),
          pet: p && { name: p.name, stage: p.stage, evolveReady: p.evolve_ready, emptyAt: date(p.tummy_empty_at), leavesAt: date(p.leaves_at) },
          mates: members.filter((m) => m.user_id !== id).map((m) => ({ id: m.user_id, name: m.name })),
          activity: must(activity).map((a) => ({ userId: a.user_id, date: a.date, plan: a.plan, cat: a.cat ?? undefined, result: a.result ?? undefined, steps: a.steps, doneAt: date(a.done_at) })),
          events: must(events).map((e) => ({ id: e.id, userId: e.user_id, kind: e.kind, item: e.item ?? undefined, day: e.day, at: new Date(e.at) })),
        };
        const n = decide(input);
        if (!n) continue;
        // Write it down first: better to miss one than to send two.
        must(await db.from("push_log").insert({ user_id: id, kind: n.kind, day: localTime(now, input.me.tz).day }));
        if (await deliver(devices as Target[], n.title, n.body, n.open)) sent++;
      } catch (e) {
        console.error("skipped one person", String(e)); // the others still get theirs
      }
    }
    return reply({ sent });
  } catch (e) {
    console.error(String(e));
    return reply({ error: "Something went wrong" }, 500);
  }
});
