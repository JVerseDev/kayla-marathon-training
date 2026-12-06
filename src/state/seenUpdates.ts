import { createStore } from "./store";

/**
 * Developer notes already dismissed on THIS device (localStorage `sfm27.updates.seen.v1`).
 * Per device on purpose: testing someone's account on another computer must not hide the
 * notes from them. Each note pops up once per device; all notes stay listed in the Kayla tab.
 */
const KEY = "sfm27.updates.seen.v1";

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

const store = createStore<string[]>(read());

export const useSeenUpdates = () => store.use();

export function markUpdatesSeen(ids: string[]) {
  const seen = store.get();
  const next = [...new Set([...seen, ...ids])];
  if (next.length === seen.length) return;
  store.set(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: it'll show again next visit, which is harmless */
  }
}
