/** Levels, tricks, stickers and personality. Rewards are looked up here when a claim is replayed, so amounts stay in one place. */

export const LEVEL_XP = 150;
export const LEVEL_COINS = 10;
export const QUEST_COINS = 15;
export const QUEST_ALL_COINS = 30;
export const RELAY_COINS = 20;

export type TrickId = "wave" | "spin" | "bow" | "dance" | "dead" | "moonwalk";
export const TRICKS: Array<{ id: TrickId; name: string; level: number }> = [
  { id: "wave", name: "Wave", level: 3 },
  { id: "spin", name: "Spin", level: 8 },
  { id: "bow", name: "Take a bow", level: 14 },
  { id: "dance", name: "Dance", level: 20 },
  { id: "dead", name: "Play dead", level: 27 },
  { id: "moonwalk", name: "Moonwalk", level: 35 },
];

export type TraitId = "earlybird" | "explorer" | "player" | "napper" | "foodie" | "cuddler";
export const TRAITS: Record<TraitId, { name: string; blurb: string; lines: string[] }> = {
  earlybird: { name: "Early bird", blurb: "Raised on morning runs.", lines: ["The sun and I have a meeting.", "I was up before the fog!", "Mornings smell like shoes."] },
  explorer: { name: "Explorer", blurb: "Raised on long walks.", lines: ["What's around THAT corner?", "I drew us a map. It's mostly snacks.", "Let's go the long way."] },
  player: { name: "Player", blurb: "Raised on mini-games.", lines: ["Best of three?", "I've been practicing for today's game.", "The hurdles are scared of me."] },
  napper: { name: "Zen napper", blurb: "Raised on proper rest days.", lines: ["Resting is a sport. I'm a pro.", "Breathe in… breathe out… snack.", "No rush. We'll get there."] },
  foodie: { name: "Foodie", blurb: "Raised on very good snacks.", lines: ["I'd pair this with a melon.", "Notes of oat. Hints of oat.", "Is there a dessert menu?"] },
  cuddler: { name: "Cuddler", blurb: "Raised on cuddles.", lines: ["One more cuddle. For science.", "You're warm. I'm staying.", "Hugs are carbs for the heart."] },
};

export type PageId = "first" | "training" | "rest" | "steps" | "care" | "together" | "road" | "secret";
export const PAGES: Array<{ id: PageId; name: string }> = [
  { id: "first", name: "First times" },
  { id: "training", name: "Training" },
  { id: "rest", name: "Rest" },
  { id: "steps", name: "Steps" },
  { id: "care", name: "Care" },
  { id: "together", name: "Together" },
  { id: "road", name: "Road and room" },
  { id: "secret", name: "Secret" },
];

/** Bronze, silver, gold. A sticker with one step pays `ONE_COINS`. */
export const TIER_COINS = [10, 25, 50];
export const TIER_NAME = ["Bronze", "Silver", "Gold"];
export const ONE_COINS = 25;

/** Everything a sticker can count. Worked out in lib/petGoals.ts. */
export type StatId =
  | "baths" | "equips" | "cheers" | "letters" | "placed"
  | "miles" | "sessions" | "longs" | "types" | "races"
  | "rests" | "recoveries" | "restTogether"
  | "tenK" | "tenKTogether" | "steps"
  | "careDays" | "cuddles" | "favorites" | "foods" | "level"
  | "teamDays" | "relays" | "gameBest" | "gameKinds"
  | "postcards" | "keepsakes" | "sets" | "themes" | "spots"
  | "inSync" | "sleepy" | "bubbles" | "twins" | "exact26" | "dressed";

export interface Sticker {
  id: string;
  page: PageId;
  name: string;
  /** What to do. `{n}` is the number for the next step. */
  how: string;
  stat: StatId;
  at: number[];
  /** Item art shown on the sticker. */
  icon: string;
  /** Needs two people. Hidden in a home of one. */
  pair?: boolean;
}

