// Measures every sound the pet and its games make: loudness, length, pitch, clicks, and how often the pet is heard by itself.
// Run: npm test. `node scripts/test-pet-sounds.mjs list` also prints a line per sound; `wav <folder>` saves them all to listen to.
import { createServer } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const srv = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const load = (p) => srv.ssrLoadModule("/src/" + p);
const { RATE, CEILING, render, loudness, lengthOfSound } = await load("lib/synth.ts");
const S = await load("data/petSounds.ts");
const { moveOf } = await load("design-system/pixel/motion.ts");
const { SPECIES_IDS } = await load("design-system/pixel/species.ts");
const L = await load("lib/petLife.ts");

let fails = 0;
/** `bad`: what went wrong, one line each. */
const ok = (name, bad) => {
  const list = Array.isArray(bad) ? bad : bad ? [] : [""];
  if (list.length) fails++;
  console.log(list.length ? "FAIL" : "ok  ", name, list.length ? `(${list.length}) ` + list.slice(0, 12).join("; ") : "");
};

/* ---------- measuring ---------- */

/** Energy per frequency, over the whole sound. */
function spectrum(x) {
  const n = 2048;
  const out = new Float64Array(n / 2);
  for (let from = 0; from < x.length; from += n / 2) {
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = (x[from + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) [re[i], re[j]] = [re[j], re[i]];
    }
    for (let len = 2; len <= n; len <<= 1)
      for (let i = 0; i < n; i += len)
        for (let k = 0; k < len / 2; k++) {
          const [c, s] = [Math.cos((-2 * Math.PI * k) / len), Math.sin((-2 * Math.PI * k) / len)];
          const [a, b] = [i + k, i + k + len / 2];
          const [r, m] = [re[b] * c - im[b] * s, re[b] * s + im[b] * c];
          (re[b] = re[a] - r), (im[b] = im[a] - m), (re[a] += r), (im[a] += m);
        }
    for (let i = 0; i < n / 2; i++) out[i] += re[i] ** 2 + im[i] ** 2;
  }
  return out;
}
const hzOf = (i) => (i * RATE) / 2048;
function measure(x) {
  const s = spectrum(x);
  const all = s.reduce((a, b) => a + b, 0);
  const share = (lo, hi) => s.reduce((a, b, i) => a + (hzOf(i) >= lo && hzOf(i) < hi ? b : 0), 0) / all;
  let top = 0;
  s.forEach((v, i) => v > s[top] && (top = i));
  let peak = 0;
  let step = 0;
  let sum = 0;
  x.forEach((v, i) => {
    peak = Math.max(peak, Math.abs(v));
    if (i) step = Math.max(step, Math.abs(v - x[i - 1]));
    sum += v * v;
  });
  // Where the middle of the energy lies.
  let mid = 0;
  for (let run = 0; run < all / 2; mid++) run += s[mid];
  return { peak, step, loud: loudness(x), high: share(3200, 12000), low: share(0, 250), top: hzOf(top), mid: hzOf(mid), secs: x.length / RATE, ends: Math.max(Math.abs(x[0]), Math.abs(x[x.length - 1])) };
}
/** Seconds at which something starts to sound: louder than a fifth of the loudest moment after a softer one. */
function starts(x) {
  const n = Math.round(RATE * 0.01);
  const e = Array.from({ length: Math.floor(x.length / n) }, (_, i) => Math.sqrt(x.slice(i * n, i * n + n).reduce((a, v) => a + v * v, 0) / n));
  const most = Math.max(...e);
  return e.flatMap((v, i) => (v > most * 0.2 && (e[i - 1] ?? 0) < most * 0.2 ? [i * 0.01] : []));
}

