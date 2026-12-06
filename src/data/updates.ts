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
