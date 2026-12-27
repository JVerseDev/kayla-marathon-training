// Checks visiting friends: who comes, when, what they leave, the plate, finds from walks, and that both phones agree.
// Run: npm test   (`node scripts/test-pet-friends.mjs Asia/Tokyo` runs it as a phone elsewhere: nothing may change.)
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = process.argv[2] || "America/Los_Angeles";
const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const [P, V, FD, FR, RD, CAT, HT, SH, ST, HM, DC, FA, IT, NB, SND, LF, RM] = await Promise.all(["/src/lib/pet.ts", "/src/lib/visits.ts", "/src/lib/finds.ts", "/src/data/petFriends.ts", "/src/data/petRoad.ts", "/src/data/petCatalog.ts", "/src/lib/homeTime.ts", "/src/lib/shop.ts", "/src/lib/seats.ts", "/src/design-system/pixel/home.ts", "/src/design-system/pixel/decor.ts", "/src/design-system/pixel/friends.ts", "/src/design-system/pixel/items.ts", "/src/design-system/pixel/neighbors.ts", "/src/data/petSounds.ts", "/src/lib/petLife.ts", "/src/design-system/pixel/road.ts"].map((p) => srv.ssrLoadModule(p)));
/** See “before every friend had its own food”. */
const OLD_VISITS = 28, OLD_HASH = 1375926798;
let fails = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) fails++;
  console.log(pass ? "ok  " : "FAIL", name, pass ? "" : detail);
};

const TZ = "America/Los_Angeles";
const START = "2026-12-28";
const home = { id: "h1", code: "x", tz: TZ, startedOn: START, members: [{ id: "j", name: "Jan", joinedOn: START }, { id: "k", name: "Kayla", joinedOn: START }] };
const t = (day, h) => HT.homeAt(TZ, day, h);
const pet = { id: "p", species: "capybara", name: "Yuzu", adoptedAt: new Date(t(START, 8)).toISOString(), adoptedOn: START };
let n = 0;
const ev = (kind, day, h, item, o = {}) => ({ id: "e" + String(n++).padStart(5, "0"), petId: "p", userId: "j", kind, item, at: new Date(t(day, h)).toISOString(), day, ...o });
const act = (userId, date, o = {}) => ({ userId, date, plan: "session", cat: "easy", miles: 0, steps: 0, ...o });
const st = (events, now, activity = [], h = home) => P.petState({ home: h, pet, events, activity }, now, HT.homeDay(TZ, now));
const day = (i) => HT.nextDay(START, i);
const keys = (g) => g.visits.map((v) => v.key).join();

/* ---------- the clock at home ---------- */
{
  const zones = ["America/Los_Angeles", "Asia/Tokyo", "Pacific/Auckland", "Asia/Kolkata", "Pacific/Honolulu", "UTC"];
  const days = ["2026-12-28", "2027-03-14", "2027-03-13", "2027-11-07", "2027-07-01"];
  ok("the clock at home is right in every timezone, also when the clocks change", zones.every((z) => days.every((d) => [7, 12, 17, 22].every((h) => HT.homeDay(z, HT.homeAt(z, d, h)) === d && Math.abs(HT.localHour(z, HT.homeAt(z, d, h)) - h) < 1e-6))));
}

/* ---------- the plate: each food brings its own friend ---------- */
const plates = (...items) => items.map(([d, h, food, o]) => ev("plate", d, h, food, o));
const buy = (food, k = 1) => Array.from({ length: k }, () => ev("buy", day(0), 8, food, { amount: 5 }));
const REG = FR.FRIENDS.filter((f) => f.group !== "rare");
const NEAR = REG.filter((f) => f.group === "neighbor");
const CALLED = FR.FRIENDS.filter((f) => f.called);
/** Everyone's stop has been reached. */
const all_ = Array.from({ length: 40 }, (_, i) => act("j", day(i), { result: "bloom", miles: 26 }));
const came = (g) => g.visits.map((v) => v.friend).join();
let s = st([], t(day(20), 15));
ok("an empty plate in an empty room: nobody", s.guests.visits.length === 0 && !s.guests.plate);
ok("every friend has a food that's only its own, drawn and for sale", REG.every((f) => V.ownersOf(f.food).length === 1 && CAT.foodById(f.food).price > 0 && IT.ITEM_ART[f.food]) && CALLED.every((f) => V.ownersOf(f.food).every((x) => x.id === f.id || x.id === f.with)));
ok("whoever waits for a moment has no food", FR.FRIENDS.filter((f) => f.group === "rare").every((f) => !!f.food === !!f.called));
{
  const bad = [];
  for (const f of REG) for (const [h, time] of [[6, "m"], [9, "m"], [11.4, "m"], [11.6, "a"], [14, "a"], [16.4, "a"], [16.6, "e"], [19, "e"], [21.4, "e"]]) for (const i of [60, 61, 65]) {
    const g = st([...buy(f.food), ...plates([day(i), h, f.food])], t(day(i), 23), all_).guests;
    const v = g.visits[0];
    if (came(g) !== f.id || v.time !== time || v.at < t(day(i), h) || v.coins < 3 || v.coins > 4 || v.until - v.at < 20 * 60000) bad.push(`${f.id} ${h} ${came(g)}`);
  }
  ok("each food brings its friend and nobody else, whenever it's put out, for three or four coins", !bad.length, bad.slice(0, 5).join("; "));
  const none = [...CAT.FOODS.filter((f) => !V.ownersOf(f.id).length).map((f) => f.id), "kibble"].filter((id) => st(plates([day(60), 9, id], [day(61), 14, id], [day(62), 18, id]), t(day(63), 9), all_).guests.visits.length);
  ok("kibble, and food that's nobody's, bring no one", !none.length, none.join());
}
s = st(plates([day(0), 9, "corn"]), t(day(0), 9) + 60000);
ok("the very first plate brings its friend within a minute", s.guests.here.length === 1 && came(s.guests) === "rosie", JSON.stringify(s.guests));
s = st(plates([day(0), 9, "corn"]), t(day(0), 9) + 15000);
ok("…who is on the way before that", s.guests.here.length === 0 && s.guests.nextAt > t(day(0), 9));
{
  const late = st([...plates([day(0), 9, "corn"], [day(1), 13, "melon"])], t(day(1), 23)).guests.visits[1];
  ok("later ones take three to fifteen minutes", late.friend === "tubs" && late.at >= t(day(1), 13) + 3 * 60000 && late.at <= t(day(1), 13.25));
  const three = plates([day(3), 8, "corn"], [day(3), 13, "melon"], [day(3), 18, "bamboo"]);
  ok("three plates a day bring three friends, each in its own time", st(three, t(day(3), 23)).guests.visits.map((v) => v.time + v.friend).join() === "mrosie,atubs,edumpling");
  s = st(plates([day(0), 9, "corn"]), t(day(0), 13));
  ok("the food is gone when its visiting time is over", !s.guests.plate && s.guests.plateFor.time === "a" && s.guests.plateFor.day === day(0));
  s = st(plates([day(0), 11.6, "corn"]), t(day(0), 11.8));
  ok("in the last half hour the plate is for the next visiting time", s.guests.plateFor.time === "a" && s.guests.plate.food === "corn" && !s.guests.visits.length);
  s = st(plates([day(0), 23, "corn"]), t(day(0), 23.5));
  ok("…and late in the evening for tomorrow morning", s.guests.plateFor.day === day(1) && s.guests.plateFor.time === "m" && s.guests.plate?.food === "corn");
  s = st(plates([day(0), 23, "corn"]), t(day(1), 11.4));
  ok("…when it works", came(s.guests) === "rosie" && s.guests.visits[0].day === day(1));
}
s = st([...buy("melon", 2), ...buy("corn"), ...plates([day(0), 8.5, "kibble"], [day(0), 9, "melon"], [day(0), 9.01, "melon", { userId: "k" }], [day(0), 10, "corn", { userId: "k" }])], t(day(0), 11));
ok("a full plate stays as it is, also when both fill it, and costs one", s.guests.plate.food === "melon" && s.pantry.melon === 1 && s.pantry.corn === 1 && came(s.guests) === "tubs", JSON.stringify([s.guests.plate, s.pantry]));
ok("a stop's food works from the day it's sold", (() => { const near = [act("j", day(0), { result: "bloom", miles: 13 })]; const s = st([...buy("seeds"), ...plates([day(1), 9, "seeds"])], t(day(1), 11), near); const d = s.road.arrivals[0].date; return came(st([...buy("seeds"), ...plates([d, 18, "seeds"])], t(d, 23), near).guests) === "parrot"; })());

