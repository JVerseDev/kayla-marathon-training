// Checks the shared feed's rules (src/lib/feed.ts). Run: node scripts/test-feed.mjs (part of npm test).
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = process.argv[2] || "America/Los_Angeles";
const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const F = await srv.ssrLoadModule("/src/lib/feed.ts");
const P = await srv.ssrLoadModule("/src/lib/pet.ts");
const { iso, addDays, parseISO } = await srv.ssrLoadModule("/src/lib/dates.ts");

let fails = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) fails++;
  console.log(pass ? "ok  " : "FAIL", name, pass ? "" : detail);
};

const J = "aaaaaaaa-0000-4000-8000-000000000001";
const K = "bbbbbbbb-0000-4000-8000-000000000002";
const PET = "cccccccc-0000-4000-8000-000000000003";
const TODAY = "2027-01-17"; // a Sunday
const noon = (d) => new Date(...d.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)), 12).toISOString();
const home = { id: "h", code: "x", tz: process.env.TZ, startedOn: "2026-12-24", members: [{ id: J, name: "Jan", joinedOn: "2026-12-24" }, { id: K, name: "Kayla", joinedOn: "2026-12-24" }] };
const pet = { id: PET, species: "capybara", name: "Yuzu", adoptedAt: noon("2027-01-05"), adoptedOn: "2027-01-05" };
let n = 0;
const ev = (kind, day, o = {}) => ({ id: "e" + n++, petId: PET, userId: J, kind, at: noon(day), day, ...o });
const act = (userId, date, o = {}) => ({ userId, date, plan: "session", cat: "easy", miles: 0, steps: 0, ...(o.result && { doneAt: noon(date) }), ...o });
const now = new Date(noon(TODAY)).getTime() + 36e5;
const feed = (events, activity, o = {}) => {
  const world = { home, pet: { ...pet, ...o.pet }, events, activity };
  return F.feedOf(world, P.petState(world, now, TODAY), o.pets ?? [world.pet], o.me ?? J, TODAY);
};
const of = (f, kind) => f.entries.filter((e) => e.kind === kind);

/* workouts */
const run = act(K, "2027-01-16", { cat: "long", result: "rainbow", miles: 9.5, steps: 15200 });
let f = feed([], [run]);
ok("one entry per person per day, steps folded in", f.entries.filter((e) => e.who === K).length === 1 && of(f, "workout")[0].detail === "9.5 mi · above & beyond · 15,200 steps", JSON.stringify(f.entries));
ok("reads well", of(f, "workout")[0].text === "Kayla finished a long run" && of(feed([], [run], { me: K }), "workout")[0].text === "You finished a long run");
ok("undoing the workout takes it away", feed([], [{ ...run, result: undefined, doneAt: undefined, steps: 0 }]).entries.every((e) => e.who !== K));
ok("10,000 steps stand alone without a workout", of(feed([], [act(K, "2027-01-16", { plan: "rest", cat: "rest", result: "clover", steps: 10400 })]), "steps")[0]?.detail === "10,400 steps");
ok("honored rest and 9,999 steps stay out", feed([], [act(K, "2027-01-16", { plan: "rest", cat: "rest", result: "clover", steps: 9999 })]).entries.every((e) => e.who !== K));
ok("race day", of(feed([], [act(K, "2027-01-16", { cat: "race", result: "bloom", miles: 13.1 })]), "race")[0]?.text === "Kayla finished a race!");
ok("nothing from the future", feed([], [act(K, "2027-01-18", { result: "bloom" })]).entries.every((e) => e.who !== K));
ok("ids never change", of(f, "workout")[0].id === "run:2027-01-16:bbbbbbbb");

/* weeks */
const week = (mon, o = {}) => Array.from({ length: 7 }, (_, i) => iso(addDays(parseISO(mon), i))).map((d, i) => act(K, d, i % 3 === 0 ? { plan: "rest", cat: "rest" } : { result: "bloom", miles: 3, ...o }));
ok("a finished week, on its last workout's day", of(feed([], week("2027-01-11")), "week")[0]?.day === "2027-01-16" && of(feed([], week("2027-01-11")), "week")[0].text === "Kayla finished every workout this week");
ok("…last week says so", of(feed([], week("2027-01-04")), "week")[0]?.text === "Kayla finished every workout that week");
ok("…not with one missing", !of(feed([], week("2027-01-11").map((a) => (a.date === "2027-01-13" ? { ...a, result: undefined } : a))), "week").length);
ok("…not when only part of it is known", !of(feed([], week("2027-01-11").slice(2)), "week").length);
ok("…not without a plan", !of(feed([], week("2027-01-11").map((a) => ({ ...a, plan: "none" }))), "week").length);

