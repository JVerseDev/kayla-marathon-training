
/**
 * Everyone who may drop by for a visit. Who comes, and when, is worked out in lib/visits.ts: each comes for its own food,
 * and maybe to play with something it likes. The pet itself is never one of them.
 *
 * Neighbors borrow the eight pets' bodies and always wear something of their own (design-system/pixel/neighbors.ts). Road
 * friends are met at a stop (`friend` in petRoad.ts) and have their own drawing in design-system/pixel/friends.ts. Rare
 * guests come to the yard only, each when its moment is there (lib/rare.ts).
 */
export type FriendGroup = "neighbor" | "road" | "rare";
export interface Friend {
  id: string;
  /** What everyone calls it. */
  short: string;
  /** With what it is: "Pico the parrot". */
  name: string;
  group: FriendGroup;
  /** Room pieces it comes for (ids in petCatalog.ts), the easiest one to get first. */
  likes: string[];
  /** What it also comes for once there's a yard. */
  outdoors?: "tree" | "pond";
  /** Rare guests: the moment it needs, told once you've met. */
  when?: string;
  /**
   * Its own food (an id): on the plate it brings this friend, for certain, and nobody else. Only a couple shares one.
   * Without one it comes for its moment alone.
   */
  food?: string;
  /** In the Guest Book before you've met. */
  hint: string;
  /** Said when you meet it, and when you tap it. */
  hello: string;
  /** Left after `KEEPSAKE_VISITS` visits: a signed photo, or something of its own. */
  keepsake: string;
  /** Rare guests who come as two: the other one. They arrive and leave together. */
  with?: string;
  /** Rare guests: its food on the plate is what brings it, so it comes for certain. */
  called?: boolean;
  /** Visits until its keepsake, for who can't come often. */
  visits?: number;
  /** Days between two visits, if not `RARE_REST`. */
  rest?: number;
}
export const KEEPSAKE_VISITS = 5;
export const visitsFor = (f: Friend) => f.visits ?? KEEPSAKE_VISITS;

const neighbor = (id: string, short: string, what: string, likes: string[], food: string, hint: string, hello: string): Friend => ({
  id, short, name: `${short} the ${what}`, group: "neighbor", likes, food, hint, hello, keepsake: "ph-" + id,
});
const road = (id: string, short: string, what: string, likes: string[], food: string, hint: string, hello: string, keepsake: string): Friend => ({
  id, short, name: `${short} the ${what}`, group: "road", likes, food, hint, hello, keepsake,
});

const rare = (id: string, short: string, what: string, when: string, food: string | undefined, hint: string, hello: string, keepsake: string, more: Partial<Friend> = {}): Friend => ({
  id, short, name: what ? `${short} the ${what}` : short, group: "rare", likes: [], when, food, hint, hello, keepsake, ...more,
});
/** The royal couple has eight days a year: they may come every day, and leave their keepsakes sooner. */
const ROYAL: Partial<Friend> = { called: true, visits: 3, rest: 1 };
/** Who likes the tree, and who the water. */
const OUTDOORS: Record<string, Friend["outdoors"]> = {
  chai: "tree", noodle: "tree", dumpling: "tree", parrot: "tree", raccoon: "tree", bear: "tree", quail: "tree", hummingbird: "tree",
  scout: "pond", tubs: "pond", rosie: "pond", angus: "pond", elk: "pond", seal: "pond", pelican: "pond",
};

