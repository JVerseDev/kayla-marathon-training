// Checks the pet game's rules and the reminder service. Run: npm test  (add a timezone to try a phone elsewhere:
// node scripts/test-pet.mjs Asia/Tokyo — the pet lives in its home's timezone, so results must not change).
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = process.argv[2] || "America/Los_Angeles";
const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const P = await srv.ssrLoadModule("/src/lib/pet.ts");
const G = await srv.ssrLoadModule("/src/lib/petGoals.ts");
const R = await srv.ssrLoadModule("/src/lib/petRoad.ts");
const GD = await srv.ssrLoadModule("/src/data/petGoals.ts");
const FR = await srv.ssrLoadModule("/src/data/petFriends.ts");
const RD = await srv.ssrLoadModule("/src/data/petRoad.ts");
const CAT = await srv.ssrLoadModule("/src/data/petCatalog.ts");
const RB = await srv.ssrLoadModule("/src/data/petRibbons.ts");
const RR = await srv.ssrLoadModule("/src/lib/ribbons.ts");
const AR = await srv.ssrLoadModule("/src/lib/arcade.ts");
const PL = await srv.ssrLoadModule("/src/lib/petPlays.ts");
const SH = await srv.ssrLoadModule("/src/lib/shop.ts");
const PLANS = { j: (await srv.ssrLoadModule("/src/data/napa.ts")).NAPA_DAYS, k: (await srv.ssrLoadModule("/src/data/plan.generated.ts")).DAYS };
const { iso, addDays, parseISO } = await srv.ssrLoadModule("/src/lib/dates.ts");
const { decide } = await srv.ssrLoadModule("/supabase/functions/nudge/decide.ts");
const W = await srv.ssrLoadModule("/supabase/functions/nudge/webpush.ts");

let fails = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) fails++;
  console.log(pass ? "ok  " : "FAIL", name, pass ? "" : detail);
};
const at = (s) => new Date(s + "-08:00"); // winter, Los Angeles

/* ---------- its name ---------- */

ok("a name is trimmed, 16 characters at most", P.cleanName("  Bao ") === "Bao" && P.cleanName("Sir Dumpling the Third") === "Sir Dumpling the" && P.cleanName("   ") === "");
ok("a new egg has no name yet", !P.isNamed({ name: P.LITTLE_ONE }) && P.isNamed({ name: "Bao" }));
ok("someone can still pick the stand-in as the name", P.isNamed({ name: P.cleanName(P.LITTLE_ONE) }));
ok("suggested names all fit", CAT.SPECIES.every((s) => s.names.every((x) => P.cleanName(x) === x)));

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
for (const [when, mood] of [["2026-12-25T23:00:00", "asleep"], ["2026-12-26T14:30:00", "hungry"], ["2026-12-28T12:00:00", "weak"], ["2026-12-29T12:00:00", "leaving"], ["2026-12-31T12:00:00", "away"]]) {
  s = st([hatch], [], when);
  ok(`never fed: ${mood} by ${when.slice(5, 16)}`, s.mood === mood, s.mood);
}
ok("it goes to stay with a friend exactly when the app said it would", Math.abs(s.awayAt - leaves) < 1000 && s.trips.length === 1 && !s.trips[0].back);
ok("…and is never gone for good", !s.departedAt && s.stage === "baby");
ok("…with nothing left to warn about", !s.emptyAt && !s.leavesAt && !s.evolveReady && !s.asleep);
s = st([hatch, kibble("2026-12-29T13:00:00")], [], "2026-12-29T13:01:00");
ok("feeding at the last minute keeps it home", s.mood !== "leaving" && s.tummy === 30 && !s.awayAt && !s.trips.length);

/* staying with a friend, and coming home */
const hug = (when, o) => ev("pet", when, o);
const hugs = (day, o) => ["T09:01:00", "T09:02:00", "T09:03:00"].map((t) => hug(day + t, o));
s = st([hatch, kibble("2027-01-02T13:00:00")], [], "2027-01-02T13:01:00");
ok("one bowl isn't enough to bring it home", s.mood === "away" && s.tummy === 30 && s.heart === 2, `${s.mood} ${s.tummy} ${s.heart}`);
s = st([hatch, kibble("2027-01-02T13:00:00")], [], "2027-02-20T13:00:00");
ok("nothing gets worse while it's away", s.mood === "away" && s.tummy === 30 && s.heart === 2, `${s.mood} ${s.tummy} ${s.heart}`);
const both = [hatch, kibble("2027-01-02T09:00:00"), kibble("2027-01-02T09:00:30", { userId: "k" }), ...hugs("2027-01-02"), ...hugs("2027-01-02", { userId: "k" })];
s = st(both, [], "2027-01-02T09:04:00");
ok("a day of free care from two people brings it home", s.mood !== "away" && !s.awayAt && s.tummy >= P.HOME_AT && s.heart >= P.HOME_AT && s.trips.length === 1, `${s.mood} ${s.tummy} ${s.heart}`);
ok("…at the moment of the last hug", s.trips[0].back === at("2027-01-02T09:03:00").getTime());
ok("…and it kept its stage and its things", s.stage === "baby" && s.room.wall === "wa-bib");
s = st(both.slice(0, -1), [], "2027-01-02T09:04:00");
ok("…not a hug sooner", s.mood === "away", `${s.tummy} ${s.heart}`);
const alone = (days) => [hatch, ...days.flatMap((d) => [kibble(d + "T09:00:00"), ...hugs(d), hug(d + "T09:05:00"), hug(d + "T09:06:00")])];
s = st(alone(["2027-01-02"]), [], "2027-01-02T12:00:00");
ok("one person: not on the first day, however many hugs", s.mood === "away" && s.heart === 20, `${s.tummy} ${s.heart}`);
s = st(alone(["2027-01-02", "2027-01-03"]), [], "2027-01-03T12:00:00");
ok("one person: home on the second day", s.mood !== "away" && s.trips[0].back > 0, `${s.mood} ${s.tummy} ${s.heart}`);
s = st([hatch, kibble("2027-01-02T09:00:00"), kibble("2027-01-02T09:00:30", { userId: "k" }), ...hugs("2027-01-02")], [act("j", "2027-01-02", { result: "bloom", miles: 4, doneAt: at("2027-01-02T10:00:00").toISOString() }), act("k", "2027-01-02", { result: "bloom", miles: 4, doneAt: at("2027-01-02T11:00:00").toISOString() })], "2027-01-02T12:00:00");
ok("a workout counts like a hug and a half", s.mood !== "away" && s.trips[0].back === at("2027-01-02T11:00:00").getTime(), `${s.mood} ${s.tummy} ${s.heart}`);
s = st(both, [], "2027-01-02T20:00:00");
const again = s.leavesAt;
ok("home again, it gets hungry like before", s.tummy < 60 && again > at("2027-01-05T00:00:00").getTime());
s = P.petState({ home, pet, events: both, activity: [] }, again + 60000, "2027-01-08");
ok("…and can go away a second time", s.mood === "away" && s.trips.length === 2 && s.trips[0].back && !s.trips[1].back, `${s.mood} ${s.trips.length}`);
s = st([hatch], [act("j", "2027-01-05", { result: "bloom", miles: 5 })], "2027-01-05T12:00:00");
ok("training still counts while it's away", s.mood === "away" && s.points.xp > 0);
s = P.petState({ home, pet: { ...pet, departedAt: at("2026-12-28T09:00:00").toISOString() }, events: [hatch, kibble("2027-01-02T13:00:00")], activity: [] }, at("2027-01-02T13:01:00").getTime(), "2027-01-02");
ok("a pet that left under the old rule stays gone", s.mood === "gone" && !s.trips.length && !s.awayAt);
s = st([hatch, kibble("2026-12-27T10:00:00"), kibble("2026-12-27T10:01:00")], [], "2026-12-27T10:02:00");
ok("kibble is once a day each", s.tummy <= 30, s.tummy);
const daily = Array.from({ length: 60 }, (_, i) => kibble(iso(addDays(parseISO("2026-12-25"), i)) + "T19:00:00"));
s = st([hatch, ...daily], [], "2027-02-22T20:00:00");
ok("one free kibble a day is enough to keep it", !s.trips.length && s.streak.current === 60 && s.owned.has("streakbow"));

