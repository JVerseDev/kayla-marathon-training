import type { SpeciesId } from "../design-system/pixel/species";
import type { Slot } from "../design-system/pixel/accessories";
import { GAMES } from "./petGames";
import { GOLD_SHELL } from "./petRibbons";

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
  /** Only sold once the road has reached this stop (petRoad.ts). */
  from?: string;
  /** Calls a rare guest (petFriends.ts): what the shop says about it. */
  calls?: string;
  /** Only sold around New Year. The others that call somebody are sold once the yard is yours. */
  newYear?: boolean;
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
  { id: "pretzel", name: "Soft pretzel", price: 10, tummy: 30, heart: 5 },
  { id: "sourdough", name: "Sourdough", price: 14, tummy: 50, heart: 5 },
  { id: "boba", name: "Boba tea", price: 16, tummy: 25, heart: 14 },
  { id: "dumplings", name: "Dumplings", price: 20, tummy: 60, heart: 10 },
  { id: "icecream", name: "Ice cream", price: 20, tummy: 25, heart: 20 },
  { id: "burrito", name: "Mission burrito", price: 28, tummy: 95, heart: 10 },
  // What the road friends come for, one from each region.
  { id: "seeds", name: "Sunflower seeds", price: 14, tummy: 30, heart: 6, from: "goldengate" },
  { id: "mushrooms", name: "Mushrooms", price: 14, tummy: 35, heart: 5, from: "redwoods" },
  { id: "clover", name: "Clover salad", price: 15, tummy: 40, heart: 5, from: "reyes" },
  { id: "fish", name: "Little fish", price: 16, tummy: 45, heart: 6, from: "mendocino" },
  { id: "trailmix", name: "Trail mix", price: 16, tummy: 45, heart: 7, from: "shasta" },
  { id: "honeycake", name: "Honey cake", price: 20, tummy: 40, heart: 16, from: "tahoe" },
  { id: "grapejuice", name: "Grape juice", price: 18, tummy: 25, heart: 14, from: "napa" },
  { id: "acorns", name: "Acorns", price: 16, tummy: 40, heart: 6, from: "yosemite" },
  { id: "sardines", name: "Sardines", price: 20, tummy: 60, heart: 8, from: "bigsur" },
  { id: "nectar", name: "Flower nectar", price: 24, tummy: 30, heart: 20, from: "monterey" },
  // What some rare guests come for, for certain.
  { id: "tteokguk", name: "Rice cake soup", price: 30, tummy: 90, heart: 15, calls: "For two guests in the yard, until January 7", newYear: true },
  { id: "elote", name: "Street corn", price: 28, tummy: 50, heart: 14, calls: "For a guest in the yard, on a Friday evening" },
  { id: "honeypot", name: "Wildflower honey", price: 60, tummy: 60, heart: 25, calls: "For a guest in the yard" },
];
/** Only at birthday parties. */
export const CAKE: Food = { id: "bdaycake", name: "Birthday cake", price: 0, tummy: 60, heart: 30 };
export const foodById = (id: string): Food | undefined => (id === KIBBLE.id ? KIBBLE : id === CAKE.id ? CAKE : FOODS.find((f) => f.id === id));

export interface Accessory {
  id: string;
  name: string;
  slot: Slot;
  /** Price in coins; earned-only items have `earn` instead. */
  price?: number;
  /** How to earn it, shown while dressing. */
  earn?: string;
}

