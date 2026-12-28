import type { PetLook } from "../../design-system";
import { FRIENDS, friendById } from "../../data/petFriends";
import { STOPS } from "../../data/petRoad";

const ROAD_FRIENDS = FRIENDS.filter((f) => f.group === "road");
import { SPECIES } from "../../data/petCatalog";
import { seeded } from "../../lib/seeded";
import type { Sky } from "./sketches";

/** GAME.md as data for the Game plan tab. When GAME.md changes, change it here too. Nothing in the app reads this. */

/* ---------- things to put out ---------- */

export interface Toy {
  id: string;
  name: string;
  size: "small" | "large" | "window";
  /** First guess, in coins (or ribbons). */
  price: number;
  currency?: "ribbon";
  /** How a friend uses it: climbs in, sits on top, or stays beside it. */
  use: "in" | "on" | "beside";
}
export const TOYS: Toy[] = [
  { id: "box", name: "Cardboard box", size: "small", price: 20, use: "in" },
  { id: "ball", name: "Ball", size: "small", price: 40, use: "beside" },
  { id: "plant", name: "Potted fern", size: "small", price: 45, use: "beside" },
  { id: "yarn", name: "Yarn", size: "small", price: 50, use: "beside" },
  { id: "flowers", name: "Flower pot", size: "small", price: 55, use: "beside" },
  { id: "cushion", name: "Cushion", size: "small", price: 60, use: "on" },
  { id: "umbrella", name: "Umbrella stand", size: "small", price: 4, currency: "ribbon", use: "beside" },
  { id: "lantern", name: "Star lantern", size: "small", price: 6, currency: "ribbon", use: "beside" },
  { id: "pool", name: "Kiddie pool", size: "large", price: 260, use: "in" },
  { id: "bookcase", name: "Bookcase", size: "large", price: 300, use: "beside" },
  { id: "tent", name: "Play tent", size: "large", price: 320, use: "beside" },
  { id: "ballpit", name: "Ball pit", size: "large", price: 400, use: "in" },
  { id: "chime", name: "Wind chime", size: "window", price: 90, use: "beside" },
  { id: "feeder", name: "Window feeder", size: "window", price: 120, use: "beside" },
];
export const toyById = (id: string) => TOYS.find((t) => t.id === id)!;

export interface Spot {
  id: string;
  size: Toy["size"];
  name: string;
  /** Where its foot is, in art pixels. */
  x: number;
  y: number;
}
export const SPOTS: Record<"room" | "yard", Spot[]> = {
  room: [
    { id: "win", size: "window", name: "Window", x: 36, y: 50 },
    { id: "big1", size: "large", name: "Large spot, left", x: 36, y: 158 },
    { id: "big2", size: "large", name: "Large spot, right", x: 128, y: 158 },
    { id: "s1", size: "small", name: "Small spot, left", x: 24, y: 212 },
    { id: "s2", size: "small", name: "Small spot, right", x: 140, y: 212 },
    { id: "s3", size: "small", name: "Small spot, front", x: 82, y: 256 },
  ],
  yard: [
    { id: "y1", size: "large", name: "Large spot, left", x: 36, y: 186 },
    { id: "y2", size: "large", name: "Large spot, right", x: 128, y: 186 },
    { id: "ys1", size: "small", name: "Small spot, left", x: 24, y: 232 },
    { id: "ys2", size: "small", name: "Small spot, right", x: 140, y: 232 },
    { id: "ys3", size: "small", name: "Small spot, front", x: 82, y: 258 },
  ],
};

/* ---------- friends ---------- */

export type Group = "neighbor" | "road" | "rare";
export interface Guest {
  id: string;
  name: string;
  group: Group;
  /** Neighbors borrow a pet's body. The others have a drawing of their own. */
  look?: PetLook;
  /** What brings them, as toy ids; `tree` and `pond` come with the yard. */
  likes: string[];
  likesText: string;
  /** Its own food: on the plate it brings this friend for certain. */
  food?: string;
  /** Road miles before they can come. */
  at?: number;
  note: string;
  hint: string;
  hello: string;
  keepsake?: string;
  color: string;
}