/* ---------- what the plate offers ---------- */
{
  const yard = ev("buy", day(0), 8, "yard", { amount: 1 });
  const past = [yard, ...plates([day(20), 9, "corn"], [day(40), 9, "honeypot"], [day(41), 14, "melon"], [day(46), 18, "elote"], [day(3), 9, "tteokguk"])];
  const wrong = [];
  let yes = 0, no = 0;
  for (const i of [3, 4, 9, 10, 40, 41, 44, 45, 46, 47, 53, 54]) for (const h of [7.2, 9.3, 11.7, 14.1, 16.8, 18.2, 21.7]) {
    const now = t(day(i), h);
    const before = past.filter((e) => new Date(e.at) <= now);
    const s = st(before, now, all_);
    if (s.guests.plate) continue;
    for (const f of CAT.FOODS) {
      const g = V.guestFor(f.id, s);
      const next = st([...before, ev("plate", HT.homeDay(TZ, now), h, f.id)], t(day(i + 1), 11.9), all_).guests;
      const comes = !!g && next.visits.some((v) => v.food === f.id && v.at >= now && g.friends.some((x) => x.id === v.friend));
      const offered = !!g && !g.not;
      offered ? yes++ : no++;
      if (offered !== comes) wrong.push(`${f.id} ${i} ${h} ${offered} ${g?.not}`);
    }
  }
  ok(`what the plate offers brings somebody, and nothing else would (${yes} and ${no} tried)`, !wrong.length && yes > 500 && no > 500, wrong.slice(0, 6).join("; "));
  const say = (food, d, h, events = past) => V.guestFor(food, st(events.filter((e) => new Date(e.at) <= t(d, h)), t(d, h), all_));
  ok("it says why not", say("elote", day(47), 9).not === "Friday evening" && say("tteokguk", day(30), 9).not === "Next New Year" && /^Back /.test(say("honeypot", day(42), 9).not) && !say("apple", day(9), 9) && !say("kibble", day(9), 9));
  // Without a yard nobody comes to play in this empty room.
  const indoors = past.slice(1);
  ok("who comes is a surprise until you've met", !say("corn", day(19), 9, indoors).met && say("corn", day(21), 9, indoors).met && say("corn", day(21), 9, indoors).friends[0].id === "rosie");
  const about = (food, d, events = past) => SH.goodOf(food, st(events.filter((e) => new Date(e.at) <= t(d, 9)), t(d, 9), all_), d, "alpaca").about;
  ok("…in the shop, too", /^Brings somebody new/.test(about("corn", day(19), indoors)) && /^Brings Rosie/.test(about("corn", day(21))) && /^Brings a guest to the yard$/.test(about("honeypot", day(39))) && /^Brings Pooh/.test(about("honeypot", day(50))) && /^Fills/.test(about("burrito", day(9))), [about("corn", day(19)), about("honeypot", day(39)), about("burrito", day(9))].join(" | "));
  const [one, two] = SH.shelf("pantry", st([yard], t(day(30), 9), all_), day(30), "alpaca");
  ok("the pantry keeps friends' food apart from the pet's", one.id === "friends" && one.goods.every((g) => V.ownersOf(g.id).length) && two.goods.every((g) => !V.ownersOf(g.id).length) && one.goods.length + two.goods.length === CAT.FOODS.length - 1);
}

/* ---------- before every friend had its own food ---------- */
{
  // What the app of December 27 made of these days: written down here, so it stays that way.
  const old = { ...home, id: "old", startedOn: "2026-12-10" };
  const evs = [ev("buy", "2026-12-10", 8, "ty-ball", { amount: 5 }), ev("place", "2026-12-10", 8.1, "toy1:ty-ball"), ...Array.from({ length: 17 }, (_, i) => ev("plate", HT.nextDay("2026-12-11", i), 7 + (i % 5) * 3, ["kibble", "apple", "corn", "kibble", "melon"][i % 5]))];
  const g = st(evs, t("2026-12-28", 6), [], old).guests;
  const line = g.visits.map((v) => `${v.key}:${v.thing ?? "-"}:${v.food}:${v.coins}:${v.at}:${v.until}`).join();
  let h = 0;
  for (const c of line) h = (h * 31 + c.charCodeAt(0)) | 0;
  if (process.env.SHOW) console.log(g.visits.length, h);
  ok("days before the change keep everyone who came, to the minute and the coin", g.visits.length === OLD_VISITS && h === OLD_HASH, `${g.visits.length} ${h}`);
  const later = st([...evs, ...plates(["2026-12-28", 9, "bamboo"])], t("2027-01-05", 23), [], old).guests;
  ok("…also later on, with their gifts", later.visits.slice(0, g.visits.length).map((v) => v.key).join() === keys(g) && later.met.slice(0, g.met.length).join() === g.met.join() && later.gifts.length >= g.gifts.length);
}

/* ---------- the same on both phones, and settled ---------- */
const room = [ev("buy", day(0), 8, "ty-ball", { amount: 5 }), ev("buy", day(0), 8, "ty-box", { amount: 5 }), ev("buy", day(0), 8, "ty-cushion", { amount: 5 }), ev("place", day(0), 8.1, "toy1:ty-ball"), ev("place", day(0), 8.1, "toy2:ty-box"), ev("place", day(0), 8.1, "toy3:ty-cushion")];
/** Corn every morning. */
const fed = (days, food = "corn", h = 6.5) => Array.from({ length: days }, (_, i) => ev("plate", day(i), h, food));
/** Three plates a day, with what the neighbors come for. */
const feast = (days) => Array.from({ length: days * 3 }, (_, i) => ev("plate", day(Math.floor(i / 3)), [6.5, 12.5, 18][i % 3], NEAR[(i * 3 + Math.floor(i / 8)) % 8].food));
const month = [...room, ...feast(30)];
const whole = st(month, t(day(29), 23)).guests;
ok("both phones see the same friends, in whatever order things arrive", keys(st([...month].reverse(), t(day(29), 23)).guests) === keys(whole));
{
  let same = true;
  for (let i = 0; i < 30; i++) for (const h of [8, 11, 14, 19, 21.9]) same &&= keys(whole).startsWith(keys(st(month, t(day(i), h)).guests));
  ok("nothing that was seen changes later", same);
  const moved = ev("place", day(5), 13, "toy1:");
  const before = whole.visits.filter((v) => v.at <= t(day(5), 13));
  const after = st([...month, moved], t(day(29), 23)).guests;
  ok("putting a toy away never changes who already came", before.every((v) => after.visits.some((x) => x.key === v.key && x.at === v.at)) && after.visits.filter((v) => v.at > t(day(6), 0)).every((v) => v.thing !== "ty-ball"));
}
ok("three visiting times, inside their hours", whole.visits.every((v) => { const w = V.TIMES.find((x) => x.id === v.time); return v.at >= t(v.day, w.from) && v.until <= t(v.day, w.to) && v.until - v.at >= 20 * 60000; }));
{
  let most = 0, twice = false, toys = false;
  for (const v of whole.visits) {
    const with_ = whole.visits.filter((x) => x.at <= v.at && x.until > v.at);
    most = Math.max(most, with_.length);
    twice ||= new Set(with_.map((x) => x.friend)).size !== with_.length;
    const things = with_.map((x) => x.thing).filter((x) => x?.startsWith("ty-"));
    toys ||= new Set(things).size !== things.length;
  }
  ok("at most three at once, never the same one twice, one to a toy", most <= 3 && !twice && !toys, `${most} ${twice} ${toys}`);
}
{
  const firsts = new Map();
  whole.visits.forEach((v) => !firsts.has(v.friend) && firsts.set(v.friend, v.day));
  const playing = st(room, t(day(29), 23)).guests;
  const news = new Map();
  playing.visits.forEach((v) => !news.has(v.friend) && news.set(v.friend, v.day));
  ok("at most one new friend a day comes to play", news.size > 2 && new Set(news.values()).size === news.size, [...news].join(" "));
  ok("only friends whose stop was reached", whole.visits.every((v) => FR.friendById(v.friend).group === "neighbor"));
}

