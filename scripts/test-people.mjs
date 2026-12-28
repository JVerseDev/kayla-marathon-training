// Checks Kayla and Jan as pixel people: every drawing, when they show up, where they stand, and the New Year fireworks.
// Run: npm test   (`node scripts/test-people.mjs Asia/Tokyo` runs it as a phone elsewhere: nothing may change.)
import { readFileSync } from "node:fs";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = process.argv[2] || "America/Los_Angeles";
const root = fileURLToPath(new URL("..", import.meta.url));
const srv = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const [PP, HA, LP, LN, HT, ST, YD, FW, SH, LY, FI, LA] = await Promise.all(["/src/design-system/pixel/people.ts", "/src/design-system/pixel/hatch.ts", "/src/lib/people.ts", "/src/data/peopleLines.ts", "/src/lib/homeTime.ts", "/src/lib/seats.ts", "/src/design-system/pixel/yard.ts", "/src/design-system/pixel/fireworks.ts", "/src/data/petFriends.ts", "/src/lib/yard.ts", "/src/design-system/pixel/finish.ts", "/src/design-system/pixel/home.ts"].map((p) => srv.ssrLoadModule(p)));
let fails = 0;
const ok = (name, pass, detail = "") => {
  if (!pass) fails++;
  console.log(pass ? "ok  " : "FAIL", name, pass ? "" : detail);
};
const list = (bad) => `${bad.length}: ${[...new Set(bad)].slice(0, 6).join("; ")}`;

/* ---------- the drawings ---------- */
const looks = PP.PEOPLE.flatMap((who) => PP.OUTFITS.flatMap((outfit) => [{ who, outfit }, { who, outfit, hat: true }, ...(outfit === "race" ? [{ who, outfit, bib: true }, { who, outfit, bib: true, medal: true }] : [])]));
const at = (p, x, y) => p.px[y * p.w + x];
const css = readFileSync(root + "src/design-system/pixel/pixel.css", "utf8");
const known = new Set([...css.matchAll(/--px-([a-z0-9-]+):/g)].map((m) => m[1]));
/** The lowest row with anything in it. */
const lowest = (p) => {
  for (let y = p.h - 1; y >= 0; y--) if (p.px.slice(y * p.w, (y + 1) * p.w).some(Boolean)) return y;
};
const cut = (p) => Array.from({ length: p.h }, (_, y) => at(p, 0, y) || at(p, p.w - 1, y)).some(Boolean) || p.px.slice(0, p.w).some(Boolean);
{
  const edge = [], float = [], paint = [], bow = [], jump = [];
  for (const look of looks) {
    const name = `${look.who} ${look.outfit}${look.hat ? " hat" : ""}`;
    const anims = [...PP.PERSON_ANIMS.map((a) => [a, PP.personFrames(look, a)]), ...["wait", "open", "out"].map((s) => ["hatch " + s, PP.personHatch(look, s)])];
    for (const [anim, { frames, ms }] of anims) {
      if (!(ms >= 60 && ms <= 300)) jump.push(`${anim} ${ms}ms`);
      frames.forEach((p, i) => {
        if (p.w !== PP.PERSON_W || p.h !== PP.PERSON_H || cut(p)) edge.push(`${name} ${anim} ${i}`);
        const low = lowest(p);
        // Off the floor only in a jump, and never through it.
        if (low > PP.PERSON_FEET + 1 || low < PP.PERSON_FEET - 11) float.push(`${name} ${anim} ${i}: ${low}`);
        p.px.forEach((k) => k && !known.has(k) && paint.push(k));
        // The bow: white lace on Kayla's head, from every side and in every movement.
        if (look.who === "kayla") {
          const top = p.px.findIndex(Boolean) / p.w;
          let white = 0;
          for (let y = Math.floor(top); y < top + 24; y++) for (let x = 0; x < p.w; x++) if (/^white|^cream/.test(at(p, x, y) ?? "")) white++;
          if (white < 9) bow.push(`${name} ${anim} ${i}: ${white}`);
        }
      });
      if (!["leave", "joy", "cheer", "hatch open"].includes(anim) && !frames.some((p) => lowest(p) >= PP.PERSON_FEET - 1)) float.push(`${name} ${anim} never lands`);
    }
  }
  for (const anim of PP.PAIR_ANIMS) for (const outfit of PP.OUTFITS) for (const hat of [false, true]) PP.pairFrames({ jan: { outfit, hat }, kayla: { outfit, hat } }, anim).frames.forEach((p, i) => (p.w !== PP.PAIR_W || cut(p)) && edge.push(`pair ${anim} ${outfit} ${i}`));
  ok("every outfit in every movement: nothing cut off", !edge.length, list(edge));
  ok("feet on the floor, except in a jump", !float.length, list(float));
  ok("only colors from pixel.css", !paint.length, list(paint));
  ok("Kayla's white bow shows from every side, in every movement", !bow.length, list(bow));
  ok("movements run at a sensible pace", !jump.length, list(jump));
  const hatch = HA.hatchFrames("capybara").length;
  ok("at the hatching, each of their pictures belongs to one of the egg's", PP.PEOPLE.every((who) => PP.personHatch({ who }, "open").frames.length === hatch && PP.personHatch({ who }, "open").ms === HA.HATCH.ms));
  // Facing you all the time: both eyes, so the drawing is as wide as from the front, and the two aren't the same picture.
  ok("at the hatching both face you", PP.PEOPLE.every((who) => [...PP.waitBeats(who), ...Array.from({ length: hatch }, (_, i) => PP.hatchBeat(who, i))].every((b) => (b.view ?? "front") === "front")));
}

