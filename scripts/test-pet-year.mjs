// Plays the whole pet game from adoption to the SF race with the real rules, prices and plans, for three kinds of pair.
// Fails if the shop sells out early, nothing is within reach, or Jan's side goes quiet after the Napa race. Run: npm test
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = "America/Los_Angeles";
const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const load = (p) => srv.ssrLoadModule(p);
const [P, G, C, D, R, SF, NAPA, PLAYS] = await Promise.all(["/src/lib/pet.ts", "/src/lib/petGoals.ts", "/src/data/petCatalog.ts", "/src/lib/dates.ts", "/src/lib/petRoad.ts", "/src/data/plan.generated.ts", "/src/data/napa.ts", "/src/lib/petPlays.ts"].map(load));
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

/** `run`: share of workouts done. `walk`: share of 10,000-step days. `play`: games a day each. `extra`: Jan's workouts a week once the Napa plan is over. */
const PAIRS = {
  steady: { run: 0.95, walk: 0.55, play: 2, care: 1, extra: 4 },
  typical: { run: 0.8, walk: 0.35, play: 1.3, care: 0.9, extra: 3 },
  patchy: { run: 0.55, walk: 0.18, play: 0.6, care: 0.7, extra: 1.5 },
};
/** Coins in everything that can be bought once. */
const goods = [...C.ACCESSORIES.filter((a) => a.price).map((a) => ({ id: a.id, price: a.price })), ...C.DECOR.filter((d) => d.price).map((d) => ({ id: d.id, price: d.price })), ...C.THEMES.map((t) => ({ id: t.id, price: t.price }))];
const total = goods.reduce((s, g) => s + g.price, 0);

function play(name, o) {
  const rnd = (k) => P.seeded(name + k);
  const home = { id: "home-" + name, code: "x", tz: process.env.TZ, startedOn: START, members: [{ id: "j", name: "Jan", joinedOn: START }, { id: "k", name: "Kayla", joinedOn: START }] };
  const at = (day, h) => new Date(parseISO(day).getTime() + h * 36e5).toISOString();
  const pet = { id: "pet-" + name, species: "highland", name: "Toffee", adoptedAt: at(START, 9), adoptedOn: START };
  const events = [];
  const activity = [];
  let n = 0;
  const ev = (userId, kind, day, h, item, amount) => events.push({ id: String(n++).padStart(6, "0"), petId: pet.id, userId, kind, item, amount, at: at(day, h), day });
  const out = { weeks: [], glowAfter: [], chestsAfter: 0, daysAfter: 0, soldOut: null, claims: 0, stages: {} };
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
  for (let i = 0; i <= N; i++) {
    const day = iso(addDays(parseISO(START), i));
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
      // The game of the day, getting better over the season: see the averages in test-pet-games.mjs.
      for (let c = 0; c < g; c++) {
        const treats = Math.round(12 + rnd("s" + u + day + c) * 22 + Math.min(18, i / 8));
        ev(u, "play", day, 19.4 + c / 100, `${PLAYS.gameOn(day).id}:${treats}`, PLAYS.coinsFor(treats));
      }
      if (rnd("cheer" + u + day) < 0.4) ev(u, "cheer", day, 19.5, u === "j" ? "k" : "j");
      if (rnd("bath" + u + day) < 0.25) ev(u, "bath", day, 19.6);
    }
    const world = { home, pet, events, activity };
    const now = parseISO(day).getTime() + 20 * 36e5;
    state = P.petState(world, now, day);
    if (state.departedAt) throw new Error(`${name}: the pet left on ${day}`);
    if (state.evolveReady) {
      out.stages[state.next.id] = Math.floor(i / 7) + 1;
      ev("j", "evolve", day, 20, state.next.id);
    }
    state.chests.forEach((c) => ev("j", "chest", day, 20.01, c));
    if (i % 7 === 6 || i === N) {
      // Sunday: empty the basket, then go shopping: a few snacks and the best thing they can afford.
      const last = P.petState(world, now + 60000, day);
      const got = G.basket(world, last, day);
      got.forEach((r) => ev("k", "claim", day, 20.02, r.item));
      basketCoins += got.reduce((s, r) => s + r.coins, 0);
      const qs = G.questsFor(world, R.mondayOf(day), day);
      quests += qs.length;
      weekQuests += qs.filter((q) => q.done).length;
      for (const snack of ["oats", "apple", "cupcake"]) ev("k", "buy", day, 20.03, snack, C.foodById(snack).price);
      let s = P.petState(world, now + 5 * 60000, day);
      const left = () => goods.filter((g) => !s.owned.has(g.id));
      const canBuy = left().filter((g) => g.price <= s.coins);
      out.weeks.push({ week: Math.floor(i / 7) + 1, coins: s.coins, left: left().length, choices: canBuy.length });
      for (let k = 0; k < 6; k++) {
        const g = left().filter((x) => x.price <= s.coins).sort((a, b) => b.price - a.price)[0];
        if (!g) break;
        ev("k", "buy", day, 20.05 + k / 1000, g.id, g.price);
        s = P.petState(world, now + 6 * 60000, day);
      }
      if (!left().length && !out.soldOut) out.soldOut = Math.floor(i / 7) + 1;
      state = s;
    }
    if (day > "2027-03-14") {
      out.daysAfter++;
      out.glowAfter.push(state.glow);
      if (state.today.team) out.chestsAfter++;
    }
  }
  out.spent = goods.filter((g) => state.owned.has(g.id)).reduce((s, g) => s + g.price, 0);
  out.left = goods.filter((g) => !state.owned.has(g.id)).length;
  out.xp = state.xp;
  out.level = state.level;
  out.basketCoins = basketCoins;
  out.quests = `${weekQuests}/${quests}`;
  out.road = Math.round(state.road.miles);
  out.stops = state.road.arrivals.length;
  out.home = state.road.home;
  out.when = state.road.arrivals.map((a) => `${a.stop.id} ${Math.floor(diffDays(parseISO(a.date), parseISO(START)) / 7) + 1}`).join(", ");
  const book = G.stickerBook({ home, pet, events, activity }, state, END);
  out.stickers = `${book.reduce((s, b) => s + b.tier, 0)}/${book.reduce((s, b) => s + b.sticker.at.length, 0)}`;
  out.meanGlowAfter = Math.round(out.glowAfter.reduce((s, g) => s + g, 0) / out.glowAfter.length);
  return out;
}

