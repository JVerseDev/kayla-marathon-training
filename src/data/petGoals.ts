import { BIRTHDAY_COINS } from "../lib/birthday";
import type { AnimId } from "../design-system/pixel/motion";

/** Levels, tricks, stickers and personality. Rewards are looked up here when a claim is replayed, so amounts stay in one place. */

export const LEVEL_XP = 150;
export const LEVEL_COINS = 10;
export const QUEST_COINS = 15;
export const QUEST_ALL_COINS = 30;
/** For filling the Sunday bar together. */
export const DUET_COINS = 20;

export type TrickId = "wave" | "spin" | "bow" | "dance" | "dead" | "moonwalk";
export interface Trick {
  id: TrickId;
  name: string;
  level: number;
  /** How it moves (design-system/pixel/motion.ts), and which frame of it makes a good picture. */
  anim: AnimId;
  still: number;
  /** What it says the first time it shows it. */
  line: string;
}
export const TRICKS: Trick[] = [
  { id: "wave", name: "Wave", level: 3, anim: "wave", still: 3, line: "Hi! HI! Look, I can wave!" },
  { id: "spin", name: "Spin", level: 7, anim: "twirl", still: 32, line: "Watch this. Three times around!" },
  { id: "bow", name: "Take a bow", level: 12, anim: "bow", still: 5, line: "Thank you, thank you. No autographs." },
  { id: "dance", name: "Dance", level: 17, anim: "dance", still: 9, line: "I made up a dance. It's called snack time." },
  { id: "dead", name: "Play dead", level: 22, anim: "dead", still: 15, line: "I'll be very still now. Don't look." },
  { id: "moonwalk", name: "Moonwalk", level: 28, anim: "moonwalk", still: 0, line: "My feet go forward. I don't. Magic!" },
];
export const trickById = (id: string) => TRICKS.find((t) => t.id === id);

export type TraitId = "earlybird" | "explorer" | "player" | "napper" | "foodie" | "cuddler";
export const TRAITS: Record<TraitId, { name: string; blurb: string; lines: string[] }> = {
  earlybird: { name: "Early bird", blurb: "Raised on morning runs.", lines: ["The sun and I have a meeting.", "I was up before the fog!", "Mornings smell like shoes."] },
  explorer: { name: "Explorer", blurb: "Raised on long walks.", lines: ["What's around THAT corner?", "I drew us a map. It's mostly snacks.", "Let's go the long way."] },
  player: { name: "Player", blurb: "Raised on mini-games.", lines: ["Best of three?", "I've been practicing for today's game.", "The hurdles are scared of me."] },
  napper: { name: "Zen napper", blurb: "Raised on proper rest days.", lines: ["Resting is a sport. I'm a pro.", "Breathe in… breathe out… snack.", "No rush. We'll get there."] },
  foodie: { name: "Foodie", blurb: "Raised on very good snacks.", lines: ["I'd pair this with a melon.", "Notes of oat. Hints of oat.", "Is there a dessert menu?"] },
  cuddler: { name: "Cuddler", blurb: "Raised on cuddles.", lines: ["One more cuddle. For science.", "You're warm. I'm staying.", "Hugs are carbs for the heart."] },
};

export type PageId = "first" | "training" | "rest" | "care" | "together" | "road" | "room" | "secret";
export const PAGES: Array<{ id: PageId; name: string }> = [
  { id: "first", name: "First times" },
  { id: "training", name: "Training" },
  { id: "rest", name: "Rest and steps" },
  { id: "care", name: "Care" },
  { id: "together", name: "Team and games" },
  { id: "road", name: "Road and friends" },
  { id: "room", name: "Room and closet" },
  { id: "secret", name: "Secret" },
];

/** Bronze, silver, gold. A sticker with one step pays `ONE_COINS`. */
export const TIER_COINS = [10, 25, 50];
export const TIER_NAME = ["Bronze", "Silver", "Gold"];
export const ONE_COINS = 25;

