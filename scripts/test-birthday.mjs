// Checks birthdays: whose day it is, the card, the gift, and that nothing gives them away. Every date here is made up:
// the real ones are only ever in the two accounts.
// Run: npm test   (`node scripts/test-birthday.mjs Asia/Tokyo` runs it as a phone elsewhere: nothing may change.)
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = process.argv[2] || "America/Los_Angeles";
const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const [B, P, G, F, HT, CAT, FR, DC, FA, ND, PL] = await Promise.all(["/src/lib/birthday.ts", "/src/lib/pet.ts", "/src/lib/petGoals.ts", "/src/lib/feed.ts", "/src/lib/homeTime.ts", "/src/data/petCatalog.ts", "/src/data/petFriends.ts", "/src/design-system/pixel/decor.ts", "/src/design-system/pixel/friends.ts", "/supabase/functions/nudge/decide.ts", "/src/data/petGoals.ts"].map((p) => srv.ssrLoadModule(p)));
let fails = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) fails++;
  console.log(pass ? "ok  " : "FAIL", name, pass ? "" : detail);
};

const TZ = "America/Los_Angeles";
const START = "2027-05-03";
const ROSA = "aaaaaaaa-1111-4111-8111-111111111111";
const THEO = "bbbbbbbb-2222-4222-8222-222222222222";
const home = { id: "h1", code: "x", tz: TZ, startedOn: START, members: [{ id: ROSA, name: "Rosa", joinedOn: START }, { id: THEO, name: "Theo", joinedOn: START }] };
const t = (day, h, tz = TZ) => HT.homeAt(tz, day, h);
const pet = { id: "p", species: "pig", name: "Yuzu", adoptedAt: new Date(t(START, 8)).toISOString(), adoptedOn: START };
let n = 0;
const ev = (userId, kind, day, h, item, amount) => ({ id: "e" + String(n++).padStart(5, "0"), petId: "p", userId, kind, item, amount, at: new Date(t(day, h)).toISOString(), day });
const st = (events, day, h = 12, o = {}) => P.petState({ home, pet, events, activity: [], ...o }, t(day, h), day);
const dates = [ev(ROSA, "birthday", START, 9, B.birthdayItem(ROSA, "06-20")), ev(ROSA, "birthday", START, 9.1, B.birthdayItem(THEO, "09-15"))];
const wish = (by, day, h, text, key = "2027:aaaaaaaa") => ev(by, "wish", day, h, B.wishItem({ key }, text));
const at = (events, day, h) => st(events, day, h).birthdays;