console.log(`     everything in the shop costs ${total} coins`);
for (const [name, o] of Object.entries(PAIRS)) {
  const r = play(name, o);
  console.log(`     ${name}: spent ${r.spent}, ${r.left} things left · xp ${r.xp}, level ${r.level} · stages ${JSON.stringify(r.stages)} · basket ${r.basketCoins} coins · quests ${r.quests} · stickers ${r.stickers} · road ${r.road} mi, ${r.stops} stops (week: ${r.when}) · glow after Napa ${r.meanGlowAfter}, chests ${r.chestsAfter}/${r.daysAfter} days`);
  // Saving up a week for a room theme is fine; two weeks in a row with nothing in reach isn't.
  const dry = r.weeks.filter((w, i) => i > 1 && !w.choices && !r.weeks[i - 1].choices);
  ok(`${name}: never sold out before the SF race`, !r.soldOut, `week ${r.soldOut}`);
  ok(`${name}: always something within reach`, dry.length === 0, JSON.stringify(dry));
  ok(`${name}: the SF race brings the pet home`, r.home);
  ok(`${name}: grows up at a good pace`, r.stages.adult <= 18 && (name === "patchy" || r.stages.champion <= 30), JSON.stringify(r.stages));
  if (name !== "patchy") ok(`${name}: healthy glow after the Napa race`, r.meanGlowAfter >= 70 && r.chestsAfter / r.daysAfter >= 0.35, `glow ${r.meanGlowAfter}, chests ${r.chestsAfter}/${r.daysAfter}`);
}

await srv.close();
console.log(fails ? `\n${fails} FAILED` : "\nThe whole season works");
process.exit(fails ? 1 : 0);