s = st([hatch, ev("sitter", "2026-12-25T10:00:00")], [], "2027-01-01T09:00:00");
ok("the sitter keeps it fed for a week", s.tummy > 60);
s = st([hatch, ev("sitter", "2026-12-28T10:00:00")], [], "2027-01-03T09:00:00");
ok("the sitter stops it from leaving", !s.awayAt && !s.trips.length);

s = st([ev("buy", "2026-12-24T12:00:00", { item: "wings", amount: 300 })], [], "2026-12-24T13:00:00");
ok("coins never go below zero", s.coins === 0);
s = st([ev("gift", "2026-12-24T12:00:00"), ev("gift", "2026-12-24T12:00:01"), ev("chest", "2026-12-24T12:00:00", { item: "2026-12-24" }), ev("chest", "2026-12-24T12:00:00", { item: "2026-12-24", userId: "k" })], [], "2026-12-24T13:00:00");
ok("gifts and chests pay once", s.coins === 30 + P.giftCoins("2026-12-24", "j") + P.chestCoins("2026-12-24", "h"));
const ran = act("k", "2026-12-25", { result: "bloom", doneAt: at("2026-12-25T11:00:00").toISOString(), miles: 4 });
/* ---------- hatching, on two phones ---------- */

const early = (events, activity, now) => P.stillEgg({ home, pet, events, activity }, at(now).getTime(), now.slice(0, 10));
{
  const since = [hatch, ev("feed", "2026-12-25T10:00:00", { item: "apple" }), ev("buy", "2026-12-25T10:05:00", { item: "apple", amount: 1 }), ev("play", "2026-12-25T10:10:00", { item: "dash:30", amount: 6 }), ev("gift", "2026-12-25T10:12:00")];
  const later = [...since, ev("evolve", "2027-01-20T09:00:00", { item: "junior" })];
  const seen = early(since, [ran], "2026-12-25T12:00:00");
  const real = st(since, [ran], "2026-12-25T12:00:00");
  ok("hatched on one phone, still an egg on the other", real.stage === "baby" && seen.state.stage === "egg" && seen.state.stageIdx === 0 && seen.state.evolveReady && seen.state.progress === 1);
  ok("…even weeks later, when it has grown", early(later, [], "2027-01-21T09:00:00").state.stage === "egg" && early(later, [], "2027-01-21T09:00:00").state.evolveReady);
  ok("…with nothing that gives it away", seen.world.pet.name === P.LITTLE_ONE && !seen.world.events.some((e) => ["evolve", "feed", "play", "bath", "pet"].includes(e.kind)) && !seen.state.muddy && seen.state.mood === "egg" && !seen.state.leavesAt);
  ok("…and the same coins", seen.state.coins === real.coins, `${seen.state.coins} against ${real.coins}`);
  ok("it hatches with the coat it really has", !seen.state.radiantNext && early([ev("evolve", "2026-12-25T09:00:00", { item: "baby:radiant" })], [], "2026-12-25T12:00:00").state.radiantNext);
}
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

/* ---------- points: who added what, and how fast the egg hatches ---------- */
{
  const first = "2026-12-24";
  const firstDay = (rows, members = home.members) => P.petState({ home: { ...home, members }, pet, events: [], activity: rows }, at(first + "T21:00:00").getTime(), first);
  const walk = { steps: 12000 };
  const big = { cat: "long", result: "rainbow", ...walk };
  const days = {
    "10,000 steps": [act("j", first, { plan: "none", ...walk })],
    "a workout": [act("j", first, { result: "bloom" })],
    "a long run and 10,000 steps": [act("j", first, big)],
  };
  for (const [what, rows] of Object.entries(days))
    for (const members of [home.members.slice(0, 1), home.members]) ok(`${what} on the first day doesn't hatch it (${members.length} at home)`, !firstDay(rows, members).evolveReady, firstDay(rows, members).xp);
  s = firstDay([act("j", first, big), act("k", first, big)]);
  ok("…not even a long run and 10,000 steps by both", !s.evolveReady, s.xp);
  ok("warmth is the points", Math.round(s.progress * 100) === s.xp && P.STAGES[1].xp === 100);

  // The example in the new-egg guide: "three days like this and the egg is ready".
  const like = (n, o) => Array.from({ length: n }, (_, i) => iso(addDays(parseISO(first), i))).flatMap((d) => [act("j", d, { result: "bloom", steps: 10000, ...o }), act("k", d, { result: "bloom", ...o })]);
  ok("the guide's example day: 20 for you, 12 for the other, 6 together", ((p) => p.people[0].xp === 20 && p.people[1].xp === 12 && p.together === 6)(st([], like(1), first + "T21:00:00").points));
  ok("…and three days like it hatch the egg, two don't", !st([], like(2), "2026-12-25T21:00:00").evolveReady && st([], like(3), "2026-12-26T21:00:00").evolveReady);

  // Every line on the screen, every day of a season, adds up to what the pet really gained.
  const off = [];
  let sum = P.POINTS.start;
  for (let i = 0; i < 231; i++) {
    const d = iso(addDays(parseISO(first), i));
    s = st([], year.filter((a) => a.date <= d), d + "T21:00:00");
    const p = s.points;
    const lines = p.people.reduce((t, x) => t + x.xp, p.together + p.steady);
    sum += lines;
    if (p.date !== d || lines !== p.xp || sum !== s.xp || p.steady < 0 || p.people.some((x) => x.workout + x.rest + x.steps !== x.xp)) off.push(d);
  }
  ok("points today always add up to the total", !off.length, off.slice(0, 5).join());
  s = st([], [act("k", first, { plan: "rest", cat: "rest" }), act("j", first, { result: "bloom" })], first + "T21:00:00");
  ok("a planned rest day adds nothing itself, but counts for the goal you share", s.points.people.find((x) => x.id === "k").xp === 0 && s.points.together === P.POINTS.together);

  // Both real plans, two weeks of days to start on: about three days with nearly every workout done.
  const [SF, NAPA] = await Promise.all(["/src/data/plan.generated.ts", "/src/data/napa.ts"].map((f) => srv.ssrLoadModule(f)));
  const plans = { j: new Map(NAPA.NAPA_DAYS.map((d) => [d.date, d])), k: new Map(SF.DAYS.map((d) => [d.date, d])) };
  const took = { baby: [], junior: [] };
  for (let a = 0; a < 14; a++) {
    const start = iso(addDays(parseISO("2026-12-26"), a));
    const rows = [];
    const done = {};
    for (let i = 0; i < 21; i++) {
      const d = iso(addDays(parseISO(start), i));
      for (const u of ["j", "k"]) {
        const x = plans[u].get(d);
        rows.push(act(u, d, { plan: x.cat === "rest" ? "rest" : "session", cat: x.cat, result: x.cat !== "rest" && P.seeded("r" + u + d) < 0.95 ? "bloom" : undefined, steps: P.seeded("w" + u + d) < 0.5 ? 11000 : 0 }));
      }
      const members = home.members.map((m) => ({ ...m, joinedOn: start }));
      const xp = P.petState({ home: { ...home, startedOn: start, members }, pet: { ...pet, adoptedOn: start, adoptedAt: at(start + "T08:00:00").toISOString() }, events: [], activity: rows }, at(d + "T21:00:00").getTime(), d).xp;
      for (const g of P.STAGES.slice(1, 3)) if (xp >= g.xp && !done[g.id]) took[g.id].push((done[g.id] = i + 1));
    }
  }
  ok("on both real plans it hatches on day 2 to 4", took.baby.length === 14 && took.baby.every((d) => d >= 2 && d <= 4), took.baby.join());
  ok("…and is a junior about a week later", took.junior.length === 14 && took.junior.every((d, i) => d - took.baby[i] >= 4 && d - took.baby[i] <= 8), took.junior.join());

  // Pets from when 20 points were enough.
  const run = [act("j", "2026-12-25", { result: "bloom" })];
  s = st([hatch], run, "2026-12-25T12:00:00");
  ok("a baby from before stays a baby", s.xp < 100 && s.stage === "baby" && s.progress === 0 && !s.evolveReady);
  s = st([hatch, ev("evolve", "2026-12-30T09:00:00", { item: "junior" })], run, "2026-12-30T12:00:00");
  ok("…and a junior a junior", s.xp < 330 && s.stage === "junior" && s.progress === 0 && !s.evolveReady);
}

