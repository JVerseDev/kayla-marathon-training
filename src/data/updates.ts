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
    id: "2026-12-05-password-sign-in",
    date: "2026-12-05",
    title: "Sign in with a password",
    points: [
      "You can now sign in with your email and a password. No more waiting for an email to arrive.",
      "Want to change your password? Open the Kayla tab, then Account, and set a new one.",
      "Forgot it? Tap “Forgot password? Email me a sign-in link” on the sign-in screen.",
    ],
  },
  {
    id: "2026-12-05-account-weather",
    date: "2026-12-05",
    title: "Your progress now travels with you",
    points: [
      "You sign in with your email now. Everything you log is saved to your account, so it's the same on your phone and your laptop.",
      "Under anything you log you'll see “Saving…” then “Saved”. If your signal drops, it keeps your changes and saves them when you're back online.",
      "The bridge on the Today page now shows the weather where you are, with the temperature, so you know what to wear before a run.",
      "Dark mode got a softer charcoal look.",
    ],
  },
];
