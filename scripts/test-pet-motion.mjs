// Checks how the pet moves: every movement of every animal at every stage, and what it chooses to do. Run: npm test
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const load = (p) => srv.ssrLoadModule("/src/" + p);
const { drawPet, petFrames } = await load("design-system/pixel/compose.ts");
const { moveOf, lengthOf } = await load("design-system/pixel/motion.ts");
const { SPECIES_IDS, SPRITE_W, SPRITE_H, SPRITE_TOP } = await load("design-system/pixel/species.ts");
const { ACCESSORY_ART } = await load("design-system/pixel/accessories.ts");
const { drawHome, homeLife, layoutOf, passerBy } = await load("design-system/pixel/home.ts");
const { DECOR_ART, decorFrames: allFrames } = await load("design-system/pixel/decor.ts");
const decorFrames2 = (id) => allFrames(id).frames[0];
const L = await load("lib/petLife.ts");

let fails = 0;
/** `bad`: what went wrong, one line each. */
const ok = (name, bad) => {
  const list = Array.isArray(bad) ? bad : bad ? [] : [""];
  if (list.length) fails++;
  console.log(list.length ? "FAIL" : "ok  ", name, list.length ? `(${list.length}) ` + list.slice(0, 12).join("; ") : "");
};

const STAGES = ["egg", "baby", "junior", "adult", "champion"];
const EGG = ["idle", "wiggle", "hop", "tap", "hatching"];
const SHARED = ["idle", "sad", "hungry", "weak", "sleep", "walk", "run", "jump", "happy", "cuddle", "spin", "eat", "bath", "look", "curious", "yawn", "hiccup", "tumble", "pounce", "ball", "chase", "stretch", "scratch", "shake", "window", "warmup", "sidebend", "victory", "proud", "tailwag", "laze", "glance", "sigh", "tummy", "twitch", "signature", "wave", "twirl", "bow", "dance", "dead", "moonwalk"];
const movesOf = (stage) => (stage === "egg" ? EGG : SHARED);
const text = (x) => JSON.stringify(x);

/* ---------- variety ---------- */

const golden = (stage, anim) => moveOf({ species: "golden", stage }, anim);
ok("every stage has its own resting loop", new Set(STAGES.map((s) => text(golden(s, "idle")))).size === 5);
ok("every stage gets around its own way", new Set(STAGES.slice(1).map((s) => text(golden(s, "walk")))).size === 4);
ok("every animal has its own signature move", new Set(SPECIES_IDS.map((species) => text(moveOf({ species, stage: "adult" }, "signature")))).size === SPECIES_IDS.length);
ok("resting loops are long and uneven, so they don't look like loops", STAGES.slice(1).filter((s) => {
  const { frames } = golden(s, "idle");
  const blinks = frames.flatMap((f, i) => (f.eyes === "blink" ? [i] : []));
  return lengthOf({ species: "golden", stage: s }, "idle") < 6000 || new Set(blinks.map((b, i) => (blinks[(i + 1) % blinks.length] - b + frames.length) % frames.length)).size < 2;
}));

/* ---------- hatching ---------- */