/* ---------- part two: levels, stickers, quests, road, friends, treats ---------- */

const world = (events, activity, h = home) => ({ home: h, pet, events, activity });
const solo = { ...home, members: [home.members[0]] };
const plain = P.WELCOME_COINS;
const noon = "2026-12-26T12:00:00";
const coinsOf = (events, activity = [], now = noon) => st(events, activity, now).coins;

s = st([hatch, ev("play", noon, { amount: 9 }), ev("play", noon, { amount: 9, item: "dash:40" }), ev("play", noon, { amount: 9, item: "dash:41" }), ev("play", noon, { amount: 9, userId: "k" })], [], noon);
ok("two games a day pay, for each person", s.coins === plain + 27, s.coins);
const claim = (item, o) => ev("claim", noon, { item, ...o });
ok("a claim pays once, even from both phones", coinsOf([claim("level:2"), claim("level:2", { userId: "k" })]) === plain + GD.LEVEL_COINS);
ok("a claim nobody knows pays nothing", coinsOf([claim("level:1"), claim("sticker:nope:0"), claim("sticker:miles:9"), claim("quest:2026-12-21:7"), claim("gold")]) === plain);
ok("levels start again with a new pet", coinsOf([claim("level:2"), claim("level:2", { petId: "older" })]) === plain + 2 * GD.LEVEL_COINS);

/* no plan: two days a week count as rest, once they're over */
const idle = (now, activity = []) => P.freeRestDays(home, activity, now);
ok("no plan: today never counts as rest yet", !idle("2027-01-04").has("j2027-01-04") && idle("2027-01-05").has("j2027-01-04"));
ok("no plan: two rest days each week, no more", [...idle("2027-01-18")].filter((k) => k.startsWith("j2027-01-0") && k >= "j2027-01-04").length === 2);
ok("no plan: a day with a workout or 10,000 steps doesn't use one up", idle("2027-01-11", [act("j", "2027-01-04", { plan: "none", result: "bloom" }), act("j", "2027-01-05", { plan: "none", steps: 10400 })]).has("j2027-01-07"));
ok("a planned workout is never turned into rest", !idle("2027-01-11", [act("j", "2027-01-04")]).has("j2027-01-04"));

/* room */
const place = (item) => ev("place", noon, { item });
s = st([ev("buy", noon, { item: "rg-heart", amount: 5 }), place("rug:rg-heart"), place("wall:rg-heart"), place("corner:co-tent"), place("shelf1:"), place("wallpaper:")], [], noon);
ok("the room takes what you own, where it fits", s.room.rug === "rg-heart" && s.room.wall === "wa-bib" && !s.room.corner && !s.room.shelf1 && s.room.wallpaper === "wp-home", JSON.stringify(s.room));
s = st([ev("buy", noon, { item: "th-beach", amount: 5 }), place("corner:co-beach")], [], noon);
s = st([ev("buy", noon, { item: "wa-clock", amount: 5 }), ev("buy", noon, { item: "co-tent", amount: 5 }), place("wall2:wa-clock"), place("big2:co-tent"), place("ceiling:wa-bib"), place("wall2:co-tent")], [], noon);
ok("the second wall and big spots take the same pieces", s.room.wall2 === "wa-clock" && s.room.big2 === "co-tent" && s.room.wall === "wa-bib" && !("ceiling" in s.room), JSON.stringify(s.room));
s = st([place("shelf2:sh-plant"), place("wall2:wa-bib")], [], noon);
ok("there's one of each: placing it again moves it", !s.room.shelf1 && s.room.shelf2 === "sh-plant" && !s.room.wall && s.room.wall2 === "wa-bib" && s.room.shelf3 === "sh-cup", JSON.stringify(s.room));
{
  const D = await srv.ssrLoadModule("/src/design-system/pixel/decor.ts");
  const ownable = CAT.DECOR;
  const blank = ownable.filter((d) => !D.isDrawn(d.id)).map((d) => d.id);
  ok(`everything you can own for the room has a drawing (${ownable.length} pieces)`, blank.length === 0 && ownable.length >= 77, blank.join());
  ok("…and the room you start with", Object.values(CAT.HOME_ROOM).every((id) => D.isDrawn(id)));
  ok("…and every theme is whole", CAT.THEMES.every((t) => CAT.themePieces(t.id).length >= 4 && CAT.themePieces(t.id).every((d) => D.isDrawn(d.id))));
  ok("keepsakes, photos, finds and trophies are never for sale", CAT.DECOR.filter((d) => /^(kp|ph|fd|tr)-/.test(d.id)).every((d) => !d.price && d.earn));
}
ok("every place has a name and a kind of piece", CAT.PLACES.length === 20 && CAT.placesIn("room").length === 15 && CAT.placesIn("yard").length === 5 && CAT.PLACES.every((p) => CAT.PLACE_LABEL[p] && CAT.SPOTS.includes(CAT.spotOf(p))) && CAT.SPOTS.every((sp) => CAT.PLACES.some((p) => CAT.spotOf(p) === sp)));
s = st([ev("buy", noon, { item: "th-beach", amount: 5 }), place("corner:co-beach")], [], noon);
ok("a theme brings all its pieces", CAT.themePieces("th-beach").length === 4 && CAT.themePieces("th-beach").every((d) => s.owned.has(d.id)) && s.room.corner === "co-beach");

