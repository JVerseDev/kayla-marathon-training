import { SPECIES } from "../data/flowers";
import type { Species } from "../design-system/notebook/Flower";
import type { Activity } from "./pet";
import { mondayOf } from "./petRoad";
import type { Ribbon } from "./ribbons";

/**
 * Finished weeks as flowers, for the yard's bed and the vase. Pure, and worked out from the same weeks that earn a ribbon,
 * so a flower and a ribbon always agree. Whose week it was is never said.
 */
export interface BedFlower {
  /** The week's ribbon, so it's the same on both phones. */
  key: string;
  monday: string;
  kind: Species;
  /** Everything in that week was done in full. */
  gold: boolean;
}
export interface VaseWeek {
  monday: string;
  /** One for each workout, in order; longer when both of you finished it. */
  kinds: Species[];
  gold: boolean;
}
/** More than this don't fit in the vase. */
const VASE_MAX = 7;

const trained = (a: Activity) => !!a.result && a.result !== "clover";
/** What a workout weighs when the week's flower is picked. */
const weight = (a: Activity) => (a.cat === "race" ? 1000 : a.cat === "long" ? 500 : 0) + a.miles;

export function flowersOf(ribbons: Ribbon[], activity: Activity[]): { bed: BedFlower[]; weeks: VaseWeek[] } {
  const by = new Map<string, Activity[]>();
  activity.forEach((a) => {
    if (!trained(a)) return;
    const key = mondayOf(a.date) + a.userId;
    const list = by.get(key);
    if (list) list.push(a);
    else by.set(key, [a]);
  });
  const bed: BedFlower[] = [];
  const weeks = new Map<string, VaseWeek>();
  ribbons.forEach((r) => {
    if (r.why !== "week") return;
    const monday = mondayOf(r.day);
    const done = (by.get(monday + r.userId) ?? []).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (!done.length) return;
    const gold = done.every((a) => a.result !== "sprout");
    const top = [...done].sort((a, b) => weight(b) - weight(a))[0];
    bed.push({ key: r.key, monday, kind: SPECIES[top.cat ?? "easy"], gold });
    const kinds = done.map((a) => SPECIES[a.cat ?? "easy"]);
    const old = weeks.get(monday);
    weeks.set(monday, { monday, kinds: [...(old?.kinds ?? []), ...kinds].slice(0, VASE_MAX), gold: gold && (old?.gold ?? true) });
  });
  return { bed, weeks: [...weeks.values()].sort((a, b) => (a.monday < b.monday ? -1 : 1)) };
}