{
  const { HATCH, hatchFrames, brokenShell } = await load("design-system/pixel/hatch.ts");
  const count = (p, ...keys) => p.px.filter((k) => keys.includes(k)).length;
  const px = (p) => p.px.join();
  const all = SPECIES_IDS.flatMap((species) => [false, true].map((radiant) => ({ species, radiant, f: hatchFrames(species, radiant) })));
  const bad = (test) => all.filter((a) => test(a)).map((a) => a.species + (a.radiant ? " radiant" : ""));
  const { cracks, lid, shut, pop, out, end } = HATCH;
  ok("hatching: all in order, and over in six seconds", cracks[0] === 0 && [...cracks, lid, shut, pop, HATCH.word, out, end].every((v, i, a) => !i || v > a[i - 1]) && end * HATCH.ms <= 6000 ? [] : [""]);
  ok("hatching: a still picture is held at the end, so it never starts over", bad(({ f }) => f.length < end + 2 || f.slice(end - 1).some((p) => px(p) !== px(f[f.length - 1]))));
  ok("hatching: every knock moves the egg", bad(({ f }) => cracks.some((c) => px(f[c]) === px(f[c + 1]) || px(f[c + 1]) === px(f[c + 2]))));
  const crackAt = (species, i) => count(drawPet({ species, stage: "egg" }, { crack: i }), "ink");
  ok("hatching: each crack is longer than the last", SPECIES_IDS.filter((s) => ![1, 2, 3].every((i) => crackAt(s, i) > crackAt(s, i - 1))));
  // Two white eyes in a dark gap, and none of the coat that would give it away.
  ok("hatching: two eyes look out before you see who it is", bad(({ f, species }) => count(f[lid + 4], "white") - count(drawPet({ species, stage: "egg" }), "white") < 8));
  ok("hatching: nobody shows until it pops out", bad(({ f }) => f.slice(0, pop).some((p) => count(p, "blush", "tongue", "snout") > 0)));
  ok("hatching: ends as the little one, with its shell on the floor", bad(({ species, radiant, f }) => {
    const baby = drawPet({ species, stage: "baby", radiant }, { eyes: "happy" });
    const shell = brokenShell(species);
    return baby.px.some((k, i) => k && k !== f[end].px[i]) || shell.px.some((k, i) => k && !baby.px[i] && k !== f[end].px[i]);
  }));
  ok("hatching: nothing is cut off at the sides or the floor", bad(({ f }) => f.some((p) => p.px.some((k, i) => k && k !== "white" && (i % p.w === 0 || i % p.w === p.w - 1 || i >= p.w * (SPRITE_TOP + 43))))));
}

/* ---------- drawing: all animals × stages × movements ---------- */

const box = (p) => {
  let [x0, x1, y0, y1] = [p.w, -1, p.h, -1];
  p.px.forEach((k, i) => {
    if (!k) return;
    const x = i % p.w, y = Math.floor(i / p.w);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  });
  return { x0, x1, y0, y1 };
};
/** The bottom row of a standing pet: feet at y = 41 on the drawing grid. */
const FLOOR = SPRITE_TOP + 41;
const touches = (b) => b.x0 <= 0 || b.y0 <= 0 || b.x1 >= SPRITE_W - 1 || b.y1 >= SPRITE_H - 1;
const cut = [], floating = [], jumpy = [], blank = [];
let drawn = 0;
const t0 = performance.now();
for (const species of SPECIES_IDS)
  for (const stage of STAGES)
    for (const anim of movesOf(stage)) {
      const look = { species, stage };
      const move = moveOf(look, anim);
      const seen = new Map();
      // Without what flies in and out (balls, birds, crumbs): those may leave the picture.
      const boxes = move.frames.map(({ prop, ...pose }) => {
        const key = text(pose);
        if (!seen.has(key)) seen.set(key, box(drawPet(look, pose))), drawn++;
        return seen.get(key);
      });
      boxes.forEach((b, i) => {
        const id = `${species} ${stage} ${anim} #${i}`;
        const f = move.frames[i];
        if (b.x1 - b.x0 < 5 || b.y1 - b.y0 < 10) blank.push(id);
        if (touches(b)) cut.push(`${id} ${text(b)}`);
        if (b.y1 !== FLOOR + (f.y ?? 0)) floating.push(`${id} at ${b.y1 - FLOOR}, asked ${f.y ?? 0}`);
        if (anim === "jump") return;
        const next = boxes[(i + 1) % boxes.length];
        const [tall, wide] = [Math.abs(next.y0 - b.y0), Math.abs((next.x0 + next.x1 - b.x0 - b.x1) / 2)];
        // Falling over is allowed to be sudden, and so are long ears that go up.
        const fall = anim === "tumble" || anim === "dead" ? 3 : 0;
        const ears = species === "bunny" ? 6 : 0;
        if (tall > 10 + fall + ears || wide > 4 + fall) jumpy.push(`${id} ${tall}↕ ${wide}↔`);
      });
    }