/* what the database takes: an amount up to 1000, an item up to 160 characters, a kind in small letters */
{
  const { readFileSync } = await import("node:fs");
  const sql = (n) => readFileSync(new URL(`../supabase/migrations/${n}`, import.meta.url), "utf8");
  const most = Number(/amount\s+int[^\n]*between 0 and (\d+)/.exec(sql("0004_pet.sql"))?.[1]);
  ok("the app knows the database's limit", most === P.AMOUNT_MAX, String(most));
  ok("the database takes the new kind", new RegExp(/kind ~ '([^']+)'/.exec(sql("0007_pet_more.sql"))[1]).test("trade"));
  const sold = [...CAT.ACCESSORIES, ...CAT.DECOR, ...CAT.THEMES, ...CAT.FOODS].filter((x) => x.price);
  const bad = sold.filter((x) => {
    const [item, amount] = P.purchase(x.id, x.price);
    const back = P.bought({ item, amount });
    return (amount !== undefined && !(Number.isInteger(amount) && amount >= 0 && amount <= most)) || item.length > 160 || back.id !== x.id || back.price !== x.price;
  });
  ok(`all ${sold.length} prices can be saved, and read back`, !bad.length, bad.map((x) => x.id).join());
  ok("so can everything on the ribbon shelf", RB.RIBBON_SHELF.every((x) => x.ribbons <= most));
  const rich = { coins: 5000 };
  const buy = (id, price) => { const [item, amount] = P.purchase(id, price); return ev("buy", noon, { item, amount }); };
  const with_ = (events) => P.petState({ home, pet, events, activity: [], boost: rich }, at(noon).getTime(), "2026-12-26");
  s = with_([buy("th-space", 1500), buy("th-space", 1500)]);
  ok("a theme for 1,500 is paid once and brings its pieces", s.coins === with_([]).coins - 1500 && s.owned.has("th-space") && s.owned.has("wp-space"), s.coins);
  s = with_([ev("buy", noon, { item: "th-space", amount: 900 })]);
  ok("a purchase from before still counts the same", s.coins === with_([]).coins - 900 && s.owned.has("rg-space"));
}

/* ribbons */
{
  const week = (userId, mon, results, o = {}) => results.map((r, i) => act(userId, iso(addDays(parseISO(mon), i)), r === "rest" ? { plan: "rest" } : { result: r || undefined, ...o }));
  const FULL = ["bloom", "sprout", "rest", "bloom", "rainbow", "rest", "bloom"];
  const old = { ...home, startedOn: "2026-12-21", members: home.members.map((m) => ({ ...m, joinedOn: "2026-12-21" })) };
  const count = (activity, day, h = old) => RR.countRibbons(RR.ribbonsOf(h, activity, day));
  ok("a full week is a ribbon, and rest days count by themselves", count(week("j", "2026-12-28", FULL), "2027-01-03") === 1);
  ok("…already when the last workout is done", count(week("j", "2026-12-28", ["bloom", "bloom", "bloom", "bloom", "bloom", "rest", "rest"]), "2027-01-01") === 1);
  ok("…but not before", count(week("j", "2026-12-28", [...FULL.slice(0, 6), ""]), "2027-01-02") === 0);
  ok("one missed workout, no ribbon", count(week("j", "2026-12-28", ["bloom", "", "rest", "bloom", "bloom", "rest", "bloom"]), "2027-01-10") === 0);
  ok("a week we only know a part of waits", count(week("j", "2026-12-28", FULL).slice(0, 5), "2027-01-01") === 0);
  const long = [...week("j", "2026-12-28", FULL).slice(0, 6), act("j", "2027-01-03", { cat: "long", result: "bloom" })];
  ok("a long run is one more", count(long, "2027-01-03") === 2);
  ok("undoing it takes both back", count([...long.slice(0, 6), act("j", "2027-01-03", { cat: "long" })], "2027-01-03") === 0);
  ok("a race is five", count([act("j", "2027-03-07", { cat: "race", result: "bloom" })], "2027-03-07") === 5);
  const free = (dates) => dates.map((d) => act("j", d, { plan: "none", result: "bloom" }));
  ok("after the plan: three workouts, Monday to Sunday", count(free(["2027-03-15", "2027-03-17", "2027-03-21"]), "2027-03-21") === 1 && count(free(["2027-03-15", "2027-03-17", "2027-03-22"]), "2027-03-22") === 0);
  ok("…and more than three is still one", count(free(["2027-03-15", "2027-03-16", "2027-03-17", "2027-03-18", "2027-03-19", "2027-03-20"]), "2027-03-21") === 1);
  const late = { ...old, members: [old.members[0], { ...old.members[1], joinedOn: "2027-01-02" }] };
  ok("joining on a Saturday isn't a full week", count(week("k", "2026-12-28", FULL), "2027-01-03", late) === 0);
  ok("joining on a Tuesday can be", count(week("k", "2026-12-28", FULL), "2027-01-03", { ...late, members: [{ ...old.members[1], joinedOn: "2026-12-29" }] }) === 1);
  ok("steps never earn one", count([act("j", "2027-03-15", { plan: "none", steps: 30000 }), act("j", "2027-03-16", { plan: "none", steps: 30000 }), act("j", "2027-03-17", { plan: "none", steps: 30000 })], "2027-03-21") === 0);
  ok("both of you fill one purse", count([...week("j", "2026-12-28", FULL), ...week("k", "2026-12-28", FULL)], "2027-01-03") === 2);
  const keys = RR.ribbonsOf(old, [...long, act("k", "2027-01-03", { cat: "long", result: "bloom" })], "2027-01-03").map((r) => r.key);
  ok("every ribbon has a name of its own", new Set(keys).size === keys.length && keys.length === 3);

  const trade = (id, o) => ev("trade", "2027-01-03T12:00:00", { item: id, amount: RB.ribbonThing(id)?.ribbons ?? 1, ...o });
  const purse = (events, ribbons = 10) => P.petState({ home: old, pet, events, activity: long, boost: { ribbons } }, at("2027-01-03T13:00:00").getTime(), "2027-01-03");
  s = purse([trade("rosette")]);
  ok("a thing from the ribbon shelf costs ribbons, never coins", s.ribbons === 9 && s.owned.has("rosette") && s.coins === purse([]).coins, `${s.ribbons}`);
  s = purse([trade("rosette"), trade("rosette", { userId: "k" })]);
  ok("both take the same thing at once: it's paid once", s.ribbons === 9);
  ok("only what's on the shelf can be had for ribbons", !purse([trade("wings")]).owned.has("wings"));
  ok("the purse never shows less than nothing", purse([trade("rb-umbrella")], 0).ribbons === 0);
  ok("an outfit for ribbons can be worn", purse([trade("rosette"), ev("equip", "2027-01-03T12:01:00", { item: "neck:rosette" })]).wear.neck === "rosette");
  const every = RB.RIBBON_SHELF.filter((x) => x.id !== RB.GOLD_SHELL);
  ok("everything on the shelf exists, and coins can't buy it", every.every((x) => { const it = CAT.accessoryById(x.id) ?? CAT.decorById(x.id); return it && !it.price && it.earn; }));
  ok("four things at first, then one a month until June", RB.ribbonShelf("2026-12-26").length === 4 && RB.ribbonShelf("2027-06-01").length === 10 && RB.nextRibbonThing("2027-01-15").from === "2027-02-01" && !RB.nextRibbonThing("2027-06-01"));
}

/* today's specials */
{
  const state = (events) => P.petState({ home, pet, events, activity: [], boost: { coins: 9000 } }, at(noon).getTime(), "2026-12-26");
  const days = Array.from({ length: 200 }, (_, i) => iso(addDays(parseISO("2026-12-26"), i)));
  const none = state([]);
  ok("three specials every day, all of them for sale", days.every((d) => Object.keys(P.dailySpecials(d, none)).length === 3 && Object.entries(P.dailySpecials(d, none)).every(([id, price]) => price > 0 && price < CAT.priceOf(id))));
  const [first, second] = Object.keys(P.dailySpecials("2026-12-26", none));
  const had = state([ev("buy", "2026-12-25T12:00:00", { item: first, amount: 5 })]);
  ok("nothing you had this morning", !(first in P.dailySpecials("2026-12-26", had)) && Object.keys(P.dailySpecials("2026-12-26", had)).length === 3);
  const got = state([ev("buy", noon, { item: second, amount: 5 })]);
  ok("…but what you buy today stays, so the others don't change", JSON.stringify(P.dailySpecials("2026-12-26", got)) === JSON.stringify(P.dailySpecials("2026-12-26", none)));
}

