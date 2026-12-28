// Checks Kayla and Jan as pixel people: every drawing, when they show up, where they stand, and the New Year fireworks.
// Run: npm test   (`node scripts/test-people.mjs Asia/Tokyo` runs it as a phone elsewhere: nothing may change.)
import { readFileSync } from "node:fs";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

process.env.TZ = process.argv[2] || "America/Los_Angeles";
const root = fileURLToPath(new URL("..", import.meta.url));
const srv = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const [PP, HA, LP, LN, HT, ST, YD, FW, SH] = await Promise.all(["/src/design-system/pixel/people.ts", "/src/design-system/pixel/hatch.ts", "/src/lib/people.ts", "/src/data/peopleLines.ts", "/src/lib/homeTime.ts", "/src/lib/seats.ts", "/src/design-system/pixel/yard.ts", "/src/design-system/pixel/fireworks.ts", "/src/data/petFriends.ts"].map((p) => srv.ssrLoadModule(p)));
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

/* ---------- what they say ---------- */
{
  const lines = ["2026-12-31", "2027-01-01", "2028-01-01"].flatMap((d) => PP.PEOPLE.flatMap((who) => LN.linesOf(who, LP.togetherOn(d), "Marshmallow Fluff")));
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

/* ---------- only in the app, and who names the pet ---------- */
{
  const src = (p) => readFileSync(root + "src/" + p, "utf8");
  ok("never in the public demo", src("components/pet/People.tsx").includes("PEOPLE_ON = !DEMO || PLAYGROUND") && /const year = PEOPLE_ON \?/.test(src("views/PetView.tsx")) && /const them = PEOPLE_ON &&/.test(src("views/PetView.tsx")) && !/HatchPair step/.test(src("components/pet/PetScenes.tsx").replace(/\{PEOPLE_ON && <HatchPair step/g, "")));
  ok("only Kayla's side names the pet, whatever a screen offers", /export function renamePet\(text: string\) \{\s*if \(!canPick\(\)\) return;/.test(src("state/pet.ts")));
}

await srv.close();
console.log(fails ? `${fails} failed` : "All good.");
process.exit(fails ? 1 : 0);