const each = (performance.now() - t0) / drawn;
ok(`no blank or broken frame (${drawn} different pictures)`, blank);
ok("nothing is cut off at the edge of the picture", cut);
ok("feet stay on the floor unless it hops", floating);
ok("no sudden jumps between frames", jumpy);
ok("drawing a picture is quick", each < 5);
console.log(`     ${each.toFixed(2)} ms a picture`);

ok("the first frame works as a still picture", SPECIES_IDS.flatMap((species) => STAGES.flatMap((stage) => {
  const [f] = moveOf({ species, stage }, "idle").frames;
  const eyes = f.eyes ?? "open";
  return eyes !== "open" || f.prop || f.y ? [`${species} ${stage}`] : [];
})));
ok("a held pose is drawn once and shared", petFrames({ species: "pig", stage: "adult" }, "idle").frames.length > new Set(petFrames({ species: "pig", stage: "adult" }, "idle").frames).size);

/* ---------- outfits, in the poses that bend a pet the most ---------- */

const HARD = { tilt: { tilt: 1, lean: 2 }, "other tilt": { tilt: -1, lean: -2 }, low: { low: 5, puff: 2 }, "reaching up": { squash: -4, left: 3, right: 3, tilt: 1 }, "high jump": { y: -7, squash: -2, left: 3, right: 3 }, squash: { squash: 3 }, "tipped over": { roll: 1 }, "deep breath": { puff: 3, squash: -2 } };
/** Curled up, a little one's chin covers its clothes and its feet; a baby's its medal too. */
const TUCKED = (l) => (l.endsWith(" baby, low") || (l.endsWith(" junior, low") && ACCESSORY_ART[l.split(" ")[0]].slot !== "neck")) && ["neck", "body", "feet"].includes(ACCESSORY_ART[l.split(" ")[0]].slot);
const cutWear = [], lost = [];
for (const species of SPECIES_IDS)
  for (const stage of STAGES.slice(1))
    for (const [pose, how] of Object.entries(HARD)) {
      const plain = drawPet({ species, stage }, how).px;
      for (const [id, { slot }] of Object.entries(ACCESSORY_ART)) {
        const p = drawPet({ species, stage, wear: { [slot]: id } }, how);
        if (touches(box(p))) cutWear.push(`${id} on ${species} ${stage}, ${pose} ${text(box(p))}`);
        // A champion already wears its laurel.
        if (!(id === "laurel" && stage === "champion") && p.px.filter((k, i) => k !== plain[i]).length < 3) lost.push(`${id} on ${species} ${stage}, ${pose}`);
      }
    }
ok(`all ${Object.keys(ACCESSORY_ART).length} outfits stay inside the picture in every pose`, cutWear);
ok("…and stay on", lost.filter((l) => !TUCKED(l)));

/* ---------- what it chooses to do ---------- */

