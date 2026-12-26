// Plays the seven mini-games with computer players: one that never slips (every layout must be fair), a beginner and a practiced
// player (every day must pay about the same), one that taps wildly and one that does nothing. Run: npm test
// Just some of them: ONLY=dash,balloon node scripts/test-pet-games.mjs. More layouts: TRIES=200.
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = process.argv[2] || "America/Los_Angeles";
const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const load = (p) => srv.ssrLoadModule(p);
const G = { ...(await load("/src/lib/games/index.ts")), ...(await load("/src/lib/petPlays.ts")) };
const C = await load("/src/lib/games/core.ts");
const D = await load("/src/lib/games/dash.ts");
const S = await load("/src/lib/games/stack.ts");
const B = await load("/src/lib/games/balloon.ts");
const Y = await load("/src/lib/games/copycat.ts");
const F = await load("/src/lib/games/fetch.ts");
const R = await load("/src/lib/games/drop.ts");
const T = await load("/src/lib/games/trail.ts");
const { GAMES } = await load("/src/data/petGames.ts");
const { GAME_SOUNDS, note, stepUp } = await load("/src/data/petSounds.ts");
const { iso, addDays, parseISO } = await load("/src/lib/dates.ts");
const { seeded } = await load("/src/lib/seeded.ts");

let fails = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) fails++;
  console.log(pass ? "ok  " : "FAIL", name, pass ? "" : detail);
};
const days = (n, from = "2026-12-24") => Array.from({ length: n }, (_, i) => iso(addDays(parseISO(from), i)));

/* ---------- how good a player is ---------- */

/** `off`: how far from the right moment, in seconds. `slip`: how often they do the wrong thing. `far` and `throw`: how far off they aim, in pixels.
 * `mind`: moves they can remember. `think`: seconds between looking up. `stray`: how often they take a wrong turn. */
const SKILL = {
  perfect: { off: 0, slip: 0, far: 0, throw: 0, mind: 99, think: 0.02, stray: 0 },
  practiced: { off: 0.05, slip: 0.02, far: 5, throw: 4, mind: 10, think: 0.1, stray: 0.05 },
  beginner: { off: 0.1, slip: 0.1, far: 12, throw: 17, mind: 6.2, think: 0.22, stray: 0.3 },
};
const luck = (seed) => {
  let n = 0;
  const roll = () => seeded(seed + "~" + n++);
  return { roll, near: (size) => size * Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll()) };
};

/** One jump, step by step: how high the pet is after each. */
const arc = (hold) => {
  const out = [];
  let y = 0;
  let vy = D.DASH.jump;
  for (let t = 0; y > 0 || !out.length; t += C.STEP) {
    vy -= (hold && t < D.DASH.hold ? D.DASH.floaty : D.DASH.gravity) * C.STEP;
    out.push((y = Math.max(0, y + vy * C.STEP)));
  }
  return out;
};
const ARC = { hop: arc(false), long: arc(true) };
/** When a jump is above `h`: first and last moment. */
const above = (a, h) => [a.findIndex((y) => y >= h) * C.STEP, a.findLastIndex((y) => y >= h) * C.STEP];