/* ---------- whose day it is ---------- */
ok("no dates, no birthdays", at([], "2027-06-20").all.length === 0);
ok("on the day it's today, for both phones", at(dates, "2027-06-20").today.map((b) => b.name).join() === "Rosa");
ok("the clock at home decides: it starts at midnight and ends at the next one", at(dates, "2027-06-19", 23.98).today.length === 0 && at(dates, "2027-06-20", 0.01).today.length === 1 && at(dates, "2027-06-20", 23.98).today.length === 1 && at(dates, "2027-06-21", 0.01).today.length === 0);
ok("three days before it's coming, four days before it isn't yet", at(dates, "2027-06-17").soon[0]?.in === 3 && at(dates, "2027-06-16").soon.length === 0);
ok("a missed party plays up to three days later", at(dates, "2027-06-23").party.length === 1 && at(dates, "2027-06-24").party.length === 0);
ok("one of you can fill in both days", at(dates, "2027-09-15").today[0]?.name === "Theo");
ok("the latest date counts", at([...dates, ev(THEO, "birthday", "2027-05-10", 9, B.birthdayItem(ROSA, "07-04"))], "2027-06-20").today.length === 0 && at([...dates, ev(THEO, "birthday", "2027-05-10", 9, B.birthdayItem(ROSA, "07-04"))], "2027-07-04").today.length === 1);
ok("a date can be taken away again, and nonsense isn't one", at([...dates, ev(ROSA, "birthday", "2027-05-10", 9, B.birthdayItem(ROSA, ""))], "2027-06-20").today.length === 0 && at([ev(ROSA, "birthday", START, 9, "aaaaaaaa:13-40"), ev(ROSA, "birthday", START, 9, "zzz:06-20")], "2027-06-20").all.length === 0);
ok("it comes back every year", at(dates, "2028-06-20").today[0]?.key === "2028:aaaaaaaa" && at(dates, "2028-06-20").all.length === 3);
ok("nothing from before you had a home", at([ev(ROSA, "birthday", START, 9, B.birthdayItem(ROSA, "02-11"))], "2027-06-20").all.length === 0);
ok("a day typed in long after it passed has no party to catch up on", at([ev(ROSA, "birthday", "2027-06-28", 9, B.birthdayItem(ROSA, "06-20"))], "2027-06-28").all.length === 0);
ok("February 29 is the 28th in other years", B.dayIn(2027, "02-29") === "2027-02-28" && B.dayIn(2028, "02-29") === "2028-02-29");
{
  const both = [ev(ROSA, "birthday", START, 9, B.birthdayItem(ROSA, "06-20")), ev(ROSA, "birthday", START, 9, B.birthdayItem(THEO, "06-20"))];
  ok("two on one day: both have a party", at(both, "2027-06-20").today.length === 2);
}
{
  const eve = [ev(ROSA, "birthday", START, 9, B.birthdayItem(ROSA, "12-30")), ev(THEO, "birthday", START, 9, B.birthdayItem(THEO, "01-03"))];
  ok("around New Year the year is the birthday's own", at(eve, "2027-12-31").soon[0]?.key === "2028:bbbbbbbb" && at(eve, "2028-01-01").party[0]?.key === "2027:aaaaaaaa");
}

/* ---------- the card ---------- */
{
  const card = (events, day = "2027-06-20", h = 12) => at([...dates, ...events], day, h).all.find((b) => b.key === "2027:aaaaaaaa")?.card?.text;
  ok("a card waits for the day", card([wish(THEO, "2027-06-18", 9, "Happy day!")]) === "Happy day!");
  ok("the last version counts, and an empty one takes it back", card([wish(THEO, "2027-06-18", 9, "One"), wish(THEO, "2027-06-19", 9, "Two")]) === "Two" && card([wish(THEO, "2027-06-18", 9, "One"), wish(THEO, "2027-06-19", 9, "")]) === undefined);
  ok("written on the day it still arrives; after midnight it's too late, and the old one stays", card([wish(THEO, "2027-06-20", 23.9, "Just in time")], "2027-06-21") === "Just in time" && card([wish(THEO, "2027-06-18", 9, "Early"), wish(THEO, "2027-06-21", 0.1, "Late")], "2027-06-21") === "Early");
  ok("nobody writes their own", card([wish(ROSA, "2027-06-18", 9, "To me")]) === undefined);
  ok("a | in the text stays, and 120 letters fit in the database", card([wish(THEO, "2027-06-18", 9, "you | me")]) === "you | me" && B.wishItem({ key: "2027:aaaaaaaa" }, "x".repeat(400)).length <= 160);
  ok("the order of arrival doesn't matter", JSON.stringify(at([wish(THEO, "2027-06-19", 9, "Two"), wish(THEO, "2027-06-18", 9, "One"), ...dates], "2027-06-20").today[0].card?.text) === '"Two"');
}