/* ---------- how many, and who comes to play ---------- */
{
  const perDay = (events, days) => st(events, t(day(days - 1), 23)).guests.visits.length / days;
  const toys = perDay(room, 60), one = perDay([...room, ...fed(60)], 60), good = perDay([...room, ...feast(60)], 60);
  console.log(`     visits a day: three toys ${toys.toFixed(1)}, with one plate ${one.toFixed(1)}, with three plates ${good.toFixed(1)}`);
  ok("toys alone bring somebody most days, food brings more", toys >= 0.5 && toys <= 2 && one > toys && good > one && good <= 5);
  const played = (id, spot = "toy1") => new Set(st([ev("buy", day(0), 8, id, { amount: 5 }), ev("place", day(0), 8.1, `${spot}:${id}`)], t(day(100), 23), all_).guests.visits.map((v) => v.friend));
  ok("a toy brings only friends who like it", [["ty-box"], ["ty-ball"], ["co-tent", "corner"], ["ty-fern"]].every(([id, spot]) => { const who = played(id, spot); return who.size > 0 && [...who].every((f) => FR.friendById(f).likes.includes(id)); }));
  const g = st(room, t(day(59), 23)).guests;
  ok("they leave one or two coins, and there are never more than two", g.visits.every((v) => v.coins >= 1 && v.coins <= 2 && v.thing && v.food === "-") && g.visits.every((v) => g.visits.filter((x) => x.day === v.day && x.time === v.time).length <= 2));
  // Food put out later never changes who already came to play.
  let same = true, eats = 0;
  for (let i = 0; i < 30; i++) for (const [h, food] of [[9, "corn"], [14, "biscuit"], [19, "bamboo"]]) {
    const base = [...room, ...plates([day(0), 8.2, "oats"])];
    const seen = st(base, t(day(i), h)).guests.visits;
    const then = st([...base, ...plates([day(i), h, food])], t(day(i), 23)).guests.visits;
    same &&= seen.every((v) => then.some((x) => x.key === v.key && x.at === v.at && x.until === v.until));
    eats += Number(then.some((v) => v.food === food));
  }
  ok("food put out later sends nobody away, and is eaten", same && eats >= 87, `${same} ${eats}`);
}

/* ---------- gifts ---------- */
const collect = (g, d, h, o) => g.gifts.map((v) => ev("claim", d, h, V.giftItem(v), { amount: v.coins, ...o }));
{
  const events = [...room, ...feast(10)];
  const g = st(events, t(day(9), 23)).guests;
  const plain = st(events, t(day(9), 23)).coins;
  const sum = g.gifts.reduce((a, v) => a + v.coins, 0);
  ok("every visit that's over left one to four coins", g.gifts.length === g.visits.length && g.gifts.every((v) => v.coins >= 1 && v.coins <= V.MAX_GIFT));
  const mine = collect(g, day(9), 23.1), hers = collect(g, day(9), 23.1, { userId: "k" });
  s = st([...events, ...mine], t(day(9), 23.5));
  ok("collecting pays once, and the visits stay", s.coins === plain + sum && !s.guests.gifts.length && s.guests.visits.length === g.visits.length && JSON.stringify(s.guests.count) === JSON.stringify(g.count) && s.guests.met.length === g.met.length, `${s.coins} ${plain} ${sum} ${s.guests.visits.length} ${g.visits.length}`);
  ok("…also when both collect at once", st([...events, ...mine, ...hers], t(day(9), 23.5)).coins === plain + sum);
  ok("what is known about them stays, too", JSON.stringify(s.guests.used) === JSON.stringify(g.used));
  // In the middle of an afternoon: whoever is still there is still there, and leaves its gift later.
  let mid = 0;
  for (let i = 0; i < 10 && !mid; i++) for (let h = 7; h < 22; h += 0.5) { const x = st(events, t(day(i), h)).guests; if (x.here.length && x.gifts.some((v) => v.day === day(i) && v.time === x.here[0].time)) { mid = t(day(i), h); break; } }
  const a = st(events, mid).guests;
  const c = a.gifts.map((v) => ev("claim", HT.homeDay(TZ, mid), HT.localHour(TZ, mid) + 0.001, V.giftItem(v), { amount: v.coins }));
  const b = st([...events, ...c], mid + 60000).guests;
  ok("collecting while a friend is there doesn't send it home", mid > 0 && b.here.map((v) => v.key).join() === a.here.map((v) => v.key).join() && !b.gifts.length);
  const late = st([...events, ...c], t(day(9), 23)).guests;
  ok("…and later gifts are the same as without collecting", late.visits.map((v) => v.key).sort().join() === g.visits.map((v) => v.key).sort().join());
  // Whenever it's collected, and with a yard and rare guests, too.
  const out = [...events, ev("buy", day(0), 8, "yard", { amount: 1 }), ...Array.from({ length: 10 }, (_, i) => ev("sky", day(i), 8, `${day(i)}m:fog`))];
  const plainly = st(out, t(day(9), 23)).guests.visits.map((v) => v.key + v.at).sort().join();
  const moved = [];
  for (let i = 0; i < 10; i++) for (const h of [8, 10.5, 13, 16, 19, 21.8, 23]) {
    const got = st(out, t(day(i), h)).guests.gifts.map((v) => ev("claim", day(i), h + 0.001, V.giftItem(v), { amount: v.coins }));
    // What was written down has no minute any more: only who came, and when.
    if (st([...out, ...got], t(day(9), 23)).guests.visits.map((v) => v.key).sort().join() !== plainly.split(",").map((x) => x.replace(/^(\S+?:[a-z]+)\d+$/, "$1")).join()) moved.push(`${i} ${h}`);
  }
  ok("…at any hour of any day", !moved.length, moved.join(", "));
  ok("a gift nobody could have left pays nothing", st([ev("claim", day(1), 9, "visit:2026-12-28x:scout:-:kibble", { amount: 4 }), ev("claim", day(1), 9, "visit:2026-12-28m:nobody:-:kibble", { amount: 4 })], t(day(1), 10)).coins === P.WELCOME_COINS);
  ok("a gift is never more than four coins", st([ev("claim", day(1), 9, "visit:2026-12-28m:scout:-:kibble", { amount: 900 })], t(day(1), 10)).coins === P.WELCOME_COINS + 4);
  ok("a gift fits in the database", [...V.giftItem({ key: "2027-01-03m:hummingbird", thing: "co-bookcase", food: "grapejuice" })].length <= 160);
}

