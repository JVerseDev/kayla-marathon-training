import {
  ACCESSORIES, DECOR, FEATURED, FOODS, SETS, SITTER, SLOTS, SLOT_LABEL, SPOT_LABEL, THEMES, YARD,
  accessoryById, decorById, foodById, nameOf, priceOf, speciesInfo, themeById, themePieces, type Food, type Spot,
} from "../data/petCatalog";
import { GOLD_SHELL, nextRibbonThing, ribbonShelf, ribbonThing } from "../data/petRibbons";
import { TOYS } from "../data/petToys";
import { ACCESSORY_ART } from "../design-system/pixel/accessories";
import { isDrawn } from "../design-system/pixel/decor";
import type { SpeciesId } from "../design-system/pixel/species";
import { dailySpecials, salesOn, type PetState } from "./pet";
import { DOW_LONG, parseISO } from "./dates";
import { nextDay } from "./homeTime";
import { NEW_YEAR_ENDS, RARE_REST, isNewYear } from "./rare";
import { ownersOf } from "./visits";

/** What stands on the Corner Shop's shelves, and what it costs today. Pure: the shop, Decorate and Dress all show the same. */

export type ShelfId = "today" | "pantry" | "toys" | "wardrobe" | "home" | "ribbons";
export const SHELVES: Array<{ id: ShelfId; name: string }> = [
  { id: "today", name: "Today" },
  { id: "pantry", name: "Pantry" },
  { id: "toys", name: "Toys" },
  { id: "wardrobe", name: "Wardrobe" },
  { id: "home", name: "Home" },
  { id: "ribbons", name: "Ribbons" },
];

export type GoodKind = "food" | "sitter" | "outfit" | "piece" | "theme" | "shell" | "yard";
export interface Good {
  id: string;
  name: string;
  kind: GoodKind;
  /** Today's price, in coins or in ribbons. */
  price: number;
  currency: "coin" | "ribbon";
  /** What it costs on another day, when it's cheaper today. */
  full?: number;
  owned: boolean;
  /** A few words about it. */
  about: string;
}
export interface Section {
  id: string;
  title: string;
  note?: string;
  goods: Good[];
}

/** Drawn, so it can be sold. Nothing goes on a shelf before that. */
export function canSell(id: string) {
  if (accessoryById(id)) return !!ACCESSORY_ART[id];
  if (decorById(id)) return isDrawn(id);
  const theme = themeById(id);
  return theme ? themePieces(id).some((p) => isDrawn(p.id)) : id === GOLD_SHELL || id === YARD.id || id === SITTER.id || !!foodById(id);
}

const setOf = (id: string) => SETS.find((s) => s.items.includes(id));
const PIECE_ABOUT: Record<Spot, string> = {
  wallpaper: "For the wall", floor: "For the floor", rug: "For under your paws", wall: "Hangs on the wall", lights: "Hangs from the ceiling",
  corner: "For a big spot", shelf: "For the shelf", toy: "For the floor", sill: "For the window sill",
};

/** Which friend a food brings, once you've met: before that it's a surprise. */
function brings(food: Food, state: PetState, day: string) {
  const friends = ownersOf(food.id);
  const f = friends[0];
  if (!f) return;
  const met = state.guests.met.includes(f.id);
  // It was here a few days ago, and won't be back before a certain day.
  const last = food.calls && state.guests.visits.filter((v) => v.friend === f.id && v.day <= day).pop();
  const again = last && nextDay(last.day, f.rest ?? RARE_REST);
  if (met && again && again > nextDay(day)) return `${f.short} was just here, and comes again from ${DOW_LONG[parseISO(again).getDay()]}`;
  const who = met ? friends.map((x) => x.short).join(" and ") : !food.calls ? "somebody new" : friends.length > 1 ? "two guests to the yard" : "a guest to the yard";
  return `Brings ${who}${food.when ? `, ${food.when}` : ""}`;
}

export function goodOf(id: string, state: PetState, day: string, species: SpeciesId): Good | undefined {
  if (!canSell(id)) return;
  const name = nameOf(id) ?? (id === SITTER.id ? SITTER.name : undefined);
  if (!name) return;
  const food = foodById(id);
  if (food) {
    // A region's food comes to the shop once the road has been there.
    if (food.from && !state.road.arrivals.some((a) => a.stop.id === food.from)) return;
    // Nobody buys a dish for a guest who can't come.
    if (food.newYear ? !isNewYear(day) : food.calls && !state.yard.mine) return;
    const fav = speciesInfo(species).favorite === id;
    const left = state.pantry[id];
    return { id, name, kind: "food", price: food.price, currency: "coin", owned: false, about: [brings(food, state, day) ?? "", fav ? "Your pet's favorite!" : "", food.calls ? "" : `fills ${food.tummy}%`, left ? `${left} in the pantry` : ""].filter(Boolean).join(" · ").replace(/^f/, "F") };
  }
  if (id === SITTER.id) return { id, name, kind: "sitter", price: SITTER.price, currency: "coin", owned: false, about: "For 7 days nobody gets hungry" };
  const outfit = accessoryById(id);
  const kind: GoodKind = outfit ? "outfit" : themeById(id) ? "theme" : id === GOLD_SHELL ? "shell" : id === YARD.id ? "yard" : "piece";
  // Things for outside come once there is an outside.
  if (kind === "piece" && decorById(id)!.outdoor && !state.yard.mine) return;
  const about = outfit
    ? [SLOT_LABEL[outfit.slot], setOf(id)?.name].filter(Boolean).join(" · ")
    : kind === "theme"
      ? "Wallpaper, floor, rug and something big"
      : kind === "shell"
        ? "A shell color for both of you"
        : kind === "yard"
          ? "A tree, a pond and five more places"
        : decorById(id)!.outdoor
          ? "For the yard"
        : TOYS[id]
          ? "Your pet plays with it"
          : PIECE_ABOUT[decorById(id)!.spot];
  const owned = state.owned.has(id);
  const ribbons = ribbonThing(id)?.ribbons;
  if (ribbons) return { id, name, kind, price: ribbons, currency: "ribbon", owned, about };
  const full = priceOf(id);
  if (!full) return;
  const price = salesOn(day, state)[id] ?? full;
  return { id, name, kind, price, currency: "coin", full: price < full ? full : undefined, owned, about };
}

