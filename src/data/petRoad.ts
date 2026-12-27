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
  /** Local who may visit from then on (petFriends.ts). */
  friend?: string;
  /** What walks on the way here bring home. */
  find: string;
}

export const STOPS: Stop[] = [
  { id: "goldengate", name: "Golden Gate Bridge", at: 12, note: "It isn't golden. It's orange! Nobody warned me.", souvenir: "sv-bridge", friend: "parrot", find: "fd-ticket" },
  { id: "redwoods", name: "The redwoods", at: 35, note: "I looked up for so long that I fell over.", souvenir: "sv-pinecone", friend: "slug", find: "fd-frond" },
  { id: "reyes", name: "Point Reyes", at: 70, note: "313 steps down to the lighthouse. 313 steps back up. We don't talk about it.", souvenir: "sv-lighthouse", friend: "elk", find: "fd-oyster" },
  { id: "mendocino", name: "Mendocino", at: 120, note: "I found a beach made of sea glass. I took one piece. Okay, two.", souvenir: "sv-seaglass", friend: "seal", find: "fd-driftwood" },
  { id: "shasta", name: "Mount Shasta", at: 200, note: "Snow! I made a tiny pet out of it. It looks like me.", souvenir: "sv-snowglobe", friend: "raccoon", find: "fd-obsidian" },
  { id: "tahoe", name: "Lake Tahoe", at: 310, note: "The lake is so clear that my reflection waved first.", souvenir: "sv-boat", friend: "bear", find: "fd-pine" },
  { id: "napa", name: "Napa Valley", at: 430, note: "They stomp the grapes here! Professionally! I have found my calling.", souvenir: "sv-grapes", friend: "hummingbird", find: "fd-cork" },
  { id: "yosemite", name: "Yosemite", at: 560, note: "Half Dome is only half. I looked everywhere for the rest.", souvenir: "sv-halfdome", friend: "quail", find: "fd-granite" },
  { id: "bigsur", name: "Big Sur", at: 680, note: "The road goes wiggle, wiggle, WOW.", souvenir: "sv-shell", friend: "pelican", find: "fd-jade" },
  { id: "monterey", name: "Monterey", at: 800, note: "The jellyfish are asleep, I think. Or dancing. Hard to say.", souvenir: "sv-jelly", friend: "monarch", find: "fd-urchin" },
  { id: "santacruz", name: "Santa Cruz", at: 920, note: "I stood up on a surfboard for one whole second.", souvenir: "sv-surfboard", find: "fd-wax" },
  { id: "halfmoon", name: "Half Moon Bay", at: 1040, note: "I asked for a small pumpkin. This IS the small one.", souvenir: "sv-pumpkin", find: "fd-seeds" },
  { id: "sf", name: "San Francisco", at: 1200, note: "We went all the way around, and the best part was who I came home to.", souvenir: "sv-cablecar", find: "fd-token" },
];
export const stopById = (id: string) => STOPS.find((s) => s.id === id);
/** Finishing this race brings the pet home from wherever it is on the road. */
export const HOMECOMING = "2027-07-25";

/* ---------- finds ---------- */

/**
 * Small things the pet brings home from a walk (lib/finds.ts). These come from anywhere; each stop's `find` lies on the way
 * to it. Their names are in petCatalog.ts.
 */
export const EVERYDAY_FINDS = ["fd-pebble", "fd-cap", "fd-button", "fd-leaf", "fd-marble", "fd-key", "fd-penny", "fd-lace", "fd-stick", "fd-snail", "fd-pin", "fd-star"];

/** The old way to a keepsake: snacks shared with a friend. Nobody can share one any more, but old ones count. */
export const SNACKS_FOR_KEEPSAKE = 3;
