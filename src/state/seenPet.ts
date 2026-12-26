import { createStore } from "./store";

/** Pet scenes already watched on this device (never saved to the account, so watching it on one phone leaves it to be watched on the other): `{ [petId]: stage id, or "bye" }`. Each person gets to see each one once. */
const KEY = "sfm27.pet.seen.v1";
const read = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
};
const store = createStore<Record<string, string>>(read());
export const usePetSeen = () => store.use();
/** This phone hasn't shown the egg hatching yet. */
export const missedHatching = (seen: Record<string, string>, petId: string) => (seen[petId] ?? "egg") === "egg";
/** The guide for a new egg (`EggGuide`) opens once for every pet, on each phone. */
const guideOf = (petId: string) => "guide:" + petId;
export const knowsEgg = (seen: Record<string, string>, petId: string) => !!seen[guideOf(petId)];
export const markEggKnown = (petId: string) => markPetSeen(guideOf(petId), "read");
export function markPetSeen(petId: string, what: string) {
  store.set({ ...store.get(), [petId]: what });
  try {
    localStorage.setItem(KEY, JSON.stringify(store.get()));
  } catch {
    /* storage blocked: the scene may play again next time */
  }
}