/* ---------- when ---------- */
const ZONES = ["America/Los_Angeles", "Asia/Tokyo", "Pacific/Auckland", "Asia/Kolkata", "Pacific/Honolulu", "UTC"];
{
  const days = Array.from({ length: 800 }, (_, i) => HT.nextDay("2026-12-01", i));
  const there = days.filter((d) => LP.togetherOn(d));
  ok("in the yard on New Year's Eve and Day only, never on an ordinary day", there.join() === "2026-12-31,2027-01-01,2027-12-31,2028-01-01,2028-12-31,2029-01-01", there.join());
  ok("on the eve they look ahead to the new year", LP.togetherOn("2026-12-31").year === 2027 && LP.togetherOn("2026-12-31").eve && LP.togetherOn("2027-01-01").year === 2027 && !LP.togetherOn("2027-01-01").eve);
  const bad = [];
  for (const z of ZONES) for (const year of [2027, 2028, 2031]) {
    const t = HT.homeAt(z, `${year}-01-01`, 0);
    const is = (ms, want, what) => LP.yearToWelcome(z, t + ms) !== want && bad.push(`${z} ${year} ${what}`);
    if (LP.midnightOf(z, year) !== t) bad.push(`${z} ${year} midnight`);
    is(-LP.COUNT - 1, undefined, "too early");
    is(-LP.COUNT, year, "the count");
    is(0, year, "midnight");
    is(3 * 864e5 - LP.COUNT - 1000, year, "January 3");
    is(3 * 864e5, undefined, "January 4");
    is(-864e5, undefined, "a day before");
    if (LP.nextCount(z, t - 5 * 36e5) !== t - LP.COUNT) bad.push(`${z} ${year} next count`);
    // During the count the next one is a year away, so it never starts twice.
    if (LP.nextCount(z, t - 1000) < t + 300 * 864e5) bad.push(`${z} ${year} again`);
  }
  ok("the welcome: from three seconds before midnight at home until January 3, in every timezone and year", !bad.length, list(bad));
}