const base = { stage: "adult", species: "golden", mood: "happy", hour: 14, glow: 60, progress: 0.2, ready: false, waiting: false, trained: false, resting: false, muddy: false };
const ids = (o) => L.momentsFor({ ...base, ...o }).map(([m]) => m);
const CALM = { asleep: ["twitch", "dream"], hungry: ["tummy"], sad: ["sigh", "look"], weak: [], leaving: [] };
const all = [];
for (const stage of STAGES) for (const mood of ["happy", "ok", "hungry", "sad", "weak", "leaving", "asleep"]) for (const hour of [3, 7, 14, 21]) for (const flag of [{}, { waiting: true }, { trained: true }, { resting: true }, { muddy: true }, { ready: true, progress: 1 }, { progress: 0.8 }]) all.push({ stage, mood: stage === "egg" ? "egg" : mood, hour, ...flag });
ok("every stage has at least three moments of its own", STAGES.filter((stage) => new Set([...ids({ stage, mood: stage === "egg" ? "egg" : "happy" }), ...ids({ stage, mood: stage === "egg" ? "egg" : "happy", progress: 0.9 })]).size < 3));
ok("a hungry, sad, weak or sleeping pet never does anything lively", all.filter((o) => CALM[o.mood] && ids(o).some((m) => !CALM[o.mood].includes(m))).map(text));
ok("every moment can be drawn", all.flatMap((o) => ids(o).filter((m) => !["go", "zoom", "dream"].includes(m) && !moveOf({ species: "pig", stage: o.stage }, m)?.frames.length).map((m) => `${o.stage} ${m}`)));
ok("signature moves start at junior", !ids({ stage: "baby" }).includes("signature") && ["junior", "adult", "champion"].every((stage) => ids({ stage }).includes("signature")));
ok("an egg gets livelier as it warms up, and waits to be opened", text(ids({ stage: "egg", mood: "egg" })) === text(["wiggle"]) && ids({ stage: "egg", mood: "egg", progress: 0.8 }).includes("tap") && L.restingAnim({ stage: "egg", mood: "egg", ready: true }) === "hatching");
ok("winds down before bed, stretches in the morning", STAGES.slice(1).filter((stage) => { const m = ids({ stage, hour: 21 }); return !m.includes("yawn") || ["zoom", "pounce", "victory", "warmup", "ball"].some((w) => m.includes(w)) || !ids({ stage, hour: 7 }).includes("stretch"); }));
ok("notices workouts, rest days, gifts and mud", ids({ trained: true }).includes("tailwag") && ids({ resting: true }).includes("laze") && ids({ waiting: true }).includes("glance") && ids({ muddy: true }).includes("shake"));
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const twice = [];
for (const stage of STAGES.slice(1)) for (let i = 0, last; i < 2000; i++) { const m = L.nextMoment({ ...base, stage }, last, rnd); if (m === last) twice.push(`${stage} ${m}`); last = m; }
ok("never the same moment twice in a row", twice);
const gaps = all.map((o) => L.gapMs({ ...base, ...o }, rnd) / 1000);
ok("moments come every 3 to 17 seconds", Math.min(...gaps) >= 2.8 && Math.max(...gaps) <= 17.1 ? [] : [`${Math.min(...gaps)}–${Math.max(...gaps)}`]);

/* ---------- tricks ---------- */

{
  const { TRICKS } = await load("data/petGoals.ts");
  const tricks = TRICKS.map((t) => t.id);
  const shows = (o) => ids({ ...o, tricks }).filter((m) => m.startsWith("trick:")).length;
  const adult = { species: "pig", stage: "adult" };
  ok("six tricks, each with a movement of its own that starts and ends standing", TRICKS.length !== 6 || new Set(TRICKS.map((t) => t.anim)).size !== 6 ? ["six"] : TRICKS.filter((t) => t.id !== "moonwalk" && ((f) => [f[0], f[f.length - 1]].some((x) => x.roll || (x.low ?? 0) > 1 || x.y))(moveOf(adult, t.anim).frames)).map((t) => t.id));
  ok("a trick is over in one to five seconds", TRICKS.filter((t) => lengthOf(adult, t.anim) < 1500 || lengthOf(adult, t.anim) > 5000).map((t) => `${t.id} ${lengthOf(adult, t.anim)}`));
  ok("it shows them only when it's happy, never on a rest day", ["ok", "hungry", "sad", "weak", "leaving", "asleep"].filter((mood) => shows({ mood })).concat(shows({}) === 6 ? [] : ["happy"], shows({ resting: true }) ? ["resting"] : [], shows({ stage: "egg", mood: "egg" }) ? ["egg"] : []));
  ok("no wild ones before bed", ids({ hour: 21, tricks }).filter((m) => ["trick:spin", "trick:dance", "trick:moonwalk"].includes(m)));
  const sum = (l) => l.reduce((s, [, w]) => s + w, 0);
  ok("one trick or six: about as much of its time", [1, 6].map((n) => sum(L.momentsFor({ ...base, tricks: tricks.slice(0, n) }).filter(([m]) => m.startsWith("trick:")))).filter((w) => Math.abs(w - 3) > 0.01));
  ok("a moonwalk slides backwards, and stays in the room", [-20, -5, 0, 12, 20].flatMap((x) => {
    const steps = L.trickSteps("moonwalk", x, [-20, 20]);
    const slide = steps.findIndex((s) => s.move === "moonwalk");
    const from = steps[slide - 1]?.to ?? x;
    return steps[slide].to < from - 20 && steps.every((s) => s.to === undefined || Math.abs(s.to) <= 20) ? [] : [`from ${x}: ${text(steps)}`];
  }));
}