/* ---------- the gift ---------- */
{
  const b = at(dates, "2027-06-20").today[0];
  const look = { species: "pig", stage: "junior", radiant: true };
  const gift = B.giftOf(b, look);
  const plain = st(dates, "2027-06-20", 15).coins;
  const mine = ev(ROSA, "claim", "2027-06-20", 13, gift);
  const theirs = ev(THEO, "claim", "2027-06-20", 13.2, B.giftOf(b, { species: "pig", stage: "egg" }));
  const one = st([...dates, mine], "2027-06-20", 15);
  const two = st([...dates, theirs, mine], "2027-06-20", 15);
  ok("100 coins for the two of you, once, also when both phones opened it offline", one.coins === plain + 100 && two.coins === plain + 100, `${plain} ${one.coins} ${two.coins}`);
  ok("one photo, the first one, on both phones", two.photos.length === 1 && two.photos[0].look.stage === "junior" && two.photos[0].name === "Rosa, 2027", JSON.stringify(two.photos));
  ok("it fits in the database", gift.length <= 160 && PL.claimCoins(gift) === 100);
  const id = one.photos[0].id;
  ok("the photo is a piece for the wall that can be hung up", one.owned.has(id) && CAT.decorById(id)?.spot === "wall" && CAT.groupOf(id) === "photos" && DC.isDrawn(id) && st([...dates, mine, ev(ROSA, "place", "2027-06-20", 14, "wall:" + id)], "2027-06-20", 15).room.wall === id);
  ok("…but not one you don't have", st([...dates, ev(ROSA, "place", "2027-06-20", 14, "wall:bp-2031-aaaaaaaa")], "2027-06-20", 15).room.wall !== "bp-2031-aaaaaaaa");
  ok("every animal at every age has a photo", CAT.SPECIES.every((s) => ["egg", "baby", "junior", "adult", "champion"].every((stage) => DC.decorFrames(`bp-2027-aaaaaaaa@${s.id}.${stage}`).frames[0].px.filter(Boolean).length > 300)));
  const world = { home, pet, events: dates, activity: [] };
  const basket = (day, events = dates) => G.basket({ ...world, events }, st(events, day), day).filter((r) => r.item.startsWith("bday:"));
  ok("a gift nobody opened waits in the wallet, for as long as it takes, also for an egg", basket("2027-06-20").length === 0 && basket("2027-06-23").length === 0 && basket("2027-06-24").length === 1 && basket("2027-09-01")[0]?.coins === 100);
  ok("…and only there until it's collected", basket("2027-09-01", [...dates, mine]).length === 0);
  // Before this phone has watched the egg hatch, no photo may give it away.
  ok("a photo doesn't tell that the egg has hatched", B.asEgg(gift) === "bday:2027:aaaaaaaa:pig.egg");
}

/* ---------- the day ---------- */
{
  const evolve = ev(ROSA, "evolve", "2027-06-19", 9, "baby");
  const fed = [ev(ROSA, "buy", "2027-05-10", 9, "apple", 5), ev(ROSA, "feed", "2027-06-19", 10, "apple")];
  const base = [...dates, evolve, ...fed];
  ok("the yard is open for the day", st(dates, "2027-06-20").yard.open && !st(dates, "2027-06-19").yard.open && !st(dates, "2027-06-21").yard.open);
  const before = st(base, "2027-06-20", 15).tummy;
  const slice = ev(ROSA, "feed", "2027-06-20", 14, "bdaycake");
  const after = st([...base, slice], "2027-06-20", 15).tummy;
  const both = st([...base, slice, ev(THEO, "feed", "2027-06-20", 14.1, "bdaycake")], "2027-06-20", 15).tummy;
  ok("the cake feeds it, one slice for each party", after > before && both === after, `${before} ${after} ${both}`);
  ok("no cake on other days", st([...base, ev(ROSA, "feed", "2027-06-19", 21, "bdaycake")], "2027-06-19", 22).tummy === st(base, "2027-06-19", 22).tummy);
  ok("it isn't a snack for sale, and doesn't count as sharing one", !CAT.FOODS.some((f) => f.id === "bdaycake") && !Object.keys(st([...base, slice], "2027-06-20", 15).pantry).includes("bdaycake"));
}