/* ---------- races, birthdays, coming home ---------- */
const NAPA = "2027-03-07", SF = "2027-07-25";
const members = [{ id: "k", name: "Kayla" }, { id: "j", name: "Jan" }];
const planned = [{ userId: "j", date: NAPA, plan: "session", cat: "race" }, { userId: "k", date: SF, plan: "session", cat: "race" }];
const run = (date) => planned.map((a) => (a.date === date ? { ...a, result: "bloom", miles: 26.2 } : a));
/** As the pet's page asks for it. */
const on = (day, activity = planned, more = {}) => {
  const race = LY.raceWeekOf(activity, day);
  return LP.togetherOn(day, { race: race && { ...race, runner: LP.runnerOf(race, members) }, ...more });
};
{
  const days = Array.from({ length: 300 }, (_, i) => HT.nextDay("2026-12-01", i));
  const there = days.map((d) => [d, on(d)]).filter(([, t]) => t);
  const want = days.filter((d) => d === "2026-12-31" || d === "2027-01-01" || (d >= "2027-03-01" && d <= NAPA) || (d >= "2027-07-19" && d <= SF));
  ok("a whole season: New Year and the two race weeks, and no other day", there.map(([d]) => d).join() === want.join(), there.map(([d]) => d).join());
  ok("Jan runs Napa, Kayla runs San Francisco", on(NAPA).runner === "jan" && on(SF).runner === "kayla" && LP.otherOf("jan") === "kayla");
  ok("race week in race kit, both of them; the runner's day is the race itself", there.filter(([, t]) => t.why === "raceweek").length === 12 && there.every(([, t]) => t.why === "newyear" || t.outfit === "race") && on(NAPA).why === "raceday" && !on(NAPA).done && on(NAPA, run(NAPA)).done);
  const finish = (day, activity) => LY.finishedRace(activity, day)?.id;
  const after = (n) => HT.nextDay(NAPA, n);
  ok("the finish line: from the log on, up to three days later", [0, 1, 2, 3].every((n) => finish(after(n), run(NAPA)) === "napa") && !finish(after(4), run(NAPA)) && !finish(after(-1), run(NAPA)) && finish(HT.nextDay(SF, 1), run(SF)) === "sf");
  ok("a race nobody logged isn't mentioned", days.every((d) => !finish(d, planned)));
  ok("the day after a race they're gone again", !on(after(1), run(NAPA)) && !on(after(1)));
  ok("a race that isn't one of the two belongs to whoever planned it, or to nobody", LP.runnerOf({ id: "race", by: "k" }, members) === "kayla" && LP.runnerOf({ id: "race", by: "x" }, members) === undefined);
  const party = on("2027-02-10", planned, { star: "jan" });
  ok("on a birthday they're in the room, in party hats", party.why === "birthday" && party.star === "jan" && party.scene === "room" && party.outfit === "photo");
  const back = on("2027-02-10", planned, { home: true });
  ok("when the pet came home they stay in the room for the day", back.why === "home" && back.scene === "room");
  ok("one place at a time: race day, then a birthday, then the pet, then New Year, then race week", on(NAPA, planned, { star: "jan", home: true }).why === "raceday" && on("2027-03-03", planned, { star: "jan", home: true }).why === "birthday" && on("2027-03-03", planned, { home: true }).why === "home" && on("2027-01-01", planned, { home: true }).why === "home" && on("2027-03-03").why === "raceweek");
  ok("names: Kayla and Jan, however they're written, and nobody else", LP.personOf("Kayla") === "kayla" && LP.personOf(" jan ") === "jan" && LP.personOf("Kayla Z") === "kayla" && !LP.personOf("Janet") && !LP.personOf("You") && LP.personOf("You", "jan") === "jan" && !LP.personOf(undefined));
}

/* ---------- what they say ---------- */
{
  const lines = ["2026-12-31", "2027-01-01", "2028-01-01"].flatMap((d) => PP.PEOPLE.flatMap((who) => LN.linesOf(who, LP.togetherOn(d), "Marshmallow Fluff")));
  for (const t of [on("2027-03-03"), on(NAPA), on(NAPA, run(NAPA)), on(SF), on(SF, run(SF)), on("2027-02-10", planned, { star: "jan" }), on("2027-02-10", planned, { star: "kayla" }), on("2027-02-10", planned, { home: true })]) for (const who of PP.PEOPLE) lines.push(...LN.linesOf(who, t, "Marshmallow Fluff"));
  ok("before a race the runner's own line, from the side a cheer", LN.linesOf("kayla", on(SF), "x")[0] === "One mile at a time." && LN.linesOf("jan", on(NAPA), "x")[0] === "Easy start, strong finish." && LN.linesOf("jan", on(SF), "x")[0].includes("Kayla") && LN.linesOf("kayla", on(NAPA), "x")[0].includes("Jan"));
  ok("lines are short, and every name is filled in", lines.every((s) => s.length <= 60 && !/[{}]/.test(s)), lines.find((s) => s.length > 60 || /[{}]/.test(s)));
  ok("a line for every new year", [2027, 2028, 2040].every((y) => LN.welcomeLine(y).length > 10));
}