const neighbor = (id: string, name: string, species: PetLook["species"], wear: PetLook["wear"], likes: string[], likesText: string, food: string, color: string): Guest => {
  const s = SPECIES.find((x) => x.id === species)!;
  return { id, name, group: "neighbor", look: { species, stage: "junior", wear }, likes, likesText, food, color, note: `${s.name}, lives nearby`, hint: "Lives nearby", hello: `${s.sound} Hi, neighbor!` };
};
const ROAD: Record<string, { likes: string[]; text: string; color: string }> = {
  parrot: { likes: ["feeder"], text: "Window feeder, bunting", color: "leaf" },
  slug: { likes: ["plant"], text: "Potted fern, redwood wallpaper", color: "butter" },
  elk: { likes: ["plant"], text: "Big leafy plant, lawn floor", color: "peach" },
  seal: { likes: ["ball", "pool"], text: "Ball, kiddie pool", color: "sky" },
  raccoon: { likes: ["box", "lantern"], text: "Cardboard box, star lantern", color: "stone" },
  bear: { likes: ["tent"], text: "Beanbag, play tent, picnic set", color: "gold" },
  hummingbird: { likes: ["feeder", "flowers"], text: "Flower pot, window feeder", color: "teal" },
  quail: { likes: ["cushion", "plant"], text: "Potted fern, cushion", color: "peach" },
  pelican: { likes: ["pool"], text: "Fishbowl, kiddie pool", color: "sky" },
  monarch: { likes: ["flowers"], text: "Flower pot, lawn floor", color: "coral" },
};
const rare = (id: string, name: string, note: string, hint: string, hello: string, color: string): Guest => ({ id, name, group: "rare", likes: [], likesText: note, note, hint, hello, color });

export const GUESTS: Guest[] = [
  neighbor("scout", "Scout", "golden", { neck: "bandana" }, ["ball", "pool"], "Ball, kiddie pool", "biscuit", "butter"),
  neighbor("rosie", "Rosie", "pig", { neck: "bowtie" }, ["box", "ballpit"], "Cardboard box, ball pit", "corn", "berry"),
  neighbor("dumpling", "Dumpling", "panda", { head: "beret" }, ["cushion", "tent"], "Cushion, play tent", "bamboo", "leaf"),
  neighbor("angus", "Angus", "highland", { neck: "scarf" }, ["bookcase"], "Lawn floor, bookcase", "oats", "peach"),
  neighbor("tubs", "Tubs", "capybara", { head: "yuzu" }, ["pool", "cushion"], "Kiddie pool, cushion", "melon", "teal"),
  neighbor("noodle", "Noodle", "alpaca", { head: "beanie" }, ["yarn", "chime"], "Yarn, wind chime", "hay", "sky"),
  neighbor("chai", "Chai", "redpanda", { face: "glasses" }, ["bookcase", "tent"], "Bookcase, play tent", "berries", "coral"),
  neighbor("juniper", "Juniper", "bunny", { head: "flowers" }, ["box", "yarn"], "Cardboard box, yarn", "carrot", "grape"),
  ...ROAD_FRIENDS.map((f): Guest => {
    const stop = STOPS.find((s) => s.friend === f.id)!;
    const r = ROAD[f.id];
    return { id: f.id, name: f.name.split(" the ")[0], group: "road", likes: r.likes, likesText: r.text, food: f.food, at: stop.at, note: `Met at ${stop.name}`, hint: f.hint, hello: f.hello, keepsake: f.keepsake, color: r.color };
  }),
  rare("karl", "Karl", "A foggy morning", "Only when you can't see the bridge", "Is it me, or is it hard to see?", "stone"),
  rare("duck", "Puddles", "A rainy day, umbrella stand out", "Loves the weather you don't", "Lovely weather! Truly lovely.", "sky"),
  rare("owl", "Luna", "After 8pm, with the lights up", "A night owl", "Who? Me. Hello.", "plum"),
  rare("tortoise", "Sage", "An honored rest day", "Comes only on rest days", "Slow is a pace, too.", "leaf"),
  rare("otter", "Otis", "You both met your goal, something from the ribbon shelf out", "Shows up when you both do", "Two of you! My favorite number.", "butter"),
  rare("mayor", "The Mayor", "Race week only", "Very busy. Makes time for big days", "A speech? Oh, if you insist!", "coral"),
  // The six of plan 11, straight from the app.
  ...([["horang", "coral"], ["kkachi", "sky"], ["hana", "plum"], ["baek", "teal"], ["nacho", "berry"], ["pooh", "gold"]] as const).map(([id, color]) => {
    const f = friendById(id)!;
    return rare(id, f.short, f.when!, f.hint.replace(/\.$/, ""), f.hello, color);
  }),
];
export const guestById = (id: string) => GUESTS.find((g) => g.id === id)!;
export const GROUPS: Array<{ id: Group; name: string; text: string }> = [
  { id: "neighbor", name: "Neighbors", text: "Can visit from day one. They borrow the eight pets' bodies, with something of their own on, so they need no art of their own." },
  { id: "road", name: "Road friends", text: "Met at stops as your miles add up. Each has its own drawing, a small voice, and a food of its own from its region." },
  { id: "rare", name: "Rare guests", text: "Need something special: the weather, the hour, a rest day, both of you having a good day, a dish or a disguise. Two couples come as two." },
];

