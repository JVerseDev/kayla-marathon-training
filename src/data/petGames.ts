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
}

export const GAMES: GameInfo[] = [
  { id: "dash", name: "Treat Dash", day: 1, icon: "hurdle", how: "Tap to hop. Hold to jump higher.", more: "Five clean in a row and treats count double.", did: "played Treat Dash" },
  { id: "stack", name: "Pancake Stack", day: 2, icon: "pancakes", how: "Tap to drop each pancake on the stack.", more: "Whatever hangs over falls off. Perfect drops count double.", did: "stacked pancakes" },
  { id: "balloon", name: "Balloon Ride", day: 3, icon: "balloon", how: "Hold to rise. Let go to sink.", more: "Five gaps in a row and treats count double.", did: "went on a balloon ride" },
  { id: "copycat", name: "Copycat", day: 4, icon: "copycat", how: "Watch the dance, then tap it back.", more: "It gets one move longer every time.", did: "played Copycat" },
  { id: "fetch", name: "Fetch!", day: 5, icon: "ball", how: "Pull back anywhere, then let go to throw.", more: "Six throws. Mind the wind, and aim for the middle.", did: "played fetch" },
  { id: "drop", name: "Snack Drop", day: 6, icon: "soap", how: "Slide your finger to catch the snacks.", more: "Dodge the soap bubbles! Five in a row and treats count double.", did: "caught falling snacks" },
  { id: "trail", name: "Trail Map", day: 0, icon: "paw", how: "Draw one path over every paw print.", more: "Three maps, no clock. Stepping back costs a little of the bonus.", did: "solved the trail map" },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