const PLAYERS = {
  dash(sk, l) {
    let plan;
    let up = 0;
    let planned = -1;
    return (s) => {
      const i = C.idle();
      const todo = s.things.filter((o) => !o.done && o.kind !== "branch" && o.at > planned);
      if (!plan && todo.length && todo[0].at - s.p < 1.3) {
        const o = todo[0];
        const v = D.dashSpeed(o.at) + (o.kind === "ball" ? 45 : 0);
        let pass = (o.w + 12) / v;
        planned = o.at;
        const twin = todo[1] && todo[1].at - o.at < 0.5 ? todo[1] : undefined;
        if (twin) (pass += twin.at - o.at), (planned = twin.at);
        let long = !!twin || o.kind === "tall" || o.kind === "puddle";
        if (l.roll() < sk.slip) long = !long;
        const [a, b] = above(long ? ARC.long : ARC.hop, o.h);
        plan = { at: o.at + pass / 2 - (a + b) / 2 + l.near(sk.off), long };
        PLAYERS.dash.slack = Math.min(PLAYERS.dash.slack ?? 9, long === (!!twin || o.kind === "tall" || o.kind === "puddle") ? b - a - pass : 9);
      }
      // A branch and a beginner: sometimes a jump for no reason.
      if (plan && s.p >= plan.at) {
        i.tap = true;
        up = s.t + (plan.long ? 0.25 : 0.06);
        plan = undefined;
      }
      i.held = i.tap || s.t < up;
      return i;
    };
  },
  stack(sk, l) {
    let n = -1;
    let off = 0;
    let lap = 0;
    return (s) => {
      const i = C.idle();
      if (n !== s.cakes.length) (n = s.cakes.length), (off = l.near(sk.off * 0.62)), (lap = l.roll() < sk.slip ? 1 : 0);
      const { now, cakes } = s;
      if (now.falling > 0) return i;
      // The moment it is right above, plus how early or late this player is.
      const goal = cakes[n - 1].x;
      const first = now.since + (S.STACK.swing + (goal - S.STACK_MID) * -now.from) / now.speed;
      const back = now.since + (3 * S.STACK.swing - (goal - S.STACK_MID) * -now.from) / now.speed;
      if (s.t >= (lap ? back : first) + off) i.tap = i.held = true;
      return i;
    };
  },
  balloon(sk, l) {
    let gate;
    let miss = 0;
    let held = false;
    let next = 0;
    return (s) => {
      const i = C.idle();
      if (s.t >= next) {
        next = s.t + sk.think * (0.6 + l.roll() * 0.8);
        const g = s.gates.find((x) => B.ahead(x.at, s.t) > -B.GATE_W / 2 - 6);
        if (g && g !== gate) (gate = g), (miss = l.near(sk.far * (l.roll() < sk.slip ? 2.4 : 0.95)));
        let goal = (g?.mid ?? 96) + miss;
        const gull = s.gulls.find((x) => !x.hit && B.ahead(x.at, s.t, B.GULL_SPEED) > -14 && x.at - s.t < 0.9);
        if (gull && Math.abs(gull.y - goal) < 30 && l.roll() >= sk.slip) goal = gull.y + (goal < gull.y ? -30 : 30);
        held = s.y + s.vy * 0.17 > goal;
      }
      i.held = held;
      return i;
    };
  },
  copycat(sk, l) {
    let at = 0;
    let slipAt = -2;
    return (s) => {
      const i = C.idle();
      if (s.phase !== "echo") {
        slipAt = -2;
        return i;
      }
      if (slipAt === -2) {
        const n = s.n + (s.backwards ? 1 : 0);
        slipAt = l.roll() < 1 / (1 + Math.exp((sk.mind - n) / 0.7)) ? Math.floor(l.roll() * s.n) : -1;
        at = s.t + 0.3;
      }
      if (s.t < at) return i;
      at = s.t + 0.35;
      i.pick = s.done === slipAt ? (Y.wanted(s) + 1) % Y.DANCE : Y.wanted(s);
      return i;
    };
  },
  fetch(sk, l) {
    let from = -1;
    let goal;
    let wait = 0;
    return (s) => {
      const i = C.idle();
      if (s.phase !== "aim") return i;
      if (from !== s.n) {
        from = s.n;
        wait = s.t + 0.6;
        i.tap = i.held = true;
        Object.assign(i, { x: 80, y: 80, downX: 80, downY: 80 });
        goal = undefined;
        return i;
      }
      // Throws at 45 degrees and finds the pull that lands on the target when the ball gets there.
      if (!goal) {
        const miss = l.near(sk.throw);
        let best = 1e9;
        for (let k = 10; k < 43; k += 0.05) {
          const air = F.airTime({ x: k, y: k });
          const x = F.pathAt({ x: k, y: k }, air, s.wind).x;
          const there = s.goal.x + s.goal.roam * Math.sin(((wait - s.since) / s.goal.lap) * Math.PI * 2);
          void air;
          if (Math.abs(x - there - miss) < best) (best = Math.abs(x - there - miss)), (goal = k);
        }
      }
      Object.assign(i, { x: 80 - goal, y: 80 + goal, held: s.t < wait, release: s.t >= wait });
      return i;
    };
  },
  drop(sk, l) {
    let next = 0;
    let to = 60;
    const seen = new Map();
    const see = (b) => (seen.has(b) || seen.set(b, { there: b.kind !== "soap" || l.roll() >= sk.slip * 2, off: l.near(sk.far * 0.6) }), seen.get(b));
    return (s) => {
      if (s.t >= next) {
        next = s.t + sk.think * (0.6 + l.roll() * 0.8);
        // Tries a few spots in its head: go there and stay for a second. Snacks are good, soap is very bad.
        const things = s.things.filter((o) => !o.done && o.at < s.t + 1.1 && see(o).there);
        let best = -1e9;
        for (let x = 16; x <= 104; x += 4) {
          let worth = -Math.abs(x - s.x) * 0.002;
          for (const o of things) {
            const [r, from, till] = [o.kind === "soap" ? 16 : 12, o.at, o.at + 28 / o.speed];
            for (let t = Math.max(from, s.t); t <= till; t += 0.03) {
              const at = s.x + Math.max(-1, Math.min(1, (x - s.x) / (250 * (t - s.t) || 1e-9))) * Math.min(Math.abs(x - s.x), 250 * (t - s.t));
              if (Math.abs(R.fallX(o, t) + see(o).off - at) >= r) continue;
              worth += o.kind === "soap" ? -8 : (o.kind === "gold" ? 2 : 1) * (1.4 - (o.at - s.t) * 0.4);
              break;
            }
          }
          if (worth > best) (best = worth), (to = x);
        }
      }
      return Object.assign(C.idle(), { held: true, x: to });
    };
  },
  trail(sk, l) {
    let at = 0;
    return (s) => {
      const i = C.idle();
      if (s.phase !== "draw" || s.t < at) return i;
      at = s.t + 0.15;
      const { answer, n } = s.map;
      let k = s.path.findIndex((c, j) => c !== answer[j]);
      let to = answer[k < 0 ? s.path.length : k];
      if (k > 0) to = answer[k - 1];
      else if (l.roll() < sk.stray) {
        const end = s.path.at(-1);
        const other = [end % n ? end - 1 : -1, end % n < n - 1 ? end + 1 : -1, end - n, end + n].find((c) => c !== to && c >= 0 && c < n * n && !s.path.includes(c) && !s.map.rocks.includes(c));
        if (other !== undefined) to = other;
      }
      return Object.assign(i, { tap: true, held: true, ...T.cellMid(n, to) });
    };
  },
};
const WILD = () => {
  const l = luck("wild" + Math.random());
  let x = 60;
  let y = 100;
  let held = false;
  return () => {
    const i = C.idle();
    if (l.roll() < 5 / 120) {
      i.tap = !held;
      i.release = held;
      held = !held;
      x = l.roll() * 120;
      y = l.roll() * 200;
      i.pick = Math.floor(l.roll() * 4);
    }
    return Object.assign(i, { x, y, held });
  };
};
const NOTHING = () => () => C.idle();