/* ---------- toys ---------- */

const { TOYS } = await load("data/petToys.ts");
const CAT = await load("data/petCatalog.ts");
const { pieceBox } = await load("design-system/pixel/decor.ts");
const toys = Object.keys(TOYS);
ok(`all ${toys.length} toys are in the catalog and drawn, and every small one is played with`, [...toys.filter((id) => !CAT.decorById(id) || !DECOR_ART[id]), ...CAT.DECOR.filter((d) => ["toy", "sill"].includes(d.spot) && !TOYS[d.id]).map((d) => d.id)]);
ok("a pet that isn't well leaves them alone", ["hungry", "sad", "weak", "leaving", "asleep"].filter((mood) => ids({ mood, toys }).some((m) => m.startsWith("toy:"))));
ok("no wild ones before bed or on a rest day", [{ hour: 21 }, { resting: true }].flatMap((o) => ids({ ...o, toys }).filter((m) => TOYS[L.toyOf(m)]?.wild)));
{
  const list = L.momentsFor({ ...base, toys });
  const sum = (l) => l.reduce((s, [, w]) => s + w, 0);
  const part = sum(list.filter(([m]) => m.startsWith("toy:"))) / sum(list);
  ok("a room full of toys still leaves time for everything else", part > 0.2 && part < 0.45 ? [] : [part.toFixed(2)]);
}
const lost2 = [], apart = [];
const { yardFall, yardLayoutOf, yardLife } = await load("design-system/pixel/yard.ts");
for (const [w, h] of [[150, 170], [160, 200], [187, 260], [240, 200], [230, 300]]) for (const outside of [false, true]) {
  const l = (outside ? yardLayoutOf : layoutOf)(w, h);
  // What's made for outdoors stands in the yard only; everything else goes in both.
  for (const id of toys.filter((t) => outside || !CAT.decorById(t).outdoor)) for (const place of CAT.PLACES.filter((p) => l.places[p] && /^y/.test(p) === outside && CAT.spotOf(p) === CAT.decorById(id).spot)) for (const x of [-l.reach, 0, l.reach]) {
    const b = pieceBox(l, place, id);
    const spot = { x: Math.round(b.x + b.w / 2) - l.pet.x, y: place === "sill" ? 0 : b.y + b.h - l.pet.y, w: b.w, room: [16 - l.pet.x, l.w - 16 - l.pet.x] };
    const steps = L.toySteps(id, spot, { x, y: 0 });
    const how = `${id} on ${place}, ${w}×${h}`;
    let at = { x, y: 0 };
    for (const s of steps) {
      at = s.to ?? at;
      if (at.x < spot.room[0] || at.x > spot.room[1] || l.pet.y + at.y > h || l.pet.y + at.y < l.floor + 6) lost2.push(`${how} ${text(at)}`);
      if (!s.hidden) continue;
      // The toy in its paws starts exactly where the one in the room lies.
      const [f] = petFrames({ species: "pig", stage: "adult" }, s.move).frames;
      const pic = s.left ? { ...f, px: f.px.map((_, i) => f.px[Math.floor(i / f.w) * f.w + f.w - 1 - (i % f.w)]) } : f;
      const x0 = l.pet.x + at.x - SPRITE_W / 2, y0 = l.pet.y + at.y - (SPRITE_TOP + 42);
      const art = decorFrames2(id);
      // Mirrored, its pattern is too: only its outline has to match.
      if (art.px.some((k, i) => (k === "ink") && pic.px[(b.y - y0 + Math.floor(i / art.w)) * pic.w + b.x - x0 + (i % art.w)] !== "ink")) apart.push(how);
    }
  }
}
ok("the pet can get to every toy, on every spot, in rooms of every size", [...new Set(lost2)]);
ok("a toy it picks up doesn't jump", [...new Set(apart)]);