const STAGES = ["baby", "junior", "adult", "champion"];
const adult = { species: "golden", stage: "adult" };
/** These depend on who is speaking. */
const PERSONAL = ["voice", "hush", "named", "hatching"];
const SIZED = ["nope", "yawn", "stretch", "hiccup", "sigh"];
const ids = Object.keys(S.SOUNDS);
const everyone = SPECIES_IDS.flatMap((species) => STAGES.map((stage) => ({ species, stage })));
const t0 = performance.now();
const all = ids.flatMap((id) => {
  const who = PERSONAL.includes(id) ? everyone : SIZED.includes(id) ? STAGES.map((stage) => ({ species: "golden", stage })) : [adult];
  return who.flatMap((w) =>
    Array.from({ length: S.SOUNDS[id].takes ?? 1 }, (_, take) => {
      const x = render(S.SOUNDS[id].parts(w), S.SOUNDS[id].level, take);
      return { id, w, take, x, name: who.length > 1 ? `${id} ${w.species} ${w.stage}` : id, level: S.SOUNDS[id].level, ...measure(x) };
    }),
  );
});
const made = performance.now() - t0;
const one = (id, w = adult) => all.find((s) => s.id === id && s.w.stage === w.stage && (s.w.species === w.species || !PERSONAL.includes(id)));

if (process.argv[2] === "wav") {
  const dir = process.argv[3];
  mkdirSync(dir, { recursive: true });
  for (const s of all) {
    if (s.take) continue;
    const b = Buffer.alloc(44 + s.x.length * 2);
    b.write("RIFF", 0), b.writeUInt32LE(36 + s.x.length * 2, 4), b.write("WAVEfmt ", 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(1, 22), b.writeUInt32LE(RATE, 24), b.writeUInt32LE(RATE * 2, 28), b.writeUInt16LE(2, 32), b.writeUInt16LE(16, 34), b.write("data", 36), b.writeUInt32LE(s.x.length * 2, 40);
    s.x.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), 44 + i * 2));
    writeFileSync(`${dir}/${s.name.replaceAll(" ", "-")}.wav`, b);
  }
}
if (process.argv[2]) for (const s of all.filter((x) => !x.take)) console.log(`     ${s.name.padEnd(26)} ${s.secs.toFixed(2)}s  ${s.loud.toFixed(1)} dB (asked ${s.level})  peak ${s.peak.toFixed(2)}  loudest at ${s.top.toFixed(0)} Hz, middle ${s.mid.toFixed(0)}  above 3.2k ${(s.high * 100).toFixed(1)}%  below 250 ${(s.low * 100).toFixed(0)}%`);

/* ---------- every sound ---------- */

const LONG = { growing: 4.2, hatching: 6.2, tune: 2.4, bye: 4.8, bath: 2.8, eat: 2.1, yum: 2.7, named: 1.6, bell: 1, home: 1.3, yawn: 1.6, sigh: 1.5, hiccup: 1.4, tap: 1.5, stretch: 1.2, tummy: 1.1, wind: 1, gift: 0.9, best: 1.2, end: 1, meet: 1, gather: 1.6, party: 2.7, newyear: 2.2, finish: 1.9 };
const list = (test, say) => all.filter(test).map((s) => `${s.name}: ${say(s)}`);
ok("every sound can be made", all.filter((s) => s.x.some((v) => !Number.isFinite(v)) || s.peak < 0.01).map((s) => s.name));
ok("no sound is longer than it should be", list((s) => s.secs > (LONG[s.id] ?? 0.72), (s) => s.secs.toFixed(2) + "s"));
ok("never distorts", list((s) => s.peak > CEILING + 0.001, (s) => s.peak.toFixed(2)));
ok("starts and ends in silence, so nothing clicks", list((s) => s.ends > 0.004, (s) => s.ends.toFixed(4)));
ok("no jumps in the middle either", list((s) => !S.SOUNDS[s.id].parts(s.w).some((p) => p.air || p.breath) && s.step > s.peak * 0.75, (s) => (s.step / s.peak).toFixed(2)));
ok("as loud as asked for, never louder", list((s) => Math.abs(s.loud - s.level) > 0.1 && !(s.loud < s.level && s.peak > CEILING - 0.01), (s) => `${s.loud.toFixed(1)}, asked for ${s.level}`));
ok("quiet: well under music", list((s) => s.loud > -19, (s) => s.loud.toFixed(1)));
ok("nothing shrill", list((s) => s.high > 0.1 || s.top > 2300, (s) => `${(s.high * 100).toFixed(0)}% above 3200 Hz, loudest at ${s.top.toFixed(0)}`));
ok("nothing a phone's little speaker can't play", list((s) => s.low > 0.45 || s.mid < 220, (s) => `${(s.low * 100).toFixed(0)}% below 250 Hz`));
ok("all of them together take no time to make", made / all.length < 60);
ok("noises have a second version that is really different", ids.filter((id) => S.SOUNDS[id].takes > 1 && !["voice"].includes(id)).filter((id) => {
  const [a, b] = all.filter((s) => s.id === id);
  return a.x.every((v, i) => Math.abs(v - b.x[i]) < 1e-3);
}));

