/**
 * Which reminder, if any, someone should get right now. Pure, so it can be tested (scripts/test-pet.mjs).
 *
 * Gentle on purpose: at most one a day, four a week, never between 9pm and 8am, only when there's something
 * to do that hasn't been done, and a week off after three go unanswered. A pet about to leave skips the
 * weekly limit and the week off, but still only asks once a day.
 */
export type Kind = "bag" | "weak" | "evolve" | "comment" | "cheer" | "partner" | "workout" | "hungry" | "steps";
export interface Input {
  now: Date;
  me: { id: string; tz: string; lastSeenAt: Date };
  sent: Array<{ kind: string; day: string; at: Date }>;
  pet: { name: string; stage: string; evolveReady: boolean; emptyAt?: Date; leavesAt?: Date } | null;
  mates: Array<{ id: string; name: string }>;
  /** Everyone's rows for the last couple of days. */
  activity: Array<{ userId: string; date: string; plan: string; cat?: string; result?: string; steps: number; doneAt?: Date }>;
  events: Array<{ id?: string; userId: string; kind: string; item?: string; day: string; at: Date }>;
}
export interface Nudge {
  kind: Kind;
  day: string;
  title: string;
  body: string;
  /** Page to open instead of the Pet tab. */
  open?: "feed";
}

const HOUR = 36e5;
const DAY = 24 * HOUR;
const FROM = 8;
const UNTIL = 21;
const PER_WEEK = 4;
const WORKOUTS_PER_WEEK = 2;

export function localTime(at: Date, tz: string): { day: string; hour: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(at).map((x) => [x.type, x.value]),
  );
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}
const pick = (list: string[], day: string) => list[[...day].reduce((n, c) => n + c.charCodeAt(0), 0) % list.length];

export function decide({ now, me, sent, pet, mates, activity, events }: Input): Nudge | null {
  const { day, hour } = localTime(now, me.tz);
  if (!pet || hour < FROM || hour >= UNTIL) return null;
  if (sent.some((s) => s.day === day)) return null;
  const t = now.getTime();
  const nudge = (kind: Kind, title: string, body: string): Nudge => ({ kind, day, title, body });

  // 1. About to leave.
  const empty = pet.emptyAt ? (t - pet.emptyAt.getTime()) / HOUR : -1;
  if (pet.stage !== "egg" && empty >= 48) return nudge("bag", `${pet.name} packed a little bag`, "It's very hungry and thinking of leaving. Even free kibble will make it stay.");
  if (pet.stage !== "egg" && empty >= 24) return nudge("weak", `${pet.name} feels weak`, "It hasn't eaten in a while. A bowl of kibble would help a lot.");

  // The gentle ones have limits.
  const week = sent.filter((s) => t - s.at.getTime() < 7 * DAY);
  if (week.length >= PER_WEEK) return null;
  const unanswered = sent.filter((s) => s.at > me.lastSeenAt);
  if (unanswered.length >= 3 && unanswered.some((s) => t - s.at.getTime() < 7 * DAY)) return null;

  // 2. Ready to grow.
  if (pet.evolveReady && !sent.some((s) => s.kind === "evolve" && t - s.at.getTime() < 3 * DAY))
    return nudge("evolve", pet.stage === "egg" ? "The egg is moving!" : `Something's happening to ${pet.name}…`, "Come and see!");

  // 3. News from the other person since you last looked.
  const mine = activity.find((a) => a.userId === me.id && a.date === day);
  const removed = new Set(events.filter((e) => e.kind === "uncomment").map((e) => `${e.userId} ${e.item}`));
  const reminded = Math.max(0, ...sent.filter((s) => s.kind === "comment").map((s) => s.at.getTime()));
  for (const m of mates) {
    // Never what it says: phones show reminders on the lock screen. One reminder covers everything said before it.
    if (events.some((e) => e.kind === "comment" && e.userId === m.id && e.at > me.lastSeenAt && e.at.getTime() > reminded && !removed.has(`${m.id} ${e.id}`)))
      return { ...nudge("comment", `${m.name} left you a comment`, "Tap to read it."), open: "feed" };
    if (events.some((e) => e.kind === "cheer" && e.userId === m.id && e.item === me.id && e.day === day && e.at > me.lastSeenAt)) return nudge("cheer", `${m.name} sent you a high-five!`, `${pet.name} wants to deliver it in person.`);
    const a = activity.find((x) => x.userId === m.id && x.date === day);
    if (a?.plan === "session" && a.result && a.doneAt && a.doneAt > me.lastSeenAt)
      return nudge("partner", `${m.name} finished today's workout`, pet.stage === "egg" ? "The egg feels warmer already." : `${pet.name} is proud. And probably muddy.`);
  }

  // 4. A workout this morning.
  if (hour < 11 && mine?.plan === "session" && !mine.result && localTime(me.lastSeenAt, me.tz).day !== day && week.filter((s) => s.kind === "workout").length < WORKOUTS_PER_WEEK)
    return nudge("workout", pick([`${pet.name} is doing stretches`, `${pet.name} laced its tiny shoes`, `${pet.name} believes in you`], day), mine.cat === "long" ? "Long run day! It'll wait by the door." : "There's a workout on today's plan. It'll cheer from here.");

  // 5. Evening: nobody has fed it and it'll be hungry by morning.
  if (hour >= 17 && pet.stage !== "egg" && pet.emptyAt && pet.emptyAt.getTime() - t < 14 * HOUR && !events.some((e) => e.kind === "feed" && e.day === day))
    return nudge("hungry", pick([`${pet.name} is looking at its bowl`, `${pet.name}'s tummy made a noise`, `${pet.name} saved you a seat at dinner`], day), "A quick snack before bed?");

  // 6. So close to 10,000.
  if (hour >= 17 && mine && mine.steps >= 7000 && mine.steps < 10000)
    return nudge("steps", `${(10000 - mine.steps).toLocaleString("en-US")} steps to 10,000`, `${pet.name} would love a little evening walk.`);

  return null;
}