/* ---------- who comes: a sketch of the rule in GAME.md §4 ---------- */

export type Hour = "morning" | "afternoon" | "evening";
export interface Moment {
  day: number;
  hour: Hour;
  sky: Sky;
  rest: boolean;
  both: boolean;
  raceWeek: boolean;
  miles: number;
  yard: boolean;
  food: string | null;
  out: Record<string, string | undefined>;
}
export interface Visit {
  guest: Guest;
  /** Spot id, or `tree`, `pond`, `free` for one that just stands around. */
  spot: string;
  /** Second friend at a large spot. */
  second: boolean;
  why: string;
}

const RARE: Record<string, (m: Moment, has: (toy: string) => boolean) => string | false> = {
  karl: (m) => m.sky === "fog" && m.hour === "morning" && "it's a foggy morning",
  duck: (m, has) => m.sky === "rain" && has("umbrella") && "it's raining and the umbrella stand is out",
  owl: (m) => m.hour === "evening" && "it's late and the lights are on",
  tortoise: (m) => m.rest && "today is a rest day",
  otter: (m, has) => m.both && has("lantern") && "you both met your goal, and the star lantern is out",
  mayor: (m) => m.raceWeek && "it's race week",
};

/** At most this many at once, so the room stays readable. */
export const MAX_GUESTS = 4;

export function visitsAt(m: Moment): Visit[] {
  const spots = SPOTS[m.yard ? "yard" : "room"].filter((s) => m.out[s.id]);
  const has = (toy: string) => spots.some((s) => m.out[s.id] === toy);
  const roll = (what: string) => seeded(`${what} ${m.day} ${m.hour} ${m.yard} ${m.food} ${spots.map((s) => m.out[s.id]).join()}`);
  const room = new Map<string, number>(spots.map((s) => [s.id, s.size === "large" ? 2 : 1]));
  if (m.yard) room.set("tree", 1).set("pond", 1);
  let free = 2;
  const visits: Visit[] = [];

  const sit = (guest: Guest, spot: string, why: string) => {
    const left = room.get(spot)!;
    const large = SPOTS[m.yard ? "yard" : "room"].find((s) => s.id === spot)?.size === "large";
    visits.push({ guest, spot, second: large && left === 1, why });
    room.set(spot, left - 1);
  };
  // Rare guests first: when their moment comes, they come.
  GUESTS.filter((g) => g.group === "rare").forEach((g) => {
    const why = RARE[g.id]?.(m, has);
    if (!why || !free || visits.length >= MAX_GUESTS - 1) return;
    free--;
    visits.push({ guest: g, spot: "free", second: free === 0, why });
  });
  // Its own food brings a friend for certain; toys only maybe.
  const called = GUESTS.find((g) => g.food && g.food === m.food && g.group !== "rare" && (g.at ?? 0) <= m.miles);
  if (called) {
    const spot = called.likes.find((l) => room.has(l)) ?? spots.find((s) => called.likes.includes(m.out[s.id]!))?.id;
    if (spot) sit(called, spot, "came for its own food");
    else if (free) visits.push({ guest: called, spot: "free", second: --free === 0, why: "came for its own food" });
  }
  GUESTS.filter((g) => g !== called && g.group !== "rare" && (g.at ?? 0) <= m.miles)
    .map((g) => ({ g, liked: g.likes.filter((l) => room.has(l) || has(l)).length }))
    .filter(({ g, liked }) => liked && roll(g.id) < (liked > 1 ? 0.4 : 0.25))
    .sort((a, b) => roll("order" + a.g.id) - roll("order" + b.g.id))
    .forEach(({ g }) => {
      if (visits.length >= MAX_GUESTS) return;
      const spot = g.likes.map((l) => (room.has(l) ? l : spots.find((s) => m.out[s.id] === l && room.get(s.id))?.id)).find((s) => s && room.get(s));
      if (!spot) return;
      const thing = spot === "tree" ? "the tree" : spot === "pond" ? "the pond" : `the ${toyById(m.out[spot]!).name.toLowerCase()}`;
      sit(g, spot, `came to play: likes ${thing}`);
    });
  return visits;
}

