// Plays the whole pet game from adoption to the SF race with the real rules, prices and plans, for three kinds of pair.
// Fails if the shop sells out early, nothing is within reach, or Jan's side goes quiet after the Napa race. Run: npm test
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = "America/Los_Angeles";
const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const load = (p) => srv.ssrLoadModule(p);
const [P, G, C, D, R, SF, NAPA, PLAYS, RB, RR, V, FR, AR, GD, SH] = await Promise.all(["/src/lib/pet.ts", "/src/lib/petGoals.ts", "/src/data/petCatalog.ts", "/src/lib/dates.ts", "/src/lib/petRoad.ts", "/src/data/plan.generated.ts", "/src/data/napa.ts", "/src/lib/petPlays.ts", "/src/data/petRibbons.ts", "/src/lib/ribbons.ts", "/src/lib/visits.ts", "/src/data/petFriends.ts", "/src/lib/arcade.ts", "/src/data/petGoals.ts", "/src/lib/shop.ts"].map(load));
const { iso, addDays, parseISO, diffDays } = D;

let fails = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) fails++;
  console.log(pass ? "ok  " : "FAIL", name, pass ? "" : detail);
};

const START = "2026-12-28";
const END = "2027-07-25";
const N = diffDays(parseISO(END), parseISO(START));

const plan = { j: new Map(NAPA.NAPA_DAYS.map((d) => [d.date, d])), k: new Map(SF.DAYS.map((d) => [d.date, d])) };

/** `run`: share of workouts done. `walk`: share of 10,000-step days. `play`: games a day each. `best` and `learn`: how good they get (0 a beginner, 1 practiced), and after how many days. `extra`: Jan's workouts a week once the Napa plan is over. `treat`: how often a friend's food is put out, for each visiting time. */
const PAIRS = {
  steady: { run: 0.95, walk: 0.55, play: 2, best: 1, learn: 80, care: 1, extra: 4, treat: 0.6 },
  typical: { run: 0.8, walk: 0.35, play: 1.3, best: 0.9, learn: 110, care: 0.9, extra: 3, treat: 0.4 },
  patchy: { run: 0.55, walk: 0.18, play: 0.6, best: 0.65, learn: 180, care: 0.7, extra: 1.5, treat: 0.2 },
};
/** Coins a round by lights: a beginner's and a practiced player's. */
const NEW = [4.8, 4.3, 4, 3.8, 3.5];
const OLD = [9.7, 9.3, 8.6, 8, 7.4];
/** What the weather does on a day around the bay: foggy mornings, a wet winter, a gray sky. */
const skyOn = (r, day) => {
  const m = +day.slice(5, 7);
  return { fog: r("fog" + day) < (m >= 5 ? 0.25 : 0.1), rain: r("rain" + day) < (m <= 3 || m === 12 ? 0.25 : m === 4 ? 0.12 : 0.02), gray: r("gray" + day) < 0.35 };
};
/** Coins in everything that can be bought once. */
const goods = [...C.ACCESSORIES.filter((a) => a.price).map((a) => ({ id: a.id, price: a.price })), ...C.DECOR.filter((d) => d.price).map((d) => ({ id: d.id, price: d.price })), ...C.THEMES.map((t) => ({ id: t.id, price: t.price })), { id: C.YARD.id, price: C.YARD.price }];
const total = goods.reduce((s, g) => s + g.price, 0);

