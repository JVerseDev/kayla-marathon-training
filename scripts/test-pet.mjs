// Checks the pet game's rules and the reminder service. Run: npm test  (add a timezone to try a phone elsewhere:
// node scripts/test-pet.mjs Asia/Tokyo — the pet lives in its home's timezone, so results must not change).
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = process.argv[2] || "America/Los_Angeles";
const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const P = await srv.ssrLoadModule("/src/lib/pet.ts");
const { iso, addDays, parseISO } = await srv.ssrLoadModule("/src/lib/dates.ts");
const { decide } = await srv.ssrLoadModule("/supabase/functions/nudge/decide.ts");
const W = await srv.ssrLoadModule("/supabase/functions/nudge/webpush.ts");

let fails = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) fails++;
  console.log(pass ? "ok  " : "FAIL", name, pass ? "" : detail);
};
const at = (s) => new Date(s + "-08:00"); // winter, Los Angeles

/* ---------- game rules ---------- */

const home = { id: "h", code: "x", tz: "America/Los_Angeles", startedOn: "2026-12-24", members: [{ id: "j", name: "Jan", joinedOn: "2026-12-24" }, { id: "k", name: "Kayla", joinedOn: "2026-12-24" }] };
const pet = { id: "p", species: "capybara", name: "Yuzu", adoptedAt: at("2026-12-24T12:00:00").toISOString(), adoptedOn: "2026-12-24" };
let n = 0;
const ev = (kind, when, o = {}) => ({ id: "e" + n++, petId: "p", userId: "j", kind, at: at(when).toISOString(), day: when.slice(0, 10), ...o });
const act = (userId, date, o = {}) => ({ userId, date, plan: "session", cat: "easy", miles: 0, steps: 0, ...o });
const st = (events, activity, now) => P.petState({ home, pet, events, activity }, at(now).getTime(), now.slice(0, 10));
const hatch = ev("evolve", "2026-12-25T09:00:00", { item: "baby" });
const kibble = (when, o) => ev("feed", when, { item: "kibble", ...o });

let s = st([], [], "2026-12-30T12:00:00");
ok("an egg never leaves", s.mood === "egg" && !s.departedAt && !s.leavesAt);
s = st([], [act("j", "2026-12-20", { result: "bloom", miles: 5 })], "2026-12-24T13:00:00");
ok("effort before adoption doesn't count", s.xp === 6 && s.coins === 30, `${s.xp} xp, ${s.coins} coins`);
s = st([], [act("j", "2026-12-24", { result: "bloom", miles: 5 }), act("k", "2026-12-24", { plan: "rest" })], "2026-12-24T13:00:00");
ok("a planned rest day meets the goal", s.today.team && s.chests.length === 1);

s = st([hatch], [], "2026-12-25T09:00:00");
const leaves = s.leavesAt;
for (const [when, mood] of [["2026-12-25T23:00:00", "asleep"], ["2026-12-26T14:30:00", "hungry"], ["2026-12-28T12:00:00", "weak"], ["2026-12-29T12:00:00", "leaving"], ["2026-12-31T12:00:00", "gone"]]) {
  s = st([hatch], [], when);
  ok(`never fed: ${mood} by ${when.slice(5, 16)}`, s.mood === mood, s.mood);
}
ok("it leaves exactly when the app said it would", Math.abs(s.departedAt - leaves) < 1000);
s = st([hatch, kibble("2026-12-29T13:00:00")], [], "2026-12-29T13:01:00");
ok("feeding at the last minute saves it", s.mood !== "leaving" && s.tummy === 30 && !s.departedAt);
s = st([hatch, kibble("2027-01-02T13:00:00")], [], "2027-01-02T13:01:00");
ok("feeding after it left does nothing", s.mood === "gone");
s = st([hatch, kibble("2026-12-27T10:00:00"), kibble("2026-12-27T10:01:00")], [], "2026-12-27T10:02:00");
ok("kibble is once a day each", s.tummy <= 30, s.tummy);
const daily = Array.from({ length: 60 }, (_, i) => kibble(iso(addDays(parseISO("2026-12-25"), i)) + "T19:00:00"));
s = st([hatch, ...daily], [], "2027-02-22T20:00:00");
ok("one free kibble a day is enough to keep it", !s.departedAt && s.streak.current === 60 && s.owned.has("streakbow"));

