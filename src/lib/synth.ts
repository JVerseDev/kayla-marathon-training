import { seeded } from "./seeded";

/**
 * Turns a written-down sound into samples, the way pixel/render.ts turns poses into pictures. No speakers and no browser
 * in here, so `npm test` can measure every sound. The sounds themselves are in data/petSounds.ts.
 */

/** Samples per second. Nothing here goes above 6 kHz, so this is plenty. */
export const RATE = 24000;

interface When {
  /** Seconds from the start of the sound, and how long this part lasts. */
  at?: number;
  len: number;
  /** Loudness next to the other parts of the same sound. 1 unless told otherwise. */
  vol?: number;
}
/** A note. Two or more pitches glide from one to the next. */
export interface Tone extends When {
  hz: number | number[];
  /** `round` is a soft mallet, `chip` the mellow beep of an old handheld, `sine` a whistle or a bubble. */
  wave?: "round" | "chip" | "sine";
  /** Rings out (the normal way), or stays up until the end. */
  hold?: boolean;
  /** Trembles this many times a second, by this share of the pitch, fading out when `settle` is set. */
  wobble?: [perSecond: number, share: number];
  settle?: boolean;
}
/** Air: crunches, splashes, wind. Only what lies between `low` and `high` comes through. */
export interface Air extends When {
  air: [low: number, high: number];
  /** Swells in and out instead of starting at once. */
  swell?: boolean;
}
/** A voice: a buzz, shaped by a mouth that opens and closes. */
export interface Voice extends When {
  /** Pitch from start to end. */
  say: number[];
  /** The two loudest places in the mouth from start to end, in Hz: [closed "mm" 250/900, "oo" 350/800, "oh" 500/900, "ah" 750/1200, "ee" 300/2200]. */
  mouth: Array<[number, number]>;
  /** A snort: how strongly it flutters, 0–1. */
  snort?: number;
  /** Breath mixed in, 0–1. */
  breath?: number;
  wobble?: [perSecond: number, share: number];
}
export type Part = Tone | Air | Voice;

/** Where `list` is at `t` (0–1), walking evenly from one value to the next. */
const along = (list: number[], t: number) => {
  const p = Math.min(0.9999, Math.max(0, t)) * (list.length - 1);
  const i = Math.floor(p);
  return list.length === 1 ? list[0] : list[i] + (list[i + 1] - list[i]) * (p - i);
};
/** No sound may start or stop at once: that's a click. */
const IN = 0.004;
const OUT = 0.012;
const edge = (t: number, len: number, up = IN, down = OUT) => Math.min(1, t / up, Math.max(0, len - t) / down);

/** Overtones: [times the pitch, how loud, how much faster they fade]. */
const WAVES: Record<NonNullable<Tone["wave"]>, Array<[number, number, number]>> = {
  sine: [[1, 1, 1]],
  round: [[1, 1, 1], [2, 0.16, 1.7], [4, 0.1, 3.2]],
  chip: [[1, 1, 1], [3, 0.24, 1.2], [5, 0.08, 1.5]],
};

function tone(out: Float32Array, p: Tone) {
  const from = Math.round((p.at ?? 0) * RATE);
  const n = Math.round(p.len * RATE);
  const list = typeof p.hz === "number" ? [p.hz] : p.hz;
  const over = WAVES[p.wave ?? "round"];
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const k = i / n;
    let hz = along(list, k);
    if (p.wobble) hz *= 1 + Math.sin(2 * Math.PI * p.wobble[0] * t) * p.wobble[1] * (p.settle ? 1 - k : 1);
    phase += hz / RATE;
    let v = 0;
    for (const [m, loud, fade] of over) if (hz * m < 5200) v += Math.sin(2 * Math.PI * phase * m) * loud * (p.hold ? 1 : Math.exp(-4.2 * k * fade));
    out[from + i] += v * edge(t, p.len, IN, p.hold ? p.len * 0.3 : OUT) * (p.vol ?? 1);
  }
}

