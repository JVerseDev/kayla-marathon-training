/** What the shopkeeper says: an alpaca in a straw hat. Short, dry and kind; never pushy, never about who trained more. */
export const KEEPER_LINES = {
  hello: ["Welcome in!", "Oh good, it's you.", "Look around. No rush.", "The awning is new. Like it?"],
  /** When your own pet is an alpaca too. */
  kin: ["A fellow alpaca! Welcome."],
  egg: ["Is that an egg? How lovely."],
  food: ["Fresh this morning.", "I had one. Research.", "Good choice. Very chewy."],
  sitter: ["My cousin. Very reliable."],
  outfit: ["Oh, that's the one.", "Turn around… yes.", "That color! On you!", "I'd wear it myself."],
  piece: ["It would look nice at home.", "That one's a favorite.", "Sturdy. I sat on it."],
  toy: ["Hours of fun. I checked.", "It squeaks. You're welcome.", "Everybody wants a turn."],
  theme: ["The whole room? Bold.", "Big plans! I like it."],
  yard: ["Fresh air! Big step.", "There's a pond. I looked."],
  ribbon: ["Coins can't buy these.", "You earned every one."],
  shell: ["Solid gold. Well, nearly."],
  short: ["It'll wait for you.", "No hurry. It's yours soon.", "I'll keep it dusted."],
  bought: ["Wonderful choice!", "I'll wrap it up!", "Enjoy it, both of you!", "Thank you kindly!"],
  owned: ["You have good taste.", "Still in love with it?"],
} as const;
export type KeeperTopic = keyof typeof KEEPER_LINES;