/* ---------- keepsakes ---------- */
{
  const g = whole;
  const many = Object.entries(g.count).filter(([, k]) => k >= FR.KEEPSAKE_VISITS).map(([id]) => id);
  s = st(month, t(day(29), 23));
  ok("five visits leave a keepsake", many.length > 0 && many.every((id) => s.owned.has(FR.friendById(id).keepsake)) && s.keepsakes.length === many.length, many.join());
  const id = many[0], photo = FR.friendById(id).keepsake;
  s = st([...month, ev("place", day(29), 22.9, `wall:${photo}`)], t(day(29), 23));
  ok("…which can be put up", s.room.wall === photo);
}

/* ---------- away, and the road ---------- */
{
  const hatch = ev("evolve", day(0), 9, "baby");
  const lone = [hatch, ...room, ...feast(12)];
  s = st(lone, t(day(11), 23));
  ok("nobody comes while the pet is away", !!s.awayAt && s.guests.visits.length > 0 && s.guests.visits.every((v) => v.at < s.awayAt + 3 * 36e5), `${s.awayAt}`);
  const far = Array.from({ length: 40 }, (_, i) => act("j", day(i), { result: "bloom", miles: 26 }));
  s = st([...fed(120), ...plates([day(80), 14, "sardines"]), ev("buy", day(0), 8, "ty-fern", { amount: 5 }), ev("place", day(0), 8.1, "toy1:ty-fern")], t(day(119), 23), far);
  const when = (id) => s.road.arrivals.find((a) => a.stop.friend === id)?.date;
  ok("road friends come only after their stop", s.guests.visits.every((v) => FR.friendById(v.friend).group === "neighbor" || when(v.friend) < v.day) && s.guests.met.includes("pelican") && s.guests.met.includes("slug") && s.guests.met.includes("quail"));
  ok("every friend can come for something that's for sale, or for its food", FR.FRIENDS.filter((f) => f.group !== "rare").every((f) => f.likes.every((l) => CAT.decorById(l)) && f.likes.some((l) => CAT.decorById(l).price) && CAT.foodById(f.food)));
  const near = st([], t(day(0), 12)), gone = st([], t(day(60), 12), far);
  ok("a region's food is sold once the road has been there", !SH.goodOf("sardines", near, day(0), "pig") && !!SH.goodOf("sardines", gone, day(60), "pig") && CAT.FOODS.filter((f) => f.from).every((f) => RD.STOPS.some((x) => x.id === f.from && FR.friendById(x.friend)?.food === f.id)));
}

/* ---------- finds ---------- */
{
  const walk = (i, steps, who = "j") => act(who, day(i), { plan: "none", steps });
  const finds = (acts, now) => FD.findsOf(home, acts, P.petState({ home, pet, events: [], activity: acts }, t(now, 12), now).road.arrivals, now);
  ok("a find is home the next morning, not before", finds([walk(0, 7000)], day(0)).length === 0 && finds([walk(0, 7000)], day(1)).length === 1);
  ok("one a day, however many of you walked", finds([walk(0, 7000), walk(0, 12000, "k")], day(1)).map((f) => f.id).join() === "fd-ticket");
  ok("not for a short walk", finds([walk(0, 4999)], day(1)).length === 0);
  const lots = Array.from({ length: 200 }, (_, i) => [walk(i, i % 3 ? 6000 : 10500), act("k", day(i), { result: "bloom", miles: 8 })]).flat();
  const all = finds(lots, day(200));
  ok("over a season everything can be found", new Set(all.map((f) => f.id)).size === RD.EVERYDAY_FINDS.length + RD.STOPS.length, new Set(all.map((f) => f.id)).size);
  ok("finds are yours", all.every((f) => P.petState({ home, pet, events: [], activity: lots }, t(day(200), 12), day(200)).owned.has(f.id)));
}

{
  const long = [...room, ...fed(210)];
  const from = performance.now();
  for (let i = 0; i < 20; i++) st(long, t(day(209), 23));
  const each = (performance.now() - from) / 20;
  console.log(`     a whole season nobody collected takes ${each.toFixed(1)} ms`);
  ok("fast enough for a phone", each < 60);
}

/* ---------- where they sit ---------- */
{
  const toys = ["ty-ball", "ty-box", "ty-yarn", "ty-fern", "ty-pot", "ty-cushion", "rb-lantern", "rb-picnic"];
  const bigs = ["co-pool", "co-ballpit", "co-beanbag", "co-bookcase", "co-tent", "co-plant"];
  const sizes = [[150, 170], [152, 190], [172, 205], [179, 250], [207, 290], [230, 200]];
  let worst = { pet: 0, each: 0, at: "" };
  let out = 0, low = 0;
  for (const [w, h] of sizes) {
    const l = HM.layoutOf(w, h);
    for (let i = 0; i < toys.length; i++) for (let j = 0; j < toys.length; j++) for (let k = 0; k < bigs.length; k++) {
      if (i === j) continue;
      const room = { ...CAT.HOME_ROOM, toy1: toys[i], toy2: toys[j], corner: bigs[k], big2: bigs[(k + 1) % bigs.length], toy3: toys.find((x, n) => n !== i && n !== j) };
      for (const things of [[toys[i], toys[j], bigs[k]], [bigs[k], bigs[(k + 1) % bigs.length], room.toy3], [undefined, undefined, undefined], ["wp-forest", toys[j], undefined]]) {
        const seats = ST.seatsFor(l, room, things.map((thing) => ({ thing })));
        const area = ST.BODY.w * ST.BODY.h;
        const petBox = ST.bodyBox(l.pet);
        seats.forEach((s, a) => {
          if (s.x < 12 || s.x > w - 12 || s.y > h - 2 || s.y < l.floor) out ||= `${w}x${h} ${things[a]} ${JSON.stringify(s)}`;
          if (s.y > h - 27 && !s.inside && (s.x < 40 || s.x > w - 40) && things[a] === undefined) low++;
          const on = ST.overlap(ST.bodyBox(s), petBox) / area;
          if (on > worst.pet) worst = { ...worst, pet: on, at: `${w}x${h} ${things[a]} ${JSON.stringify(s)}` };
          seats.slice(a + 1).forEach((z, b) => { const q = ST.overlap(ST.bodyBox(s), ST.bodyBox(z)) / area; if (q > worst.each) worst = { ...worst, each: q, two: `${w}x${h} ${things[a]} ${things[a + 1 + b]}` }; });
        });
      }
    }
  }
  console.log(`     the most a friend covers of the pet ${(worst.pet * 100).toFixed(0)}% (${worst.at}), of another friend ${(worst.each * 100).toFixed(0)}% (${worst.two})`);
  ok("every seat is on the floor and in the room", !out, out);
  ok("nobody without a reason sits on a corner button", !low, low);
  ok("a friend never hides the pet", worst.pet < 0.45);
  ok("friends don't sit on each other", worst.each < 0.45);
}

