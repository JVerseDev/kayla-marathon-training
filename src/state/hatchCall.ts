import { useEffect, useState } from "react";
import type { PetView } from "./pet";

const typing = () => !!document.activeElement?.matches("input, textarea, select");

/**
 * The egg waits until you open the app, then calls you over: straight to the Pet tab, where it hatches (`HatchScene`).
 * Only before you've touched anything, so it never takes you away from what you're doing; after that the tab's face and
 * dot show that something is going on. `busy`: something else is open or about to open first.
 */
export function useHatchCall({ world, state }: PetView, route: string, busy: boolean) {
  const [fresh, setFresh] = useState(true);
  useEffect(() => {
    // Closing the welcome guide or a note doesn't count.
    const touched = () => !document.querySelector('[role="dialog"]') && setFresh(false);
    // Every time the app comes back counts as opening it.
    const back = () => setFresh(!document.hidden);
    for (const kind of ["pointerdown", "keydown"]) window.addEventListener(kind, touched, true);
    document.addEventListener("visibilitychange", back);
    return () => {
      for (const kind of ["pointerdown", "keydown"]) window.removeEventListener(kind, touched, true);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);
  const due = !!world && !world.pet.departedAt && state?.stage === "egg" && state.evolveReady;
  useEffect(() => {
    if (!due || !fresh || busy || typing()) return;
    // Once each time the app opens: after "Not now" it leaves you alone.
    setFresh(false);
    if (route !== "pet") location.replace("#pet");
  }, [due, fresh, busy, route]);
}
