import { iso } from "../lib/dates";
import { createStore } from "./store";

/**
 * What this device has already shown in the feed. Per device, like the developer notes, so looking at someone's account on
 * another phone doesn't clear their dot. `from`: the first day the feed was here; anything older was never news.
 */
const KEY = "sfm27.feed.seen.v1";
const KEEP = 400;
interface Seen {
  from: string;
  ids: string[];
}
function read(): Seen {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && typeof v.from === "string" && Array.isArray(v.ids)) return v;
  } catch {
    /* starts fresh below */
  }
  const fresh = { from: iso(new Date()), ids: [] };
  write(fresh);
  return fresh;
}
function write(v: Seen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage blocked: the dot may come back next visit, which is harmless */
  }
}
const store = createStore<Seen>(read());

export const useSeenFeed = () => store.use();
export const isNews = (seen: Seen, x: { id: string; day: string }) => x.day >= seen.from && !seen.ids.includes(x.id);
export function markFeedSeen(ids: string[]) {
  const s = store.get();
  const more = ids.filter((id) => !s.ids.includes(id));
  if (!more.length) return;
  const next = { ...s, ids: [...s.ids, ...more].slice(-KEEP) };
  store.set(next);
  write(next);
}