/* ---------- what the pet does about them ---------- */
{
  const life = { stage: "adult", species: "golden", mood: "happy", hour: 14, glow: 60, progress: 0.5, ready: false, waiting: false, trained: false, resting: false, muddy: false };
  const has = (l) => LF.momentsFor(l).map(([m]) => LF.guestOf(m)?.how).filter(Boolean).join();
  ok("the pet greets who it knows and watches who's new", has({ ...life, guests: [{ x: -40, known: true }, { x: 50, known: false }] }) === "greet,watch");
  ok("a hungry pet and an egg leave friends alone", !has({ ...life, mood: "hungry", guests: [{ x: 1, known: true }] }) && !has({ ...life, stage: "egg", guests: [{ x: 1, known: true }] }));
  const range = [-20, 20];
  ok("it stays inside its own walk, and watches from the far end", [-60, -10, 0, 30, 70].every((x) => ["greet", "watch"].every((how) => { const to = LF.spotFor(how, x, 0, range); return to >= -20 && to <= 20; })) && LF.spotFor("watch", 50, 0, range) === -20);
}

/* ---------- the yard ---------- */
{
  const yard = ev("buy", day(0), 8, "yard", { amount: 1 });
  const rich = [ev("claim", day(0), 7, "stage", { amount: 0 })];
  const own = (d, ...ids) => ids.map((id) => ev("buy", d, 8, id, { amount: 1 }));
  const at = (events, d, h, activity = []) => st(events, t(d, h), activity);
  const base = [...rich, yard, ...own(day(0), "rb-umbrella", "li-lantern", "ty-ball"), ev("trade", day(0), 8, "rb-umbrella", { amount: 1 }), ...fed(40)];
  s = at(base, day(0), 9);
  ok("the yard is bought once, also when both phones buy it", s.yard.mine && s.yard.open && st([...base, { ...yard, id: "z", userId: "k" }], t(day(0), 9)).coins === s.coins, JSON.stringify(s.yard));
  const rare = (g) => g.visits.filter((v) => FR.friendById(v.friend).group === "rare");
  ok("without a moment, no rare guest", !rare(at(base, day(2), 23).guests).length, JSON.stringify(rare(at(base, day(2), 23).guests)));
  // Fog.
  const fog = (d, h = 8, who = "j") => ev("sky", d, h, `${d}m:fog`, { userId: who });
  const foggy = [...base, fog(day(3)), fog(day(3), 9, "k")];
  ok("fog on either phone brings Karl, once", rare(at(foggy, day(3), 23).guests).map((v) => v.friend).join() === "karl" && rare(at([...foggy].reverse(), day(3), 23).guests).map((v) => v.key).join() === rare(at(foggy, day(3), 23).guests).map((v) => v.key).join());
  ok("...only with a yard, and without any food", !rare(at(foggy.filter((e) => e !== yard), day(3), 23).guests).length && rare(at(foggy.filter((e) => e.kind !== "plate"), day(3), 23).guests).map((v) => v.friend).join() === "karl");
  const often = [...base, ...Array.from({ length: 30 }, (_, i) => fog(day(i)))];
  const days = rare(at(often, day(29), 23).guests).map((v) => v.day);
  ok("he leaves at least six days between visits", days.length >= 4 && days.every((d, i) => !i || d >= HT.nextDay(days[i - 1], 6)), days.join());
  // Phones ask only when it matters.
  ok("the weather is written down only while somebody waits for it", at(base, day(3), 8).guests.sky.join() === "fog,rain" && at(base, day(3), 13).guests.sky.join() === "rain" && !at(foggy, day(4), 8).guests.sky.includes("fog") && !at(base.filter((e) => e !== yard), day(3), 8).guests.sky.length, at(foggy, day(4), 8).guests.sky.join());
  // Rain, with the stand out.
  const wet = [...base, ev("sky", day(4), 13, `${day(4)}a:rain`)];
  const stand = (h, id = "rb-umbrella", p = "toy1") => ev("place", day(4), h, `${p}:${id}`);
  ok("rain brings Puddles only with the umbrella stand out", !rare(at(wet, day(4), 23).guests).length && rare(at([...wet, stand(12)], day(4), 23).guests).map((v) => v.friend).join() === "duck");
  const lateStand = rare(at([...wet, stand(14.5)], day(4), 23).guests);
  ok("...also when it's put out a little later, then it comes later", lateStand.length === 1 && lateStand[0].at >= t(day(4), 14.5));
  // Night and a lamp.
  const lamp = [...base, ev("place", day(4), 12, "lights:li-lantern")];
  const owl = rare(at(lamp, day(4), 23).guests);
  ok("a lamp brings Luna after eight", owl.length === 1 && owl[0].friend === "owl" && owl[0].at >= t(day(4), 20), JSON.stringify(owl));
  // Rest.
  const rest = [act("k", day(5), { plan: "rest", cat: "rest", result: "clover", doneAt: new Date(t(day(5), 9)).toISOString() })];
  const slow = rare(at(base, day(5), 23, rest).guests);
  ok("a rest day checked off brings Sage, never before the check", slow.length === 1 && slow[0].friend === "tortoise" && slow[0].at >= t(day(5), 9));
  // Everyone's goal, with something from the ribbon shelf out.
  const both = (h1, h2) => [act("j", day(4), { result: "bloom", miles: 3, doneAt: new Date(t(day(4), h1)).toISOString() }), act("k", day(4), { result: "bloom", miles: 3, doneAt: new Date(t(day(4), h2)).toISOString() })];
  const together = [...base, stand(7)];
  const ott = rare(at(together, day(5), 23, both(8, 15)).guests);
  ok("both goals bring Otis the same day", ott[0]?.friend === "otter" && ott[0].day === day(4) && ott[0].at >= t(day(4), 15), JSON.stringify(ott));
  const next = rare(at(together, day(5), 23, both(8, 21.8)).guests);
  ok("...or the next morning, when you finished late", next[0]?.friend === "otter" && next[0].day === day(5), JSON.stringify(next));
  ok("...but not when one of you is still out there", !rare(at(together, day(5), 23, both(8, 15).slice(1)).guests).some((v) => v.friend === "otter"));
  // Race week.
  const race = [act("j", day(20), { cat: "race" })];
  const big = at(base.filter((e) => e !== yard), day(20), 23, race);
  const mayor = rare(big.guests);
  ok("in a race week the gate is open and the Mayor comes daily, with or without a yard", mayor.length === 7 && mayor.every((v) => v.friend === "mayor") && at(base, day(14), 12, race).yard.race?.date === day(20) && !at(base, day(13), 12, race).yard.race && !at(base, day(21), 12, race).yard.race, `${mayor.map((v) => v.friend + v.day)}`);
  // Seats, gifts, keepsakes.
  const all = at([...often, ...room, ...feast(30), stand(12), ev("place", day(4), 12, "lights:li-lantern")], day(29), 23).guests;
  const crowd = all.visits.map((v) => all.visits.filter((x) => x.at <= v.at && x.until > v.at));
  ok("at most three friends and one rare guest", crowd.every((c) => c.filter((v) => FR.friendById(v.friend).group === "rare").length <= 1 && c.filter((v) => FR.friendById(v.friend).group !== "rare").length <= 3));
  ok("a rare guest leaves five or six coins, and is outside", rare(all).every((v) => v.coins >= 5 && v.coins <= 6 && v.scene === "yard"));
  ok("some friends stay outside, some inside", new Set(all.visits.filter((v) => FR.friendById(v.friend).group !== "rare").map((v) => v.scene)).size === 2);
  const evs = [...often];
  let g = at(evs, day(29), 23).guests;
  const before = { keys: g.visits.map((v) => v.key).sort().join(), coins: at(evs, day(29), 23).coins, sum: g.gifts.reduce((a, v) => a + v.coins, 0) };
  const got = [...evs, ...g.gifts.map((v) => ev("claim", day(29), 23, V.giftItem(v), { amount: v.coins }))];
  const later = at(got, day(29), 23.5);
  ok("their gifts pay in full, once, and nothing about the visits changes", later.coins === before.coins + before.sum && later.guests.visits.map((v) => v.key).sort().join() === before.keys, `${later.coins} ${before.coins} ${before.sum}`);
  // Never seen fog.
  const gray = Array.from({ length: 40 }, (_, i) => ev("sky", day(i), 8, `${day(i)}m:gray`));
  const dry = rare(at([...base, ...gray], day(39), 23).guests).filter((v) => v.friend === "karl");
  ok("after three weeks without fog a gray morning will do", dry.length >= 1 && dry[0].day === day(21), JSON.stringify(dry.map((v) => v.day)));
  // Every moment brings the rare guest at once, and it stays the same.
  const hours = [9, 13, 16, 20.5, 23].flatMap((h) => Array.from({ length: 20 }, (_, i) => at(often, day(i), h).guests));
  const end = new Set(at(often, day(29), 23).guests.visits.map((v) => v.key + v.at));
  ok("nobody seen in the yard is ever swapped for somebody else", hours.every((h) => h.visits.every((v) => end.has(v.key + v.at))));

  /* where they are */
  const { crowdOf, yardLayoutOf } = await srv.ssrLoadModule("/src/design-system/pixel/yard.ts");
  const crowds = [[150, 170], [152, 190], [172, 205], [179, 250], [207, 290], [230, 200]].flatMap(([w, h]) => [1, 2, 7, 12, 13, 24, 30].map((n) => ({ w, h, n, l: yardLayoutOf(w, h), at: crowdOf(yardLayoutOf(w, h), n) })));
  ok("the race week's crowd has a place each, on every screen", crowds.every((c) => c.at.length === c.n && new Set(c.at.map((p) => p.x + " " + p.y)).size === c.n && c.at.every((p) => p.x >= 14 && p.x <= c.w - 14 && p.y > c.l.floor && p.y <= c.h)), crowds.filter((c) => new Set(c.at.map((p) => p.x + " " + p.y)).size !== c.n || c.at.some((p) => p.y > c.h || p.x < 14 || p.x > c.w - 14)).map((c) => `${c.w}x${c.h} ${c.n}`).join());
  let bad = "", hides = 0, each = 0;
  const things = ["tree", "pond", "ty-ball", "yd-sandbox", "yd-hammock", "yd-birdbath", undefined];
  for (const [w, h] of [[150, 170], [152, 190], [172, 205], [179, 250], [207, 290], [230, 200]]) {
    const l = yardLayoutOf(w, h);
    const room = { ybig1: "yd-sandbox", ybig2: "yd-birdbath", ytoy1: "ty-ball", ytoy2: "yd-gnome", ytoy3: "yd-pinwheel", toy1: "ty-box" };
    if (l.bed.length !== 66) bad ||= `${w}x${h}: ${l.bed.length} flowers fit`;
    Object.entries(l.places).forEach(([p, b]) => { if (b.x < 0 || b.x + b.w > w || b.y + b.h > h || b.y + b.h < l.floor) bad ||= `${w}x${h} ${p}`; });
    for (const big of ["yd-sandbox", "yd-hammock"]) for (const a of things) for (const b of things) for (const f of FR.FRIENDS.filter((f) => f.group === "rare")) {
      if (a === b && a) continue;
      const seats = ST.seatsFor(l, { ...room, ybig1: big }, [{ thing: a }, { thing: b }, { friend: f.id }, ...(f.with ? [{ friend: f.with }] : [])]);
      seats.forEach((q, i) => {
        if (q.x < 12 || q.x > w - 12 || q.y > h - 2) bad ||= `${w}x${h} ${[a, b, f.id, f.with][i]} ${JSON.stringify(q)}`;
        const area = ST.BODY.w * ST.BODY.h;
        hides = Math.max(hides, ST.overlap(ST.bodyBox(q), ST.bodyBox(l.pet)) / area);
        seats.slice(i + 1).forEach((z) => { const o = ST.overlap(ST.bodyBox(q), ST.bodyBox(z)) / area; if (o > each) each = o, bad ||= o > 0.62 ? `${w}x${h} ${a} ${b} ${f.id} ${o.toFixed(2)}` : ""; });
      });
    }
  }
  console.log(`     in the yard a friend covers at most ${(hides * 100).toFixed(0)}% of the pet, ${(each * 100).toFixed(0)}% of another`);
  ok("everybody has a place in the yard, and the bed holds both plans", !bad && hides < 0.5, bad);
}

