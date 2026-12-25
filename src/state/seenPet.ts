import { createStore } from "./store";

/** Pet scenes already watched on this device: `{ [petId]: stage id, or "bye" }`. Each person gets to see each one once. */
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
export function markPetSeen(petId: string, what: string) {
  store.set({ ...store.get(), [petId]: what });
  try {
    localStorage.setItem(KEY, JSON.stringify(store.get()));
  } catch {
    /* storage blocked: the scene may play again next time */
  }
}
