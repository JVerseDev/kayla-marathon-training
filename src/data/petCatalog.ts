import type { SpeciesId } from "../design-system/pixel/species";
import type { Slot } from "../design-system/pixel/accessories";

/** Everything the pet game sells, feeds or awards. Prices are in coins. Art lives in design-system/pixel. */

export interface SpeciesInfo {
  id: SpeciesId;
  name: string;
  blurb: string;
  /** Food id with a bonus. */
  favorite: string;
  /** Name ideas on the adoption screen. */
  names: string[];
  /** What it says when petted. */
  sound: string;
}

export const SPECIES: SpeciesInfo[] = [
  { id: "golden", name: "Golden retriever", blurb: "Thinks every run is the best run.", favorite: "biscuit", names: ["Biscuit", "Sunny", "Waffles"], sound: "Woof!" },
  { id: "pig", name: "Pig", blurb: "Trots everywhere. Never skips a snack.", favorite: "corn", names: ["Truffle", "Hamlet", "Peaches"], sound: "Oink!" },
  { id: "panda", name: "Panda", blurb: "Takes rest days very seriously.", favorite: "bamboo", names: ["Bao", "Domino", "Pudding"], sound: "Nom nom!" },
  { id: "highland", name: "Highland cow", blurb: "Great hair. Even better on hills.", favorite: "oats", names: ["Hamish", "Toffee", "Heather"], sound: "Moo!" },
  { id: "capybara", name: "Capybara", blurb: "Calm. Unbothered. Zone 2 forever.", favorite: "melon", names: ["Yuzu", "Mochi", "Bubbles"], sound: "Bloop!" },
  { id: "alpaca", name: "Alpaca", blurb: "Built for hills, and for scarves.", favorite: "hay", names: ["Pancho", "Fluff", "Latte"], sound: "Hmmm!" },
  { id: "redpanda", name: "Red panda", blurb: "Small paws, very big tail.", favorite: "berries", names: ["Maple", "Ember", "Kiwi"], sound: "Squeak!" },
  { id: "bunny", name: "Bunny", blurb: "Fast starts, needs help with pacing.", favorite: "carrot", names: ["Clover", "Hopper", "Mimi"], sound: "Boing!" },
];
export const speciesInfo = (id: SpeciesId) => SPECIES.find((s) => s.id === id) ?? SPECIES[0];

export interface Food {
  id: string;
  name: string;
  price: number;
  tummy: number;
  heart: number;
}

/** Free, once a day for each person. */
export const KIBBLE: Food = { id: "kibble", name: "Kibble", price: 0, tummy: 30, heart: 2 };
export const FOODS: Food[] = [
  { id: "apple", name: "Apple", price: 5, tummy: 25, heart: 3 },
  { id: "banana", name: "Banana", price: 8, tummy: 40, heart: 4 },
  { id: "biscuit", name: "Bone biscuit", price: 12, tummy: 40, heart: 6 },
  { id: "melon", name: "Watermelon", price: 12, tummy: 40, heart: 6 },
  { id: "hay", name: "Hay bale", price: 12, tummy: 40, heart: 6 },
  { id: "bamboo", name: "Bamboo", price: 12, tummy: 40, heart: 6 },
  { id: "corn", name: "Sweet corn", price: 12, tummy: 40, heart: 6 },
  { id: "oats", name: "Bowl of oats", price: 12, tummy: 40, heart: 6 },
  { id: "berries", name: "Berries", price: 12, tummy: 40, heart: 6 },
  { id: "carrot", name: "Carrot", price: 12, tummy: 40, heart: 6 },
  { id: "gel", name: "Energy gel", price: 10, tummy: 20, heart: 8 },
  { id: "smoothie", name: "Smoothie", price: 18, tummy: 50, heart: 10 },
  { id: "cupcake", name: "Cupcake", price: 22, tummy: 30, heart: 22 },
  { id: "pancakes", name: "Long-run pancakes", price: 30, tummy: 100, heart: 12 },
];
export const foodById = (id: string): Food | undefined => (id === KIBBLE.id ? KIBBLE : FOODS.find((f) => f.id === id));

export interface Accessory {
  id: string;
  name: string;
  slot: Slot;
  /** Price in coins; earned-only items have `earn` instead. */
  price?: number;
  /** How to earn it, shown in the closet. */
  earn?: string;
}

export const ACCESSORIES: Accessory[] = [
  { id: "yuzu", name: "Head yuzu", slot: "head", price: 40 },
  { id: "visor", name: "Race visor", slot: "head", price: 60 },
  { id: "bowtie", name: "Bow tie", slot: "neck", price: 60 },
  { id: "glasses", name: "Study glasses", slot: "face", price: 70 },
  { id: "beanie", name: "Bobble beanie", slot: "head", price: 80 },
  { id: "scarf", name: "Karl the scarf", slot: "neck", price: 80 },
  { id: "straw", name: "Straw hat", slot: "head", price: 90 },
  { id: "party", name: "Party hat", slot: "head", price: 100 },
  { id: "lei", name: "Flower lei", slot: "neck", price: 110 },
  { id: "sunnies", name: "Sunnies", slot: "face", price: 120 },
  { id: "beret", name: "Beret", slot: "head", price: 130 },
  { id: "balloon", name: "Red balloon", slot: "back", price: 140 },
  { id: "flowers", name: "Flower crown", slot: "head", price: 150 },
  { id: "starshades", name: "Star shades", slot: "face", price: 170 },
  { id: "backpack", name: "Trail backpack", slot: "back", price: 180 },
  { id: "headphones", name: "Headphones", slot: "head", price: 200 },
  { id: "cape", name: "Hero cape", slot: "back", price: 240 },
  { id: "wings", name: "Butterfly wings", slot: "back", price: 300 },
  { id: "bandana", name: "Long-run bandana", slot: "neck", earn: "Finish a long run" },
  { id: "streakbow", name: "Streak bow", slot: "head", earn: "Care for your pet 7 days in a row" },
  { id: "cap100", name: "100-mile cap", slot: "head", earn: "Run 100 miles as a team" },
  { id: "medal-napa", name: "Napa medal", slot: "neck", earn: "Jan finishes the Napa Valley Marathon" },
  { id: "medal-sf", name: "SF medal", slot: "neck", earn: "Kayla finishes the San Francisco Marathon" },
  { id: "laurel", name: "Champion laurel", slot: "head", earn: "Raise a champion" },
];
export const accessoryById = (id: string) => ACCESSORIES.find((a) => a.id === id);
export const SLOT_LABEL: Record<Slot, string> = { head: "Head", face: "Face", neck: "Neck", back: "Back" };

/** A week off for the whole family: pauses the tummy. */
export const SITTER = { id: "sitter", name: "Pet sitter", price: 60, days: 7 };

/** Race days that earn a medal. */
export const RACE_MEDALS: Record<string, string> = { "2027-03-07": "medal-napa", "2027-07-25": "medal-sf" };
