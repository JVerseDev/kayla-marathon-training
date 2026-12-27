import type { Mood } from "../lib/pet";

/** What the pet says. Short, warm, never guilt-trippy. `{name}` is the pet's name. */
export const LINES: Record<Mood | "muddy" | "evolve" | "chest" | "chestSolo" | "rest" | "steps" | "guest" | "newGuest", string[]> = {
  egg: ["(wiggle)", "(tap tap tap)", "(something moved!)"],
  happy: ["Best day ever!", "Can we go outside?", "You smell like fresh air.", "I practiced my pacing!", "Look what I can do!"],
  ok: ["Hi! You're here!", "What are we doing today?", "I saved you a spot.", "Is it treat o'clock?"],
  hungry: ["My tummy made a noise.", "Snack break?", "I could eat a whole aid station."],
  sad: ["Could I have a cuddle?", "Tap me? I like that.", "Let's do something fun."],
  weak: ["I'm so hungry…", "Any food would help."],
  leaving: ["I packed my little bag…", "Will you feed me? Then I'll stay."],
  asleep: ["Zzz…", "Zzz… mile twenty…", "Zzz… snacks…"],
  away: [""],
  gone: [""],
  muddy: ["That run was MUDDY.", "I found every puddle!", "Bath time?"],
  evolve: ["I feel… tingly!", "Something's happening!"],
  chest: ["You BOTH did it! Open it!", "Team chest! Team chest!"],
  chestSolo: ["You did it! Open it!", "Goal met! Treasure time!"],
  rest: ["Rest day! Professional napping.", "Resting is training too."],
  guest: ["{friend} is here!", "Look who came by!", "{friend} and I are busy.", "I saved {friend} a spot."],
  newGuest: ["Who's THAT?", "Psst. Somebody's here.", "Should I say hi first?"],
  steps: ["10,000 steps! My paws!", "Look at all those steps!"],
};

/** Right after it gets its name. */
export const NAMED = ["{name}! That's me!", "{name}? I love it!", "{name}! It suits me."];
export const FED = ["Nom nom nom!", "Delicious!", "More where that came from?"];
export const FAVORITE = ["MY FAVORITE!", "How did you know?!", "I love you AND this."];
export const FULL = "I'm stuffed! Maybe later.";
export const CLEAN = "I'm already squeaky clean!";
export const BATHED = ["Squeaky clean!", "I'm so shiny!", "Bubbles!"];
/** The yard is yours, and everybody came for race week. */
export const YARD_OURS = "All this grass is OURS?";
export const EVERYONE = "Everybody came!";
export const PETTED_OUT = "Hehe! That's plenty for today.";
/** No cuddles left today, but it knows a trick. */
export const TRICK_INSTEAD = ["That's plenty of cuddles. Watch this!", "Hehe! Now look what I can do.", "My turn! Ready?"];
/** Walking back in after staying with a friend. */
export const HOME_AGAIN = "I'm home! I missed you.";
/** After something went on the plate for friends. */
export const PLATED = ["{food}! I know who loves that.", "{food}! Somebody will smell that.", "I won't touch it. Promise."];
