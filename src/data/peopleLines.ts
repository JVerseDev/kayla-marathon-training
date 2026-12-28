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
/** On a birthday: the one whose day it is, and the other one. */
const BIRTHDAY: Record<PersonId, { mine: string; theirs: string }> = {
  kayla: { mine: "Best birthday ever!", theirs: "Happy birthday, Jan!" },
  jan: { mine: "Did you get some cake?", theirs: "Happy birthday, Kayla!" },
};
/** Before a race, during it from the side, and after it. */
const RACE: Record<PersonId, { run: string; cheer: string; did: string; proud: string }> = {
  kayla: { run: "One mile at a time.", cheer: "Go, Jan, go!", did: "I did it!", proud: "So proud of you, Jan!" },
  jan: { run: "Easy start, strong finish.", cheer: "Go, Kayla, go!", did: "I did it!", proud: "So proud of you, Kayla!" },
};
const HOME: Record<PersonId, string> = { kayla: "{pet} is home!", jan: "We missed you, {pet}!" };
function firstLine(who: PersonId, t: Together): string {
  const runs = t.runner === who;
  switch (t.why) {
    case "newyear": return NEW_YEAR[who][t.eve ? "eve" : "day"];
    case "birthday": return BIRTHDAY[who][t.star === who ? "mine" : "theirs"];
    case "raceweek": return RACE[who].run;
    case "raceday": return RACE[who][t.done ? (runs ? "did" : "proud") : runs ? "run" : "cheer"];
    case "home": return HOME[who];
  }
}
export function linesOf(who: PersonId, t: Together, pet: string): string[] {
  return [firstLine(who, t), ...ANY[who]].map((s) => s.replace("{pet}", pet).replace("{year}", String(t.year)));
}

/** At the finish line: who it is, what they finished, and the one who cheered. */
export const FINISH = {
  coming: "Here comes {runner}!",
  through: "Through the ribbon!",
  medal: "A medal for {runner}",
  end: { napa: "{runner} finished the Napa Valley Marathon!", sf: "{runner} finished the San Francisco Marathon!", race: "{runner} finished the race!" },
  you: { napa: "You finished the Napa Valley Marathon!", sf: "You finished the San Francisco Marathon!", race: "You finished the race!" },
  cheered: "{other} cheered the whole way.",
};

/** Under “Happy New Year!”. A year of its own, or the line for any year. */
const WELCOME: Record<number, string> = {
  2027: "Napa in March, San Francisco in July, and every mile together.",
};
export const welcomeLine = (year: number) => WELCOME[year] ?? "To every mile of it, together.";