export const STICKERS: Sticker[] = [
  { id: "bath", page: "first", name: "Squeaky clean", how: "Give it a bath", stat: "baths", at: [1], icon: "soap" },
  { id: "outfit", page: "first", name: "Dressed up", how: "Put on an outfit", stat: "equips", at: [1], icon: "hanger" },
  { id: "cheer1", page: "first", name: "High-five!", how: "Send a high-five", stat: "cheers", at: [1], icon: "hand", pair: true },
  { id: "letter1", page: "first", name: "You've got mail", how: "Send a letter", stat: "letters", at: [1], icon: "letter", pair: true },
  { id: "room1", page: "first", name: "Home sweet home", how: "Change something in the room", stat: "placed", at: [1], icon: "sitter" },

  { id: "miles", page: "training", name: "Team miles", how: "Run {n} miles together", stat: "miles", at: [25, 100, 500], icon: "shoe" },
  { id: "sessions", page: "training", name: "Showing up", how: "Finish {n} workouts", stat: "sessions", at: [10, 50, 120], icon: "flame" },
  { id: "longs", page: "training", name: "Long haul", how: "Finish {n} long runs", stat: "longs", at: [1, 6, 20], icon: "banana" },
  { id: "types", page: "training", name: "All-rounder", how: "Try {n} kinds of workout", stat: "types", at: [3, 5], icon: "ball" },
  { id: "race", page: "training", name: "Race day", how: "Finish a race", stat: "races", at: [1], icon: "medal" },

  { id: "rests", page: "rest", name: "Professional napping", how: "Take {n} rest days", stat: "rests", at: [5, 20, 60], icon: "pillow" },
  { id: "recoveries", page: "rest", name: "Nice and easy", how: "Do {n} recovery workouts", stat: "recoveries", at: [1, 5, 15], icon: "leafy" },
  { id: "resttogether", page: "rest", name: "Lazy day for two", how: "Rest on the same day {n} times", stat: "restTogether", at: [1, 5, 15], icon: "cocoa", pair: true },

  { id: "tenk", page: "steps", name: "Ten thousand", how: "Reach 10,000 steps on {n} days", stat: "tenK", at: [3, 25, 75], icon: "paw" },
  { id: "tenktogether", page: "steps", name: "In step", how: "Both reach 10,000 on the same day, {n} times", stat: "tenKTogether", at: [1, 5, 15], icon: "paws", pair: true },
  { id: "million", page: "steps", name: "A million steps", how: "Walk {n} steps together", stat: "steps", at: [100000, 500000, 1000000], icon: "map" },

  { id: "caredays", page: "care", name: "Good company", how: "Look after it on {n} days", stat: "careDays", at: [7, 30, 100], icon: "tummy" },
  { id: "cuddles", page: "care", name: "Cuddle club", how: "Give {n} cuddles", stat: "cuddles", at: [20, 100, 300], icon: "heart" },
  { id: "favorite", page: "care", name: "You know me", how: "Serve its favorite {n} times", stat: "favorites", at: [1, 10, 25], icon: "cupcake" },
  { id: "foods", page: "care", name: "Snack critic", how: "Try {n} different snacks", stat: "foods", at: [5, 10, 20], icon: "pretzel" },
  { id: "level", page: "care", name: "Growing up", how: "Reach level {n}", stat: "level", at: [5, 15, 30], icon: "glow" },

  { id: "teamdays", page: "together", name: "Goal met!", how: "Everyone meets their goal on {n} days", stat: "teamDays", at: [5, 30, 90], icon: "chest" },
  { id: "cheers", page: "together", name: "Biggest fan", how: "Send {n} high-fives", stat: "cheers", at: [10, 40, 100], icon: "hand", pair: true },
  { id: "relays", page: "together", name: "Pass the baton", how: "Finish {n} relays", stat: "relays", at: [1, 5, 20], icon: "baton", pair: true },
  { id: "dash", page: "together", name: "Treat hunter", how: "Win {n} treats in one mini-game", stat: "gameBest", at: [20, 35, 50], icon: "ticket" },
  { id: "games", page: "together", name: "Game week", how: "Try {n} different mini-games", stat: "gameKinds", at: [3, 7], icon: "copycat" },

  { id: "postcards", page: "road", name: "Pen pal", how: "Collect {n} postcards", stat: "postcards", at: [1, 6, 13], icon: "postcard" },
  { id: "keepsakes", page: "road", name: "Good host", how: "Get keepsakes from {n} friends", stat: "keepsakes", at: [1, 3, 6], icon: "gift" },
  { id: "sets", page: "road", name: "Full outfit", how: "Own {n} full sets", stat: "sets", at: [1, 3, 7], icon: "shop" },
  { id: "theme", page: "road", name: "Interior designer", how: "Get a full room theme", stat: "themes", at: [1], icon: "roller" },
  { id: "spots", page: "road", name: "Every nook", how: "Decorate all seven parts of the room", stat: "spots", at: [7], icon: "lamp" },

  { id: "insync", page: "secret", name: "In sync", how: "You both finished a workout within ten minutes of each other", stat: "inSync", at: [1], icon: "flame", pair: true },
  { id: "sleepy", page: "secret", name: "Sweet dreams", how: "Someone cuddled it while it was asleep", stat: "sleepy", at: [1], icon: "moon" },
  { id: "bubbles", page: "secret", name: "Straight to the tub", how: "A bath within half an hour of a workout", stat: "bubbles", at: [1], icon: "soap" },
  { id: "twins", page: "secret", name: "Great minds", how: "You both picked the same snack on the same day", stat: "twins", at: [1], icon: "apple", pair: true },
  { id: "exact26", page: "secret", name: "Twenty-six and a bit", how: "Exactly 26 treats in one mini-game", stat: "exact26", at: [1], icon: "ticket" },
  { id: "dressed", page: "secret", name: "Head to toe", how: "Something on every part of it at once", stat: "dressed", at: [6], icon: "crown" },
];
export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);
export const tierCoins = (s: Sticker, tier: number) => (s.at.length === 1 ? ONE_COINS : TIER_COINS[tier]);

/**
 * What a claim pays. Items: `level:7`, `sticker:miles:0` (tier), `quest:2027-01-04:1` or `quest:2027-01-04:all`, `relay:2027-01-06`.
 * Unknown ones pay nothing.
 */
export function claimCoins(item: string): number {
  const [what, id, n] = item.split(":");
  if (what === "level") return Number(id) >= 2 ? LEVEL_COINS : 0;
  if (what === "relay") return id ? RELAY_COINS : 0;
  if (what === "quest") return n === "all" ? QUEST_ALL_COINS : ["0", "1", "2"].includes(n) ? QUEST_COINS : 0;
  if (what === "sticker") {
    const s = stickerById(id);
    return s && s.at[Number(n)] !== undefined ? tierCoins(s, Number(n)) : 0;
  }
  return 0;
}
export const levelOf = (xp: number) => Math.floor(Math.max(0, xp) / LEVEL_XP) + 1;