/* ---------- two couples, a wrestler and a bear ---------- */
{
  const yard = ev("buy", day(0), 8, "yard", { amount: 1 });
  const dish = (d, h, food) => ev("plate", d, h, food);
  const at = (events, d, h) => st(events, t(d, h)).guests;
  const rare = (g) => g.visits.filter((v) => FR.friendById(v.friend).group === "rare");
  const who = (g) => rare(g).map((v) => v.friend).join();
  const ROYAL = "horang,kkachi";

  /* New Year: without a yard, only on its days, only with the soup */
  const soup = (d, h = 9) => dish(d, h, "tteokguk");
  const ny = ["2026-12-31", "2027-01-01", "2027-01-05", "2027-01-07"];
  ok("rice cake soup brings the royal couple on every New Year's day, without a yard", ny.every((d) => who(at([soup(d)], d, 23)) === ROYAL), ny.map((d) => d + who(at([soup(d)], d, 23))).join(" "));
  ok("...not a day earlier or later, also with a yard", ["2026-12-30", "2027-01-08", "2027-02-01"].every((d) => !who(at([ev("buy", "2026-12-28", 8, "yard", { amount: 1 }), soup(d)], d, 23)).includes("horang")));
  ok("...and not for kibble", !who(at([dish("2027-01-01", 9, "kibble")], "2027-01-01", 23)));
  ok("New Year begins and ends at midnight at home, wherever the phone is", !st([], t("2026-12-31", 0) - 1).yard.open && st([], t("2026-12-31", 0)).yard.open && st([], t("2027-01-08", 0) - 1).yard.open && !st([], t("2027-01-08", 0)).yard.open);
  ok("only race week brings the Mayor, and nobody else uses the open gate", (() => { const s = st([], t("2027-01-03", 12)); return !s.yard.race && !s.yard.mine; })() && !who(at([dish("2027-01-05", 9, "honeypot")], "2027-01-05", 23)));
  const week = ["2026-12-31", ...[1, 2, 3, 4, 5, 6, 7].map((n) => `2027-01-0${n}`)].map((d) => soup(d));
  const all = at(week, "2027-01-07", 23);
  ok("they may come once a day, never twice", all.count.horang === 8 && all.count.kkachi === 8 && new Set(rare(all).map((v) => v.day + v.friend)).size === 16, JSON.stringify(all.count));
  const kept = (n) => at(week, n, 23).keepsakes.filter((k) => ROYAL.includes(k)).join();
  ok("their keepsakes come after three visits, everyone else's after five", !kept("2027-01-01") && kept("2027-01-02") === ROYAL && FR.FRIENDS.every((f) => FR.visitsFor(f) === (ROYAL.includes(f.id) ? 3 : 5)));

  /* always two, side by side in time */
  const twos = (g) => rare(g).filter((v) => FR.friendById(v.friend).with).every((v) => rare(g).some((x) => x.friend === FR.friendById(v.friend).with && x.at === v.at && x.until === v.until && x.day === v.day && x.time === v.time));
  ok("a couple arrives and leaves together", twos(all) && FR.FRIENDS.filter((f) => f.with).every((f) => FR.friendById(f.with).with === f.id));
  const gifts = all.gifts.filter((v) => ROYAL.includes(v.friend));
  const one = [...week, ev("claim", "2027-01-07", 22, V.giftItem(gifts.find((v) => v.friend === "kkachi")), { amount: 5 })];
  const half = at(one, "2027-01-07", 23);
  ok("...also when only one gift was collected, and the other still waits", half.count.horang === 8 && half.count.kkachi === 8 && twos(half) && half.gifts.filter((v) => v.friend === "horang").length === 8 && half.gifts.filter((v) => v.friend === "kkachi").length === 7, JSON.stringify([half.count, half.gifts.length]));
  // Later days settle everything before them: what was written down is all that's left of it.
  const lone = [soup("2026-12-31"), ev("claim", "2027-01-03", 9, V.giftItem(gifts[1]), { amount: 5 }), ev("claim", "2027-01-20", 9, "visit:2027-01-20m:scout:-:kibble", { amount: 1 })];
  const settled = at(lone, "2027-01-21", 9);
  ok("...and when the days have been settled since", settled.count.horang === settled.count.kkachi && settled.count.horang >= 1, JSON.stringify(settled.count));

  /* the disguise */
  const own = ["glasses", "mustache", "crown"].map((id) => ev("buy", day(0), 8, id, { amount: 1 }));
  const wear = (d, h, id, o) => ev("equip", d, h, `face:${id}`, o);
  const base = [yard, ...own, ...fed(40)];
  const foxes = "hana,baek";
  ok("an evening in disguise brings the two foxes", who(at([...base, wear(day(3), 10, "glasses")], day(3), 23)) === foxes && who(at([...base, wear(day(3), 10, "mustache", { userId: "k" })], day(3), 23)) === foxes);
  ok("...not in the daytime, and not when it was taken off again", !who(at([...base, wear(day(3), 10, "glasses")], day(3), 16.9)) && !who(at([...base, wear(day(3), 10, "glasses"), wear(day(3), 12, "")], day(3), 23)));
  const late = rare(at([...base, wear(day(3), 19, "glasses")], day(3), 23));
  ok("...also when it's put on during the evening, then never before that", late.length === 2 && late.every((v) => v.at >= t(day(3), 19)));
  ok("...and only with a yard", !who(at([...base.filter((e) => e !== yard), wear(day(3), 10, "glasses")], day(3), 23)));
  const always = rare(at([...base, wear(day(1), 10, "glasses")], day(30), 23)).filter((v) => v.friend === "hana").map((v) => v.day);
  ok("they rest six days, also when the glasses stay on", always.length >= 4 && always.every((d, i) => !i || d >= HT.nextDay(always[i - 1], 6)), always.join());

  /* corn on a Friday, honey on any day */
  const plain = [yard];
  const corn = Array.from({ length: 7 }, (_, i) => day(4 + i)).map((d) => [new Date(d + "T12:00").getDay(), who(at([...plain, dish(d, 18, "elote")], d, 23))]);
  ok("street corn brings Nacho on a Friday evening, and on no other day", corn.every(([w, g]) => g === (w === 5 ? "nacho" : "")), JSON.stringify(corn));
  const fri = day(4 + corn.findIndex(([w]) => w === 5));
  ok("...in the evening", rare(at([...plain, dish(fri, 16.7, "elote")], fri, 23))[0].at >= t(fri, 17) && !who(at([...plain, dish(fri, 9, "elote")], fri, 23)));
  const pooh = rare(at([...plain, dish(day(9), 9, "honeypot")], day(9), 23));
  ok("honey brings Pooh the same morning", pooh.length === 1 && pooh[0].friend === "pooh" && pooh[0].time === "m" && pooh[0].at >= t(day(9), 9));
  const swap = rare(at([...plain, dish(day(9), 8, "kibble"), dish(day(9), 10, "honeypot")], day(9), 23));
  ok("...also after kibble from an old copy of the app", swap.length === 1 && swap[0].time === "m" && swap[0].at >= t(day(9), 10) && swap[0].food === "honeypot");
  const every = [7, 8.5, 11.8, 12, 15, 16.9, 17, 20, 21.4, 21.6, 23.5].map((h) => who(at([...plain, dish(HT.homeDay(TZ, t(day(9), h)), h, "honeypot")], day(10), 23)));
  ok("...whenever it's put out, so it's never bought for nothing", every.every((x) => x === "pooh"), every.join(" "));
  // Somebody else's moment at the same time.
  const fog = ev("sky", day(9), 7, `${day(9)}m:fog`);
  const busy = who(at([...plain, fog, dish(day(9), 6.5, "honeypot")], day(9), 23));
  ok("whoever was called by a dish comes before whoever is there by chance", busy === "pooh", busy);
  const both = rare(at([...plain, fog, dish(day(9), 8, "kibble"), dish(day(9), 11, "honeypot")], day(9), 23));
  ok("...and nobody who's already there is sent away", both.map((v) => v.friend).join() === "karl,pooh", JSON.stringify(both));

  /* both phones, and nothing that was seen changes */
  const mix = [...base.filter((e) => e.kind !== "plate"), ...Array.from({ length: 30 }, (_, i) => dish(day(i), 7 + ((i * 5) % 14), ["tteokguk", "honeypot", "elote", "corn", "melon"][i % 5])), wear(day(2), 10, "glasses")];
  const end = at(mix, day(29), 23);
  ok("both phones see the same, whatever order it arrives in", keys(at([...mix].sort((a, b) => (a.at < b.at ? -1 : 1)), day(29), 23)) === keys(end) && rare(end).length > 6);
  const last = new Set(end.visits.map((v) => v.key + v.at));
  ok("nobody seen is ever swapped for somebody else", Array.from({ length: 29 }, (_, i) => [10, 14, 19, 22].map((h) => at(mix, day(i), h))).flat().every((g) => g.visits.every((v) => last.has(v.key + v.at))));
  ok("their coins are five or six, as for every rare guest", rare(end).every((v) => v.coins >= 5 && v.coins <= 6 && v.scene === "yard"));

  /* the shop */
  const sells = (id, events, d) => { const s = st(events, t(d, 12)); return SH.goodOf(id, s, d, "pig") && SH.shelf("pantry", s, d, "pig")[0].goods.some((g) => g.id === id); };
  ok("the soup is sold to everyone on those days, and never else", ny.every((d) => sells("tteokguk", [], d)) && !sells("tteokguk", [yard], "2026-12-30") && !sells("tteokguk", [yard], "2027-01-08"));
  ok("...right at the front of the shop", SH.shelf("today", st([], t("2027-01-01", 12)), "2027-01-01", "pig")[0].id === "newyear" && SH.shelf("today", st([], t("2027-01-09", 12)), "2027-01-09", "pig")[0].id !== "newyear");
  ok("honey and corn are sold once the yard is yours", ["honeypot", "elote"].every((id) => !sells(id, [], "2027-01-05") && !sells(id, [], day(9)) && sells(id, [yard], day(9))));
  const fresh = [...plain, dish(day(9), 9, "honeypot")];
  ok("the shop says so while Pooh isn't back yet", /Pooh was just here/.test(SH.goodOf("honeypot", st(fresh, t(day(11), 12)), day(11), "pig").about) && !/just here/.test(SH.goodOf("honeypot", st(fresh, t(day(15), 12)), day(15), "pig").about) && !who(at([...fresh, dish(day(11), 9, "honeypot")], day(11), 23)).includes("pooh,pooh"), SH.goodOf("honeypot", st(fresh, t(day(11), 12)), day(11), "pig").about);

  /* what they say */
  const { talksOf, pairOf, FRIENDS } = FR;
  ok("everyone has something to say when you tap them", FRIENDS.every((f) => talksOf(f.id).some(([[w, text]]) => w === f.id && text)));
  ok("a couple answers each other, and is met as two", FRIENDS.filter((f) => f.with).every((f) => pairOf(f.id).length === 2 && talksOf(f.id).length === 3 && talksOf(f.id).every((x) => x.length === 2 && new Set(x.map(([w]) => w)).size === 2)));
}