/* ---------- where ---------- */
const SIZES = [[149, 144], [165, 150], [178, 158], [150, 170], [150, 210], [160, 200], [172, 230], [187, 250], [187, 303], [201, 280], [220, 300], [260, 240], [340, 260]];
{
  const hidden = [], twice = [], off = [];
  const free = SH.FRIENDS.filter((f) => f.group !== "rare").map((f) => f.id);
  for (const [w, h] of SIZES) {
    const l = YD.yardLayoutOf(w, h);
    const spot = { ...LP.theirSpotUnder(l), ...LP.THEIR_SIZE };
    const us = { x0: spot.x - spot.w / 2, x1: spot.x + spot.w / 2, y0: spot.y - spot.h, y1: spot.y };
    if (us.x0 < 0 || us.x1 > w || us.y0 < -6) off.push(`${w}x${h}`);
    // The buttons over the yard: the name on top, and on a low screen also a row under the Shop button.
    if (us.y0 < (h < 172 ? 58 : 27)) off.push(`under the buttons ${w}x${h}`);
    // Their faces: the upper half. The pet's own spot is in front of them, below the chin.
    const faces = { ...us, y1: spot.y - 24 };
    if (ST.overlap(faces, ST.bodyBox(l.pet)) > 60) hidden.push(`the pet ${w}x${h}`);
    for (const crew of [["horang", "kkachi"], ["horang", "kkachi", free[0], free[5]], [free[1], free[2], free[3]], ["owl", free[8], free[9]], ["tortoise", "mayor", free[4]]]) {
      const seats = ST.seatsFor(l, {}, crew.map((friend) => ({ friend })), [spot]);
      seats.forEach((s, i) => {
        if (s.water || s.perch) return;
        if (ST.overlap(faces, ST.bodyBox(s)) > 60) hidden.push(`${crew[i]} ${w}x${h}`);
        seats.slice(i + 1).forEach((q, j) => !q.water && !q.perch && ST.overlap(ST.bodyBox(s), ST.bodyBox(q)) > 700 && twice.push(`${crew[i]} and ${crew[i + 1 + j]} ${w}x${h}`));
      });
    }
    // Under the fireworks there are no buttons, so they're by the fence on every screen.
    const fence = LP.theirSpot(l);
    const fenced = { x0: fence.x - 28, x1: fence.x + 28, y0: fence.y - 50, y1: fence.y - 24 };
    const watch = ST.watchSpots(l, 7);
    for (const s of watch) if (ST.overlap(fenced, ST.bodyBox(s)) > 0 || s.x < 10 || s.x > w - 10) hidden.push(`watching ${w}x${h}`);
  }
  ok("both of them fit in the yard on every screen", !off.length, list(off));
  ok("nobody covers their faces: not the pet, not the royal couple, not a full house", !hidden.length, list(hidden));
  ok("and nobody sits on anybody else", !twice.length, list(twice));
  /* race weeks: a crowd of everybody around them, and room to jog */
  const crowd = [], laps = [];
  for (const [w, h] of SIZES) for (const t of [on("2027-03-03"), on(NAPA), on(SF), on(NAPA, run(NAPA))]) {
    const l = YD.yardLayoutOf(w, h);
    const at = LP.theirSpotUnder(l);
    const [ground] = LP.theirGround(t, l);
    const [right, left] = LP.lapsOf(t, w, at.x);
    if (at.x + 13 + right > w - 8 || at.x - 14 + left < 8) laps.push(`${t.why} ${w}x${h}: ${left} ${right}`);
    if (t.why === "raceday" && (t.runner === "jan" ? right : left)) laps.push(`${t.runner} runs into the other one ${w}x${h}`);
    const faces = { x0: ground.x - ground.w / 2, x1: ground.x + ground.w / 2, y0: at.y - 50, y1: at.y - 24 };
    for (const n of [1, 7, 12, 30]) {
      const spots = YD.crowdOf(l, n, [ground]);
      if (new Set(spots.map((p) => p.x + " " + p.y)).size !== n) crowd.push(`${n} on ${w}x${h} share a place`);
      // Whoever stands behind them is drawn first.
      spots.forEach((p) => p.y >= at.y && ST.overlap(faces, ST.bodyBox(p)) > 60 && crowd.push(`${n} on ${w}x${h} hide them`));
    }
  }
  ok("in race week everybody has a place, and nobody stands in front of their faces", !crowd.length, list(crowd));
  ok("when they jog, they stay on the grass and out of each other's way", !laps.length, list(laps));
  const l = YD.yardLayoutOf(187, 250);
  ok("on other days everybody keeps their usual place", JSON.stringify(ST.seatsFor(l, {}, [{ friend: "horang" }, { friend: "kkachi" }])) === JSON.stringify(ST.seatsFor(l, {}, [{ friend: "horang" }, { friend: "kkachi" }], [])));
}