function play(name, o) {
  const rnd = (k) => P.seeded(name + k);
  const home = { id: "home-" + name, code: "x", tz: process.env.TZ, startedOn: START, members: [{ id: "j", name: "Jan", joinedOn: START }, { id: "k", name: "Kayla", joinedOn: START }] };
  const lit = { j: {}, k: {} };
  const at = (day, h) => new Date(parseISO(day).getTime() + h * 36e5).toISOString();
  const pet = { id: "pet-" + name, species: "highland", name: "Toffee", adoptedAt: at(START, 9), adoptedOn: START };
  const events = [];
  const activity = [];
  let n = 0;
  const ev = (userId, kind, day, h, item, amount) => events.push({ id: String(n++).padStart(6, "0"), petId: pet.id, userId, kind, item, amount, at: at(day, h), day });
  const out = { weeks: [], glowAfter: [], chestsAfter: 0, daysAfter: 0, soldOut: null, claims: 0, plates: 0, fed: 0, stages: {} };
  let jar = 0;
  let basketCoins = 0;
  let weekQuests = 0;
  let quests = 0;
  // The next two weeks of plan are always known, as in the app.
  const planned = (u, date) => plan[u].get(date);
  for (let i = -0; i <= N + 14; i++) {
    const date = iso(addDays(parseISO(START), i));
    for (const u of ["j", "k"]) {
      const d = planned(u, date);
      if (d) activity.push({ userId: u, date, plan: d.cat === "rest" ? "rest" : "session", cat: d.cat, miles: 0, steps: 0 });
    }
  }
  const row = (u, date) => {
    let a = activity.find((x) => x.userId === u && x.date === date);
    if (!a) activity.push((a = { userId: u, date, plan: "none", miles: 0, steps: 0 }));
    return a;
  };
  let state;
  const shelf = [];
  /** What stands where: the newest toy takes the place of the oldest. */
  const turn = { toy: 0, corner: 0 };
  const INSIDE = { toy: ["toy1", "toy2", "toy3"], corner: ["corner", "big2"] };
  const OUTSIDE = { toy: ["ytoy1", "ytoy2", "ytoy3"], corner: ["ybig1", "ybig2"] };
  const SPOTS = { sill: ["sill"], floor: ["floor"], lights: ["lights"], wallpaper: ["wallpaper"], shelf: ["shelf2"] };
  const putOut = (id, day) => {
    const d = C.decorById(id);
    // Things from the ribbon shelf and for the yard are always worth showing.
    if (!d || (!FR.FRIENDS.some((f) => f.likes.includes(id)) && !id.startsWith("rb-") && !d.outdoor)) return;
    const places = d.outdoor ? OUTSIDE[d.spot] : INSIDE[d.spot] ? [...INSIDE[d.spot], ...(state?.yard.mine ? OUTSIDE[d.spot] : [])] : SPOTS[d.spot];
    if (!places) return;
    ev("k", "place", day, 20.5, `${places[(turn[d.spot] = (turn[d.spot] ?? -1) + 1) % places.length]}:${id}`);
  };
  /** Friends met by the end of each week. */
  out.friends = [];
  for (let i = 0; i <= N; i++) {
    const day = iso(addDays(parseISO(START), i));
    // Morning, afternoon and evening: whoever looks in may put out what a friend comes for, first of all one they haven't met.
    for (const [h, slot] of [[7.5, "m"], [13, "a"], [18.2, "e"]]) {
      if (rnd("treat" + day + slot) >= o.treat) continue;
      const s = P.petState({ home, pet, events, activity }, parseISO(day).getTime() + h * 36e5, day);
      const can = C.FOODS.filter((f) => SH.goodOf(f.id, s, day, pet.species)).map((f) => ({ f, g: V.guestFor(f.id, s) })).filter(({ g }) => g && !g.not);
      const wish = can.filter(({ g }) => !g.met);
      // With nobody left to meet they do it half as often: food costs more than a visit brings.
      if (!wish.length && rnd("treat" + day + slot) >= o.treat / 2) continue;
      const from = wish.length ? wish : can;
      const { f } = from[Math.floor(rnd("whose" + day + slot) * from.length)] ?? {};
      if (!f || f.price > s.coins) continue;
      ev("j", "buy", day, h, f.id, f.price);
      ev("j", "plate", day, h + 0.01, f.id);
      out.plates++;
      out.fed += f.price;
    }
    if (rnd("plate" + day) < 1 - (1 - o.care) ** 2 * 1.5) {
      if (state?.yard.mine) {
        // Their phones know the weather, and write it down while somebody waits for it.
        const world = { home, pet, events, activity };
        const seen = skyOn(rnd, day);
        for (const [h, slot] of [[7.6, "m"], [19, "e"]]) {
          if (slot === "e" && rnd("open" + "k" + day) > o.care) continue;
          const g = P.petState(world, parseISO(day).getTime() + h * 36e5, day).guests;
          g.sky.filter((k) => seen[k]).forEach((k) => ev("j", "sky", day, h, `${g.slot}:${k}`));
        }
      }
    }
    for (const u of ["j", "k"]) {
      const d = planned(u, day);
      const a = row(u, day);
      const did = d ? rnd("run" + u + day) < o.run : rnd("free" + u + day) < o.extra / 7;
      if (d?.cat === "rest") a.result = rnd("rest" + u + day) < 0.7 ? "clover" : undefined;
      else if (did || d?.cat === "race") Object.assign(a, { result: rnd("how" + u + day) < 0.15 ? "sprout" : "bloom", cat: d?.cat ?? "easy", miles: d ? d.miles || 0 : 3, doneAt: at(day, 9 + rnd("t" + u + day) * 9) });
      a.steps = rnd("walk" + u + day) < o.walk ? 11000 : 5500 * rnd("steps" + u + day) * 1.6;
      if (rnd("open" + u + day) > o.care) continue;
      ev(u, "gift", day, 19);
      ev(u, "feed", day, 19.1, "kibble");
      for (let c = 0; c < 3; c++) ev(u, "pet", day, 19.2 + c / 100);
      const g = Math.floor(o.play + rnd("play" + u + day));
      // The game of the day, getting better over the season: the averages come from test-pet-games.mjs.
      const game = PLAYS.gameOn(day).id;
      for (let c = 0; c < g; c++) {
        const light = AR.lightsOf(events, game, u).on;
        const skill = o.best * Math.min(1, i / o.learn);
        const usual = NEW[light - 1] + (OLD[light - 1] - NEW[light - 1]) * skill;
        const coins = Math.max(0, Math.min(10, Math.round(usual + (rnd("s" + u + day + c) + rnd("t" + u + day + c) - 1) * 4)));
        const feat = rnd("f" + u + day + c) < 0.2 + skill * 0.65;
        ev(u, "play", day, 19.4 + c / 100, PLAYS.roundItem(game, PLAYS.treatsFor(coins, game, light), light, feat), coins);
        lit[u][game] = AR.lightsOf(events, game, u).on;
      }
      if (rnd("cheer" + u + day) < 0.4) ev(u, "cheer", day, 19.5, u === "j" ? "k" : "j");
      if (rnd("bath" + u + day) < 0.25) ev(u, "bath", day, 19.6);
    }
    const world = { home, pet, events, activity };
    const now = parseISO(day).getTime() + 20 * 36e5;
    state = P.petState(world, now, day);
    if (state.departedAt || state.trips.length) throw new Error(`${name}: the pet left on ${day}`);
    if (state.evolveReady) {
      out.stages[state.next.id] = Math.floor(i / 7) + 1;
      ev("j", "evolve", day, 20, state.next.id);
    }
    state.chests.forEach((c) => ev("j", "chest", day, 20.01, c));
    if (rnd("tap" + day) < o.care) state.guests.gifts.forEach((v) => ev("k", "claim", day, 20.015, V.giftItem(v), v.coins));
    if (i % 7 === 6 || i === N) {
      // Sunday: empty the basket, then go shopping: a few snacks, then things to keep.
      const last = P.petState(world, now + 60000, day);
      const got = G.basket(world, last, day);
      got.forEach((r) => ev("k", "claim", day, 20.02, r.item));
      basketCoins += got.reduce((s, r) => s + r.coins, 0);
      const qs = G.questsFor(world, R.mondayOf(day), day);
      quests += qs.length;
      weekQuests += qs.filter((q) => q.done).length;
      for (const snack of ["oats", "apple", "cupcake"]) ev("k", "buy", day, 20.03, snack, C.foodById(snack).price);
      let s = P.petState(world, now + 5 * 60000, day);
      const left = () => goods.filter((g) => !s.owned.has(g.id) && (!C.decorById(g.id)?.outdoor || s.owned.has(C.YARD.id)));
      const canBuy = left().filter((g) => g.price <= s.coins);
      // From the third week they put half of what comes in aside for the yard, and spend the rest.
      if (!s.owned.has(C.YARD.id) && i > 14) {
        jar = Math.min(s.coins, jar + Math.max(0, s.coins - jar) / 2);
        if (s.coins >= C.YARD.price && (jar >= C.YARD.price * 0.75)) {
          ev("k", "buy", day, 20.045, ...P.purchase(C.YARD.id, C.YARD.price));
          out.yard = Math.floor(i / 7) + 1;
          jar = 0;
          s = P.petState(world, now + 5.5 * 60000, day);
        }
      }
      out.weeks.push({ week: Math.floor(i / 7) + 1, coins: s.coins, left: left().length, choices: canBuy.length });
      for (let k = 0; k < 6; k++) {
        // One Sunday the best thing they can afford, the next whatever they like.
        const can = left().filter((x) => x.price <= s.coins - jar);
        const g = Math.floor(i / 7) % 2 ? can[Math.floor(rnd("taste" + day + k) * can.length)] : can.sort((a, b) => b.price - a.price)[0];
        if (!g) break;
        ev("k", "buy", day, 20.05 + k / 1000, ...P.purchase(g.id, g.price));
        putOut(g.id, day);
        s = P.petState(world, now + 6 * 60000, day);
      }
      // Ribbons: the best thing on the shelf that they can have.
      for (;;) {
        const t = RB.ribbonShelf(day).filter((x) => !s.owned.has(x.id) && x.ribbons <= s.ribbons).sort((a, b) => b.ribbons - a.ribbons)[0];
        if (!t) break;
        ev("j", "trade", day, 20.06 + shelf.length / 10000, t.id, t.ribbons);
        shelf.push(day);
        putOut(t.id, day);
        s = P.petState(world, now + 9 * 60000, day);
      }
      if (!left().length && !out.soldOut) out.soldOut = Math.floor(i / 7) + 1;
      state = s;
      out.friends.push(s.guests.met.length);
    }
    if (day > "2027-03-14") {
      out.daysAfter++;
      out.glowAfter.push(state.glow);
      if (state.today.team) out.chestsAfter++;
    }
  }
  out.spent = goods.filter((g) => state.owned.has(g.id)).reduce((s, g) => s + g.price, 0);
  out.left = goods.filter((g) => !state.owned.has(g.id)).length;
  out.things = goods.length - out.left + shelf.length;
  out.shelf = shelf;
  const world = { home, pet, events, activity };
  out.ribbons = RR.countRibbons(RR.ribbonsOf(home, activity, END));
  out.uncollected = G.basket(world, P.petState(world, parseISO(END).getTime() + 23 * 36e5, END), END).reduce((s, r) => s + r.coins, 0);
  out.visits = (state.guests.visits.length / (N + 1)).toFixed(1);
  out.gifts = state.guests.earned;
  out.neighbors = Math.max(...FR.FRIENDS.filter((f) => f.group === "neighbor").map((f) => { const v = state.guests.visits.find((x) => x.friend === f.id); return v ? diffDays(parseISO(v.day), parseISO(START)) + 1 : 999; }));
  const rare = (id) => FR.friendById(id).group === "rare";
  out.met = state.guests.met.filter((id) => !rare(id)).length;
  out.rare = FR.FRIENDS.filter((f) => rare(f.id)).map((f) => { const v = state.guests.visits.find((x) => x.friend === f.id); return `${f.id} ${v ? Math.floor(diffDays(parseISO(v.day), parseISO(START)) / 7) + 1 : "–"} (${state.guests.count[f.id] ?? 0})`; });
  out.rareMet = state.guests.met.filter(rare).length;
  out.flowers = state.flowers.bed.length;
  out.keepsakes = state.keepsakes.length;
  out.finds = new Set(state.finds.map((f) => f.id)).size;
  out.xp = state.xp;
  out.level = state.level;
  out.basketCoins = basketCoins;
  out.quests = `${weekQuests}/${quests}`;
  out.road = Math.round(state.road.miles);
  out.stops = state.road.arrivals.length;
  out.home = state.road.home;
  out.when = state.road.arrivals.map((a) => `${a.stop.id} ${Math.floor(diffDays(parseISO(a.date), parseISO(START)) / 7) + 1}`).join(", ");
  const book = G.stickerBook({ home, pet, events, activity }, state, END);
  // These depend on training, walking, friends and games only, not on what anyone feels like doing.
  const FAIR = ["training", "rest", "together", "road"];
  out.behind = book.filter((b) => FAIR.includes(b.sticker.page) && b.tier < (name === "patchy" ? 1 : b.sticker.at.length)).map((b) => `${b.sticker.id} ${b.value}`);
  out.stickers = `${book.reduce((s, b) => s + b.tier, 0)}/${book.reduce((s, b) => s + b.sticker.at.length, 0)}`;
  out.lights = ["j", "k"].map((u) => Object.values(lit[u]));
  out.trophies = state.trophies.map((t) => t.metal);
  out.duets = `${AR.duets(world).filter((d) => d.full).length}/30`;
  out.meanGlowAfter = Math.round(out.glowAfter.reduce((s, g) => s + g, 0) / out.glowAfter.length);
  return out;
}

