/** The ribbon shelf: rare things that only training buys. What earns ribbons is in lib/ribbons.ts. */

/** What a ribbon is given for, and how many. The wallet explains them from this same list. */
export const RIBBONS = {
  /** A week with every planned workout done. Rest days count by themselves. */
  week: 1,
  long: 1,
  race: 5,
};
/** Without a plan, this many workouts from Monday to Sunday make a full week. */
export const FREE_WEEK = 3;
/** Without a plan, a run this long counts as a long run. */
export const FREE_LONG = 8;

/** The gold shell color, for both people at once. Its color is in design-system/pocket. */
export const GOLD_SHELL = "shell-gold";

export interface RibbonThing {
  id: string;
  ribbons: number;
  /** The day it comes to the shelf. Without one it's there from the start. Nothing ever leaves. */
  from?: string;
}
export const RIBBON_SHELF: RibbonThing[] = [
  { id: "rosette", ribbons: 3 },
  { id: "rb-umbrella", ribbons: 4 },
  { id: "wingband", ribbons: 5 },
  { id: "rb-lantern", ribbons: 6 },
  { id: "rb-garland", ribbons: 6, from: "2027-01-01" },
  { id: "rb-picnic", ribbons: 8, from: "2027-02-01" },
  { id: "goldshoes", ribbons: 9, from: "2027-03-01" },
  { id: "rb-arch", ribbons: 10, from: "2027-04-01" },
  { id: "rb-trophy", ribbons: 12, from: "2027-05-01" },
  { id: GOLD_SHELL, ribbons: 12, from: "2027-06-01" },
];
export const ribbonThing = (id: string) => RIBBON_SHELF.find((x) => x.id === id);
/** What's on the shelf that day. */
export const ribbonShelf = (day: string) => RIBBON_SHELF.filter((x) => !x.from || x.from <= day);
/** What comes next, and when. */
export const nextRibbonThing = (day: string) => RIBBON_SHELF.find((x) => x.from && x.from > day);
