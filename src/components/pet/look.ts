import type { PetLook } from "../../design-system";
import { iso } from "../../lib/dates";
import { STAGES, type PetRow, type PetState, type World } from "../../lib/pet";

/** How the pet is drawn right now: its animal, stage, what it wears, and whether it shines or needs a bath. */
export function lookOf(pet: PetRow, s: PetState): PetLook {
  // A party hat for everyone on a birthday, also for an egg.
  const wear = s.birthdays.today.length ? { ...s.wear, head: "party" } : s.wear;
  return { species: pet.species, stage: s.stage, wear, radiant: s.radiant, mud: s.muddy };
}
/** A pet's time with the family in a few numbers, for the album and its farewell. */
export function factsOf(world: World, pet: PetRow, s: PetState) {
  const until = pet.departedAt ? iso(new Date(pet.departedAt)) : "9999";
  const a = world.activity.filter((x) => x.date >= pet.adoptedOn && x.date <= until);
  return { days: s.age, miles: a.reduce((t, x) => t + x.miles, 0), steps: a.reduce((t, x) => t + x.steps, 0), stage: STAGES[s.stageIdx].label, together: world.home.members.length > 1 };
}
