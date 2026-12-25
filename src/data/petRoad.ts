/**
 * The Road to SF: a storybook loop of California the pet walks on everyone's miles.
 * `at` is in road miles (workout miles, plus 1 for each 10,000-step day). Distances are for pacing, not a real map.
 */
export interface Stop {
  id: string;
  name: string;
  at: number;
  /** Written on the back of the postcard, in the pet's voice. */
  note: string;
  /** Room piece you bring home (see DECOR). */
  souvenir?: string;
  /** Local who may visit from then on. */
  friend?: string;
}

export const STOPS: Stop[] = [
  { id: "goldengate", name: "Golden Gate Bridge", at: 12, note: "It isn't golden. It's orange! Nobody warned me.", souvenir: "sv-bridge", friend: "parrot" },
  { id: "redwoods", name: "The redwoods", at: 35, note: "I looked up for so long that I fell over.", souvenir: "sv-pinecone", friend: "slug" },
  { id: "reyes", name: "Point Reyes", at: 70, note: "313 steps down to the lighthouse. 313 steps back up. We don't talk about it.", souvenir: "sv-lighthouse", friend: "elk" },
  { id: "mendocino", name: "Mendocino", at: 120, note: "I found a beach made of sea glass. I took one piece. Okay, two.", souvenir: "sv-seaglass", friend: "seal" },
  { id: "shasta", name: "Mount Shasta", at: 200, note: "Snow! I made a tiny pet out of it. It looks like me.", souvenir: "sv-snowglobe", friend: "raccoon" },
  { id: "tahoe", name: "Lake Tahoe", at: 310, note: "The lake is so clear that my reflection waved first.", souvenir: "sv-boat", friend: "bear" },
  { id: "napa", name: "Napa Valley", at: 430, note: "They stomp the grapes here! Professionally! I have found my calling.", souvenir: "sv-grapes", friend: "hummingbird" },
  { id: "yosemite", name: "Yosemite", at: 560, note: "Half Dome is only half. I looked everywhere for the rest.", souvenir: "sv-halfdome", friend: "quail" },
  { id: "bigsur", name: "Big Sur", at: 680, note: "The road goes wiggle, wiggle, WOW.", souvenir: "sv-shell", friend: "pelican" },
  { id: "monterey", name: "Monterey", at: 800, note: "The jellyfish are asleep, I think. Or dancing. Hard to say.", souvenir: "sv-jelly", friend: "monarch" },
  { id: "santacruz", name: "Santa Cruz", at: 920, note: "I stood up on a surfboard for one whole second.", souvenir: "sv-surfboard" },
  { id: "halfmoon", name: "Half Moon Bay", at: 1040, note: "I asked for a small pumpkin. This IS the small one.", souvenir: "sv-pumpkin" },
  { id: "sf", name: "San Francisco", at: 1200, note: "We went all the way around, and the best part was who I came home to.", souvenir: "sv-cablecar" },
];
export const stopById = (id: string) => STOPS.find((s) => s.id === id);
/** Finishing this race brings the pet home from wherever it is on the road. */
export const HOMECOMING = "2027-07-25";

export interface Friend {
  id: string;
  name: string;
  /** Said on the day it visits. */
  hello: string;
  /** Room piece left after three snacks. */
  keepsake: string;
}
export const SNACKS_FOR_KEEPSAKE = 3;
export const FRIENDS: Friend[] = [
  { id: "parrot", name: "Pico the parrot", hello: "Hello! Hello! Snack! Hello!", keepsake: "kp-feather" },
  { id: "slug", name: "Slowmo the banana slug", hello: "I left on Tuesday. I made it!", keepsake: "kp-leaf" },
  { id: "elk", name: "Fern the tule elk", hello: "Mind the antlers. They're new.", keepsake: "kp-clover" },
  { id: "seal", name: "Dot the harbor seal", hello: "Do you have a bathtub?", keepsake: "kp-beachball" },
  { id: "raccoon", name: "Bandit the raccoon", hello: "I was never here.", keepsake: "kp-spoon" },
  { id: "bear", name: "Maple the bear cub", hello: "Is that snack… spoken for?", keepsake: "kp-honey" },
  { id: "hummingbird", name: "Zip the hummingbird", hello: "HiICan'tStayLongOkayMaybeALittle!", keepsake: "kp-vase" },
  { id: "quail", name: "Pip the quail", hello: "Please admire my hat feather.", keepsake: "kp-egg" },
  { id: "pelican", name: "Captain the pelican", hello: "I can hold eleven snacks in here.", keepsake: "kp-bobber" },
  { id: "monarch", name: "Flutter the monarch", hello: "I'm only passing through. For lunch.", keepsake: "kp-wing" },
];
export const friendById = (id: string) => FRIENDS.find((f) => f.id === id);