/** What it says under things that only ribbons buy (see petRibbons.ts for the prices). */
const FOR_RIBBONS = "On the ribbon shelf";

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
  { id: "socks", name: "Odd socks", slot: "feet", price: 60 },
  { id: "mustache", name: "Fancy mustache", slot: "face", price: 90 },
  { id: "clogs", name: "Chef clogs", slot: "feet", price: 120 },
  { id: "rainhat", name: "Rain hat", slot: "head", price: 180 },
  { id: "toque", name: "Chef hat", slot: "head", price: 190 },
  { id: "trailshoes", name: "Trail shoes", slot: "feet", price: 190 },
  { id: "rainboots", name: "Puddle boots", slot: "feet", price: 200 },
  { id: "dinofeet", name: "Dino feet", slot: "feet", price: 200 },
  { id: "grapecrown", name: "Grape crown", slot: "head", price: 210 },
  { id: "tutu", name: "Tutu", slot: "body", price: 210 },
  { id: "singlet", name: "Race singlet", slot: "body", price: 220 },
  { id: "apron", name: "Apron", slot: "body", price: 220 },
  { id: "fogslippers", name: "Cloud slippers", slot: "feet", price: 220 },
  { id: "basket", name: "Picnic basket", slot: "back", price: 240 },
  { id: "sweater", name: "Cozy sweater", slot: "body", price: 250 },
  { id: "dinospikes", name: "Dino spikes", slot: "back", price: 250 },
  { id: "umbrella", name: "Umbrella", slot: "back", price: 280 },
  { id: "vest", name: "Linen vest", slot: "body", price: 290 },
  { id: "racers", name: "Racing shoes", slot: "feet", price: 300 },
  { id: "moonboots", name: "Moon boots", slot: "feet", price: 300 },
  { id: "dinohood", name: "Dino hood", slot: "head", price: 300 },
  { id: "raincoat", name: "Raincoat", slot: "body", price: 320 },
  { id: "fogcloud", name: "Fog hat", slot: "head", price: 320 },
  { id: "fogcape", name: "Fog cape", slot: "back", price: 380 },
  { id: "helmet", name: "Bubble helmet", slot: "head", price: 400 },
  { id: "jetpack", name: "Jetpack", slot: "back", price: 450 },
  { id: "spacesuit", name: "Spacesuit", slot: "body", price: 480 },
  { id: "bandana", name: "Long-run bandana", slot: "neck", earn: "Finish a long run" },
  { id: "streakbow", name: "Streak bow", slot: "head", earn: "Care for your pet 7 days in a row" },
  { id: "cap100", name: "100-mile cap", slot: "head", earn: "Run 100 miles as a team" },
  { id: "medal-napa", name: "Napa medal", slot: "neck", earn: "Jan finishes the Napa Valley Marathon" },
  { id: "medal-sf", name: "SF medal", slot: "neck", earn: "Kayla finishes the San Francisco Marathon" },
  { id: "laurel", name: "Champion laurel", slot: "head", earn: "Raise a champion" },
  { id: "rosette", name: "Ribbon rosette", slot: "neck", earn: FOR_RIBBONS },
  { id: "wingband", name: "Winged headband", slot: "head", earn: FOR_RIBBONS },
  { id: "goldshoes", name: "Golden shoes", slot: "feet", earn: FOR_RIBBONS },
];
export const accessoryById = (id: string) => ACCESSORIES.find((a) => a.id === id);
export const SLOT_LABEL: Record<Slot, string> = { head: "Head", face: "Face", neck: "Neck", body: "Top", back: "Back", feet: "Shoes" };
export const SLOTS = Object.keys(SLOT_LABEL) as Slot[];

/** Outfits that belong together. Owning all of one earns a sticker. */
export const SETS: Array<{ id: string; name: string; items: string[] }> = [
  { id: "rain", name: "Rainy run", items: ["rainhat", "raincoat", "rainboots", "umbrella"] },
  { id: "race", name: "Race day", items: ["visor", "singlet", "racers"] },
  { id: "wine", name: "Wine country", items: ["grapecrown", "vest", "basket"] },
  { id: "space", name: "Astronaut", items: ["helmet", "spacesuit", "moonboots", "jetpack"] },
  { id: "chef", name: "Chef", items: ["toque", "apron", "clogs"] },
  { id: "dino", name: "Costume race", items: ["dinohood", "dinospikes", "dinofeet"] },
  { id: "karl", name: "Karl the Fog", items: ["fogcloud", "scarf", "fogcape", "fogslippers"] },
];

/* ---------- the room ---------- */