/* after the plan */
{
  const F = await srv.ssrLoadModule("/src/lib/freeDays.ts");
  ok("a workout after the plan counts, a long one as a long run", F.freeWorkout({ done: true }).result === "bloom" && F.freeWorkout({ done: true, miles: 5 }).cat === "easy" && F.freeWorkout({ done: true, miles: 8 }).cat === "long" && !F.freeWorkout({ miles: 5 }).result && F.freeWorkout(undefined).miles === 0);
}

/* real-life treats */
const offer = ev("offer", "2026-12-26T09:00:00", { item: "Breakfast in bed", amount: 25 });
const redeem = ev("redeem", "2026-12-26T10:00:00", { userId: "k", item: offer.id });
s = st([offer, redeem, ev("used", "2026-12-26T11:00:00", { userId: "k", item: redeem.id }), ev("used", "2026-12-26T11:30:00", { item: redeem.id }), ev("retract", "2026-12-26T11:40:00", { item: offer.id })], [], noon);
ok("a treat costs its price and can be used once", s.coins === plain - 25 && s.vouchers.length === 1 && s.vouchers[0].usedOn === "2026-12-26" && s.vouchers[0].from === "j" && s.vouchers[0].owner === "k");
ok("taking a treat off the shelf keeps vouchers already bought", s.offers.length === 0 && s.vouchers[0].title === "Breakfast in bed");
ok("redeeming something that was never offered does nothing", coinsOf([ev("redeem", noon, { item: "nope" })]) === plain);

/* the road and friends */
const far = [act("j", "2026-12-25", { result: "bloom", miles: 13 }), act("k", "2026-12-26", { result: "bloom", miles: 21, steps: 12000 })];
s = st([], far, noon);
ok("the road counts everyone's miles, plus 1 for 10,000 steps", s.road.miles === 35 && s.road.arrivals.length === 2 && s.road.next.id === "reyes" && s.owned.has("sv-bridge"));
s = st([], [act("k", "2027-07-25", { cat: "race", result: "bloom", miles: 26.2 })], "2027-07-25T20:00:00");
ok("the SF race brings the pet home from anywhere", s.road.home && s.road.arrivals.at(-1).stop.id === "sf");
ok("stops are in order, and every souvenir and friend exists", RD.STOPS.every((x, i) => (!i || x.at > RD.STOPS[i - 1].at) && CAT.decorById(x.souvenir) && (!x.friend || FR.friendById(x.friend)?.group === "road") && CAT.decorById(x.find)) && FR.FRIENDS.every((f) => CAT.decorById(f.keepsake)));
const snack = (day, userId) => ev("friend", day + "T12:00:00", { userId, item: "seal:apple" });
s = st([ev("buy", "2026-12-24T12:00:00", { item: "apple", amount: 5 }), snack("2026-12-25", "j"), snack("2026-12-25", "j"), snack("2026-12-25", "k")], [], noon);
ok("old saves: a snack shared with a friend still comes from the pantry", s.keepsakes.length === 0 && s.pantry.apple === 0 && !s.owned.has("kp-beachball"));
s = st([snack("2026-12-25", "j"), snack("2026-12-25", "k"), snack("2026-12-26", "j")], [], noon);
ok("…and three of them still make a keepsake", s.owned.has("kp-beachball"));

