import { useSyncExternalStore } from "react";

/**
 * Tiny in-memory store. Supabase is the source of truth: stores are filled by
 * `loadAll` (state/log.ts) and written back through the sync queue (state/sync.ts).
 */
export function createStore<T>(initial: T) {
  let state: T = initial;
  const subs = new Set<() => void>();
  const store = {
    get: () => state,
    set(next: T) {
      state = next;
      subs.forEach((f) => f());
    },
    reset() {
      store.set(initial);
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    use(): T {
      return useSyncExternalStore(store.subscribe, store.get);
    },
  };
  return store;
}
