import type { Activity, Boost, Home, PetEvent, PetRow } from "../lib/pet";
import { DEMO } from "../lib/mode";
import { createStore } from "./store";

/** Raw pet data as stored. Everything shown on screen is worked out from it by `petState` (lib/pet.ts). */
export interface PetData {
  /** none = no home yet · off = the pet tables aren't in Supabase yet. */
  status: "loading" | "none" | "ready" | "off" | "error";
  error?: string;
  home?: Home;
  /** Newest first. The first one without `departedAt` is the current pet. */
  pets: PetRow[];
  events: PetEvent[];
  activity: Activity[];
  /** Playground only. */
  boost?: Boost;
}

export const petStore = createStore<PetData>({ status: DEMO ? "none" : "loading", pets: [], events: [], activity: [] });
