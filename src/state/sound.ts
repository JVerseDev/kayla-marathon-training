import { useEffect } from "react";
import { REST, SOUNDS, quietTill, stepUp, type PetSound, type SoundId, type Who } from "../data/petSounds";
import { RATE, render } from "../lib/synth";
import { createStore } from "./store";

/**
 * Plays the pet's sounds (data/petSounds.ts). On unless this phone turned them off. Sound is only ever a bonus: when a browser
 * won't play it, everything here quietly does nothing.
 *
 * iPhones: sound may only start inside a tap, obeys the silent switch, mixes with music, and can get stuck after the app
 * was in the background. So the engine is made in a tap (`wake`), put to sleep with the page, and replaced when it stays stuck.
 */

/* ---------- on or off, remembered on this device ---------- */

const KEY = "sfm27.sound.v1";
const read = () => {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
};
const store = createStore(read());
export const useSoundOn = () => store.use();
export function setSound(on: boolean) {
  store.set(on);
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "off");
  } catch {
    /* storage blocked: on again next time */
  }
  if (on) wake();
  else hush();
}

/* ---------- the engine ---------- */

let ctx: AudioContext | undefined;
/** The engine says it's running but isn't: the next tap makes a new one. */
let stuck = false;
/** Screens that may make a sound right now. */
let listeners = 0;

/** Call inside a tap: makes the engine, or gets it going again. */
export function wake() {
  if (!store.get()) return;
  try {
    if (stuck || ctx?.state === "closed") {
      ctx?.close().catch(() => {});
      ctx = undefined;
      stuck = false;
    }
    if (!ctx) {
      // Respect the silent switch and leave other people's music alone.
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "ambient";
      ctx = new AudioContext();
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  } catch {
    ctx = undefined;
  }
}
/** Back from the background: does time still move in there? */
function checkUp() {
  const c = ctx;
  if (!c || !listeners || !store.get()) return;
  c.resume().catch(() => {});
  window.setTimeout(() => {
    const from = c.currentTime;
    window.setTimeout(() => {
      if (c === ctx && !document.hidden && c.currentTime === from) stuck = true;
    }, 250);
  }, 250);
}
const sleep = () => {
  // Cut off, not faded: a fade would freeze with the engine and finish when it wakes up.
  [...playing].forEach((p) => p.stop(true));
  ctx?.suspend().catch(() => {});
};
if (typeof document !== "undefined") {
  const tap = (e: Event) => {
    if (listeners || (e.target as Element | null)?.closest?.('a[href="#pet"]')) wake();
  };
  // Before anything on the page answers the tap, so its sound finds the engine running.
  for (const kind of ["click", "touchend", "keydown"]) window.addEventListener(kind, tap, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => (document.hidden ? sleep() : checkUp()));
}
/** For the pet's own screen: sound works while it's open and stops when it closes. */
export function useSounds() {
  useEffect(() => {
    listeners++;
    if (ctx && !document.hidden) ctx.resume().catch(() => {});
    return () => {
      // Another screen may be taking over in the same moment.
      if (!--listeners) window.setTimeout(() => !listeners && sleep(), 0);
    };
  }, []);
}

/* ---------- playing ---------- */

interface Playing {
  id: SoundId;
  /** The pet does one thing at a time; a game may do several. */
  pet: boolean;
  at: number;
  stop: (atOnce?: boolean) => void;
}
let playing: Playing[] = [];
const MOST = 4;
/** The same sound twice within this many ms is one sound. */
const TWICE = 45;
/** Quick fingers don't make it stutter: it finishes its word first. */
const TALK: SoundId[] = ["voice", "hush", "knock"];
const WORD = 260;
/** A tap that takes longer than this to be heard is better not heard. */
const LATE = 300;

const drawn = new Map<string, Float32Array>();
const turn = new Map<SoundId, number>();
/** Every version is made once, the first time it's needed. */
function samples(id: SoundId, who: Who) {
  const { parts, level, takes = 1 } = SOUNDS[id];
  const take = (turn.get(id) ?? -1) + 1;
  turn.set(id, take);
  const list = parts(who);
  const key = `${JSON.stringify(list)} ${take % takes}`;
  let x = drawn.get(key);
  if (!x) drawn.set(key, (x = render(list, level, take % takes)));
  return x;
}
/** Makes some sounds ahead of time, so a game never waits for one. */
export function prepare(ids: SoundId[], who: Who) {
  if (store.get()) for (const id of ids) for (let k = 0; k < (SOUNDS[id].takes ?? 1); k++) samples(id, who);
}

interface How {
  who: Who;
  /** For sounds that climb: how far up (`stepUp`). */
  step?: number;
  game?: boolean;
}
const nothing = () => {};
/** Plays a sound now. Returns a way to fade it out early. */
export function play(id: SoundId, { who, step, game }: How): () => void {
  if (!store.get() || !ctx || stuck || document.hidden) return nothing;
  const asked = performance.now();
  if (playing.some((p) => asked - p.at < (TALK.includes(id) && TALK.includes(p.id) ? WORD : p.id === id ? TWICE : 0))) return nothing;
  const c = ctx;
  let stopped = false;
  let end = (_atOnce?: boolean) => {
    stopped = true;
  };
  const start = () => {
    if (stopped || c.state !== "running" || performance.now() - asked > LATE) return;
    const x = samples(id, who);
    const buffer = c.createBuffer(1, x.length, RATE);
    buffer.getChannelData(0).set(x);
    const source = c.createBufferSource();
    const gain = c.createGain();
    source.buffer = buffer;
    const { vary = 0 } = SOUNDS[id];
    source.playbackRate.value = stepUp(id, step) * (1 + (Math.random() * 2 - 1) * vary);
    source.connect(gain).connect(c.destination);
    if (!game) playing.filter((p) => p.pet).forEach((p) => p.stop());
    while (playing.length >= MOST) playing[0].stop();
    const me: Playing = { id, pet: !game, at: asked, stop: (atOnce) => end(atOnce) };
    end = (atOnce) => {
      if (stopped) return;
      stopped = true;
      playing = playing.filter((p) => p !== me);
      if (atOnce) gain.disconnect();
      gain.gain.setTargetAtTime(0, c.currentTime, 0.02);
      source.stop(c.currentTime + 0.12);
    };
    source.onended = () => {
      stopped = true;
      playing = playing.filter((p) => p !== me);
      gain.disconnect();
    };
    playing.push(me);
    lastSound = asked;
    source.start();
  };
  try {
    if (c.state === "running") start();
    else c.resume().then(start, nothing);
  } catch {
    /* no sound this time */
  }
  return () => end();
}
/** Fades out everything. */
export const hush = () => [...playing].forEach((p) => p.stop());

/* ---------- by itself ---------- */

let lastSound = -Infinity;
let ownAgain = 0;
/** The pet does something by itself: now and then that can be heard. */
export function playOwn(id: PetSound, who: Who): () => void {
  const now = performance.now();
  if (now < ownAgain || now - lastSound < REST.after * 1000 || ctx?.state !== "running") return nothing;
  ownAgain = quietTill(now);
  return play(id, { who });
}