/* ---------- the fireworks ---------- */
{
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const out = [], bright = [], wide = [];
  for (const [w, h] of [[150, 60], [160, 90], [187, 180], [201, 170], [340, 120]]) {
    const f = new FW.Fireworks(w, h, rnd);
    for (const year of ["2027", "2028", "2136"]) {
      const gap = FW.gapFor(year, w, h);
      const half = (((year.length - 1) / 2) * 6.2 + 2) * gap + 4;
      if (half > w / 2 || gap * 7 > h) wide.push(`${year} ${w}x${h}`);
      f.write(year, w / 2, gap * 4, gap, 60);
    }
    let most = 0;
    for (let i = 0; i < 400; i++) {
      // Somebody taps like mad.
      if (i < 250) for (let k = 0; k < 4; k++) f.launch(rnd() * w, h * (0.1 + rnd() * 0.6));
      f.step();
      let area = 0;
      f.paint((x, y, size, key) => {
        area += size * size;
        if (!known.has(key) || !Number.isInteger(x) || !Number.isInteger(y)) out.push(`${key} ${x} ${y}`);
      });
      most = Math.max(most, area / (w * h));
      if (f.lights.length > FW.MOST) out.push("too many");
    }
    if (f.lights.length || f.rockets.length) out.push(`${w}x${h} never ends`);
    // One shell, as it's shown when nobody taps.
    const one = new FW.Fireworks(w, h, rnd);
    one.burst(w / 2, h / 2, "round");
    one.step();
    let a = 0;
    one.paint((x, y, size) => (a += size * size));
    if (a / (w * h) > 0.05 || most > 0.45) bright.push(`${w}x${h} ${a} ${most.toFixed(2)}`);
  }
  ok("the year fits into every sky", !wide.length, list(wide));
  ok("lights are whole pixels in our colors, never too many, and all go out", !out.length, list(out));
  ok("never a flash: a shell lights up a small part of the sky", !bright.length, list(bright));
  ok("every digit has its own shape", new Set("0123456789".split("").map((d) => JSON.stringify(FW.dotsOf(d)))).size === 10);
}