/* the pet */
const hatch = ev("evolve", "2027-01-08", { item: "baby:radiant", userId: K });
const fed = ev("feed", TODAY, { item: "kibble" });
f = feed([hatch, ev("evolve", "2027-01-09", { item: "baby" }), ev("evolve", "2027-01-12", { item: "adult" }), fed], []);
ok("growing up, once per stage", of(f, "grown").map((e) => e.text).join() === "Yuzu grew into an adult!,Yuzu hatched!", JSON.stringify(of(f, "grown")));
ok("cuddles, snacks and games stay out", feed([hatch, fed, ev("pet", TODAY), ev("play", TODAY, { item: "dash:9" }), ev("buy", TODAY, { item: "cap" })], []).entries.length === 2);
ok("a pet that left, also an earlier one", of(feed([], [], { pets: [pet, { ...pet, id: "dddddddd", name: "Bao", adoptedOn: "2026-12-24", departedAt: noon("2027-01-04") }] }), "left")[0]?.text === "Bao packed its bag and moved on");
const hatchedAt = (hours) => ev("evolve", TODAY, { item: "baby", at: new Date(now - hours * 36e5).toISOString() });
const care = (hours) => feed([hatchedAt(hours)], [], {}).care?.text;
ok("care line: weak, then packing", /feels weak/.test(care(85)) && /packed a little bag/.test(care(110)), `${care(85)} / ${care(110)}`);
ok("…hungry", care(26) === "Yuzu is hungry.", care(26));
ok("…staying with a friend, with what brings it home", /staying with a friend/.test(care(200)) && /Food and hugs/.test(care(200)), care(200));
{
  const t = (min, o) => ({ at: new Date(now - min * 6e4).toISOString(), ...o });
  const kib = (min, o) => ev("feed", TODAY, { item: "kibble", ...t(min, o) });
  const hug = (min, o) => ev("pet", TODAY, t(min, o));
  const cared = [hatchedAt(200), kib(30), kib(29, { userId: K }), ...[20, 19, 18].flatMap((m) => [hug(m), hug(m, { userId: K })])];
  const back = feed(cared, []);
  ok("coming home is one entry, and the line on top goes", of(back, "home").length === 1 && of(back, "home")[0].text === "Yuzu came home" && !/friend/.test(back.care?.text ?? ""), JSON.stringify([of(back, "home"), back.care]));
  ok("…with an id that stays the same", of(feed([...cared, ev("pet", TODAY)], []), "home")[0].id === of(back, "home")[0].id);
  ok("…and no entry for leaving", of(back, "left").length === 0);
}
ok("…gone once it's fed, and never for an egg", !feed([hatchedAt(60), { ...fed, item: "pancakes" }, { ...fed, id: "x2", item: "pancakes" }], []).care && !feed([], []).care);

/* before this phone has watched the hatching */
const talk = ev("comment", "2027-01-08", { userId: K, item: F.commentItem(`pet:${PET.slice(0, 8)}:baby`, "Aww, Yuzu!") });
const real = { home, pet, events: [hatch, talk, ev("highfive", "2027-01-08", { userId: K, item: `pet:${PET.slice(0, 8)}:baby` })], activity: [] };
const egg = P.stillEgg(real, now, TODAY);
f = F.feedOf(egg.world, egg.state, [pet], J, TODAY);
ok("no spoiler: not the hatching, the name, or what was said about it", !JSON.stringify(f).includes("Yuzu") && !JSON.stringify(f).includes("hatched") && !f.care && F.newsFor(f, J).length === 0, JSON.stringify(f));

/* high-fives and comments */
const id = "run:2027-01-16:bbbbbbbb";
const c1 = ev("comment", "2027-01-16", { userId: J, item: F.commentItem(id, " So | proud! ") });
const c2 = ev("comment", "2027-01-17", { userId: K, item: F.commentItem(id, "Thank you") });
const five = ev("highfive", "2027-01-16", { item: id });
f = feed([five, { ...five, id: "again" }, c2, c1], [run]);
let e = f.entries.find((x) => x.id === id);
ok("one high-five each", e.fives.length === 1);
ok("comments in order, any character allowed", e.comments.map((c) => c.text).join("/") === "So | proud!/Thank you", JSON.stringify(e.comments));
ok("you can remove your own", feed([c1, ev("uncomment", TODAY, { item: c1.id })], [run]).entries.find((x) => x.id === id).comments.length === 0);
ok("…but not someone else's", feed([c2, ev("uncomment", TODAY, { item: c2.id })], [run]).entries.find((x) => x.id === id).comments.length === 1);
ok("reactions wait while the workout is unchecked, then come back", feed([c1], []).entries.every((x) => !x.comments.length));
const longest = Math.max(...[...feed([hatch], [...week("2027-01-11")]).entries.map((x) => x.id), `pet:${PET.slice(0, 8)}:champion`].map((x) => F.commentItem(x, "x".repeat(500)).length));
ok("the longest comment fits the database (160)", longest <= 160, longest);
ok("new kinds fit the database's rule", ["highfive", "comment", "uncomment"].every((k) => /^[a-z]{2,16}$/.test(k)));
const s = (ev2) => { const { road, owned, claimed, ...x } = P.petState({ home, pet, events: ev2, activity: [run] }, now, TODAY); return JSON.stringify(x); };
ok("reactions never change the pet", s([hatch, fed]) === s([hatch, fed, five, c1, c2, ev("uncomment", TODAY, { item: c1.id })]));