/** Places in the room. The shelf holds three things, and so does the free floor (`toy`). */
export type Spot = "wallpaper" | "floor" | "rug" | "wall" | "lights" | "corner" | "shelf" | "toy" | "sill";
/** The two screens of Home: the room, and the yard beside it. */
export type SceneId = "room" | "yard";
/**
 * Where a piece can stand. `corner` and `big2` are the two big spots on the floor; `wall` and `wall2` the two on the wall;
 * `toy1`–`toy3` the small ones on the floor. The yard has the same two kinds: `ybig1`, `ybig2` and `ytoy1`–`ytoy3`.
 */
export type Place = Exclude<Spot, "shelf" | "toy"> | "shelf1" | "shelf2" | "shelf3" | "wall2" | "big2" | "toy1" | "toy2" | "toy3" | YardPlace;
export type YardPlace = "ybig1" | "ybig2" | "ytoy1" | "ytoy2" | "ytoy3";
export const SPOT_LABEL: Record<Spot, string> = { wallpaper: "Wallpaper", floor: "Floor", rug: "Rug", wall: "Wall", lights: "Lights", corner: "Big things", shelf: "Shelf", toy: "Toys", sill: "Window sill" };
export const SPOTS = Object.keys(SPOT_LABEL) as Spot[];
export const SHELF: Place[] = ["shelf1", "shelf2", "shelf3"];
export const spotOf = (p: Place): Spot => (p.startsWith("shelf") ? "shelf" : /^y?toy/.test(p) ? "toy" : p === "wall2" ? "wall" : p === "big2" || p.startsWith("ybig") ? "corner" : (p as Spot));
export const sceneOf = (p: Place): SceneId => (p[0] === "y" ? "yard" : "room");
/** Every place, in the order Decorate walks through them. */
export const PLACES: Place[] = ["wallpaper", "floor", "rug", "lights", "wall", "wall2", "shelf1", "shelf2", "shelf3", "sill", "corner", "big2", "toy1", "toy2", "toy3", "ybig1", "ybig2", "ytoy1", "ytoy2", "ytoy3"];
export const placesIn = (scene: SceneId) => PLACES.filter((p) => sceneOf(p) === scene);
export const PLACE_LABEL: Record<Place, string> = {
  wallpaper: "Wallpaper", floor: "Floor", rug: "Rug", lights: "Lights", wall: "Wall, left", wall2: "Wall, right",
  shelf1: "Shelf, left", shelf2: "Shelf, middle", shelf3: "Shelf, right", corner: "Big spot, left", big2: "Big spot, right",
  sill: "Window sill", toy1: "Floor, left", toy2: "Floor, right", toy3: "Floor, front",
  ybig1: "Big spot, left", ybig2: "Big spot, right", ytoy1: "Grass, left", ytoy2: "Grass, right", ytoy3: "Grass, front",
};
/** A room is never without these two. */
export const keepsPlace = (p: Place) => p === "wallpaper" || p === "floor";
export type RoomPlaces = Partial<Record<Place, string>>;