/* ---------- finished weeks: the bed and the vase ---------- */
{
  const week = (u, from, o = {}) => ["easy", "long", "quality"].map((cat, i) => act(u, HT.nextDay("2027-01-04", from * 7 + i * 2), { cat, plan: "none", miles: cat === "long" ? 9 : 3, result: "bloom", ...o }));
  const now = t("2027-02-10", 12);
  const RR = await srv.ssrLoadModule("/src/lib/ribbons.ts");
  const acts = [...week("j", 0), ...week("k", 0), ...week("j", 1, { result: "sprout" }), ...week("k", 2).slice(1)];
  s = st([], now, acts);
  const paid = RR.ribbonsOf(home, acts, "2027-02-10").filter((r) => r.why === "week").map((r) => r.key).join();
  ok("a flower for every week that earned a ribbon, no more and no less", s.flowers.bed.length > 0 && s.flowers.bed.map((f) => f.key).join() === paid, `${paid} / ${s.flowers.bed.map((f) => f.key)}`);
  ok("its kind is the week's biggest workout, golden when everything bloomed", s.flowers.bed[0].kind === "rose" && s.flowers.bed[0].gold && s.flowers.bed.some((f) => !f.gold));
  ok("two finished weeks make a bigger bouquet", s.flowers.weeks[0].kinds.length === 6 && s.flowers.weeks[1].kinds.length === 3);
  ok("the vase comes with the first finished week, and shows the latest", s.owned.has(CAT.VASE) && s.vase.monday === s.flowers.weeks.at(-1).monday && !st([], now).owned.has(CAT.VASE));
  ok("...or the one you picked, if it was finished", st([ev("vase", "2027-02-10", 9, "2027-01-04")], now, acts).vase.monday === "2027-01-04" && st([ev("vase", "2027-02-10", 9, "2026-01-05")], now, acts).vase.monday === s.vase.monday);
}