/** Plays one round. Nobody plays longer than `most` seconds. */
function round(id, seed, player, most = 150) {
  const game = G.RULES[id];
  const s = game.start(seed);
  while (!s.over && s.t < most) game.step(s, player(s));
  return s;
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

/** Snack Drop, every spot at once: how many snacks someone perfect could catch without ever touching soap. */
function bestCatch(seed, secs) {
  const s = G.RULES.drop.start(seed);
  const all = new Set();
  while (s.t < secs) {
    G.RULES.drop.step(s, C.idle());
    s.hearts = 3;
    s.over = false;
    s.things.forEach((o) => all.add(o));
  }
  const dt = 1 / 60;
  const reach = Math.floor(R.DROP.dash * dt);
  let best = Array.from({ length: 121 }, (_, x) => (x === 60 ? 0 : -1));
  let snacks = 0;
  for (let t = 0; t < secs - 2; t += dt) {
    const now = best.map((_, x) => (x < 16 || x > 104 ? -1 : Math.max(...best.slice(Math.max(0, x - reach), x + reach + 1))));
    for (const o of all) {
      if (o.kind === "soap" ? t < o.at - dt || t > o.at + 28 / o.speed + dt : t < o.at || t >= o.at + dt) continue;
      if (o.kind !== "soap") snacks++;
      for (let x = 0; x <= 120; x++) if (now[x] >= 0 && Math.abs(R.fallX(o, t) - x) < 14) now[x] = o.kind === "soap" ? -1 : now[x] + 1;
    }
    best = now;
  }
  return { got: Math.max(...best), snacks };
}

/** Balloon Ride, every height and speed at once: how long someone perfect could float without a bump. */
function longestFloat(seed, secs) {
  const s = G.RULES.balloon.start(seed);
  const all = { gates: new Set(), gulls: new Set(), gusts: new Set() };
  while (s.t < secs) {
    G.RULES.balloon.step(s, C.idle());
    s.hearts = 3;
    s.over = false;
    for (const k in all) s[k].forEach((o) => all[k].add(o));
  }
  const [gates, gulls, gusts] = [[...all.gates], [...all.gulls], [...all.gusts]];
  // Half pixels high, 2 px/s fast. A pixel of margin makes up for the rounding.
  const [hs, vs, dt] = [(B.LOW - B.TOP) * 2 + 1, 93, 1 / 30];
  let now = new Uint8Array(hs * vs);
  now[(96 - B.TOP) * 2 * vs + 46] = 1;
  for (let t = 0; t < secs - 2; t += dt) {
    const wind = gusts.find((g) => t >= g.at && t < g.till)?.dir ?? 0;
    const at = t + dt;
    const inGate = gates.filter((g) => Math.abs(B.ahead(g.at, at)) < B.GATE_W / 2 + B.BODY.w + 1);
    const byGull = gulls.filter((g) => Math.abs(B.ahead(g.at, at, B.GULL_SPEED)) <= B.BODY.w + 6);
    const free = Array.from({ length: hs }, (_, h) => {
      const y = B.TOP + h / 2;
      return !inGate.some((g) => Math.abs(y - g.mid) > g.gap / 2 - B.BODY.h - 1) && !byGull.some((g) => Math.abs(y - g.y) <= B.BODY.h + 4);
    });
    const to = new Uint8Array(hs * vs);
    let any = false;
    for (let h = 0; h < hs; h++)
      for (let v = 0; v < vs; v++) {
        if (!now[h * vs + v]) continue;
        for (const push of [-B.BALLOON.lift, B.BALLOON.sink]) {
          let speed = Math.max(-92, Math.min(92, (v - 46) * 2 + (push + wind * B.BALLOON.gust) * dt));
          let h2 = Math.round(h + speed * dt * 2);
          if (h2 < 0 || h2 >= hs) (h2 = h2 < 0 ? 0 : hs - 1), (speed = 0);
          if (free[h2]) (to[h2 * vs + Math.round(speed / 2) + 46] = 1), (any = true);
        }
      }
    if (!any) return t;
    now = to;
  }
  return secs;
}

/* ---------- the week ---------- */

const year = days(371);
ok("each weekday has its own game", new Set(GAMES.map((g) => g.day)).size === 7 && GAMES.length === 7 && year.every((d, i) => i < 7 || G.gameOn(d).id === G.gameOn(year[i - 7]).id));
ok("never the same game two days in a row", year.every((d, i) => !i || G.gameOn(d).id !== G.gameOn(year[i - 1]).id) && year.every((d) => G.gameAfter(d).id !== G.gameOn(d).id));
ok("Monday is Treat Dash", G.gameOn("2026-12-28").id === "dash");

const e = (item, userId = "j") => ({ kind: "play", item, userId });
ok("old saved games still read as Treat Dash", G.played(e(undefined)).game === "dash" && G.played(e("dash:62")).treats === 62 && G.played(e("relay:9")) === undefined && G.played(e("chess:9")) === undefined);
ok("your best is only your own", G.bestOf([e("stack:9"), e("stack:30", "k"), e("dash:50"), e("stack:12")], "stack", "j") === 12);
ok("coins stop at ten", G.coinsFor(4) === 0 && G.coinsFor(24) === 4 && G.coinsFor(500) === 10);

/* ---------- fair, and worth about the same ---------- */

const tries = Number(process.env.TRIES) || 40;
const report = [];
const only = process.env.ONLY?.split(",");
for (const { id, name } of GAMES.filter((g) => !only || only.includes(g.id))) {
  const seeds = days(tries).map((d) => G.layoutOf(id, d, 0));
  const look = (s) => JSON.stringify([s.things, s.snacks, s.gates, s.now, s.moves, s.goal, s.wind, s.map]);
  ok(`${name}: both phones get the same layout, and a new one each time`, seeds.every((d) => look(G.RULES[id].start(d)) === look(G.RULES[id].start(d))) && new Set(seeds.map((d) => look(id === "copycat" ? round(id, d, PLAYERS.copycat(SKILL.perfect, luck(d)), 30) : G.RULES[id].start(d)))).size >= tries * 0.9);
  if (id === "drop") {
    const all = seeds.map((d) => bestCatch(d, 75));
    ok(`${name}: there's always a way past the soap`, all.every((r) => r.got >= 0), JSON.stringify(all.slice(0, 4)));
    ok(`${name}: and nearly every snack can be caught`, mean(all.map((r) => r.got / r.snacks)) > 0.93, mean(all.map((r) => r.got / r.snacks)).toFixed(3));
  }
  if (id === "balloon") {
    const far = seeds.slice(0, 16).map((d) => longestFloat(d, 80));
    ok(`${name}: there's always a way through`, far.every((t) => t === 80), far.join(" "));
  }
  // Up to six tries each: one round without a bump proves the layout is fair.
  const perfect = id === "drop" || id === "balloon" ? [] : seeds.map((d) => [0, 1, 2, 3, 4, 5].reduce((best, n) => (best && best.hearts === 3 ? best : round(id, d, PLAYERS[id]({ ...SKILL.perfect, far: n * 1.2 }, luck(d + n)), 100)), null));
  const hurt = perfect.filter((s) => (id === "stack" ? s.over : id === "fetch" || id === "trail" ? !s.over : s.hearts < 3 || s.over));
  if (perfect.length) ok(`${name}: always possible without a single bump`, hurt.length === 0, `${hurt.length} of ${tries}: ${hurt.slice(0, 3).map((s) => `${s.t.toFixed(1)}s ${s.hearts}`).join(", ")}`);
  const by = (k) => seeds.flatMap((d) => [0, 1, 2].map((n) => round(id, d, PLAYERS[id](SKILL[k], luck(d + k + n)))));
  const row = { name };
  for (const k of ["beginner", "practiced"]) {
    const all = by(k);
    row[k] = { treats: mean(all.map((s) => s.treats)), coins: mean(all.map((s) => G.coinsFor(s.treats))), secs: mean(all.map((s) => s.t)) };
  }
  // What the rules ask to be heard, the way the screen would collect it.
  const rounds = seeds.slice(0, 12).flatMap((d) => ["beginner", "practiced"].map((k) => {
    const game = G.RULES[id];
    const s = game.start(d);
    const p = PLAYERS[id](SKILL[k], luck(d + k + "ears"));
    const heard = [];
    while (!s.over && s.t < 60) game.step(s, p(s)), heard.push(...s.cues.splice(0).map(([sound, step]) => ({ sound, step, at: s.t })));
    const n = (sound) => heard.filter((h) => h.sound === sound).length;
    return { s, heard, n };
  }));
  const sounds = new Set(rounds.flatMap((r) => r.heard.map((h) => h.sound)));
  ok(`${name}: every sound it has is used, and no other`, GAME_SOUNDS[id].every((x) => sounds.has(x)) && [...sounds].every((x) => GAME_SOUNDS[id].includes(x)), [...sounds].join(" "));
  const adds = {
    dash: ({ s, n }) => n("oops") === 3 - s.hearts && n("treat") <= s.treats && n("treat") > 0,
    balloon: ({ s, n }) => n("oops") === 3 - s.hearts && n("treat") <= s.treats,
    drop: ({ s, n }) => n("oops") === 3 - s.hearts && n("treat") <= s.treats && n("treat") > 0,
    stack: ({ s, n }) => n("plop") + n("perfect") === s.cakes.length - 1 && n("oops") === Number(s.over),
    // Dances get one move longer each time, starting with two: 2 + 3 + 4 … treats. The last one may still be waiting for its chime.
    copycat: ({ s, n }) => n("oops") === 3 - s.hearts && [n("roll"), n("roll") + 1].some((k) => (k * (k + 3)) / 2 === s.treats),
    fetch: ({ n }) => n("throw") === 6 && n("catch") + n("perfect") + n("plop") === 6,
    trail: ({ s, n }) => !s.over || n("solved") === 3,
  }[id];
  ok(`${name}: one sound for each thing that happens`, rounds.every(adds), rounds.filter((r) => !adds(r)).length + " rounds");
  // On the trail every step is your own finger moving, and only a soft tick.
  ok(`${name}: no note is too high, and it never gets busy`, rounds.every((r) => r.heard.every((h) => note(0) * stepUp(h.sound, h.step) <= note(6) + 1) && r.heard.length / r.s.t < (id === "trail" ? 7 : 4.5)), Math.max(...rounds.map((r) => r.heard.length / r.s.t)).toFixed(1) + " a second");
  row.wild = mean(seeds.map((d) => G.coinsFor(round(id, d, WILD(), 60).treats)));
  row.nothing = mean(seeds.map((d) => G.coinsFor(round(id, d, NOTHING(), 60).treats)));
  report.push(row);
}
console.log("\n     game            beginner              practiced            wild   nothing");
const cell = (r) => `${r.treats.toFixed(0).padStart(3)} treats ${r.coins.toFixed(1).padStart(4)} coins ${r.secs.toFixed(0).padStart(3)}s`;
for (const r of report) console.log(`     ${r.name.padEnd(14)} ${cell(r.beginner)}  ${cell(r.practiced)}  ${r.wild.toFixed(1)}  ${r.nothing.toFixed(1)}`);
console.log("");
for (const r of report) {
  ok(`${r.name}: a beginner wins a few coins`, r.beginner.coins >= 2.7 && r.beginner.coins <= 5.6, r.beginner.coins.toFixed(1));
  ok(`${r.name}: practice pays`, r.practiced.coins >= 7.8, r.practiced.coins.toFixed(1));
  ok(`${r.name}: tapping wildly or doing nothing doesn't`, r.wild <= 2.5 && r.nothing <= 1.5, `${r.wild.toFixed(1)} and ${r.nothing.toFixed(1)}`);
}
if (PLAYERS.dash.slack) console.log(`     tightest Treat Dash jump leaves ${Math.round(PLAYERS.dash.slack * 1000)} ms`);

await srv.close();
console.log(fails ? `\n${fails} FAILED` : "\nAll seven games work");
process.exit(fails ? 1 : 0);