export interface Decor {
  id: string;
  name: string;
  spot: Spot;
  price?: number;
  /** How to get it, when it isn't for sale on its own. */
  earn?: string;
  theme?: string;
  /** Only for the yard, and only for sale once that's yours. */
  outdoor?: true;
}
/** The second screen, bought once. */
export const YARD = { id: "yard", name: "The yard", price: 2400 };
/** Holds the flowers of a week you finished (lib/bouquets.ts). */
export const VASE = "sh-vase";
export interface Theme {
  id: string;
  name: string;
  price: number;
}
export const THEMES: Theme[] = [
  { id: "th-beach", name: "Beach house", price: 700 },
  { id: "th-cabin", name: "Cabin", price: 800 },
  { id: "th-loft", name: "Foggy loft", price: 950 },
  { id: "th-wine", name: "Wine country", price: 1100 },
  { id: "th-green", name: "Greenhouse", price: 1250 },
  { id: "th-space", name: "Space station", price: 1500 },
];
const themed = (theme: string, wallpaper: string, floor: string, rug: string, corner: string): Decor[] => {
  const key = theme.slice(3);
  const earn = `Part of the ${THEMES.find((t) => t.id === theme)!.name} theme`;
  return [
    { id: "wp-" + key, name: wallpaper, spot: "wallpaper", theme, earn },
    { id: "fl-" + key, name: floor, spot: "floor", theme, earn },
    { id: "rg-" + key, name: rug, spot: "rug", theme, earn },
    { id: "co-" + key, name: corner, spot: "corner", theme, earn },
  ];
};
const souvenir = (id: string, name: string, spot: Spot, from: string): Decor => ({ id, name, spot, earn: `From ${from}, on the Road` });
const keepsake = (id: string, name: string, from: string): Decor => ({ id, name, spot: "shelf", earn: `A thank-you from ${from}` });
const photo = (id: string, name: string): Decor => ({ id, name, spot: "wall", earn: `Signed by ${name.replace("Photo of ", "")}, after a few visits` });
/** What a trophy is made of, by how many times it was won. */
export const METALS = ["bronze", "silver", "gold"];
const trophies = (): Decor[] => GAMES.flatMap((g) => METALS.map((metal, i): Decor => ({ id: `tr-${g.id}-${i + 1}`, name: `${g.name}, ${metal}`, spot: "shelf", earn: "Fill it with stars in the Arcade" })));
const find = (id: string, name: string, where = ""): Decor => ({ id, name, spot: "shelf", earn: `Found on a walk${where}` });