/* ---------- voices ---------- */

/** The pitch an ear would hear at the loudest moment: how soon the wave repeats itself. */
function heard({ x }) {
  const n = Math.round(RATE * 0.03);
  let at = 0;
  let most = 0;
  for (let i = 0; i + n * 2 < x.length; i += 60) {
    let e = 0;
    for (let k = 0; k < n; k += 4) e += x[i + k] ** 2;
    if (e > most) (most = e), (at = i);
  }
  const alike = (lag) => {
    let [ab, aa, bb] = [0, 0, 0];
    for (let k = 0; k < n; k++) (ab += x[at + k] * x[at + k + lag]), (aa += x[at + k] ** 2), (bb += x[at + k + lag] ** 2);
    return ab / Math.sqrt(aa * bb + 1e-12);
  };
  const lags = Array.from({ length: Math.floor(RATE / 130) - 10 }, (_, i) => alike(i + 10));
  const best = Math.max(...lags.slice(1, -1).filter((v, i) => v > lags[i] && v >= lags[i + 2]));
  return RATE / (10 + lags.findIndex((v, i) => i && v > best * 0.88 && v > lags[i - 1] && v >= (lags[i + 1] ?? 0)));
}
const pitch = (w) => Math.max(...S.SOUNDS.voice.parts(w).flatMap((p) => p.say ?? p.hz));
ok("every animal's voice gets deeper as it grows", SPECIES_IDS.filter((species) => STAGES.some((stage, i) => i && pitch({ species, stage }) > pitch({ species, stage: STAGES[i - 1] }) * 0.9) || heard(one("voice", { species, stage: "champion" })) > heard(one("voice", { species, stage: "baby" })) * 0.75).map((s) => `${s}: ${STAGES.map((stage) => heard(one("voice", { species: s, stage })).toFixed(0)).join(" ")}`));
console.log("     heard pitch, baby to champion: " + SPECIES_IDS.map((s) => `${s} ${STAGES.map((stage) => heard(one("voice", { species: s, stage })).toFixed(0)).join("-")}`).join(", "));
ok("eight different voices", (() => {
  const each = SPECIES_IDS.map((species) => ({ species, ...one("voice", { species, stage: "adult" }) }));
  const far = (a, b) => Math.abs(Math.log2(a.top / b.top)) + Math.abs(Math.log2(a.mid / b.mid)) + Math.abs(Math.log2(a.secs / b.secs)) + Math.abs(starts(a.x).length - starts(b.x).length) * 0.5;
  return each.flatMap((a, i) => each.slice(i + 1).filter((b) => far(a, b) < 0.45).map((b) => `${a.species} and ${b.species} (${far(a, b).toFixed(2)})`));
})());
ok("a pet that's had enough answers shorter and softer", everyone.filter((w) => one("hush", w).secs > one("voice", w).secs * 0.75 || one("hush", w).loud > one("voice", w).loud - 2).map((w) => w.species + " " + w.stage));

