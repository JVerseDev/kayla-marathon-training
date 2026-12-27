import { useEffect, useState } from "react";
import { lengthOf, type PetLook } from "../../design-system";
import type { PetState } from "../../lib/pet";
import { restingAnim } from "../../lib/petLife";

/** One happy hop each time `cheer` goes up, if the pet is awake and well. Tells whether it's hopping now. */
export function useHop(cheer: number, look: PetLook | null, state: PetState | null | undefined): boolean {
  const [hop, setHop] = useState(false);
  useEffect(() => {
    if (!cheer || !look || !state || state.stage === "egg") return;
    if (restingAnim({ stage: state.stage, mood: state.mood, ready: state.evolveReady }) !== "idle") return;
    setHop(true);
    const t = window.setTimeout(() => setHop(false), lengthOf(look, "happy"));
    return () => {
      window.clearTimeout(t);
      setHop(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cheer]);
  return hop;
}