/** Lets through what's between `low` and `high`: gently at the bottom, firmly at the top, so nothing hisses. */
function air(out: Float32Array, p: Air, seed: string) {
  const from = Math.round((p.at ?? 0) * RATE);
  const n = Math.round(p.len * RATE);
  const [lo, hi] = p.air.map((hz) => 1 - Math.exp((-2 * Math.PI * hz) / RATE));
  // One roll picks the noise; after that it's a plain random walk, which is much quicker.
  let r = Math.floor(seeded(seed) * 2147483646) + 1;
  let [a, b, e, c, d] = [0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    r = (r * 48271) % 2147483647;
    const white = (r / 2147483647) * 2 - 1;
    a += (white - a) * hi;
    b += (a - b) * hi;
    e += (b - e) * hi;
    c += (e - c) * lo;
    d += (c - d) * lo;
    const t = i / RATE;
    const k = i / n;
    const shape = p.swell ? Math.sin(Math.PI * k) ** 1.5 : Math.exp(-4.5 * k) * edge(t, p.len, 0.002);
    // Rounds off the spikes: a crunch, not a crackle.
    out[from + i] += Math.tanh((e - d) * 5) * 0.7 * shape * (p.vol ?? 1);
  }
}

const near = (hz: number, mid: number, wide: number) => 1 / (1 + ((hz - mid) / wide) ** 2);
function voice(out: Float32Array, p: Voice, seed: string) {
  const from = Math.round((p.at ?? 0) * RATE);
  const n = Math.round(p.len * RATE);
  const f1 = p.mouth.map((m) => m[0]);
  const f2 = p.mouth.map((m) => m[1]);
  const top = Math.floor(4200 / Math.min(...p.say));
  const loud = new Float32Array(top + 1);
  let r = Math.floor(seeded(seed) * 2147483646) + 1;
  let phase = 0;
  let puff = 0;
  let soft = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const k = i / n;
    let hz = along(p.say, k);
    if (p.wobble) hz *= 1 + Math.sin(2 * Math.PI * p.wobble[0] * t) * p.wobble[1];
    phase += hz / RATE;
    // The mouth moves slowly: looking every few samples is enough.
    if (i % 48 === 0) {
      const [a, b] = [along(f1, k), along(f2, k)];
      for (let m = 1; m <= top; m++) loud[m] = m * hz > 4200 ? 0 : (near(m * hz, a, 110) + 0.55 * near(m * hz, b, 170) + 0.04) / Math.sqrt(m);
    }
    let v = 0;
    for (let m = 1; m <= top; m++) if (loud[m]) v += Math.sin(2 * Math.PI * phase * m) * loud[m];
    if (p.breath) {
      r = (r * 48271) % 2147483647;
      puff += ((r / 2147483647) * 2 - 1 - puff) * 0.3;
      soft += (puff - soft) * 0.3;
      v = v * (1 - p.breath) + soft * p.breath * 2.6;
    }
    if (p.snort) v *= 1 - p.snort * (0.5 + 0.5 * Math.sin(2 * Math.PI * 38 * t));
    out[from + i] += v * edge(t, p.len, Math.min(0.03, p.len * 0.2), p.len * 0.35) * (p.vol ?? 1);
  }
}

export const lengthOfSound = (parts: Part[]) => Math.max(...parts.map((p) => (p.at ?? 0) + p.len));

/**
 * How loud a sound seems: its loudest tenth of a second, leaving out the low rumble that neither a phone nor an ear makes much of.
 * In decibels; 0 is as loud as it goes.
 */
export function loudness(samples: Float32Array): number {
  const cut = 1 - Math.exp((-2 * Math.PI * 380) / RATE);
  const span = RATE / 10;
  let [low, sum, most] = [0, 0, 0];
  const sq = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    low += (samples[i] - low) * cut;
    sq[i] = (samples[i] - low) ** 2;
    sum += sq[i] - (i >= span ? sq[i - span] : 0);
    if (sum > most) most = sum;
  }
  return 10 * Math.log10(most / span + 1e-12);
}

/** No sample goes higher than this, however short the sound: a sharp little spike would make you jump. */
export const CEILING = 0.5;

/** Draws the whole sound at the loudness asked for, so no sound can be too loud by accident. `take`: another roll of the noise. */
export function render(parts: Part[], level: number, take = 0): Float32Array {
  const out = new Float32Array(Math.ceil(lengthOfSound(parts) * RATE) + 1);
  parts.forEach((p, i) => ("say" in p ? voice(out, p, `v${i}#${take}`) : "air" in p ? air(out, p, `a${i}#${take}`) : tone(out, p)));
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  // Short, spiky sounds hit the ceiling before they're loud enough: they stay a little quieter instead of distorting.
  const gain = Math.min(10 ** ((level - loudness(out)) / 20), CEILING / (peak || 1));
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  return out;
}