/** What a new room starts with: free, and always yours. */
export const HOME_ROOM: RoomPlaces = { wallpaper: "wp-home", floor: "fl-home", rug: "rg-home", wall: "wa-bib", shelf1: "sh-plant", shelf3: "sh-cup" };
export const DECOR: Decor[] = [
  { id: "wp-home", name: "Mint boards", spot: "wallpaper" },
  { id: "fl-home", name: "Warm wood", spot: "floor" },
  { id: "rg-home", name: "Pink rug", spot: "rug" },
  { id: "wa-bib", name: "Race bib", spot: "wall" },
  { id: "sh-plant", name: "Little plant", spot: "shelf" },
  { id: "sh-cup", name: "Tiny trophy", spot: "shelf" },

  { id: "wp-stripe", name: "Candy stripes", spot: "wallpaper", price: 80 },
  { id: "wp-dots", name: "Polka dots", spot: "wallpaper", price: 80 },
  { id: "wp-sky", name: "Blue sky", spot: "wallpaper", price: 120 },
  { id: "wp-forest", name: "Redwood grove", spot: "wallpaper", price: 200 },
  { id: "wp-map", name: "Course map", spot: "wallpaper", price: 250 },
  { id: "wp-stars", name: "Starry night", spot: "wallpaper", price: 300 },

  { id: "fl-checker", name: "Checkered tiles", spot: "floor", price: 90 },
  { id: "fl-grass", name: "Lawn", spot: "floor", price: 180 },
  { id: "fl-tatami", name: "Straw mats", spot: "floor", price: 200 },
  { id: "fl-track", name: "Running track", spot: "floor", price: 220 },

  { id: "rg-heart", name: "Heart rug", spot: "rug", price: 60 },
  { id: "rg-sun", name: "Sunshine rug", spot: "rug", price: 70 },
  { id: "rg-paw", name: "Paw rug", spot: "rug", price: 90 },
  { id: "rg-rainbow", name: "Rainbow rug", spot: "rug", price: 130 },
  { id: "rg-finish", name: "Finish line", spot: "rug", price: 210 },

  { id: "wa-cork", name: "Corkboard", spot: "wall", price: 60 },
  { id: "wa-poster", name: "Bridge poster", spot: "wall", price: 80 },
  { id: "wa-clock", name: "Race clock", spot: "wall", price: 90 },
  { id: "wa-mirror", name: "Round mirror", spot: "wall", price: 110 },
  { id: "wa-medals", name: "Medal rack", spot: "wall", price: 190 },

  { id: "li-bunting", name: "Bunting", spot: "lights", price: 100 },
  { id: "li-string", name: "String lights", spot: "lights", price: 120 },
  { id: "li-lantern", name: "Paper lanterns", spot: "lights", price: 190 },
  { id: "li-disco", name: "Disco ball", spot: "lights", price: 380 },

  { id: "sh-cactus", name: "Cactus", spot: "shelf", price: 30 },
  { id: "sh-books", name: "Running books", spot: "shelf", price: 40 },
  { id: "sh-radio", name: "Little radio", spot: "shelf", price: 70 },
  { id: "sh-lava", name: "Lava lamp", spot: "shelf", price: 130 },
  { id: "sh-fish", name: "Fishbowl", spot: "shelf", price: 140 },

  { id: "co-plant", name: "Big leafy plant", spot: "corner", price: 80 },
  { id: "co-beanbag", name: "Beanbag", spot: "corner", price: 180 },
  { id: "co-fridge", name: "Snack fridge", spot: "corner", price: 200 },
  { id: "co-tent", name: "Play tent", spot: "corner", price: 320 },
  { id: "co-treadmill", name: "Treadmill", spot: "corner", price: 500 },
  { id: "co-pool", name: "Kiddie pool", spot: "corner", price: 260 },
  { id: "co-bookcase", name: "Bookcase", spot: "corner", price: 300 },
  { id: "co-ballpit", name: "Ball pit", spot: "corner", price: 400 },

  { id: "ty-box", name: "Cardboard box", spot: "toy", price: 20 },
  { id: "ty-ball", name: "Bouncy ball", spot: "toy", price: 40 },
  { id: "ty-fern", name: "Potted fern", spot: "toy", price: 45 },
  { id: "ty-yarn", name: "Ball of yarn", spot: "toy", price: 50 },
  { id: "ty-pot", name: "Flower pot", spot: "toy", price: 55 },
  { id: "ty-cushion", name: "Cushion", spot: "toy", price: 60 },
  { id: "yd-can", name: "Watering can", spot: "toy", price: 35, outdoor: true },
  { id: "yd-pinwheel", name: "Pinwheel", spot: "toy", price: 45, outdoor: true },
  { id: "yd-gnome", name: "Garden gnome", spot: "toy", price: 90, outdoor: true },
  { id: "yd-sandbox", name: "Sandbox", spot: "corner", price: 160, outdoor: true },
  { id: "yd-birdbath", name: "Bird bath", spot: "corner", price: 220, outdoor: true },
  { id: "yd-hammock", name: "Hammock", spot: "corner", price: 280, outdoor: true },
  { id: "si-chime", name: "Wind chime", spot: "sill", price: 90 },
  { id: "si-feeder", name: "Window feeder", spot: "sill", price: 120 },

  { id: VASE, name: "Vase of the week", spot: "shelf", earn: "From the first week you finish" },
  { id: "rb-umbrella", name: "Umbrella stand", spot: "toy", earn: FOR_RIBBONS },
  { id: "rb-lantern", name: "Star lantern", spot: "toy", earn: FOR_RIBBONS },
  { id: "rb-garland", name: "Medal garland", spot: "lights", earn: FOR_RIBBONS },
  { id: "rb-picnic", name: "Picnic set", spot: "toy", earn: FOR_RIBBONS },
  { id: "rb-arch", name: "Finish arch", spot: "corner", earn: FOR_RIBBONS },
  { id: "rb-trophy", name: "Trophy case", spot: "corner", earn: FOR_RIBBONS },

  ...themed("th-beach", "Beach boards", "Sand", "Beach towel", "Palm tree"),
  ...themed("th-cabin", "Log wall", "Cabin planks", "Plaid rug", "Wood stove"),
  ...themed("th-loft", "Brick wall", "Concrete", "Fog rug", "Floor lamp"),
  ...themed("th-wine", "Vineyard hills", "Terracotta tiles", "Grape rug", "Wine barrel"),
  ...themed("th-green", "Glass house", "Garden path", "Leaf rug", "Lemon tree"),
  ...themed("th-space", "Space window", "Metal panels", "Moon rug", "Little rocket"),

  souvenir("sv-bridge", "Mini bridge", "shelf", "the Golden Gate Bridge"),
  souvenir("sv-pinecone", "Redwood cone", "shelf", "the redwoods"),
  souvenir("sv-lighthouse", "Lighthouse", "shelf", "Point Reyes"),
  souvenir("sv-seaglass", "Jar of sea glass", "shelf", "Mendocino"),
  souvenir("sv-snowglobe", "Snow globe", "shelf", "Mount Shasta"),
  souvenir("sv-boat", "Toy sailboat", "shelf", "Lake Tahoe"),
  souvenir("sv-grapes", "Bunch of grapes", "shelf", "Napa Valley"),
  souvenir("sv-halfdome", "Tiny Half Dome", "shelf", "Yosemite"),
  souvenir("sv-shell", "Big Sur shell", "shelf", "Big Sur"),
  souvenir("sv-jelly", "Jellyfish lamp", "shelf", "Monterey"),
  souvenir("sv-surfboard", "Surfboard", "corner", "Santa Cruz"),
  souvenir("sv-pumpkin", "The small pumpkin", "corner", "Half Moon Bay"),
  souvenir("sv-cablecar", "Cable car", "shelf", "San Francisco"),

  keepsake("kp-feather", "Green feather", "Pico the parrot"),
  keepsake("kp-leaf", "A very good leaf", "Slowmo the banana slug"),
  keepsake("kp-clover", "Lucky clover", "Fern the tule elk"),
  keepsake("kp-beachball", "Beach ball", "Dot the harbor seal"),
  keepsake("kp-spoon", "Shiny spoon", "Bandit the raccoon"),
  keepsake("kp-honey", "Honey jar", "Maple the bear cub"),
  keepsake("kp-vase", "Tiny bouquet", "Zip the hummingbird"),
  keepsake("kp-egg", "Speckled egg", "Pip the quail"),
  keepsake("kp-bobber", "Fishing bobber", "Captain the pelican"),
  keepsake("kp-wing", "Paper butterfly", "Flutter the monarch"),
  keepsake("kp-fog", "Jar of fog", "Karl the fog"),
  keepsake("kp-boot", "Tiny rain boot", "Puddles the duck"),
  keepsake("kp-moon", "Little moon", "Luna the owl"),
  keepsake("kp-stones", "Three calm stones", "Sage the tortoise"),
  keepsake("kp-clam", "Lucky clam", "Otis the otter"),
  keepsake("kp-citykey", "Key to the city", "the Mayor"),
  keepsake("kp-seal", "Royal seal", "Horang the tiger king"),
  keepsake("kp-cookbook", "Little cookbook", "Kkachi the magpie chef"),
  keepsake("kp-watch", "Borrowed pocket watch", "Hana the red fox"),
  keepsake("kp-ticket", "Train tickets for two", "Baek the silver fox"),
  keepsake("kp-belt", "Champion's belt", "Nacho the wrestling guinea pig"),
  keepsake("kp-pot", "Empty honey pot", "Pooh"),

  ...trophies(),

  photo("ph-scout", "Photo of Scout"),
  photo("ph-rosie", "Photo of Rosie"),
  photo("ph-dumpling", "Photo of Dumpling"),
  photo("ph-angus", "Photo of Angus"),
  photo("ph-tubs", "Photo of Tubs"),
  photo("ph-noodle", "Photo of Noodle"),
  photo("ph-chai", "Photo of Chai"),
  photo("ph-juniper", "Photo of Juniper"),

  find("fd-pebble", "Smooth pebble"),
  find("fd-cap", "Bottle cap"),
  find("fd-button", "Blue button"),
  find("fd-leaf", "Red leaf"),
  find("fd-marble", "Marble"),
  find("fd-key", "Old key"),
  find("fd-penny", "Lucky penny"),
  find("fd-lace", "Shoelace bow"),
  find("fd-stick", "A very good stick"),
  find("fd-snail", "Empty snail shell"),
  find("fd-pin", "Race bib pin"),
  find("fd-star", "Paper star"),
  find("fd-ticket", "Ferry ticket", " near the Golden Gate"),
  find("fd-frond", "Fern frond", " to the redwoods"),
  find("fd-oyster", "Oyster shell", " to Point Reyes"),
  find("fd-driftwood", "Driftwood", " to Mendocino"),
  find("fd-obsidian", "Shiny black rock", " to Mount Shasta"),
  find("fd-pine", "Pine sprig", " to Lake Tahoe"),
  find("fd-cork", "Cork", " to Napa Valley"),
  find("fd-granite", "Sparkly granite", " to Yosemite"),
  find("fd-jade", "Bit of jade", " to Big Sur"),
  find("fd-urchin", "Sea urchin", " to Monterey"),
  find("fd-wax", "Surf wax", " to Santa Cruz"),
  find("fd-seeds", "Pumpkin seeds", " to Half Moon Bay"),
  find("fd-token", "Cable car token", " to San Francisco"),
];
const decor = new Map(DECOR.map((d) => [d.id, d]));
/** A birthday photo (`bp-2027-1a2b3c4d`) is made on the day, so it isn't in the list. Its real name: `photos` in the pet's state. */
export const isPartyPhoto = (id: string) => id.startsWith("bp-");
export const partyPhoto = (id: string, name = `Birthday ${id.split("-")[1]}`): Decor => ({ id, name, spot: "wall", earn: "From a birthday party" });
export const decorById = (id: string) => decor.get(id) ?? (isPartyPhoto(id) ? partyPhoto(id) : undefined);
/** Things friends leave and walks bring home are many and small: they sit in groups of their own while you decorate. */
export type DecorGroup = "photos" | "keepsakes" | "finds" | "trophies";
const GROUPS: Record<string, DecorGroup> = { ph: "photos", bp: "photos", kp: "keepsakes", fd: "finds", tr: "trophies" };
export const groupOf = (id: string): DecorGroup | undefined => GROUPS[id.slice(0, 2)];
export const themeById = (id: string) => THEMES.find((t) => t.id === id);
export const themePieces = (id: string) => DECOR.filter((d) => d.theme === id);
/** Free from the start. */
export const isFree = (d: Decor) => !d.price && !d.earn;