/* ---------- in the room, at the party, at the finish line ---------- */
{
  const ROOMS = [[149, 150], [150, 180], [150, 210], [160, 200], [172, 230], [187, 250], [187, 303], [201, 280], [220, 300], [260, 240], [340, 260]];
  const hidden = [], party = [], arch = [];
  const free = SH.FRIENDS.filter((f) => f.group !== "rare").map((f) => f.id);
  for (const [w, h] of ROOMS) {
    const l = LA.layoutOf(w, h);
    const at = LP.theirSpotUnder(l);
    const us = { x0: at.x - 28, x1: at.x + 28, y0: at.y - 50, y1: at.y - 24 };
    if (us.x0 < 0 || us.x1 > w || us.y0 < 26) hidden.push(`no room ${w}x${h}`);
    if (ST.overlap(us, ST.bodyBox(l.pet)) > 60) hidden.push(`the pet ${w}x${h}`);
    for (const keep of [[{ ...at, ...LP.THEIR_SIZE }], LP.welcomeSpots(l)])
      for (const crew of [[free[0]], [free[1], free[2]], [free[3], free[4], free[5]]])
        for (const s of ST.seatsFor(l, {}, crew.map((friend) => ({ friend })), keep)) if (keep.some((k) => ST.overlap({ x0: k.x - k.w / 2, x1: k.x + k.w / 2, y0: k.y - k.h, y1: k.y - 24 }, ST.bodyBox(s)) > 60)) hidden.push(`a friend ${w}x${h}`);
    const spots = ST.partySpots(l, 8, true);
    if (spots.length < 6 || new Set(spots.map((s) => s.x + " " + s.y)).size !== spots.length) party.push(`${spots.length} guests ${w}x${h}`);
    spots.forEach((s) => (s.x < 10 || s.x > w - 10 || s.y > h - 2 || ST.overlap(us, ST.bodyBox(s)) > 60) && party.push(`${s.x},${s.y} ${w}x${h}`));
  }
  ok("in the room they stand by the wall, and nobody covers their faces", !hidden.length, list(hidden));
  ok("at a party every guest has a place, and the two of them stay in sight", !party.length, list(party));
  ok("without them a party is as it was", JSON.stringify(ST.partySpots(LA.layoutOf(187, 250), 8)).split("{").length === 9);
  for (const race of ["napa", "sf", "race"]) {
    const p = FI.drawArch(race);
    if (p.w !== FI.ARCH_W || p.h !== FI.ARCH_H || lowest(p) < FI.ARCH_FEET - 2 || p.px.some((k) => k && !known.has(k))) arch.push(race);
    // Room to jump for joy under it.
    for (let y = 20; y < FI.ARCH_FEET; y++) for (let x = 16; x < FI.ARCH_W - 16; x++) if (at(p, x, y)) arch.push(`${race} ${x},${y}`);
  }
  const cloth = (t) => FI.drawRibbon(t).px.filter(Boolean).length;
  for (let t = 0; t < FI.RIBBON_TEARS; t++) if (cut(FI.drawRibbon(t)) || FI.drawRibbon(t).px.some((k) => k && !known.has(k))) arch.push(`ribbon ${t}`);
  if (!at(FI.drawRibbon(0), FI.ARCH_W / 2, 54) || [1, 4, 8].some((t) => at(FI.drawRibbon(t), FI.ARCH_W / 2, 54) && t > 1) || cloth(8) >= cloth(0)) arch.push("the ribbon doesn't tear");
  ok("the finish arch is tall enough to jump in, and its ribbon tears", !arch.length, list(arch));
}

/* ---------- only in the app, and who names the pet ---------- */
{
  const src = (p) => readFileSync(root + "src/" + p, "utf8");
  ok("never in the public demo", src("components/pet/People.tsx").includes("PEOPLE_ON = !DEMO || PLAYGROUND") && /const year = PEOPLE_ON \?/.test(src("views/PetView.tsx")) && /const them = !PEOPLE_ON \? undefined/.test(src("views/PetView.tsx")) && /const finisher = PEOPLE_ON &&/.test(src("views/PetView.tsx")) && /const runner = PEOPLE_ON &&/.test(src("components/TodayScene.tsx")) && /const star = PEOPLE_ON \?/.test(src("components/pet/Party.tsx")) && /\{PEOPLE_ON && <PartyPair/.test(src("components/pet/Party.tsx")) && !/HatchPair step/.test(src("components/pet/PetScenes.tsx").replace(/\{PEOPLE_ON && <HatchPair step/g, "")));
  ok("only Kayla's side names the pet, whatever a screen offers", /export function renamePet\(text: string\) \{\s*if \(!canPick\(\)\) return;/.test(src("state/pet.ts")));
}

await srv.close();
console.log(fails ? `${fails} failed` : "All good.");
process.exit(fails ? 1 : 0);