/** How much of it repeats itself, 0–1, at its roughest moment that you can still hear: a hum is 1, static is near 0. */
function smooth({ x }) {
  const n = Math.round(RATE * 0.025);
  const loud = (i) => Math.sqrt(x.slice(i, i + n).reduce((a, v) => a + v * v, 0) / n);
  const spots = Array.from({ length: Math.floor((x.length - n * 2) / n) }, (_, i) => i * n);
  const most = Math.max(...spots.map(loud));
  return Math.min(...spots.filter((i) => loud(i) > most * 0.3).map((i) => {
    let best = 0;
    for (let lag = 14; lag < RATE / 90; lag++) {
      let [ab, aa, bb] = [0, 0, 0];
      for (let k = 0; k < n; k++) (ab += x[i + k] * x[i + k + lag]), (aa += x[i + k] ** 2), (bb += x[i + k + lag] ** 2);
      best = Math.max(best, ab / Math.sqrt(aa * bb + 1e-12));
    }
    return best;
  }));
}
const soft = ["sigh", "yawn", "stretch", "hiccup"].flatMap((id) => STAGES.map((stage) => [`${id} ${stage}`, smooth(one(id, { species: "golden", stage }))]));
console.log("     how smooth, 0 to 1: " + soft.map(([n, v]) => `${n} ${v.toFixed(2)}`).join(", "));
ok("what it does by itself is smooth, never static", soft.filter(([n, v]) => v < (n.startsWith("sigh") ? 0.9 : 0.5)).map(([n, v]) => `${n} ${v.toFixed(2)}`));

/* ---------- in time with what you see ---------- */

/** Seconds at which `anim` shows a frame that passes `test`, first frame of each stretch. */
const when = (anim, test) => {
  const { ms, frames } = moveOf(adult, anim);
  return frames.flatMap((f, i) => (test(f) && !(i && test(frames[i - 1])) ? [(i * ms) / 1000] : []));
};
const near = (a, b, by = 0.045) => a.length === b.length && a.every((t, i) => Math.abs(t - b[i]) <= by);
const both = (a, b) => `${a.map((t) => t.toFixed(2)).join(" ")} against ${b.map((t) => t.toFixed(2)).join(" ")}`;
const chews = when("eat", (f) => f.mouth === "chew");
ok("four crunches, one for each chew", near(S.CHEWS, chews, 0.001) ? [] : [both(S.CHEWS, chews)]);
const wet = moveOf(adult, "bath").frames.flatMap((f, i) => (f.prop ? [(i * moveOf(adult, "bath").ms) / 1000] : []));
ok("a splash for every shake", near(S.SHAKES, wet, 0.001) ? [] : [both(S.SHAKES, wet)]);
{
  const { HATCH, hatchAt } = await load("design-system/pixel/hatch.ts");
  const energy = (x, from, to) => x.slice(Math.max(0, Math.round(from * RATE)), Math.round(to * RATE)).reduce((a, v) => a + v * v, 0) / (to - from);
  const moments = Object.entries({ "second crack": HATCH.cracks[1], "third crack": HATCH.cracks[2], lid: HATCH.lid, pop: HATCH.pop, "first word": HATCH.word, "out it hops": HATCH.out });
  ok("hatching: every moment is heard when it's seen", SPECIES_IDS.flatMap((species) => {
    const { x } = one("hatching", { species, stage: "baby" });
    return moments.filter(([, f]) => energy(x, hatchAt(f), hatchAt(f) + 0.15) < 2 * energy(x, hatchAt(f) - 0.08, hatchAt(f))).map(([name]) => `${species}: ${name}`);
  }));
  ok("hatching: over before the tune starts", everyone.filter((w) => lengthOfSound(S.SOUNDS.hatching.parts(w)) > hatchAt(HATCH.end) + 0.05).map((w) => w.species + " " + w.stage));
}
const has = (id) => (f) => [f.prop].flat().some((p) => p?.id === id);
const seen = { hiccup: when("hiccup", has("hic")), tap: moveOf({ species: "golden", stage: "egg" }, "tap").frames.flatMap((f, i, a) => (has("tap")(f) && !(i && has("tap")(a[i - 1])) ? [(i * 120) / 1000] : [])) };
for (const id of ["hiccup", "tap"]) ok(`${id}: heard when it's seen`, near(starts(one(id).x), seen[id]) ? [] : [both(starts(one(id).x), seen[id])]);
for (const [id, test] of [["yawn", (f) => f.mouth === "open"], ["stretch", (f) => f.mouth === "open"], ["sigh", has("puff")], ["tummy", has("rumble")]]) {
  const heard = starts(one(id).x)[0];
  const [from] = when(id, test);
  ok(`${id}: starts when it's seen`, Math.abs(heard - from) < 0.16 ? [] : [`${heard.toFixed(2)} against ${from.toFixed(2)}`]);
}
ok("no own sound outlasts its movement", Object.entries(S.OWN).filter(([anim, id]) => {
  const w = { species: "golden", stage: anim === "tap" ? "egg" : "adult" };
  return lengthOfSound(S.SOUNDS[id].parts(w)) > (moveOf(w, anim).ms * moveOf(w, anim).frames.length) / 1000 + 0.05;
}).map(([a]) => a));