/* ---------- the guests ---------- */
{
  const neighbors = FR.FRIENDS.filter((f) => f.group === "neighbor").map((f) => f.id);
  const b = { key: "2027:aaaaaaaa" };
  const none = B.partyGuests(b, [], neighbors);
  const some = B.partyGuests(b, ["parrot", "slug", "bear"], neighbors);
  ok("eight guests, also when you've never met anyone", none.length === 8 && new Set(none).size === 8, none.join());
  ok("friends you've met come first", ["parrot", "slug", "bear"].every((id) => some.slice(0, 3).includes(id)) && some.length === 8);
  ok("the same guests on both phones, others for another birthday", B.partyGuests(b, ["bear", "slug", "parrot"], neighbors).join() === some.join());
  ok("whoever looks after the pet walks in first", B.partyGuests(b, [], neighbors, "chai")[0] === "chai");
  ok("nobody counts as met because of it", st(dates, "2027-06-20").guests.met.length === 0);
  const hat = (id) => { const a = FA.drawFriend(id); const c = FA.drawFriend(id, {}, true); return c.px.filter((k, i) => k !== a.px[i]).length; };
  ok("everyone wears a hat", FR.FRIENDS.filter((f) => FA.isFriendDrawn(f.id)).every((f) => hat(f.id) > 25), FR.FRIENDS.filter((f) => FA.isFriendDrawn(f.id)).map((f) => f.id + hat(f.id)).join());
}

/* ---------- it stays a surprise ---------- */
{
  const secret = "SECRET WORDS";
  const events = [...dates, wish(THEO, "2027-06-18", 9, secret)];
  const world = { home, pet, events, activity: [] };
  const feed = (me, day) => JSON.stringify(F.feedOf({ ...world }, st(events, day), [pet], me, day));
  ok("the feed never shows the card, on either phone", ![ROSA, THEO].some((me) => ["2027-06-18", "2027-06-19", "2027-06-20", "2027-06-21"].some((d) => feed(me, d).includes(secret))));
  ok("the day itself is on top of the feed, to high-five and comment on", F.feedOf(world, st(events, "2027-06-20"), [pet], THEO, "2027-06-20").entries[0]?.id === "bday:2027-06-20:aaaaaaaa");
  ok("…and not before", !feed(ROSA, "2027-06-19").includes("birthday"));
  const src = await (await import("node:fs/promises")).readFile(new URL("../supabase/functions/nudge/decide.ts", import.meta.url), "utf8");
  const svc = await (await import("node:fs/promises")).readFile(new URL("../supabase/functions/nudge/index.ts", import.meta.url), "utf8");
  ok("the reminder service knows nothing about birthdays or cards", !/birthday|wish/i.test(src + svc) && !!ND);
}
/* ---------- the real dates stay private ---------- */
{
  const { execSync } = await import("node:child_process");
  const months = "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec";
  const files = execSync("git ls-files -co --exclude-standard src scripts supabase '*.md' '*.html'", { cwd: fileURLToPath(new URL("..", import.meta.url)) }).toString().trim().split("\n").filter((f) => /\.(ts|tsx|mjs|md|sql|html|css)$/.test(f) && !f.endsWith("test-birthday.mjs"));
  const { readFileSync, existsSync } = await import("node:fs");
  const said = files.filter((f) => existsSync(f) && readFileSync(f, "utf8").split("\n").some((l) => /birthday/i.test(l) && new RegExp(`\\b(${months})\\.? \\d{1,2}\\b|\\b\\d{1,2} (${months})\\b|["':]\\d\\d-\\d\\d\\b`).test(l) && !/made.up|February 29|MM-DD/i.test(l)));
  ok("no line in the project says a birthday and a date", said.length === 0, said.join());
}

await srv.close();
console.log(fails ? `\n${fails} failed` : "\nAll birthday checks passed");
process.exit(fails ? 1 : 0);