/* ---------- in or out ---------- */
{
  const Y = await srv.ssrLoadModule("/src/lib/yard.ts");
  const w = { home, mood: "happy", open: true, toys: 0, friend: false };
  const share = (o, from = 8, to = 20) => { let n = 0, out = 0; for (let i = 0; i < 40; i++) for (let h = from; h < to; h += 0.5) (n++, (out += Y.petScene({ ...w, ...o }, t(day(i), h)) === "yard")); return out / n; };
  const alone = share({}), lots = share({ toys: 3, friend: true });
  console.log(`     by day the pet is outside ${(alone * 100).toFixed(0)}% of the time, ${(lots * 100).toFixed(0)}% with toys and a friend there`);
  ok("it goes out by itself, more for toys and friends", alone > 0.2 && alone < 0.45 && lots > 0.6 && lots < 0.9);
  ok("never while hungry, sad, weak or away, at night, or without a yard", ["hungry", "sad", "weak", "leaving", "away"].every((mood) => share({ mood }) === 0) && share({ open: false }) === 0 && share({}, 21, 24) === 0 && share({}, 0, 7.5) === 0);
  ok("it stays where it is until its next turn", Array.from({ length: 60 }, (_, i) => t(day(3), 8) + i * 11 * 60000).every((x) => Y.nextTurn(home, x) > x && Y.petScene(w, x) === Y.petScene(w, Y.nextTurn(home, x) - 1000)));
}

/* ---------- everything is drawn ---------- */
{
  const road = FR.FRIENDS.filter((f) => f.group !== "neighbor");
  ok("every road friend and rare guest has a drawing, every neighbor a look of its own", road.every((f) => FA.isFriendDrawn(f.id)) && FR.FRIENDS.filter((f) => f.group === "neighbor").every((f) => NB.NEIGHBOR_LOOK[f.id]) && new Set(Object.values(NB.NEIGHBOR_LOOK).map((x) => x.species)).size === 8);
  ok("every one of them has a voice", road.every((f) => SND.SOUNDS["f-" + f.id]));
  const cut = [];
  road.forEach((f) => FA.FRIEND_ANIMS.forEach((a) => FA.friendFrames(f.id, a).frames.forEach((p, i) => {
    for (let x = 0; x < p.w; x++) if (p.px[x]) return cut.push(`${f.id} ${a} ${i} top`);
    for (let y = 0; y < p.h; y++) if (p.px[y * p.w] || p.px[(y + 1) * p.w - 1]) return cut.push(`${f.id} ${a} ${i} side`);
  })));
  ok("no friend is cut off in any movement", !cut.length, cut.slice(0, 6).join("; "));
  ok("every loop moves", road.every((f) => FA.FRIEND_ANIMS.every((a) => new Set(FA.friendFrames(f.id, a).frames.map((p) => p.px.join())).size > 1)));
  ok("every keepsake and find is drawn", [...FR.FRIENDS.map((f) => f.keepsake), ...RD.EVERYDAY_FINDS, ...RD.STOPS.map((s) => s.find)].every(DC.isDrawn) && ["plate", "parcel"].every((id) => DC.PROP_ART[id]));
  ok("every food is drawn", CAT.FOODS.every((f) => IT.ITEM_ART[f.id]), CAT.FOODS.filter((f) => !IT.ITEM_ART[f.id]).map((f) => f.id).join());
}

/* ---------- the map ---------- */
{
  const ids = RD.STOPS.map((s) => s.id).join();
  ok("the map has the road's stops, in order, each with a postcard", RM.ROAD_STOPS.map((s) => s.id).join() === ids && RD.STOPS.every((s) => new Set(RM.drawCard(s.id).px).size > 4 && RM.drawCard(s.id).px.every(Boolean)));
  ok("the trail leads from stop to stop without a gap", RM.TRAIL.every((leg, i) => { const to = RM.ROAD_STOPS[i]; const end = leg[leg.length - 1]; return leg.length > 3 && Math.hypot(end[0] - to.x, end[1] - to.y) < 7; }) && RM.TRAIL.flat().every(([x, y], i, all) => !i || Math.hypot(x - all[i - 1][0], y - all[i - 1][1]) < 9));
  ok("the whole trail is on land and on the map", RM.TRAIL.flat().every(([x, y]) => x > 4 && x < RM.ROAD_W - 4 && y > 20 && y < RM.ROAD_H - 10));
  // 44px at twice the size is 22 art pixels.
  const near = RM.ROAD_STOPS.flatMap((a, i) => RM.ROAD_STOPS.slice(i + 1).filter((b) => Math.abs(a.x - b.x) < 22 && Math.abs(a.y - b.y) < 22).map((b) => a.id + "+" + b.id));
  ok("no two stops share a thumb", !near.length, near.join());
}

console.log(fails ? `\n${fails} FAILED` : "\nAll about friends works");
await srv.close();
process.exit(fails ? 1 : 0);
