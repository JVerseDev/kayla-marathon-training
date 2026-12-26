/**
 * Developer notes shown to Kayla once, in a pop-up, then kept in the Kayla tab.
 * Add new notes at the TOP with a new, unique `id` (never reuse or change an id —
 * it's how the app remembers what she's already read). Plain, friendly words only.
 */
export interface Update {
  id: string;
  /** ISO date, local. */
  date: string;
  title: string;
  points: string[];
}

export const UPDATES: Update[] = [
  {
    id: "2026-12-25-activity",
    date: "2026-12-25",
    title: "Cheer each other on",
    points: [
      "Tap the new bell at the top to see what we both finished lately, and how our pet is growing.",
      "Send a high-five, or leave a comment if you feel like it.",
      "A little dot means there's something new. It only shows the good stuff, so it stays short.",
    ],
  },
  {
    id: "2026-12-25-pet-points",
    date: "2026-12-25",
    title: "See what we each add for our pet",
    points: [
      "The egg takes a little longer now: 100 points, about three days if we both follow our plans. We fill up the same total together.",
      "The Pet tab shows what each of us added today, with extra points when we both meet our goal.",
      "Wondering what counts? Tap the little “i” next to the points. Every new egg also comes with a short guide.",
    ],
  },
  {
    id: "2026-12-25-pet-sounds",
    date: "2026-12-25",
    title: "Our pet has a voice now",
    points: [
      "Give it a cuddle and listen. Every animal has its own little voice, and it gets deeper as our pet grows up.",
      "Snacks crunch, baths splash, and the mini-games have soft sounds too. In Copycat every dance move has its own note, which helps you remember the dance.",
      "Want it quiet? Tap the little speaker in the pet's room. It only changes your phone. On an iPhone, silent mode keeps it quiet too.",
    ],
  },
  {
    id: "2026-12-25-name-the-pet",
    date: "2026-12-25",
    title: "Our pet gets its name when it hatches",
    points: [
      "Kayla, when the egg hatches you get to name our pet right there. If you already picked a name, you can keep it or change it.",
      "Stop by every day: there's a different mini-game for each day of the week.",
    ],
  },
  {
    id: "2026-12-24-pet",
    date: "2026-12-24",
    title: "We're getting a pet!",
    points: [
      "See the new button in the middle of the bar? That's where our pet lives. Kayla, you're the one who chooses it. Then Jan joins with the invite code.",
      "It grows from what we already do: workouts, rest days and 10,000-step days. The steadier we are, the better it grows.",
      "Give it a little food every day (there's free kibble), a cuddle, and a bath after a run. If nobody feeds it for about four days it packs its bag and leaves for good, so keep an eye on it! Going away? Book the pet sitter in the shop.",
      "Earn coins for snacks and outfits, open a team chest when we both meet our goal, and play a mini-game. There are seven, a different one every day of the week, and we both get the same one.",
      "Tap the pet's name to set up automatic steps and gentle reminders. At most one a day, and never at night.",
    ],
  },
  {
    id: "2026-12-05-welcome-upgrade",
    date: "2026-12-05",
    title: "Your app just got an upgrade",
    points: [
      "Sign in with your email and password. Your progress is saved to your account, so it's the same on your phone and laptop.",
      "Forgot your password? Tap “Forgot password?” on the sign-in screen. You can change it anytime in Kayla tab → Account.",
      "When you log something you'll see “Saving…” then “Saved”. No signal? It saves once you're back online.",
      "The bridge on the Today page now shows your local weather and temperature.",
    ],
  },
];