/** Where the pet's toys stand on the shelf, in this order. */
const TOY_SPOTS: Array<[Spot, string]> = [
  ["toy", "For the floor"],
  ["sill", "For the window"],
  ["corner", "Big ones"],
];
const HOME_SPOTS: Spot[] = ["wallpaper", "floor", "rug", "lights", "wall", "shelf", "corner"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** One shelf of the shop: what isn't yours yet first, cheapest first. */
export function shelf(which: ShelfId, state: PetState, day: string, species: SpeciesId, by: "kind" | "set" = "kind"): Section[] {
  const goods = (ids: string[]) => ids.flatMap((id) => goodOf(id, state, day, species) ?? []);
  const sorted = (ids: string[]) => goods(ids).sort((a, b) => Number(a.owned) - Number(b.owned) || (a.full ?? a.price) - (b.full ?? b.price));
  const list = (): Section[] => {
    switch (which) {
      case "today": {
        const daily = Object.keys(dailySpecials(day, state));
        return [
          { id: "newyear", title: "Happy New Year", note: `Until ${NEW_YEAR_ENDS}`, goods: goods(FOODS.filter((f) => f.newYear).map((f) => f.id)) },
          { id: "daily", title: "Today only", note: "25% off, new ones tomorrow", goods: goods(daily) },
          { id: "month", title: `The ${MONTHS[Number(day.slice(5, 7)) - 1]} shelf`, note: "25% off all month", goods: sorted((FEATURED[Number(day.slice(5, 7))] ?? []).filter((id) => !daily.includes(id))) },
        ];
      }
      case "pantry": {
        const fav = speciesInfo(species).favorite;
        const food = (friends: boolean) => sorted(FOODS.filter((f) => !!ownersOf(f.id).length === friends).map((f) => f.id)).sort((a, b) => Number(b.id === fav) - Number(a.id === fav));
        return [
          { id: "friends", title: "Brings friends", note: "Each food has its own", goods: food(true) },
          { id: "food", title: "Just for your pet", goods: food(false) },
          { id: "care", title: "Going away?", goods: goods([SITTER.id]) },
        ];
      }
      case "toys":
        return [
          ...TOY_SPOTS.map(([spot, title]) => ({ id: spot, title, goods: sorted(DECOR.filter((d) => d.spot === spot && d.price && !d.outdoor && (spot !== "corner" || TOYS[d.id])).map((d) => d.id)) })),
          { id: "yard", title: "For the yard", goods: sorted(DECOR.filter((d) => d.outdoor).map((d) => d.id)) },
        ];
      case "wardrobe":
        return by === "set"
          ? SETS.map((s) => ({ id: s.id, title: s.name, note: `${s.items.filter((i) => state.owned.has(i)).length} of ${s.items.length}`, goods: goods(s.items) }))
          : SLOTS.map((slot) => ({ id: slot, title: SLOT_LABEL[slot], goods: sorted(ACCESSORIES.filter((a) => a.slot === slot && a.price).map((a) => a.id)) }));
      case "home":
        return [
          { id: "yard", title: "Outside", goods: goods([YARD.id]) },
          { id: "theme", title: "Whole rooms", goods: sorted(THEMES.map((t) => t.id)) },
          ...HOME_SPOTS.map((spot) => ({ id: spot, title: SPOT_LABEL[spot], goods: sorted(DECOR.filter((d) => d.spot === spot && d.price && !d.outdoor && (spot !== "corner" || !TOYS[d.id])).map((d) => d.id)) })),
        ];
      case "ribbons": {
        const next = nextRibbonThing(day);
        return [{ id: "ribbons", title: "Only for ribbons", note: next?.from ? `Something new in ${MONTHS[Number(next.from.slice(5, 7)) - 1]}` : undefined, goods: goods(ribbonShelf(day).map((x) => x.id)) }];
      }
    }
  };
  return list().filter((s) => s.goods.length);
}

/** Can be bought right now, for coins or for ribbons. Ribbon things come to the shelf one by one. */
export const forSale = (id: string, day: string) => canSell(id) && (ribbonThing(id) ? ribbonShelf(day).some((x) => x.id === id) : !!priceOf(id));
/** How much is missing for it. */
export const missingFor = (g: Good, state: Pick<PetState, "coins" | "ribbons">) => Math.max(0, g.price - (g.currency === "coin" ? state.coins : state.ribbons));
