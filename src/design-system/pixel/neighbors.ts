import type { Wear } from "./accessories";
import type { SpeciesId } from "./species";

/** The eight neighbors: a pet's body, and one thing each always wears, so none is ever mistaken for yours. Ids are the ones in data/petFriends.ts. */
export const NEIGHBOR_LOOK: Record<string, { species: SpeciesId; wear: Wear }> = {
  scout: { species: "golden", wear: { neck: "bandana" } },
  rosie: { species: "pig", wear: { neck: "bowtie" } },
  dumpling: { species: "panda", wear: { head: "beret" } },
  angus: { species: "highland", wear: { neck: "scarf" } },
  tubs: { species: "capybara", wear: { head: "yuzu" } },
  noodle: { species: "alpaca", wear: { head: "beanie" } },
  chai: { species: "redpanda", wear: { face: "glasses" } },
  juniper: { species: "bunny", wear: { head: "flowers" } },
};
