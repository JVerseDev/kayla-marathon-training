// Plays the seven mini-games with computer players, at every number of lights and in every week's twist: one that never slips
// (every layout must be fair), a beginner and a practiced player (the coins must stay about right), one that taps wildly and
// one that does nothing. The games run side by side, a few at a time. Run: npm test
// Just some of them: ONLY=dash,balloon node scripts/test-pet-games.mjs. More layouts: TRIES=60.
import { spawn } from "node:child_process";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const ALL = ["copycat", "drop", "balloon", "dash", "trail", "stack", "fetch"];
if (!process.env.ONLY) {
  // Each game in a program of its own, four at once so the computer keeps some room.
  const waiting = [...ALL];
  const failed = [];
  const work = async () => {
    for (let id; (id = waiting.shift()); ) {
      await new Promise((done) => {
        let text = "";
        const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { env: { ...process.env, ONLY: id } });
        child.stdout.on("data", (d) => (text += d));
        child.stderr.on("data", (d) => (text += d));
        child.on("close", (code) => {
          console.log(text.trimEnd());
          if (code) failed.push(id);
          done();
        });
      });
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  console.log(failed.length ? `\nFAILED: ${failed.join(", ")}` : "\nAll seven games work");
  process.exit(failed.length ? 1 : 0);
}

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
const arc = (hold, gravity) => {
  const out = [];
  let y = 0;
  let vy = D.DASH.jump;
  for (let t = 0; y > 0 || !out.length; t += C.STEP) {
    vy -= (hold && t < D.DASH.hold ? D.DASH.floaty : gravity) * C.STEP;
    out.push((y = Math.max(0, y + vy * C.STEP)));
  }
  return out;
};
const arcs = new Map();
const arcOf = (long, gravity) => arcs.get(long + "" + gravity) ?? arcs.set(long + "" + gravity, arc(long, gravity)).get(long + "" + gravity);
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
        const v = D.dashSpeed(s.pace, o.at) + (o.kind === "ball" ? 45 : 0);
        let pass = (o.w + 12) / v;
        planned = o.at;
        const twin = todo[1] && todo[1].at - o.at < 0.5 ? todo[1] : undefined;
        if (twin) (pass += twin.at - o.at), (planned = twin.at);
        let long = !!twin || o.kind === "tall" || o.kind === "puddle";
        if (l.roll() < sk.slip) long = !long;
        const [a, b] = above(arcOf(long, s.pace.gravity), o.h);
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
    let when = {};
    return (s) => {
      const i = C.idle();
      if (n !== s.sent) (n = s.sent), (off = l.near(sk.off * 0.62)), (lap = l.roll() < sk.slip ? 1 : 0);
      const { now } = s;
      if (now.falling > 0) return i;
      // The moments when it will come down right on top, moving plate and all, plus how early or late this player is.
      if (when.for !== s.sent) {
        const gap = (t) => S.slide(s, t) - S.topX(s, t + S.STACK.fall);
        when = { for: s.sent, at: [] };
        for (let t = now.since + 0.05; when.at.length < 2 && t < now.since + 12; t += 1 / 240) if (gap(t) * gap(t + 1 / 240) <= 0) when.at.push(t);
      }
      const [first, back] = when.at;
      if (s.t + C.STEP / 2 >= (lap ? back : first) + off) i.tap = i.held = true;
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
        const g = s.gates.find((x) => B.ahead(s.drift, x.at, s.t) > -B.GATE_W / 2 - 6);
        if (g && g !== gate) (gate = g), (miss = l.near(sk.far * (l.roll() < sk.slip ? 2.4 : 0.95)));
        let goal = (g ? B.gateMid(g, Math.max(s.t + 0.12, Math.min(g.at, s.t + 0.6))) : 96) + miss;
        const gull = s.gulls.find((x) => !x.hit && B.ahead(s.drift, x.at, s.t, B.GULL_SPEED) > -14 && x.at - s.t < 0.9);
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
        const n = s.n + (s.backwards ? 1 : 0) + s.show.filter((x) => x.friend).length * 0.4;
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
        // Someone perfect also waits for the right moment.
        wait = s.t + 0.6 + (sk.throw ? 0 : l.roll() * 4);
        i.tap = i.held = true;
        Object.assign(i, { x: 80, y: 80, downX: 80, downY: 80 });
        goal = undefined;
        return i;
      }
      // Finds the pull that lands on the target when the ball gets there: at 45 degrees, or steeper when there's a tree.
      const wind = F.windAt(s, wait);
      if (!goal) {
        const miss = l.near(sk.throw);
        let best = 1e9;
        for (const lift of s.tree ? [1.2, 1.5, 1.8, 2.1, 2.5, 3, 3.5, 4, 5, 6] : [1]) {
          for (let k = 6; k < 44 && best > 0.6; k += 0.05) {
            const pull = { x: k, y: k * lift };
            if (Math.hypot(pull.x, pull.y) > F.FETCH.pull) break;
            const air = F.airTime(pull);
            const off = Math.abs(F.pathAt(pull, air, wind).x - F.goalX(s, wait + air) - miss);
            if (off < best && F.treeTime(pull, wind, s.tree) === undefined) (best = off), (goal = pull);
          }
        }
        goal ??= { x: 20, y: 55 };
      }
      Object.assign(i, { x: 80 - goal.x * (s.turned ? -1 : 1), y: 80 + goal.y, held: s.t < wait, release: s.t >= wait });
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
        const things = s.things.filter((o) => !o.done && o.at < s.t + 1.1 && !R.hidden(o, s.t) && see(o).there);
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
      const { answers, n } = s.map;
      const who = answers.findIndex((a, w) => a.join() !== s.paths[w].join());
      if (who < 0) return i;
      const [answer, path] = [answers[who], s.paths[who]];
      // Picks up the other path first.
      if (who !== s.who) return Object.assign(i, { tap: true, held: true, ...T.cellMid(n, path.at(-1)) });
      let k = path.findIndex((c, j) => c !== answer[j]);
      let to = answer[k < 0 ? path.length : k];
      if (k > 0) to = answer[k - 1];
      else if (l.roll() < sk.stray) {
        const end = path.at(-1);
        const other = [end % n ? end - 1 : -1, end % n < n - 1 ? end + 1 : -1, end - n, end + n].find((c) => c !== to && c >= 0 && c < n * n && !s.paths.flat().includes(c) && !s.map.rocks.includes(c));
        if (other !== undefined && s.map.arrows[end] === undefined) to = other;
      }
      return Object.assign(i, { tap: true, held: true, ...T.cellMid(n, to) });
    };
  },
};
let wilds = 0;
const WILD = () => {
  const l = luck("wild" + wilds++);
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
function round(id, seed, player, most = 150, setup = C.PLAIN) {
  const game = G.RULES[id];
  const s = game.start(seed, setup);
  while (!s.over && s.t < most) game.step(s, player(s));
  return s;
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

/** Snack Drop, every spot at once: how many snacks someone perfect could catch without ever touching soap. */
function bestCatch(seed, secs, setup) {
  const s = G.RULES.drop.start(seed, setup);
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
function longestFloat(seed, secs, setup) {
  const s = G.RULES.balloon.start(seed, setup);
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
    const inGate = gates.filter((g) => Math.abs(B.ahead(s.drift, g.at, at)) < B.GATE_W / 2 + B.BODY.w + 1);
    const byGull = gulls.filter((g) => Math.abs(B.ahead(s.drift, g.at, at, B.GULL_SPEED)) <= B.BODY.w + 6);
    const free = Array.from({ length: hs }, (_, h) => {
      const y = B.TOP + h / 2;
      return !inGate.some((g) => Math.abs(y - B.gateMid(g, at)) > g.gap / 2 - B.BODY.h - 1) && !byGull.some((g) => Math.abs(y - g.y) <= B.BODY.h + 4);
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

const only = process.env.ONLY.split(",");
const TWISTS = ["plain", "wind", "gold", "night"];
const SETUPS = TWISTS.flatMap((twist) => [1, 2, 3, 4, 5].map((light) => ({ light, twist })));
const called = (x) => `${x.light} ${x.light === 1 ? "light" : "lights"}, ${x.twist}`;
/** Layouts for each number of lights and twist; the plain first one, which everybody meets first, gets more. */
const many = (x) => Number(process.env.TRIES) || (x.light === 1 && x.twist === "plain" ? 40 : 10);
/** Night only changes what you see, so its rounds are the plain ones: played once, not again. */
const PLAYED = SETUPS.filter((x) => x.twist !== "night");

/** What a practiced player should win: at one light, and at five. */
const GOAL = { one: [7.8, 10], five: [6.3, 8.6] };
/** Rounds in these games end by themselves. */
const SHORT = ["fetch", "trail"];

for (const { id, name } of GAMES.filter((g) => only.includes(g.id))) {
  const look = (s) => JSON.stringify([s.things, s.snacks, s.gates, s.now, s.show, s.goal, s.wind, s.map]);
  const begin = (d, x) => G.RULES[id].start(d, x);
  const seedsOf = (x) => days(many(x)).map((d) => G.layoutOf(id, d, 0));
  ok(`${name}: both phones get the same layout, whatever the week`, SETUPS.every((x) => seedsOf(x).slice(0, 3).every((d) => look(begin(d, x)) === look(begin(d, x)))));
  const first = seedsOf(C.PLAIN);
  ok(`${name}: and a new one each time`, new Set(first.map((d) => look(id === "copycat" ? round(id, d, PLAYERS.copycat(SKILL.perfect, luck(d)), 30) : begin(d)))).size >= first.length * 0.9);
  ok(`${name}: at night it's the same game, only darker`, first.slice(0, 4).every((d) => [1, 5].every((light) => look(begin(d, { light, twist: "night" })) === look(begin(d, { light, twist: "plain" })))));

  const unfair = [];
  const report = new Map();
  for (const x of PLAYED) {
    const seeds = seedsOf(x);
    if (id === "drop") {
      const all = seeds.slice(0, 3).map((d) => bestCatch(d, 45, x));
      if (all.some((r) => r.got < 0)) unfair.push(called(x) + " no way past the soap");
      const share = mean(all.map((r) => r.got / r.snacks));
      if (share < 0.9) unfair.push(`${called(x)} only ${share.toFixed(2)} of the snacks`);
    } else if (id === "balloon") {
      const far = seeds.slice(0, 2).map((d) => longestFloat(d, 45, x));
      if (far.some((t) => t < 45)) unfair.push(`${called(x)} blocked at ${far.join(" ")}`);
    } else {
      // Up to six tries each: one round without a bump proves the layout is fair.
      const perfect = seeds.map((d) => [0, 1, 2, 3, 4, 5].reduce((best, n) => {
        if (best && (id === "fetch" ? G.coinsFor(best.treats, id, x.light) >= 8 : best.hearts === 3)) return best;
        const now = round(id, d, PLAYERS[id]({ ...SKILL.perfect, far: n * 1.2 }, luck(d + n)), 80, x);
        return best && best.treats > now.treats ? best : now;
      }, null));
      const hurt = perfect.filter((s) => (id === "trail" ? !s.over || s.spotless < 4 : id === "fetch" ? !s.over || G.coinsFor(s.treats, id, x.light) < 8 : s.hearts < 3 || s.over));
      if (hurt.length) unfair.push(`${called(x)} ${hurt.length} of ${seeds.length} at ${hurt[0].t.toFixed(1)}s`);
    }
    const row = {};
    for (const k of ["beginner", "practiced"]) {
      const all = seeds.flatMap((d) => [0, 1, 2].map((n) => round(id, d, PLAYERS[id](SKILL[k], luck(d + k + n)), 150, x)));
      row[k] = { treats: mean(all.map((s) => s.treats)), coins: mean(all.map((s) => G.coinsFor(s.treats, id, x.light))), secs: mean(all.map((s) => s.t)), feat: mean(all.map((s) => Number(s.feat))), strong: mean(all.map((s) => Number(G.coinsFor(s.treats, id, x.light) >= 8))) };
    }
    row.wild = mean(seeds.map((d) => G.coinsFor(round(id, d, WILD(), 60, x).treats, id, x.light)));
    row.nothing = mean(seeds.map((d) => G.coinsFor(round(id, d, NOTHING(), 60, x).treats, id, x.light)));
    report.set(called(x), row);
  }
  ok(`${name}: every layout can be won without a bump`, !unfair.length, unfair.join("; "));

  // What the rules ask to be heard, the way the screen would collect it.
  const ears = [C.PLAIN, { light: 5, twist: "wind" }, { light: 5, twist: "gold" }];
  const rounds = ears.flatMap((x) => seedsOf(x).slice(0, 8).flatMap((d) => ["beginner", "practiced"].map((k) => {
    const game = G.RULES[id];
    const s = game.start(d, x);
    const p = PLAYERS[id](SKILL[k], luck(d + k + "ears"));
    const heard = [];
    while (!s.over && s.t < 60) game.step(s, p(s)), heard.push(...s.cues.splice(0).map(([sound, step]) => ({ sound, step, at: s.t })));
    const n = (sound) => heard.filter((h) => h.sound === sound).length;
    return { s, heard, n };
  })));
  const sounds = new Set(rounds.flatMap((r) => r.heard.map((h) => h.sound)));
  ok(`${name}: every sound it has is used, and no other`, GAME_SOUNDS[id].every((x) => sounds.has(x)) && [...sounds].every((x) => GAME_SOUNDS[id].includes(x)), [...sounds].join(" "));
  // Dances get one move longer each time; a golden one is worth two more. The last one may still be waiting for its chime.
  const danced = (s, k) => Array.from({ length: k }, (_, i) => Y.COPYCAT.first[s.light >= Y.COPYCAT.later ? 1 : 0] + i + (s.twist === "gold" ? 2 : 0)).reduce((a, b) => a + b, 0);
  const adds = {
    dash: ({ s, n }) => n("oops") === 3 - s.hearts && n("treat") <= s.treats && n("treat") > 0,
    balloon: ({ s, n }) => n("oops") === 3 - s.hearts && n("treat") <= s.treats,
    drop: ({ s, n }) => n("oops") === 3 - s.hearts && n("treat") <= s.treats && n("treat") > 0,
    stack: ({ s, n }) => n("plop") + n("perfect") === s.cakes.length - 1 && n("oops") === 3 - s.hearts,
    copycat: ({ s, n }) => n("oops") === 3 - s.hearts && [n("roll"), n("roll") + 1].some((k) => danced(s, k) === s.treats),
    fetch: ({ s, n }) => !s.over || (n("throw") === F.THROWS && n("catch") + n("perfect") + n("plop") === F.THROWS),
    trail: ({ s, n }) => !s.over || n("solved") === 4,
  }[id];
  ok(`${name}: one sound for each thing that happens`, rounds.every(adds), rounds.filter((r) => !adds(r)).length + " rounds");
  // On the trail every step is your own finger moving, and only a soft tick.
  ok(`${name}: no note is too high, and it never gets busy`, rounds.every((r) => r.heard.every((h) => note(0) * stepUp(h.sound, h.step) <= note(6) + 1) && r.heard.length / r.s.t < (id === "trail" ? 7 : 5)), Math.max(...rounds.map((r) => r.heard.length / r.s.t)).toFixed(1) + " a second");

  const cell = (r) => `${r.treats.toFixed(0).padStart(3)} treats ${r.coins.toFixed(1).padStart(4)} coins ${r.secs.toFixed(0).padStart(3)}s feat ${r.feat.toFixed(1)}`;
  console.log(`\n     ${name.padEnd(16)} beginner                         practiced                        strong  wild nothing`);
  for (const [k, r] of report) console.log(`     ${k.padEnd(16)} ${cell(r.beginner)}  ${cell(r.practiced)}   ${r.practiced.strong.toFixed(2)}   ${r.wild.toFixed(1)}  ${r.nothing.toFixed(1)}`);
  console.log("");
  const at = (light, test) => TWISTS.slice(0, 3).filter((twist) => !test(report.get(called({ light, twist })))).map((t) => `${light} ${t}`);
  const every = (test) => [1, 2, 3, 4, 5].flatMap((l) => at(l, test)).join(", ");
  ok(`${name}: a beginner wins a few coins`, !at(1, (r) => r.beginner.coins >= 2.7 && r.beginner.coins <= 6).length, at(1, (r) => r.beginner.coins >= 2.7 && r.beginner.coins <= 6).join(", "));
  ok(`${name}: practice pays`, !at(1, (r) => r.practiced.coins >= GOAL.one[0]).length, at(1, (r) => r.practiced.coins >= GOAL.one[0]).join(", "));
  ok(`${name}: five lights are hard but fair`, !at(5, (r) => r.practiced.coins >= GOAL.five[0] && r.practiced.coins <= GOAL.five[1]).length, at(5, (r) => r.practiced.coins >= GOAL.five[0] && r.practiced.coins <= GOAL.five[1]).join(", "));
  ok(`${name}: more lights never make it easier`, [1, 2, 3, 4].every((l) => report.get(called({ light: l + 1, twist: "plain" })).practiced.coins <= report.get(called({ light: l, twist: "plain" })).practiced.coins + 0.5));
  ok(`${name}: there's always a way to the next light`, !every((r) => r.practiced.strong >= 0.25), every((r) => r.practiced.strong >= 0.25));
  ok(`${name}: the first coins stay easy`, !every((r) => r.beginner.coins >= 2), every((r) => r.beginner.coins >= 2));
  ok(`${name}: a round lasts long enough, and not too long`, ![2, 3, 4, 5].flatMap((l) => at(l, (r) => r.practiced.secs >= (SHORT.includes(id) ? 15 : 30) && r.practiced.secs <= 100)).length, [2, 3, 4, 5].flatMap((l) => at(l, (r) => r.practiced.secs >= (SHORT.includes(id) ? 15 : 30) && r.practiced.secs <= 100)).join(", "));
  ok(`${name}: the feat can be done, and isn't a gift`, !every((r) => r.practiced.feat >= 0.4) && report.get(called(C.PLAIN)).beginner.feat <= 0.8, every((r) => r.practiced.feat >= 0.4));
  ok(`${name}: tapping wildly or doing nothing doesn't pay`, !every((r) => r.wild <= 3 && r.nothing <= 1.5), every((r) => r.wild <= 3 && r.nothing <= 1.5));
}
if (PLAYERS.dash.slack) console.log(`     tightest Treat Dash jump leaves ${Math.round(PLAYERS.dash.slack * 1000)} ms`);

await srv.close();
if (fails) console.log(`\n${fails} FAILED`);
process.exit(fails ? 1 : 0);