/* the arcade: lights, stars, trophies */
{
  const MON = ["2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25"];
  const won = (day, treats, o = {}) => ev(o.fun ? "arcade" : "play", day + (o.time ?? "T12:00:00"), { userId: o.who ?? "j", item: PL.roundItem(o.game ?? "dash", treats, o.light ?? 1, !!o.feat), amount: 9 });
  const lights = (events, who = "j", game = "dash") => AR.lightsOf(events, game, who);
  ok("rounds: old ones have one light, new ones say how many", JSON.stringify([{ item: undefined }, { item: "dash:62" }, { item: "balloon:44:3:1" }, { item: "drop:9:77" }].map((x) => PL.played({ kind: "play", ...x }))) === JSON.stringify([{ game: "dash", light: 1, feat: false, fun: false }, { game: "dash", treats: 62, light: 1, feat: false, fun: false }, { game: "balloon", treats: 44, light: 3, feat: true, fun: false }, { game: "drop", treats: 9, light: 5, feat: false, fun: false }]));
  ok("…and what's saved reads back the same", ["dash", "trail"].every((g) => [1, 5].every((l) => { const r = PL.played({ kind: "arcade", item: PL.roundItem(g, 31, l, true) }); return r.game === g && r.treats === 31 && r.light === l && r.feat && r.fun; })));
  ok("everyone starts with one light", lights([]).on === 1);
  ok("three strong rounds on two days turn on the next one", lights([won(MON[0], 45), won(MON[0], 45)]).on === 1 && lights([won(MON[0], 45), won(MON[0], 45), won(MON[1], 40)]).on === 2);
  const oneDay = [won(MON[0], 45), won(MON[0], 45), won(MON[0], 45)];
  ok("the third one on the same day waits for another day", lights(oneDay).on === 1 && lights(oneDay).waits && lights([...oneDay, won(MON[1], 44)]).on === 2);
  ok("a round just under doesn't count, and takes nothing away", lights([won(MON[0], 45), won(MON[1], 39), won(MON[1], 0), won(MON[2], 45), won(MON[3], 45)]).on === 2);
  ok("rounds from before the lights count, up to the second one", lights(MON.concat(MON).map((d) => ev("play", d + "T12:00:00", { item: "dash:90" }))).on === 2);
  const up = (light, days) => days.map((d) => won(d, 200, { light }));
  const all5 = [1, 2, 3, 4].flatMap((l) => up(l, MON.slice(0, 3).map((d) => iso(addDays(parseISO(d), (l - 1) * 21)))));
  ok("five is the most", lights(all5).on === 5 && lights([...all5, ...up(5, ["2027-06-07", "2027-06-14", "2027-06-21"])]).on === 5);
  ok("a light never goes out", lights([...all5, ...MON.map((d) => won(iso(addDays(parseISO(d), 200)), 0, { light: 5 }))]).on === 5);
  ok("lights are your own, and each game has its own", lights(all5, "k").on === 1 && lights(all5, "j", "stack").on === 1);
  ok("rounds for fun turn on nothing", lights([0, 1, 2].map((i) => won(MON[i], 99, { fun: true }))).on === 1);
  // Two phones that were offline: each saw only its own rounds. In whatever order they arrive, the lights are the same.
  const mix = [won(MON[0], 45, { time: "T08:00:00" }), won(MON[1], 45, { time: "T08:00:00" }), won(MON[1], 45, { time: "T20:00:00" }), won(MON[2], 70, { light: 2 })];
  ok("two phones offline: the order they arrive in doesn't matter", new Set([mix, [...mix].reverse(), [mix[2], mix[0], mix[3], mix[1]]].map((e) => JSON.stringify(lights(e)))).size === 1 && lights(mix).on === 2);
  ok("a round with more lights proves they were on", lights([won(MON[2], 10, { light: 3 })]).on === 3);
  ok("eight coins always ask for more treats with more lights", ["dash", "stack", "balloon", "copycat", "fetch", "drop", "trail"].every((g) => [1, 2, 3, 4, 5].every((l) => PL.treatsFor(5, g, l) === 25 && PL.coinsFor(PL.treatsFor(8, g, l), g, l) === 8 && PL.coinsFor(PL.treatsFor(8, g, l) - 1, g, l) === 7 && (l === 1 || PL.treatsFor(8, g, l) >= PL.treatsFor(8, g, l - 1)))));

  const stars = (events, who = "j") => AR.countStars(AR.starsOf(events, "dash", who, MON[0]));
  ok("stars: 25 treats, the feat, a strong round; two rounds add up", stars([won(MON[0], 25)]) === 1 && stars([won(MON[0], 24, { feat: true })]) === 1 && stars([won(MON[0], 40)]) === 2 && stars([won(MON[0], 40), won(MON[0], 3, { feat: true })]) === 3);
  ok("the same star twice is one star, and yours are yours", stars([won(MON[0], 30), won(MON[0], 31)]) === 1 && stars([won(MON[0], 40, { feat: true })], "k") === 0 && stars([won(MON[0], 90, { feat: true, fun: true })]) === 0);
  const trophy = (events) => AR.trophiesOf(events).find((t) => t.game === "dash");
  const full = (n) => Array.from({ length: n }, (_, i) => won(iso(addDays(parseISO(MON[0]), i * 7)), 60, { feat: true, who: i % 2 ? "k" : "j" }));
  ok("both people's stars fill one trophy", trophy(full(1)).metal === 0 && trophy(full(2)).metal === 1 && trophy(full(10)).metal === 2 && trophy(full(30)).metal === 3 && trophy(full(30)).next === undefined);
  const w = world([hatch, ...full(2)], []);
  const t = P.petState(w, at("2027-01-05T12:00:00").getTime(), "2027-01-05");
  ok("a trophy is something you own, and it costs nothing", t.owned.has("tr-dash-1") && !t.owned.has("tr-dash-2") && !t.owned.has("tr-stack-1") && t.coins >= 0);
  const put = { ...full(1)[0], id: "put", kind: "place", item: "shelfL:tr-dash-1", at: "2027-01-05T10:00:00.000Z", day: "2027-01-05" };
  const placed = (events) => Object.values(P.petState(world([hatch, ...events, put], []), at("2027-04-05T12:00:00").getTime(), "2027-04-05").room);
  ok("a trophy on the shelf turns silver by itself", placed(full(2)).includes("tr-dash-1") && placed(full(10)).includes("tr-dash-2") && !placed(full(10)).includes("tr-dash-1"), JSON.stringify(placed(full(10))));

  const today = noon.slice(0, 10);
  const look = (events) => { const w = world([hatch, ...events], [act("j", today, { steps: 12000 })]); return { ...P.myDay(w, "j", today), coins: P.petState(w, at(noon).getTime(), today).coins }; };
  const start = look([]);
  const fun = look([won(today, 80, { fun: true }), won(today, 80, { fun: true })]);
  const both = look([won(today, 80, { fun: true }), won(today, 80), won(today, 80), won(today, 80)]);
  ok("paid rounds after one for fun still pay, twice", both.coins === start.coins + 18 && both.paidGames === 0, both.coins - start.coins);
  ok("for fun: uses a ticket, pays nothing, and leaves both paid rounds", fun.tickets === start.tickets - 2 && fun.coins === start.coins && fun.paidGames === start.paidGames && fun.paidGames === 2, JSON.stringify([start.tickets, fun.tickets, start.coins, fun.coins, fun.paidGames]));
  // A round belongs to the day it began, so one over midnight still counts for that day's machine.
  ok("over midnight: a round counts for the day it was saved under", stars([{ ...won(MON[0], 40), at: at("2026-12-29T00:01:00").toISOString() }]) === 2);

  /* the week's twist */
  const weeks = Array.from({ length: 80 }, (_, i) => iso(addDays(parseISO("2026-12-28"), i * 7)));
  ok("the first week of a month is plain, the others never are", weeks.every((m) => (AR.twistOf(m) === "plain") === (Number(m.slice(8)) <= 7)));
  ok("wind, gold and night take turns", weeks.filter((m) => AR.twistOf(m) !== "plain").map((m) => AR.twistOf(m)).every((x, i, list) => !i || ["wind", "gold", "night"].indexOf(x) === (["wind", "gold", "night"].indexOf(list[i - 1]) + 1) % 3));
  ok("a twist lasts from Monday to Sunday", weeks.every((m) => [1, 3, 6].every((d) => AR.twistOf(iso(addDays(parseISO(m), d))) === AR.twistOf(m))));

  /* the Sunday duet */
  const SUN = "2027-01-03";
  const bar = (events, h) => AR.duetOn(world(events, [], h), SUN);
  const sing = (treats, who = "j", o = {}) => won(SUN, treats, { game: "trail", who, ...o });
  ok("only on Sundays", AR.duetOn(world([], []), MON[0]) === undefined && bar([]).total === 0);
  ok("one good round each fills it", bar([sing(41), sing(40, "k")]).full && !bar([sing(41), sing(20, "k")]).full);
  const alone = bar([sing(45), sing(45)]);
  ok("it takes a round from each of you", !alone.full && alone.waits && bar([sing(45), sing(45), sing(0, "k")]).full);
  ok("a round for fun is not a voice", !bar([sing(90), sing(30, "k", { fun: true })]).full);
  ok("it says who has played, and nothing about how much", JSON.stringify(alone.voices) === JSON.stringify([{ id: "j", in: true }, { id: "k", in: false }]));
  ok("no gift while it waits for someone", !G.basket(world([hatch, sing(90)], []), P.petState(world([hatch, sing(90)], []), at("2027-01-03T20:00:00").getTime(), SUN), SUN).some((r) => r.item.startsWith("relay:")));
  const OLD = "2026-12-27";
  ok("Sundays before the new rule stay as they were", AR.duetOn(world([won(OLD, 90, { game: "trail", who: "j" })], []), OLD).full);
  ok("someone alone needs less", bar([sing(25), sing(25)], solo).full);
  ok("rounds for fun don't fill it", bar([sing(99, "j", { fun: true })]).total === 0);
  const sung = world([hatch, sing(41), sing(41, "k")], []);
  const gifts = (w2) => G.basket(w2, P.petState(w2, at("2027-01-03T20:00:00").getTime(), SUN), SUN).filter((r) => r.item.startsWith("relay:"));
  const twice = { ...sung, events: [...sung.events, { ...claim("relay:" + SUN), userId: "j" }, { ...claim("relay:" + SUN), userId: "k" }] };
  const money = (w2) => P.petState(w2, at("2027-01-03T20:00:00").getTime(), SUN).coins;
  ok("the gift waits in the wallet, and pays once even if both tap", gifts(sung).length === 1 && gifts(sung)[0].coins === GD.DUET_COINS && !gifts(twice).length && money(twice) === money(sung) + GD.DUET_COINS);
}

/* quests: for every week of both real plans, never more than what's planned */
const season = [];
for (const u of ["j", "k"]) for (const d of PLANS[u]) if (d.date >= "2026-12-24") season.push(act(u, d.date, { cat: d.cat, plan: d.cat === "rest" ? "rest" : "session" }));
let tooMuch = [];
let differs = 0;
const kinds = new Set();
for (const h of [home, solo])
  for (let m = "2026-12-21"; m <= "2027-08-02"; m = iso(addDays(parseISO(m), 7))) {
    const w = world([], season.filter((a) => h === home || a.userId === "j"), h);
    const q = G.questsFor(w, m, m);
    const sun = iso(addDays(parseISO(m), 6));
    if (JSON.stringify(q.map((x) => [x.label, x.need])) !== JSON.stringify(G.questsFor(w, m, sun).map((x) => [x.label, x.need]))) differs++;
    q.forEach((x) => kinds.add(x.label.replace(/\d+/g, "#")));
    const sessions = w.activity.filter((a) => a.date >= m && a.date <= sun && a.plan === "session").length;
    if (q.length !== 3 || (sessions && q[0].need > sessions)) tooMuch.push(m);
    if (h === solo && q.some((x) => /between you|together|high-five|Sunday bar|comment/i.test(x.label))) tooMuch.push(m + " solo");
    if (w.activity.some((a) => a.date >= m && a.date <= sun && a.cat === "race") && !/rest/i.test(q[1].label)) tooMuch.push(m + " race week");
  }