/* ---------- the season ---------- */

export const CHAPTERS = [
  { from: 1, to: 3, dates: "Dec 7 – Dec 27", name: "The egg", color: "butter", opens: ["The egg, and hatching", "The room and its first spots", "The eight neighbors"] },
  { from: 4, to: 10, dates: "Dec 28 – Feb 14", name: "The road opens", color: "sky", opens: ["The first road friends", "Ribbons and the ribbon shelf", "Saving for the yard"] },
  { from: 11, to: 13, dates: "Feb 15 – Mar 7", name: "Napa race week", color: "berry", opens: ["Napa Valley Marathon, Mar 7", "The first gathering of friends", "The Mayor visits"] },
  { from: 14, to: 22, dates: "Mar 8 – May 9", name: "The yard", color: "leaf", opens: ["The yard, with its tree and pond", "Whole-room themes", "Rare guests and harder games"] },
  { from: 23, to: 33, dates: "May 10 – Jul 25", name: "The long way home", color: "coral", opens: ["Champion", "The last stops on the road", "San Francisco Marathon, Jul 25: every friend at the start line"] },
];

/** How many of the plans are built: the next one is "Next" in the list. */
export const PLANS_BUILT = 13;
export const PLANS: Array<{ name: string; what: string; game?: boolean }> = [
  { name: "App shell", what: "Header, tab bar, sheets, and the setting for your shell color" },
  { name: "Today", what: "The Start Line" },
  { name: "Week, Calendar, Plan", what: "The Route" },
  { name: "Home", what: "The full-screen room and its spots, with the room pieces and themes that already exist", game: true },
  { name: "Corner Shop", what: "The shop, the closet, the wallet, ribbons, toys and all 45 outfits", game: true },
  { name: "Road, friends, Guest Book", what: "18 friends, the plate, the Guest Book, the map with its postcards, finds from walks", game: true },
  { name: "Arcade", what: "Any of the seven games, five lights each, stars and trophies, a twist every week, the Sunday duet", game: true },
  { name: "Sticker Book, quests, tricks", what: "41 stickers with your own pet on them, three team quests a week, and six tricks it learns", game: true },
  { name: "Yard and Garden", what: "The second screen, twelve rare guests, race week, a flower for every finished week, and the Garden in its new frame", game: true },
  { name: "Birthdays, the Feed, your tabs", what: "A party twice a year, a card from the other one, and a photo of your pet as it was that day", game: true },
  { name: "Six more rare guests", what: "New Year's royal couple and four more, and a bigger window in the room", game: true },
  { name: "A food for every friend", what: "Everyone comes for a dish of their own, sold in the shop", game: true },
  { name: "Kayla and Jan", what: "You two as pixel people. Built: the hatching, New Year's Eve and the fireworks. Then birthdays, races and coming home", game: true },
];
