/**
 * The one tour of everything that came with the new look, once on each phone that used the app before (`components/FirstTour.tsx`).
 * It says the same as these developer notes, so they count as read after it.
 */
export const TOUR_COVERS = [
  "2026-12-26-pocket-shell",
  "2026-12-26-today",
  "2026-12-26-route",
  "2026-12-26-home",
  "2026-12-27-shop",
  "2026-12-27-friends",
  "2026-12-27-arcade",
  "2026-12-27-stickers",
  "2026-12-27-yard",
];

export type TourArt = "look" | "room" | "friends" | "shop" | "arcade" | "yard" | "rare";
export const TOUR: Array<{ art: TourArt; title: string; text: string; foot?: string }> = [
  {
    art: "look",
    title: "Everything looks new",
    text: "The app is a little handheld now. Your plan, your log and your garden are all still here. Pick the color of yours:",
    foot: "Only you see your color. The button in the top right corner changes it any time.",
  },
  {
    art: "room",
    title: "The pet has a real room",
    text: "It fills the screen now. Feed, cuddle, play, decorate and dress, all with the buttons at the bottom.",
    foot: "Tap the pet's name for everything else: its tricks, how it grows, and its settings.",
  },
  {
    art: "friends",
    title: "Friends drop by",
    text: "Every friend has a food of its own. The shop sells them: put one on the little plate on the floor, and that friend comes by. Tap the pouches they leave behind.",
    foot: "Who comes for what is a surprise the first time. Some drop by just to play with your toys.",
  },
  {
    art: "shop",
    title: "The Corner Shop",
    text: "Tap Shop in the pet's room to walk in. There are toys, outfits and things for every wall, and you can try them on first.",
    foot: "Ribbons are new. Only training earns them, and rest days count.",
  },
  {
    art: "arcade",
    title: "Games and stickers",
    text: "Play opens the Arcade: seven games, and today's pays coins. The smiling sticker opens the Sticker Book, with your own pet on every sticker.",
  },
  {
    art: "yard",
    title: "And there's a yard",
    text: "Swipe in the room to look outside. Save up for it together, and a flower grows there for every week you finish.",
  },
  {
    art: "rare",
    title: "Rare friends",
    text: "Some friends are rare. They only come to the yard, and each waits for something special: a day, a dish or a disguise. The Guest Book has hints.",
    foot: "One couple only comes around New Year. They like soup. That's all. Have fun, you two!",
  },
];