ok("quests: three a week, never more than the plan, only rest in race week", !tooMuch.length, tooMuch.join(" "));
ok("quests stay the same all week", differs === 0, differs);
ok("quests vary", kinds.size >= 10, [...kinds].join(" · "));

/* stickers */
ok("41 stickers, 6 of them secret, with ids of their own", GD.STICKERS.length === 41 && GD.STICKERS.filter((x) => x.page === "secret").length === 6 && new Set(GD.STICKERS.map((x) => x.id)).size === 41);
const all = (id, w, now = noon) => G.stickerBook(w, P.petState(w, at(now).getTime(), now.slice(0, 10)), now.slice(0, 10)).find((x) => x.sticker.id === id);
const doneAt = (t) => at(t).toISOString();
const pairRun = [act("j", "2026-12-26", { result: "bloom", doneAt: doneAt("2026-12-26T09:00:00") }), act("k", "2026-12-26", { result: "bloom", doneAt: doneAt("2026-12-26T09:08:00") })];
ok("secret: in sync", all("insync", world([], pairRun)).tier === 1 && all("insync", world([], [pairRun[0]])).tier === 0);
ok("secret: straight to the tub", all("bubbles", world([ev("bath", "2026-12-26T09:20:00")], [pairRun[0]])).tier === 1);
ok("secret: sweet dreams", all("sleepy", world([ev("pet", "2026-12-25T23:30:00")], [])).tier === 1 && all("sleepy", world([ev("pet", "2026-12-25T13:30:00")], [])).tier === 0);
ok("secret: great minds", all("twins", world([ev("feed", noon, { item: "apple" }), ev("feed", noon, { item: "apple", userId: "k" })], [])).tier === 1);
ok("secret: twenty-six and a bit", all("exact26", world([ev("play", noon, { item: "dash:26" })], [])).tier === 1);
ok("any mini-game counts for the treat sticker, the old relays don't", all("dash", world([ev("play", noon, { item: "balloon:61" }), ev("play", noon, { item: "relay:190" })], [])).tier === 2);
ok("games from before scores were saved are Treat Dash", all("games", world([ev("play", noon), ev("play", noon, { item: "stack:9" }), ev("play", noon, { item: "trail:20" }), ev("play", noon, { item: "relay:20" })], [])).tier === 1);
const dress = ["head:yuzu", "face:glasses", "neck:scarf", "body:tutu", "back:cape", "feet:socks"];
s = all("dressed", world([hatch, ...dress.flatMap((d) => [ev("buy", noon, { item: d.split(":")[1], amount: 1 }), ev("equip", noon, { item: d })])], []));
ok("secret: head to toe", s.tier === 1, s.value);
ok("someone alone never sees stickers for two", G.stickerBook(world([], [], solo), P.petState(world([], [], solo), at(noon).getTime(), "2026-12-26"), "2026-12-26").every((x) => !x.sticker.pair));
ok("a sticker already collected stays, even if the number drops", all("miles", world([claim("sticker:miles:0")], [])).tier === 1);
ok("three to six stickers on every page, none left out", GD.PAGES.every((p) => [3, 4, 5, 6].includes(GD.STICKERS.filter((x) => x.page === p.id).length)) && GD.STICKERS.every((x) => GD.PAGES.some((p) => p.id === x.page)));
ok("what to do reads well for one and for many", GD.howTo(GD.stickerById("longs"), 1) === "Finish 1 long run" && GD.howTo(GD.stickerById("million"), 100000) === "Walk 100,000 steps together" && GD.STICKERS.every((x) => x.at.every((n) => !/[{}]/.test(GD.howTo(x, n)))));
ok("a comment counts, a letter from before there were any doesn't exist", all("letter1", world([ev("comment", noon, { item: "w:j:2026-12-26 Yay" })], [])).tier === 1);
{
  /* the picture on a sticker: the pet as it was that day */
  const old = { ...pet, id: "old", species: "otter" };
  const w = world([hatch, ev("claim", "2026-12-30T12:00:00", { item: "sticker:miles:0" }), ev("claim", "2026-12-31T12:00:00", { item: "sticker:miles:0", userId: "k" }), ev("evolve", "2027-01-02T09:00:00", { item: "junior:radiant" }), ev("claim", "2027-01-03T12:00:00", { item: "sticker:miles:1" }), ev("evolve", "2026-12-20T09:00:00", { petId: "old", item: "baby" }), ev("claim", "2026-12-21T09:00:00", { petId: "old", item: "sticker:bath:0" })], []);
  const is = (item) => { const x = G.stickerPet(w, [pet, old], item); return x && `${x.species} ${x.stage}${x.radiant ? " radiant" : ""} ${x.day}`; };
  ok("a sticker keeps the pet as it was when it was first collected", is("sticker:miles:0") === `${pet.species} baby 2026-12-30` && is("sticker:miles:1") === `${pet.species} junior radiant 2027-01-03`, [is("sticker:miles:0"), is("sticker:miles:1")]);
  ok("…also when it was another pet, and nothing before that", is("sticker:bath:0") === "otter baby 2026-12-21" && is("sticker:longs:0") === undefined, is("sticker:bath:0"));
}
const w1 = world([hatch], [act("j", "2026-12-25", { result: "bloom", miles: 26, cat: "long" })]);
const waiting = G.basket(w1, P.petState(w1, at(noon).getTime(), "2026-12-26"), "2026-12-26");
const paid = world([hatch, ...waiting.map((r) => claim(r.item))], w1.activity);
ok("the basket empties, and pays what it says", waiting.length > 1 && waiting.every((r) => r.coins > 0) && !G.basket(paid, P.petState(paid, at(noon).getTime(), "2026-12-26"), "2026-12-26").length && P.petState(paid, at(noon).getTime(), "2026-12-26").coins === P.petState(w1, at(noon).getTime(), "2026-12-26").coins + waiting.reduce((x, r) => x + r.coins, 0));

/* personality */
const adult = ev("evolve", "2027-02-25T12:00:00", { item: "adult" });
const months = Array.from({ length: 60 }, (_, i) => iso(addDays(parseISO("2026-12-26"), i)));
ok("no personality before it grows up", G.traitOf(world([hatch], [])) === undefined);
ok("raised on naps by default", G.traitOf(world([hatch, adult], [])) === "napper");
ok("raised on cuddles", G.traitOf(world([hatch, adult, ...months.flatMap((d) => ["j", "k"].flatMap((userId) => [1, 2, 3].map((x) => ev("pet", d + "T1" + x + ":00:00", { userId }))))], [])) === "cuddler");
ok("raised on snacks", G.traitOf(world([hatch, adult, ...months.map((d) => ev("feed", d + "T12:00:00", { item: "apple" }))], [])) === "foodie");
ok("raised on morning runs", G.traitOf(world([hatch, adult], months.map((d) => act("j", d, { result: "bloom", doneAt: doneAt(d + "T07:30:00") })))) === "earlybird");

