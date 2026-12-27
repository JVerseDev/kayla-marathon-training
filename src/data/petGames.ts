/** The seven mini-games, one for each day of the week. Rules: lib/games/*. Screens: components/pet/games/*. */

export type GameId = "dash" | "stack" | "balloon" | "copycat" | "fetch" | "drop" | "trail";

export interface GameInfo {
  id: GameId;
  name: string;
  /** Day of the week, 0 = Sunday. */
  day: number;
  /** Item art for buttons and lists. */
  icon: string;
  /** What you do, on the start screen. */
  how: string;
  /** What to watch out for, right under it. */
  more: string;
  /** For the "lately" list: "Jan …". */
  did: string;
  /** Its own star: something only this game can ask for. */
  feat: string;
  /** What a windy, golden and dark week do to it. */
  twist: Record<"wind" | "gold" | "night", string>;
  /** What's new in it from the third light on. */
  third: string;
  /** Its cabinet: one of Pocket's ramps. */
  color: "leaf" | "butter" | "sky" | "grape" | "peach" | "berry" | "teal";
}

export const GAMES: GameInfo[] = [
  { id: "dash", name: "Treat Dash", day: 1, icon: "hurdle", how: "Tap to hop. Hold to jump higher.", more: "Five clean in a row and treats count double.", did: "played Treat Dash",
    feat: "10 hurdles in a row", twist: { wind: "Hops are shorter", gold: "Gold between the hurdles", night: "You see one hurdle ahead" }, third: "A stream with a stone in it: two hops in a row.", color: "leaf" },
  { id: "stack", name: "Pancake Stack", day: 2, icon: "pancakes", how: "Tap to drop each pancake on the stack.", more: "Whatever hangs over falls off. Perfect drops count double.", did: "stacked pancakes",
    feat: "3 perfect drops in a row", twist: { wind: "The stack sways", gold: "A golden pancake to land dead center", night: "Only a lamp around the plate" }, third: "Small pancakes: land one on top and the stack keeps its width.", color: "butter" },
  { id: "balloon", name: "Balloon Ride", day: 3, icon: "balloon", how: "Hold to rise. Let go to sink.", more: "Five gaps in a row and treats count double.", did: "went on a balloon ride",
    feat: "10 gaps in a row", twist: { wind: "More gusts", gold: "Gold near the edges", night: "Stars mark the way" }, third: "Gaps that slide up and down.", color: "sky" },
  { id: "copycat", name: "Copycat", day: 4, icon: "copycat", how: "Watch the dance, then tap it back.", more: "It gets one move longer every time.", did: "played Copycat",
    feat: "Copy a dance backwards", twist: { wind: "A faster dance", gold: "A golden move counts twice", night: "A spotlight on a dark stage" }, third: "A friend jumps in. Copy only your own pet!", color: "grape" },
  { id: "fetch", name: "Fetch!", day: 5, icon: "ball", how: "Pull back anywhere, then let go to throw.", more: "Six throws, then four from the other side. Mind the wind.", did: "played fetch",
    feat: "3 bullseyes", twist: { wind: "The wind turns while you aim", gold: "A golden ball near the end", night: "Only the target glows" }, third: "A tree in the way: throw over it.", color: "peach" },
  { id: "drop", name: "Snack Drop", day: 6, icon: "apple", how: "Slide your finger to catch the snacks.", more: "Dodge the soap bubbles! Five in a row and treats count double.", did: "caught falling snacks",
    feat: "10 snacks in a row", twist: { wind: "Snacks drift", gold: "A golden rain at the end", night: "Snacks light up near the ground" }, third: "Paper bags: a snack or soap? You see which on the way down.", color: "berry" },
  { id: "trail", name: "Trail Map", day: 0, icon: "paw", how: "Draw one path over every paw print.", more: "Four maps, no clock. The last one has two paths.", did: "solved the trail map",
    feat: "2 maps without stepping back", twist: { wind: "Faint prints: step on them or don't", gold: "A golden print to finish on", night: "Lift your finger to see the whole map" }, third: "One-way paw prints.", color: "teal" },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