/* ---------- the room ---------- */

const WEATHER = ["clear", "partly", "cloudy", "fog", "rain", "storm", "snow"];
const differs = [], busy = [], still = [];
// A small phone, a tall one, and a wide window.
for (const night of [false, true]) for (const weather of WEATHER) for (const [w, h] of [[150, 170], [187, 260], [240, 200]]) {
  const look = { night, weather };
  const id = `${weather} ${night ? "night" : "day"} ${w}×${h}`;
  const room = layoutOf(w, h);
  const whole = drawHome(w, h, "wp-home", "fl-home", look);
  const live = drawHome(w, h, "wp-home", "fl-home", look);
  const layers = homeLife(room, look);
  for (const l of layers) {
    const frames = l.frames();
    const [first] = frames;
    // The light lies over the room and isn't part of the still picture; everything else starts as the still one shows it.
    if (l.id !== "light") first.px.forEach((k, i) => k && (live.px[(l.y + Math.floor(i / first.w)) * w + l.x + (i % first.w)] = k));
    if (new Set(frames.map((f) => f.px.join())).size < 2 && !(l.id === "light" && night)) still.push(`${id} ${l.id}`);
    if (l.x < 0 || l.y < 0 || l.x + first.w > w || l.y + first.h > h) differs.push(`${id} ${l.id} sticks out`);
  }
  const off = live.px.filter((k, i) => k !== whole.px[i]).length;
  if (off) differs.push(`${id}: ${off} pixels`);
  // The window counts as one, however much falls past it.
  if (new Set(layers.map((l) => (["sky", "rain", "snow"].includes(l.id) ? "window" : l.id))).size > 2) busy.push(id);
}
ok("the moving pieces fit the still room exactly", differs);
ok("…and each of them moves (moonlight lies still)", still);
ok("the room itself moves at most two things behind the pet", busy);
{
  const out = [], frozen = [];
  for (const night of [false, true]) for (const weather of WEATHER) for (const [w, h] of [[150, 170], [187, 260], [240, 200]]) {
    const l = yardLayoutOf(w, h), look = { night, weather };
    for (const x of [...yardLife(l, look), yardFall(l, look)].filter(Boolean)) {
      const frames = x.frames();
      const how = `${weather} ${night ? "night" : "day"} ${w}×${h} ${x.id}`;
      if (x.x < 0 || x.y < 0 || x.x + frames[0].w > w || x.y + frames[0].h > h) out.push(how);
      if (new Set(frames.map((f) => f.px.join())).size < 2) frozen.push(how);
    }
  }
  ok("what moves in the yard stays inside the picture", out);
  ok("…and does move", frozen);
}
ok("nothing flies past in bad weather", WEATHER.filter((weather) => !!passerBy(layoutOf(187, 260), { weather }) !== ["clear", "partly", "cloudy"].includes(weather)));

