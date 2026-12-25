import { useEffect, useState } from "react";
import { profileStore, setProfile, useProfile } from "./log";
import type { PetView } from "./pet";
import { markUpdatesSeen } from "./seenUpdates";
import { createStore } from "./store";

/**
 * The welcome guide: opens by itself once per person (`profiles.welcome_seen`), so a second phone or
 * the Home Screen app doesn't show it again. Finishing and skipping both count; closing the app halfway doesn't.
 * "Replay the welcome guide" (athlete tab → Account, or the pet's settings) opens it any time.
 */
const replay = createStore(false);
export const replayWelcome = () => replay.set(true);

/** The developer note about the pet says the same things, so it doesn't pop up right after the guide. */
const PET_NOTE = "2026-12-24-pet";

export function closeWelcome() {
  replay.set(false);
  if (profileStore.get().welcomeSeen === false) setProfile({ welcomeSeen: true });
  markUpdatesSeen([PET_NOTE]);
}

/** `pending`: still to be shown, so other pop-ups wait their turn. */
export function useWelcome({ data, world }: PetView, route: string, sheetOpen: boolean): { open: boolean; pending: boolean } {
  const replaying = replay.use();
  const first = useProfile().welcomeSeen === false;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(t);
  }, []);
  // What it says depends on whether there's a pet yet. Stay clear of the garden celebration and the pet's own scenes.
  const known = data.status === "none" || data.status === "ready";
  const busy = sheetOpen || route === "garden" || (route === "pet" && !!world);
  return { open: replaying || (first && ready && known && !busy), pending: replaying || first };
}