s = st([hatch, ev("sitter", "2026-12-25T10:00:00")], [], "2027-01-01T09:00:00");
ok("the sitter keeps it fed for a week", s.tummy > 60);
s = st([hatch, ev("sitter", "2026-12-28T10:00:00")], [], "2027-01-03T09:00:00");
ok("the sitter stops it from leaving", !s.departedAt);

s = st([ev("buy", "2026-12-24T12:00:00", { item: "wings", amount: 300 })], [], "2026-12-24T13:00:00");
ok("coins never go below zero", s.coins === 0);
s = st([ev("gift", "2026-12-24T12:00:00"), ev("gift", "2026-12-24T12:00:01"), ev("chest", "2026-12-24T12:00:00", { item: "2026-12-24" }), ev("chest", "2026-12-24T12:00:00", { item: "2026-12-24", userId: "k" })], [], "2026-12-24T13:00:00");
ok("gifts and chests pay once", s.coins === 30 + P.giftCoins("2026-12-24", "j") + P.chestCoins("2026-12-24", "h"));
const ran = act("k", "2026-12-25", { result: "bloom", doneAt: at("2026-12-25T11:00:00").toISOString(), miles: 4 });
ok("a run makes it muddy", st([hatch], [ran], "2026-12-25T12:00:00").muddy);
ok("a bath cleans it", !st([hatch, ev("bath", "2026-12-25T11:30:00")], [ran], "2026-12-25T12:00:00").muddy);

const cats = ["rest", "easy", "pilates", "easy", "rest", "long", "recovery"];
const year = [];
const grown = {};
for (let i = 0; i < 231; i++) {
  const d = iso(addDays(parseISO("2026-12-24"), i));
  for (const u of ["j", "k"]) {
    const cat = cats[i % 7];
    const result = P.seeded(u + d) < 0.15 ? undefined : cat === "rest" ? "clover" : "bloom";
    year.push(act(u, d, { cat, plan: cat === "rest" ? "rest" : "session", result, miles: 4, steps: P.seeded("w" + u + d) < 0.4 ? 11000 : 6000 }));
  }
  s = st([], year, d + "T21:00:00");
  for (const g of P.STAGES) if (s.xp >= g.xp) grown[g.id] ??= i + 1;
}
ok("two steady people: junior in ~1 week, adult in ~9, champion in ~24", grown.junior <= 10 && grown.adult >= 49 && grown.adult <= 77 && grown.champion >= 147 && grown.champion <= 189, JSON.stringify(grown));

/* ---------- reminders: what and when ---------- */

const base = {
  now: at("2027-01-06T18:00:00"),
  me: { id: "j", tz: "America/Los_Angeles", lastSeenAt: at("2027-01-05T20:00:00") },
  sent: [],
  pet: { name: "Yuzu", stage: "junior", evolveReady: false, emptyAt: at("2027-01-08T12:00:00") },
  mates: [{ id: "k", name: "Kayla" }],
  activity: [],
  events: [],
};
const nudge = (o) => decide({ ...base, ...o })?.kind ?? null;
const sent = (kind, when) => ({ kind, day: when.slice(0, 10), at: at(when) });
const hungrySoon = { ...base.pet, emptyAt: at("2027-01-07T07:30:00") };
const starving = { ...base.pet, emptyAt: at("2027-01-04T12:00:00") };
const today = { userId: "j", date: "2027-01-06", plan: "session", cat: "long", steps: 0 };