const ALL: Friend[] = [
  neighbor("scout", "Scout", "golden retriever", ["ty-ball", "co-pool"], "biscuit", "Brings its own ball. Would like yours, too.", "Ball? Ball! BALL!"),
  neighbor("rosie", "Rosie", "pig", ["ty-box", "co-ballpit"], "corn", "Fits into anything. Tries, at least.", "This box is taken. By me."),
  neighbor("dumpling", "Dumpling", "panda", ["ty-cushion", "co-tent"], "bamboo", "Looking for somewhere soft.", "Wake me when there's bamboo."),
  neighbor("angus", "Angus", "highland cow", ["fl-grass", "co-bookcase"], "oats", "Can't see much. Smells grass from miles away.", "Lovely lawn. May I?"),
  neighbor("tubs", "Tubs", "capybara", ["ty-cushion", "co-pool"], "melon", "Only needs a little water.", "Is the pool heated? It's fine either way."),
  neighbor("noodle", "Noodle", "alpaca", ["ty-yarn", "si-chime"], "hay", "Knits. Or would like to.", "Is that wool? It isn't mine, I checked."),
  neighbor("chai", "Chai", "red panda", ["co-bookcase", "co-tent"], "berries", "Never without a good story.", "Shh. I'm at the good part."),
  neighbor("juniper", "Juniper", "bunny", ["ty-box", "ty-yarn"], "carrot", "Likes small, dark, square places.", "I hopped the whole way here!"),

  road("parrot", "Pico", "parrot", ["li-bunting", "si-feeder"], "seeds", "Lives near a very orange bridge.", "Hello! Hello! Snack! Hello!", "kp-feather"),
  road("slug", "Slowmo", "banana slug", ["ty-fern", "wp-forest"], "mushrooms", "On its way from the tallest trees. Give it time.", "I left on Tuesday. I made it!", "kp-leaf"),
  road("elk", "Fern", "tule elk", ["co-plant", "fl-grass"], "clover", "Grazes by a lighthouse.", "Mind the antlers. They're new.", "kp-clover"),
  road("seal", "Dot", "harbor seal", ["ty-ball", "co-pool"], "fish", "Naps on a beach made of glass.", "Do you have a bathtub?", "kp-beachball"),
  road("raccoon", "Bandit", "raccoon", ["ty-box", "rb-lantern"], "trailmix", "Someone went through the bins below the snowy mountain.", "I was never here.", "kp-spoon"),
  road("bear", "Maple", "bear cub", ["co-beanbag", "co-tent", "rb-picnic"], "honeycake", "Follows picnics around a very clear lake.", "Is that snack… spoken for?", "kp-honey"),
  road("hummingbird", "Zip", "hummingbird", ["ty-pot", "si-feeder"], "grapejuice", "Something just flew past the grapes. Did you see it?", "HiICan'tStayLongOkayMaybeALittle!", "kp-vase"),
  road("quail", "Pip", "quail", ["ty-fern", "ty-cushion"], "acorns", "A small hat with legs, under a big rock.", "Please admire my hat feather.", "kp-egg"),
  road("pelican", "Captain", "pelican", ["sh-fish", "co-pool"], "sardines", "Patrols the coast where the road goes wiggle.", "I can hold eleven snacks in here.", "kp-bobber"),
  road("monarch", "Flutter", "monarch", ["ty-pot", "fl-grass"], "nectar", "Spends the winter in Monterey, like everyone should.", "I'm only passing through. For lunch.", "kp-wing"),

  rare("karl", "Karl", "fog", "A foggy morning", undefined, "Only when you can't see the bridge.", "Is it me, or is it hard to see?", "kp-fog"),
  rare("duck", "Puddles", "duck", "Rain, with the umbrella stand out", undefined, "Loves the weather you don't.", "Lovely weather! Truly lovely.", "kp-boot"),
  rare("owl", "Luna", "owl", "After 8pm, with a lamp lit", undefined, "Up late, and likes a light left on.", "Who? Me. Hello.", "kp-moon"),
  rare("tortoise", "Sage", "tortoise", "A rest day you checked off", undefined, "Comes only on rest days.", "Slow is a pace, too.", "kp-stones"),
  rare("otter", "Otis", "otter", "Goals met, and something from the ribbon shelf out", undefined, "Shows up when everyone does.", "All of you! My favorite number.", "kp-clam"),
  rare("mayor", "The Mayor", "", "Race week", undefined, "Very busy. Makes time for big days.", "A speech? Oh, if you insist!", "kp-citykey"),

  // Two couples, a wrestler and a bear. They nod to a few favorite shows and books: the lines are our own.
  rare("horang", "Horang", "tiger king", "December 31 to January 7, with rice cake soup out", "tteokguk", "Eats only the best, and only when the year is new.", "One more bowl. That is an order.", "kp-seal", { ...ROYAL, with: "kkachi" }),
  rare("kkachi", "Kkachi", "magpie chef", "December 31 to January 7, with rice cake soup out", "tteokguk", "Follows the smell of a New Year's soup.", "Taste first. Argue later.", "kp-cookbook", { ...ROYAL, with: "horang" }),
  rare("hana", "Hana", "red fox", "An evening, with your pet in disguise", undefined, "Trusts nobody who shows their whole face.", "We've never met. Never.", "kp-watch", { with: "baek" }),
  rare("baek", "Baek", "silver fox", "An evening, with your pet in disguise", undefined, "Polite, punctual, and not who he says he is.", "She's holding my watch.", "kp-ticket", { with: "hana" }),
  rare("nacho", "Nacho", "wrestling guinea pig", "Friday evening, with street corn out", "elote", "Fridays are for fighting. And for corn.", "By day, I cook. By night, I cook in a cape.", "kp-belt", { called: true }),
  rare("pooh", "Pooh", "", "A pot of wildflower honey on the plate", "honeypot", "Can hear a honey pot being opened.", "Is it time for a little something?", "kp-pot", { called: true }),
];

/** What some say when you tap them, a new one each time. Between two, the one you tap starts and the other answers. */
export type Line = [who: string, text: string];
const TALKS: Line[][] = [
  [["kkachi", "Taste first. Argue later."], ["horang", "One more bowl. That is an order."]],
  [["horang", "She crossed five hundred years for me."], ["kkachi", "For the kitchen, Your Majesty."]],
  [["horang", "Happy New Year. I decree second helpings."], ["kkachi", "He means thank you."]],
  [["hana", "We've never met. Never."], ["baek", "She's holding my watch."]],
  [["hana", "Day 41 of 100. Act natural."], ["baek", "You're waving."]],
  [["baek", "I speak three languages."], ["hana", "And can't say sorry in any."]],
  [["nacho", "By day, I cook. By night, I cook in a cape."]],
  [["nacho", "This belly? It's for the landing."]],
  [["nacho", "I fight for the little ones. And the corn."]],
  [["pooh", "Is it time for a little something?"]],
  [["pooh", "I came to see if the pot was full. It was."]],
  [["pooh", "My tummy heard about the honey first."]],
];
export const talksOf = (id: string): Line[][] => {
  const own = TALKS.filter((t) => t.some(([who]) => who === id));
  return own.length ? own : [[[id, friendById(id)?.hello ?? ""]]];
};
/** Whoever you meet when you meet this one: two at once, for a couple. */
export const pairOf = (id: string): Friend[] => FRIENDS.filter((f) => f.id === id || f.with === id);
export const FRIENDS: Friend[] = ALL.map((f) => (OUTDOORS[f.id] ? { ...f, outdoors: OUTDOORS[f.id] } : f));
const by = new Map(FRIENDS.map((f) => [f.id, f]));
export const friendById = (id: string) => by.get(id);