const REGULARS = FR.FRIENDS.filter((f) => f.group !== "rare").length;
console.log(`     everything in the shop costs ${total} coins`);
// ONLY=steady,patchy runs some of them.
const ONLY = process.env.ONLY?.split(",");
for (const [name, o] of Object.entries(PAIRS)) {
  if (ONLY && !ONLY.includes(name)) continue;
  const r = play(name, o);
  console.log(`     ${name}: spent ${r.spent}, ${r.left} things left · ribbons ${r.ribbons}, ${r.shelf.length} of ${RB.RIBBON_SHELF.length} things (${r.shelf.join(" ")}) · xp ${r.xp}, level ${r.level} · stages ${JSON.stringify(r.stages)} · basket ${r.basketCoins} coins · quests ${r.quests} · stickers ${r.stickers} · road ${r.road} mi, ${r.stops} stops (week: ${r.when}) · glow after Napa ${r.meanGlowAfter}, chests ${r.chestsAfter}/${r.daysAfter} days`);
  console.log(`       friends: ${r.met} of ${REGULARS} met (all neighbors by day ${r.neighbors}, by month: ${[4, 9, 13, 18, 22, 27, 30].map((w) => r.friends[w - 1]).join(" ")}) · ${r.visits} visits a day · ${r.gifts} coins in gifts · ${(r.plates / (N + 1)).toFixed(1)} plates a day for ${r.fed} coins · ${r.keepsakes} keepsakes · ${r.finds} finds`);
  console.log(`       yard: week ${r.yard} · rare guests by week (visits): ${r.rare.join(", ")} · ${r.flowers} flowers in the bed`);
  console.log(`       arcade: lights ${r.lights.map((l) => l.join("")).join(" and ")} · trophies ${r.trophies.join("")} (3 = gold) · duets ${r.duets}`);
  const five = r.lights.flat().filter((n) => n === 5).length;
  if (name === "typical") ok(`${name}: five lights in most games, gold in some`, five >= 7 && r.trophies.filter((m) => m === 3).length >= 2 && r.trophies.every((m) => m >= 2), `${five} of 14, ${r.trophies.join("")}`);
  if (name === "patchy") ok(`${name}: every trophy at least in bronze`, r.trophies.every((m) => m >= 1), r.trophies.join(""));
  // Saving up a week for a room theme is fine; two weeks in a row with nothing in reach isn't.
  const dry = r.weeks.filter((w, i) => i > 1 && !w.choices && !r.weeks[i - 1].choices);
  ok(`${name}: never sold out before the SF race`, !r.soldOut, `week ${r.soldOut}`);
  ok(`${name}: always something within reach`, dry.length === 0, JSON.stringify(dry));
  ok(`${name}: the SF race brings the pet home`, r.home);
  ok(`${name}: grows up at a good pace`, r.stages.adult <= 18 && (name === "patchy" || r.stages.champion <= 30), JSON.stringify(r.stages));
  ok(`${name}: at least three things for ribbons by March`, r.shelf.filter((d) => d < "2027-03-01").length >= 3, r.shelf.join(" "));
  ok(`${name}: the ribbon shelf isn't empty before June`, r.shelf.length < RB.RIBBON_SHELF.length || r.shelf.at(-1) >= "2027-06-01", r.shelf.join(" "));
  ok(`${name}: owns at least half of all the things`, r.things >= (goods.length + RB.RIBBON_SHELF.length) / 2, `${r.things}`);
  ok(`${name}: one to five visits a day`, r.visits >= (name === "patchy" ? 1 : 2) && r.visits <= 5, r.visits);
  if (name !== "patchy") ok(`${name}: every neighbor met in the first month, and everyone by race day`, r.neighbors <= 31 && r.met === REGULARS, `${r.neighbors}, ${r.met}`);
  else ok(`${name}: at least 14 friends met by race day`, r.met >= 14, `${r.met}`);
  ok(`${name}: the yard is theirs in good time`, r.yard >= (name === "patchy" ? 9 : 6) && r.yard <= (name === "patchy" ? 22 : 13), `week ${r.yard}`);
  ok(`${name}: meets ${name === "patchy" ? "at least four" : "all six"} rare guests`, r.rareMet >= (name === "patchy" ? 4 : 6), r.rare.join(", "));
  ok(`${name}: every flower fits in the bed`, r.flowers >= 3 && r.flowers <= 66, `${r.flowers}`);
  if (name === "patchy") ok(`${name}: owns at least half of what's for sale`, 1 - r.left / goods.length >= 0.5, `${goods.length - r.left} of ${goods.length}`);
  ok(`${name}: ${name === "patchy" ? "at least the first step of" : "finishes"} every sticker about training, steps, friends and games`, !r.behind.length, r.behind.join(", "));
  ok(`${name}: learns every trick`, r.level >= Math.max(...GD.TRICKS.map((t) => t.level)), `level ${r.level}`);
  ok(`${name}: nothing much left to collect`, r.uncollected < 500, `${r.uncollected}`);
  if (name !== "patchy") ok(`${name}: healthy glow after the Napa race`, r.meanGlowAfter >= 70 && r.chestsAfter / r.daysAfter >= 0.35, `glow ${r.meanGlowAfter}, chests ${r.chestsAfter}/${r.daysAfter}`);
}

await srv.close();
console.log(fails ? `\n${fails} FAILED` : "\nThe whole season works");
process.exit(fails ? 1 : 0);