/* news */
const news = (x, me) => F.newsFor(x, me).map((y) => y.id);
ok("news to Jan: Kayla's run and reply, not their own things", news(f, J).join() === [id, c2.id].join(), news(f, J).join());
ok("news to Kayla: Jan's high-five and comment, not their own run", news(feed([five, c1, c2], [run], { me: K }), K).join() === [`five:${id}:aaaaaaaa`, c1.id].join());

/* limits */
const busy = Array.from({ length: 40 }, (_, i) => iso(addDays(parseISO(TODAY), -i))).flatMap((d) => [J, K].map((u) => act(u, d, { result: "bloom", miles: 3 })));
f = feed([hatch, fed], busy);
ok("30 entries at most, 14 days at most, newest first", f.entries.length === F.FEED_MAX && f.entries.every((x, i) => x.day > "2027-01-03" && (!i || x.day <= f.entries[i - 1].day)), f.entries.length);

/* looking back */
const worldWith = (events, activity) => ({ home, pet, events, activity });
const whole = (events, activity, me = J) => F.feedOf(worldWith(events, activity), P.petState(worldWith(events, activity), now, TODAY), [pet], me, TODAY, true);
const back = whole([hatch, fed], busy);
ok("all the way back, when asked", back.entries.length > 60 && back.entries.some((x) => x.day === iso(addDays(parseISO(TODAY), -39))));
ok("…the same two weeks on top", JSON.stringify(back.entries.slice(0, F.FEED_MAX)) === JSON.stringify(f.entries));
ok("the dot counts the last two weeks only", F.newsFor(back, J, TODAY).every((x) => x.day > "2027-01-03"));
const late = ev("comment", TODAY, { userId: K, item: F.commentItem("run:2026-12-20:aaaaaaaa", "I remember this one") });
ok("…but a new comment on an old run is news", F.newsFor(whole([hatch, late], busy), J, TODAY).some((x) => x.id === late.id));

/* the Lately tab */
const L = await srv.ssrLoadModule("/src/lib/history.ts");
const old = { ...pet, id: "dddddddd-0000-4000-8000-000000000004", name: "Miso", adoptedOn: "2026-12-24" };
const cared = [
  ev("feed", "2026-12-26", { petId: old.id, item: "kibble" }),
  ...[1, 2, 3].map((i) => ev("pet", "2027-01-10", { at: new Date(new Date(noon("2027-01-10")).getTime() + i * 6e4).toISOString() })),
  ev("bath", "2027-01-10", { userId: K }),
  ev("play", TODAY, { item: "trail:40:1", amount: 7 }),
  ev("place", TODAY, { item: "shelf1:sh-plant" }),
];
const lately = L.historyOf(worldWith([hatch, ...cared], []), [pet, old], J);
ok("Lately: newest first, back to the first pet", lately[0].day === TODAY && lately.at(-1).text === "You gave Miso kibble", JSON.stringify(lately));
ok("…cuddles in a row are one line", lately.filter((x) => x.text.includes("cuddled")).map((x) => x.text).join() === "You cuddled Yuzu ×3");
ok("…says who, and leaves out moving furniture", lately.some((x) => x.text === "Kayla gave Yuzu a bath") && lately.filter((x) => x.day === TODAY).length === 1);
const hidden = P.stillEgg(worldWith([hatch, ...cared], []), now, TODAY);
ok("…and never gives away the hatching", !/Yuzu|hatched/.test(JSON.stringify(L.historyOf(hidden.world, [pet, old], J))));
const lots = L.historyOf(worldWith(Array.from({ length: 900 }, (_, i) => ev("feed", iso(addDays(parseISO(TODAY), -(i % 300))), { item: "kibble" })), []), [pet], J);
ok("…nothing is cut off", lots.length === 900);

await srv.close();
console.log(fails ? `\n${fails} failed` : "\nThe feed works");
process.exit(fails ? 1 : 0);