// A piece may have one small loop of its own (a clock hand, a fish, a flame, lights).
const lively = Object.entries(DECOR_ART).filter(([, a]) => (a.frames ?? 1) > 1).map(([id]) => id);
const { LIGHTS_ART, decorFrames } = await load("design-system/pixel/decor.ts");
const movers = [...lively, ...Object.entries(LIGHTS_ART).filter(([, a]) => (a.frames ?? 1) > 1).map(([id]) => id)];
const hasty = [], loud = [];
for (const id of movers) {
  const { ms, frames } = decorFrames(id, 150);
  if (ms < 240) hasty.push(`${id} ${ms}ms`);
  // How much of the piece changes from one frame to the next.
  const drawn = frames[0].px.filter(Boolean).length;
  const most = Math.max(...frames.map((f, i) => f.px.filter((k, j) => k !== frames[(i + 1) % frames.length].px[j]).length));
  // A pinwheel is all wheel: it turns slowly instead.
  if (most > drawn * 0.4 && id !== "yd-pinwheel") loud.push(`${id} ${Math.round((most / drawn) * 100)}%`);
}
ok(`${movers.length} room pieces move by themselves, each slower than the pet`, hasty);
ok("…and less than half of a piece changes at a time", loud);

/* ---------- stickers ---------- */
{
  const S = await load("design-system/pixel/stickers.ts");
  const { ITEM_ART } = await load("design-system/pixel/items.ts");
  const { STICKERS, PAGES } = await load("data/petGoals.ts");
  const { questsFor } = await load("lib/petGoals.ts");
  const art = S.STICKER_ART;
  ok("every sticker has a picture, and no picture is left over", [...STICKERS.filter((s) => !art[s.id]).map((s) => s.id), ...Object.keys(art).filter((id) => !STICKERS.some((s) => s.id === id))]);
  ok("…with a thing that's drawn, a different one on each", Object.entries(art).filter(([id, a]) => !ITEM_ART[a.thing] || Object.entries(art).some(([other, b]) => other !== id && b.thing === a.thing)).map(([id]) => id));
  ok("…and no two of a color on one page", PAGES.flatMap(({ id }) => { const backs = STICKERS.filter((s) => s.page === id).map((s) => art[s.id].back); return new Set(backs).size === backs.length ? [] : [id]; }));
  ok("pages hold three to six", PAGES.filter(({ id }) => { const n = STICKERS.filter((s) => s.page === id).length; return n < 3 || n > 6; }).map((p) => p.id));
  const cut = [];
  const alike = [];
  const gone = [];
  for (const species of SPECIES_IDS) for (const stage of ["baby", "junior", "adult", "champion"]) {
    const seen = new Map();
    for (const { id } of STICKERS) {
      const p = S.drawSticker(id, { species, stage }, 3);
      // The very top row belongs to nobody: something there means an ear or a horn goes on above it.
      if (p.px.slice(0, p.w).some(Boolean)) cut.push(`${species} ${stage} ${id}`);
      const key = p.px.join();
      if (seen.has(key)) alike.push(`${id} = ${seen.get(key)}`);
      seen.set(key, id);
      // At least a third of the badge's own color or the pet has to be there: nothing may cover it all.
      if (new Set(p.px).size < 8) gone.push(id);
    }
  }
  ok("no ear or horn is cut off at the top of a sticker", cut);
  ok("no two stickers look the same", [...alike, ...gone]);
  // Every quest of a season has a picture.
  const home = { id: "h", code: "", tz: "America/Los_Angeles", startedOn: "2026-12-07", members: ["a", "b"].map((id) => ({ id, name: id, joinedOn: "2026-12-07" })) };
  const none = new Set();
  for (const species of SPECIES_IDS) for (let i = 0; i < 40; i++) {
    const day = new Date(Date.UTC(2026, 11, 7 + i * 7)).toISOString().slice(0, 10);
    questsFor({ home: { ...home, id: species }, pet: { id: "p", species }, events: [], activity: [{ userId: "a", date: day, plan: "session", cat: i % 2 ? "long" : "easy", miles: 0, steps: 0 }, { userId: "b", date: day, plan: "session", cat: "easy", miles: 0, steps: 0 }] }, day, day).forEach((q) => ITEM_ART[q.icon] || none.add(q.icon));
  }
  ok("every quest has a picture", [...none]);
}

await srv.close();
console.log(fails ? `\n${fails} FAILED` : "\nAll passed");
process.exit(fails ? 1 : 0);