/** Everything a sticker can count. Worked out in lib/petGoals.ts. */
export type StatId =
  | "baths" | "equips" | "cheers" | "comments" | "placed"
  | "miles" | "sessions" | "longs" | "types" | "races" | "ribbons"
  | "rests" | "recoveries" | "restTogether"
  | "tenK" | "tenKTogether" | "steps"
  | "careDays" | "cuddles" | "favorites" | "foods" | "level"
  | "teamDays" | "relays" | "gameBest" | "gameKinds" | "trophies"
  | "postcards" | "friends" | "finds" | "keepsakes" | "sets" | "themes" | "spots"
  | "inSync" | "sleepy" | "bubbles" | "twins" | "exact26" | "dressed";

/** What to do for it. The picture on it is in design-system/pixel/stickers.ts, by the same id. */
export interface Sticker {
  /** Saved in claims forever: never change one. */
  id: string;
  page: PageId;
  name: string;
  /** What to do. `{n mile}` is the number to reach with its word: “1 mile”, “25 miles”, `{n}` just the number. Read it with `howTo`. */
  how: string;
  stat: StatId;
  at: number[];
  /** Needs two people. Hidden in a home of one. */
  pair?: boolean;
}

export const STICKERS: Sticker[] = [
  { id: "bath", page: "first", name: "Squeaky clean", how: "Give it a bath", stat: "baths", at: [1] },
  { id: "outfit", page: "first", name: "Dressed up", how: "Put on an outfit", stat: "equips", at: [1] },
  { id: "cheer1", page: "first", name: "High-five!", how: "Send a high-five", stat: "cheers", at: [1], pair: true },
  { id: "letter1", page: "first", name: "You've got mail", how: "Write a comment in the feed", stat: "comments", at: [1], pair: true },
  { id: "room1", page: "first", name: "Home sweet home", how: "Change something in the room", stat: "placed", at: [1] },

  { id: "miles", page: "training", name: "Team miles", how: "Run {n mile} together", stat: "miles", at: [25, 100, 500] },
  { id: "sessions", page: "training", name: "Showing up", how: "Finish {n workout}", stat: "sessions", at: [10, 50, 120] },
  { id: "longs", page: "training", name: "Long haul", how: "Finish {n long run}", stat: "longs", at: [1, 6, 20] },
  { id: "types", page: "training", name: "All-rounder", how: "Try {n kind} of workout", stat: "types", at: [3, 5] },
  { id: "race", page: "training", name: "Race day", how: "Finish a race", stat: "races", at: [1] },
  { id: "ribbons", page: "training", name: "Ribbon box", how: "Earn {n ribbon} with training", stat: "ribbons", at: [3, 15, 40] },

  { id: "rests", page: "rest", name: "Professional napping", how: "Take {n rest day}", stat: "rests", at: [5, 20, 60] },
  { id: "recoveries", page: "rest", name: "Nice and easy", how: "Do {n recovery workout}", stat: "recoveries", at: [1, 5, 15] },
  { id: "resttogether", page: "rest", name: "Lazy day for two", how: "Rest on the same day {n time}", stat: "restTogether", at: [1, 4, 10], pair: true },

  { id: "tenk", page: "rest", name: "Ten thousand", how: "Reach 10,000 steps on {n day}", stat: "tenK", at: [3, 25, 60] },
  { id: "tenktogether", page: "rest", name: "In step", how: "Both reach 10,000 steps on {n shared day}", stat: "tenKTogether", at: [1, 4, 10], pair: true },
  { id: "million", page: "rest", name: "A million steps", how: "Walk {n step} together", stat: "steps", at: [100000, 500000, 1000000] },

  { id: "caredays", page: "care", name: "Good company", how: "Look after it on {n day}", stat: "careDays", at: [7, 30, 100] },
  { id: "cuddles", page: "care", name: "Cuddle club", how: "Give {n cuddle}", stat: "cuddles", at: [20, 100, 300] },
  { id: "favorite", page: "care", name: "You know me", how: "Serve its favorite {n time}", stat: "favorites", at: [1, 10, 25] },
  { id: "foods", page: "care", name: "Snack critic", how: "Try {n different snack}", stat: "foods", at: [5, 10, 20] },
  { id: "level", page: "care", name: "Growing up", how: "Reach level {n}", stat: "level", at: [5, 15, 30] },

  { id: "teamdays", page: "together", name: "Goal met!", how: "Everyone meets their goal on {n day}", stat: "teamDays", at: [5, 30, 90] },
  { id: "cheers", page: "together", name: "Biggest fan", how: "Send {n high-five}", stat: "cheers", at: [10, 40, 100], pair: true },
  { id: "relays", page: "together", name: "Perfect harmony", how: "Fill the Sunday bar {n time}", stat: "relays", at: [1, 4, 12], pair: true },
  { id: "dash", page: "together", name: "Treat hunter", how: "Win {n treat} in one mini-game", stat: "gameBest", at: [25, 60, 100] },
  { id: "games", page: "together", name: "Game week", how: "Try {n different mini-game}", stat: "gameKinds", at: [3, 7] },
  { id: "trophies", page: "together", name: "Trophy shelf", how: "Win a trophy in {n mini-game}", stat: "trophies", at: [1, 4, 7] },

  { id: "postcards", page: "road", name: "Pen pal", how: "Collect {n postcard}", stat: "postcards", at: [1, 6, 13] },
  { id: "friends", page: "road", name: "Open house", how: "Meet {n friend}", stat: "friends", at: [3, 9, 18] },
  { id: "finds", page: "road", name: "Eyes on the ground", how: "Bring home {n find} from your walks", stat: "finds", at: [1, 8, 20] },
  { id: "keepsakes", page: "road", name: "Good host", how: "Get a keepsake from {n friend}", stat: "keepsakes", at: [1, 6, 14] },
  { id: "sets", page: "room", name: "Full outfit", how: "Own {n full set} of clothes", stat: "sets", at: [1, 2, 4] },
  { id: "theme", page: "room", name: "Interior designer", how: "Get a full room theme", stat: "themes", at: [1] },
  { id: "spots", page: "room", name: "Every nook", how: "Decorate {n part} of the room", stat: "spots", at: [7] },

  { id: "insync", page: "secret", name: "In sync", how: "You both finished a workout within ten minutes of each other", stat: "inSync", at: [1], pair: true },
  { id: "sleepy", page: "secret", name: "Sweet dreams", how: "Someone cuddled it while it was asleep", stat: "sleepy", at: [1] },
  { id: "bubbles", page: "secret", name: "Straight to the tub", how: "A bath within half an hour of a workout", stat: "bubbles", at: [1] },
  { id: "twins", page: "secret", name: "Great minds", how: "You both picked the same snack on the same day", stat: "twins", at: [1], pair: true },
  { id: "exact26", page: "secret", name: "Twenty-six and a bit", how: "Exactly 26 treats in one mini-game", stat: "exact26", at: [1] },
  { id: "dressed", page: "secret", name: "Head to toe", how: "Something on every part of it at once", stat: "dressed", at: [6] },
];
export const stickerById = (id: string) => STICKERS.find((s) => s.id === id);
/** What to do for a step of a sticker, in words. */
export const howTo = (s: Sticker, n: number) => s.how.replace(/\{n ?([^}]*)\}/, (_, word: string) => (word === "time" && n === 1 ? "once" : `${n.toLocaleString("en-US")}${word && " " + word}${!word || n === 1 ? "" : "s"}`));
/** The rim after this many steps: 1 bronze, 2 silver, 3 gold. The last step is always gold. */
export const metalOf = (s: Sticker, steps: number) => 3 - (s.at.length - steps);
export const tierCoins = (s: Sticker, tier: number) => (s.at.length === 1 ? ONE_COINS : TIER_COINS[tier]);

/**
 * What a claim pays. Items: `level:7`, `sticker:miles:0` (tier), `quest:2027-01-04:1` or `quest:2027-01-04:all`, `relay:2027-01-10` (the Sunday duet), `bday:…` (a birthday, lib/birthday.ts).
 * Unknown ones pay nothing.
 */
export function claimCoins(item: string): number {
  const [what, id, n] = item.split(":");
  if (what === "level") return Number(id) >= 2 ? LEVEL_COINS : 0;
  if (what === "bday") return BIRTHDAY_COINS;
  if (what === "relay") return id ? DUET_COINS : 0;
  if (what === "quest") return n === "all" ? QUEST_ALL_COINS : ["0", "1", "2"].includes(n) ? QUEST_COINS : 0;
  if (what === "sticker") {
    const s = stickerById(id);
    return s && s.at[Number(n)] !== undefined ? tierCoins(s, Number(n)) : 0;
  }
  return 0;
}
export const levelOf = (xp: number) => Math.floor(Math.max(0, xp) / LEVEL_XP) + 1;
