import { useSyncExternalStore } from "react";

/**
 * Tiny persistent store on localStorage. `ok` is false when storage is blocked
 * (private mode, quota): the data then lives only until the tab closes.
 */
export function createStore<T>(key: string, initial: T) {
  let state: T = initial;
  let ok = true;
  try {
    const raw = localStorage.getItem(key);
    if (raw) state = JSON.parse(raw) ?? initial;
  } catch {
    ok = false;
  }
  const subs = new Set<() => void>();
  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      ok = true;
    } catch {
      ok = false;
    }
  };
  return {
    get: () => state,
    isPersisted: () => ok,
    set(next: T) {
      state = next;
      persist();
      subs.forEach((f) => f());
      return ok;
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => subs.delete(f);
    },
    use(): T {
      return useSyncExternalStore(this.subscribe, this.get);
    },
  };
}