/* ---------- by itself ---------- */

ok("much quieter by itself than when you touch it", Object.values(S.OWN).filter((id) => one(id).loud > one("voice").loud - 8));
/** One day of a pet nobody touches, as state/sound.ts would let it be heard. */
function day(life, hours, seed) {
  let n = seed;
  const rnd = () => ((n = (n * 48271) % 2147483647) / 2147483647);
  let [t, till, last] = [0, 0, undefined];
  const heard = [];
  while (t < hours * 3.6e6) {
    t += L.gapMs(life, rnd);
    last = L.nextMoment(life, last, rnd);
    if (last && S.OWN[last] && t >= till) heard.push(t), (till = S.quietTill(t, rnd));
    t += 2000;
  }
  return heard;
}
const life = { stage: "adult", species: "golden", mood: "happy", hour: 14, glow: 60, progress: 0.5, ready: false, waiting: false, trained: true, resting: false, muddy: false };
const kinds = {
  baby: { ...life, stage: "baby" },
  junior: { ...life, stage: "junior" },
  adult: life,
  champion: { ...life, stage: "champion" },
  hungry: { ...life, mood: "hungry" },
  sad: { ...life, mood: "sad" },
  "before bed": { ...life, hour: 21 },
  egg: { ...life, stage: "egg", progress: 0.8 },
};
const days = Object.entries(kinds).map(([name, l]) => [name, day(l, 14, 7)]);
ok("never heard more than once a minute", days.filter(([, h]) => h.some((t, i) => i && t - h[i - 1] < 60000)).map(([n]) => n));
ok("an ordinary pet is heard less than every other minute", days.filter(([n, h]) => !["hungry", "egg"].includes(n) && h.length / 14 > 32).map(([n, h]) => `${n}: ${(h.length / 14).toFixed(0)} an hour`));
ok("silent asleep, weak, or with its bag packed", ["asleep", "weak", "leaving"].filter((mood) => day({ ...life, mood }, 14, 3).length));
console.log("     heard by itself, times an hour: " + days.map(([n, h]) => `${n} ${(h.length / 14).toFixed(0)}`).join(", "));

/* ---------- notes ---------- */

ok("treats climb note by note, then stay in reach", (() => {
  const steps = Array.from({ length: 40 }, (_, i) => S.climb(i));
  return steps.slice(1, 6).every((v, i) => v > steps[i]) && steps.every((v) => v <= S.note(6)) && steps.slice(6).every((v, i) => v !== steps[i + 5]);
})());
ok("Copycat: four notes that are easy to tell apart", [0, 1, 2, 3].map((m) => S.stepUp("move", m)).every((v, i, a) => !i || v / a[i - 1] > 1.18));

await srv.close();
console.log(fails ? `\n${fails} FAILED` : `\nAll ${ids.length} sounds are fine`);
process.exit(fails ? 1 : 0);