ok("nothing to say: stays quiet", nudge({}) === null);
ok("no pet: stays quiet", nudge({ pet: null }) === null);
ok("evening, hungry by morning, nobody fed it", nudge({ pet: hungrySoon }) === "hungry");
ok("…but not if someone fed it today", nudge({ pet: hungrySoon, events: [{ userId: "k", kind: "feed", day: "2027-01-06", at: at("2027-01-06T08:00:00") }] }) === null);
ok("…and not at lunchtime", nudge({ pet: hungrySoon, now: at("2027-01-06T12:00:00") }) === null);
ok("packed bag", nudge({ pet: starving }) === "bag");
for (const h of ["00", "05", "07", "21", "23"]) ok(`quiet at ${h}:30, even with a packed bag`, nudge({ pet: starving, now: at(`2027-01-06T${h}:30:00`) }) === null);
ok("one a day, even with a packed bag", nudge({ pet: starving, sent: [sent("workout", "2027-01-06T08:30:00")] }) === null);
const four = ["01", "02", "03", "05"].map((d) => sent("steps", `2027-01-${d}T18:00:00`));
ok("four a week at most", nudge({ pet: hungrySoon, sent: four }) === null);
ok("…except when it's about to leave", nudge({ pet: starving, sent: four }) === "bag");
const ignored = ["02", "03", "04"].map((d) => sent("steps", `2027-01-${d}T18:00:00`));
ok("three unanswered: takes a break", nudge({ pet: hungrySoon, sent: ignored, me: { ...base.me, lastSeenAt: at("2027-01-01T09:00:00") } }) === null);
ok("…and starts again after opening the app", nudge({ pet: hungrySoon, sent: ignored }) === "hungry");
ok("ready to grow", nudge({ pet: { ...base.pet, evolveReady: true } }) === "evolve");
ok("workout morning", nudge({ now: at("2027-01-06T08:30:00"), activity: [today] }) === "workout");
ok("…not once it's done", nudge({ now: at("2027-01-06T08:30:00"), activity: [{ ...today, result: "bloom" }] }) === null);
ok("…not on a rest day", nudge({ now: at("2027-01-06T08:30:00"), activity: [{ ...today, plan: "rest" }] }) === null);
ok("…not if the app was already open today", nudge({ now: at("2027-01-06T08:30:00"), activity: [today], me: { ...base.me, lastSeenAt: at("2027-01-06T07:00:00") } }) === null);
const kDone = { ...today, userId: "k", result: "bloom", doneAt: at("2027-01-06T10:00:00") };
ok("the other person finished a workout", nudge({ activity: [kDone] }) === "partner");
ok("…old news if you've looked since", nudge({ activity: [kDone], me: { ...base.me, lastSeenAt: at("2027-01-06T11:00:00") } }) === null);
ok("a high-five for you", nudge({ events: [{ userId: "k", kind: "cheer", item: "j", day: "2027-01-06", at: at("2027-01-06T10:00:00") }] }) === "cheer");
ok("nearly at 10,000 steps", decide({ ...base, activity: [{ ...today, plan: "rest", steps: 8200 }] })?.title === "1,800 steps to 10,000");
ok("an egg never gets hungry reminders", nudge({ pet: { ...starving, stage: "egg" } }) === null);

/* ---------- reminders: encryption, against the example in RFC 8291 section 5 ---------- */

const sender = { pub: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8", d: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw" };
const xy = W.unb64(sender.pub);
const curve = { name: "ECDH", namedCurve: "P-256" };
const keys = {
  publicKey: await crypto.subtle.importKey("raw", xy, curve, true, []),
  privateKey: await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: W.b64(xy.slice(1, 33)), y: W.b64(xy.slice(33)), d: sender.d }, curve, false, ["deriveBits"]),
};
const sealed = await W.encrypt(
  "When I grow up, I want to be a watermelon",
  { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" },
  { salt: W.unb64("DGv6ra1nlYgDCS1FRnbzlw"), keys },
);
ok("encrypts exactly like the standard's example", W.b64(sealed) === "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");

const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const vapid = { publicKey: W.b64(await crypto.subtle.exportKey("raw", pair.publicKey)), privateKey: (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, subject: "https://example.com/" };
const header = await W.vapidHeader("https://web.push.apple.com/abc", vapid, 0);
const [, head, claims, sig, k] = header.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/) ?? [];
ok("the sign-in header is signed correctly", await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pair.publicKey, W.unb64(sig), new TextEncoder().encode(`${head}.${claims}`)));
const c = JSON.parse(new TextDecoder().decode(W.unb64(claims)));
ok("…for the right push service, for 12 hours", c.aud === "https://web.push.apple.com" && c.exp === 43200 && k === vapid.publicKey);

await srv.close();
console.log(fails ? `\n${fails} FAILED` : "\nAll passed");
process.exit(fails ? 1 : 0);