/** A week off for the whole family: pauses the tummy. */
export const SITTER = { id: "sitter", name: "Pet sitter", price: 60, days: 7 };

/** Race days that earn a medal. */
export const RACE_MEDALS: Record<string, string> = { "2027-03-07": "medal-napa", "2027-07-25": "medal-sf" };

/** On the front shelf at 25% off for the month. Still sold, at full price, the rest of the year. */
export const FEATURED: Record<number, string[]> = {
  1: ["sweater", "beanie", "li-string", "th-cabin"],
  2: ["rainboots", "umbrella", "rg-heart", "wp-forest"],
  3: ["grapecrown", "racers", "wa-medals", "th-wine"],
  4: ["raincoat", "flowers", "co-plant", "th-green"],
  5: ["tutu", "clogs", "wp-map", "rg-rainbow"],
  6: ["sunnies", "fogcloud", "co-tent", "th-loft"],
  7: ["singlet", "wings", "rg-finish", "th-beach"],
  8: ["helmet", "lei", "li-disco", "th-space"],
  9: ["glasses", "backpack", "sh-books", "co-beanbag"],
  10: ["dinohood", "cape", "wp-stars", "li-lantern"],
  11: ["vest", "toque", "co-fridge", "fl-tatami"],
  12: ["scarf", "fogslippers", "li-bunting", "th-cabin"],
};

/** The full price of anything that's sold for coins. */
export const priceOf = (id: string): number | undefined => accessoryById(id)?.price ?? decorById(id)?.price ?? themeById(id)?.price ?? (id === YARD.id ? YARD.price : undefined);
export const nameOf = (id: string): string | undefined => accessoryById(id)?.name ?? decorById(id)?.name ?? themeById(id)?.name ?? foodById(id)?.name ?? (id === GOLD_SHELL ? "Gold shell" : id === YARD.id ? YARD.name : undefined);
