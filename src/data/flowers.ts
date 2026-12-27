import type { Species } from "../design-system/notebook/Flower";
import type { Category } from "./types";

/** Each kind of workout grows its own flower: in the Garden's notebook, in the yard's bed and in the vase. */
export const SPECIES: Record<Category, Species> = {
  easy: "buttercup",
  long: "rose",
  quality: "tulip",
  recovery: "sprig",
  pilates: "daisy",
  speed: "tulip",
  strength: "daisy",
  rest: "buttercup",
  race: "star",
};
