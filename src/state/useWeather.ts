import { useCallback, useEffect, useSyncExternalStore } from "react";
import { SF, fetchWeather, locate, type Weather } from "../lib/weather";
import { createStore } from "./store";

export type WeatherState = { status: "loading" } | { status: "ready"; weather: Weather } | { status: "error" };

/** Refresh at most this often (on mount / tab refocus). */
const STALE_MS = 30 * 60 * 1000;

const store = createStore<WeatherState>({ status: "loading" });
let fetchedAt = 0;
let inflight: Promise<void> | null = null;

function load(force = false) {
  if (inflight || (!force && Date.now() - fetchedAt < STALE_MS && store.get().status === "ready")) return;
  if (store.get().status !== "ready") store.set({ status: "loading" });
  inflight = (async () => {
    try {
      const here = await locate();
      const w = here ? await fetchWeather(here.lat, here.lon, "near you") : await fetchWeather(SF.lat, SF.lon, SF.place);
      store.set({ status: "ready", weather: w });
      fetchedAt = Date.now();
    } catch {
      // Keep showing the last good reading if there is one.
      if (store.get().status !== "ready") store.set({ status: "error" });
    } finally {
      inflight = null;
    }
  })();
}

/** Current weather for the greeting. Shared across mounts; kept in memory only. */
export function useWeather() {
  const state = useSyncExternalStore(store.subscribe, store.get);
  useEffect(() => {
    load();
    const on = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  const retry = useCallback(() => load(true), []);
  return { state, retry };
}