/* the catalog */
const ids = [...CAT.ACCESSORIES, ...CAT.FOODS, ...CAT.DECOR, ...CAT.THEMES].map((x) => x.id);
ok("every id in the shop is unique", new Set(ids).size === ids.length);
ok("sets and monthly shelves only name real things", CAT.SETS.every((x) => x.items.every((i) => CAT.ACCESSORIES.some((a) => a.id === i))) && Object.values(CAT.FEATURED).flat().every((i) => ids.includes(i)) && Object.keys(P.monthlyShelf("2027-02-10")).length === 4);
ok("every animal's favorite snack is sold", CAT.SPECIES.every((x) => CAT.foodById(x.favorite)?.price === 12));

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
const said = { id: "c1", userId: "k", kind: "comment", item: "run:2027-01-06:j|Hi!", day: "2027-01-06", at: at("2027-01-06T10:00:00") };
ok("a comment for you, without its words, opening the feed", (() => { const x = decide({ ...base, events: [said] }); return x?.kind === "comment" && x.open === "feed" && !/Hi!/.test(x.title + x.body); })());
ok("…not your own", nudge({ events: [{ ...said, userId: "j" }] }) === null);
ok("…not once it's removed", nudge({ events: [said, { userId: "k", kind: "uncomment", item: "c1", day: "2027-01-06", at: at("2027-01-06T10:05:00") }] }) === null);
ok("…not if you've looked since", nudge({ events: [said], me: { ...base.me, lastSeenAt: at("2027-01-06T11:00:00") } }) === null);
ok("…and only one reminder for it", nudge({ now: at("2027-01-07T12:00:00"), events: [said], sent: [sent("comment", "2027-01-06T18:00:00")] }) === null);
ok("…a comment from last night waits for the morning", nudge({ now: at("2027-01-07T08:30:00"), events: [{ ...said, at: at("2027-01-06T22:00:00") }] }) === "comment");
ok("…within the limits: one a day, four a week", nudge({ events: [said], sent: four }) === null && nudge({ events: [said], sent: [sent("steps", "2027-01-06T09:00:00")] }) === null);
ok("nearly at 10,000 steps", decide({ ...base, activity: [{ ...today, plan: "rest", steps: 8200 }] })?.title === "1,800 steps to 10,000");
const eggy = { ...base.pet, name: P.LITTLE_ONE, stage: "egg" };
ok("an unnamed egg gets reminders that read well", decide({ ...base, pet: { ...eggy, evolveReady: true } })?.title === "The egg is moving!" && decide({ ...base, pet: eggy, activity: [kDone] })?.body === "The egg feels warmer already.");
ok("an egg never gets hungry reminders", nudge({ pet: { ...starving, stage: "egg" } }) === null);

/* ---------- the playground: every situation it can set up is one the real rules agree with ---------- */

const T = await srv.ssrLoadModule("/src/lib/petTest.ts");
const wrong = [];
let tried = 0;
for (const { id: species } of CAT.SPECIES)
  for (const { id: stage } of P.STAGES)
    for (const mood of ["happy", "ok", "hungry", "sad", "weak", "leaving", "away"])
      for (const hour of ["07:30", "14:00", "21:12", "23:00"])
        for (const flags of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
          if (stage === "egg" && mood !== "happy") continue;
          const two = !!(flags & 8);
          const want = { species, name: "Test", stage, mood, muddy: !!(flags & 1) && stage !== "egg", radiant: !!(flags & 2) && stage !== "egg", ready: !!(flags & 4) && stage !== "champion" };
          const now = at(`2026-12-24T${hour}:00`).getTime();
          const today = "2026-12-24";
          // Bought and worn before, a week later than now: the clock was turned back.
          const before = { home: { ...home, members: home.members.slice(0, two ? 2 : 1) }, pet, activity: [act("j", today, { steps: 12500 }), ...(two ? [act("k", today, { cat: "long", result: "bloom", miles: 8, steps: 6200 })] : [])], events: [ev("buy", "2026-12-31T12:00:00", { item: "party", amount: 100 }), ev("equip", "2026-12-31T12:01:00", { item: "head:party" })], boost: { coins: 0 } };
          const w = T.arrange(before, want, "j", now, today);
          w.boost = T.boostFor(w, want, 5000, now, today);
          const r = P.petState(w, now, today);
          const asleep = hour === "23:00" && !["weak", "leaving", "away"].includes(mood);
          const good =
            r.stage === stage && r.coins === 5000 && r.muddy === want.muddy && r.radiant === want.radiant && r.wear.head === "party" &&
            r.evolveReady === (want.ready && mood !== "away") && r.mood === (stage === "egg" ? "egg" : asleep ? "asleep" : mood) && (!want.ready || !want.radiant || r.radiantNext);
          tried++;
          if (!good) wrong.push(JSON.stringify({ ...want, hour, two, got: [r.stage, r.mood, r.coins, r.muddy, r.radiant, r.evolveReady, r.wear.head] }));
        }
ok(`playground: ${tried.toLocaleString()} situations come out as asked`, !wrong.length, `${wrong.length} wrong, e.g. ${wrong.slice(0, 4).join("\n")}`);

/* ---------- the shop's shelves ---------- */
{
  const day = "2027-01-15";
  const mine = P.petState({ home, pet, events: [], activity: [], boost: { coins: 500, ribbons: 5, owned: ["visor", "yard"] } }, at("2027-01-15T12:00:00").getTime(), day);
  const on = (which, by) => SH.shelf(which, mine, day, "capybara", by).flatMap((x) => x.goods);
  const standing = ["pantry", "toys", "wardrobe", "home", "ribbons"].flatMap((w) => on(w));
  const times = {};
  for (const g of standing) times[g.id] = (times[g.id] ?? 0) + 1;
  const things = [...CAT.FOODS, ...CAT.ACCESSORIES, ...CAT.DECOR, ...CAT.THEMES].map((x) => x.id);
  const sold = things.filter((id) => SH.forSale(id, day)); // food: below
  ok("everything for sale stands on one shelf, once", sold.every((id) => times[id] === 1) && Object.values(times).every((x) => x === 1), sold.filter((id) => times[id] !== 1).join());
  const before = P.petState({ home, pet, events: [], activity: [] }, at("2027-01-15T12:00:00").getTime(), day);
  ok("the yard is on the Home shelf; things for outside only come once it's yours", SH.shelf("home", before, day, "capybara")[0].goods[0].id === "yard" && !SH.shelf("toys", before, day, "capybara").flatMap((x) => x.goods).some((g) => CAT.decorById(g.id)?.outdoor) && !SH.goodOf("yd-hammock", before, day, "capybara") && !Object.keys(P.dailySpecials(day, before)).some((id) => CAT.decorById(id)?.outdoor));
  ok("nothing on a shelf that can't be bought", standing.every((g) => ["sitter", "food"].includes(g.kind) || SH.forSale(g.id, day)), standing.filter((g) => !SH.forSale(g.id, day)).map((g) => g.id).join());
  ok("every food is in the pantry, and a region's only once you have been there", CAT.FOODS.every((f) => (f.from || f.newYear ? !times[f.id] : times[f.id] === 1)));
  const sale = P.salesOn(day, mine);
  ok("the same price on every shelf", [...standing, ...on("today")].every((g) => g.currency === "ribbon" || g.kind === "sitter" || g.price === (sale[g.id] ?? CAT.foodById(g.id)?.price ?? CAT.priceOf(g.id))));
  ok("three on today's shelf, all cheaper", on("today").length >= 3 && on("today").every((g) => g.full > g.price), JSON.stringify(on("today").filter((g) => !(g.full > g.price)).map((g) => g.id)));
  ok("what's yours comes last", (() => { const g = SH.shelf("wardrobe", mine, day, "capybara")[0].goods; return g.findIndex((x) => x.owned) === g.length - 1; })());
  ok("it says how much is missing", SH.missingFor(SH.goodOf("rb-umbrella", mine, day, "capybara"), mine) === 0 && SH.missingFor({ price: 700, currency: "coin" }, mine) === 700 - mine.coins);
  ok("every set in the wardrobe can be shown whole", SH.shelf("wardrobe", mine, day, "capybara", "set").every((x) => x.goods.length >= 1));
}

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
