import type { PersonId } from "../design-system/pixel/people";
import type { Together } from "../lib/people";

/** What Kayla and Jan say when you tap them, one after another. `{pet}` is the pet's name, `{year}` the new year. */
const ANY: Record<PersonId, string[]> = {
  kayla: ["Hi! Give {pet} a hug from me.", "You've got this!"],
  jan: ["Hey! {pet} looks happy today.", "Proud of you!"],
};
const NEW_YEAR: Record<PersonId, { eve: string; day: string }> = {
  kayla: { eve: "Last day of the year!", day: "Happy New Year!" },
  jan: { eve: "Here's to {year}!", day: "Here's to {year}!" },
};
export function linesOf(who: PersonId, t: Together, pet: string): string[] {
  const first = NEW_YEAR[who][t.eve ? "eve" : "day"];
  return [first, ...ANY[who]].map((s) => s.replace("{pet}", pet).replace("{year}", String(t.year)));
}

/** Under “Happy New Year!”. A year of its own, or the line for any year. */
const WELCOME: Record<number, string> = {
  2027: "Napa in March, San Francisco in July, and every mile together.",
};
export const welcomeLine = (year: number) => WELCOME[year] ?? "To every mile of it, together.";
