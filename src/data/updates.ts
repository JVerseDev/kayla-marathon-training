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

/**
 * Hidden for now (asked for on 2026-12-27): no pop-up, and no "Notes from Babe" in the Kayla tab. Nothing is deleted and
 * nothing counts as read, so set this to `true` to bring all of it back.
 */
export const SHOW_UPDATES: boolean = false;

export const UPDATES: Update[] = [
  {
    id: "2026-12-27-steps-today",
    date: "2026-12-27",
    title: "Your steps, right on Today",
    points: [
      "Your steps are at the top of the Today page now, just under the week. No more looking for them on the pet's page.",
      "Tap them to sync with Apple Health, or to type them in.",
    ],
  },
  {
    id: "2026-12-27-own-food",
    date: "2026-12-27",
    title: "Every friend has a favorite food",
    points: [
      "Each friend comes for its own food now, every time. The shop's Pantry has a shelf for them, called “Brings friends”.",
      "Who a food brings is a surprise the first time. After that the shop tells you.",
      "You can fill the little plate three times a day: morning, afternoon and evening. Kibble is just for our pet.",
      "Some friends also drop by to play with a toy they like, even when the plate is empty.",
      "Most rare friends only wait for their moment, like fog or a rest day. They don't need food at all.",
    ],
  },
  {
    id: "2026-12-27-birthdays",
    date: "2026-12-27",
    title: "Birthdays, and a tidy tab for you",
    points: [
      "Our pet throws a party on birthdays now. Type yours in on your tab, under Birthdays. It stays between us.",
      "A few days before mine, you can write me a card. I won't see it until the day.",
      "Your tab is a set of cards now. Tap one, like Fuel or Race day, and only that opens. No more sideways scrolling.",
      "The bell has a new look too, with little speech bubbles for our comments.",
      "The window in our pet's room is much bigger, and six new rare friends may come to the yard. Two of them only come around New Year: the shop has soup for that.",
    ],
  },
  {
    id: "2026-12-27-yard",
    date: "2026-12-27",
    title: "There's a yard behind the house",
    points: [
      "Swipe in the pet's room, or tap the button on its edge, to look at the yard. We can save up for it together.",
      "Once it's ours, our pet goes out by itself. If you can't find it, its face is on that button. Ask for a cuddle and it comes to you.",
      "Six very rare friends only come out there. One likes fog, one likes rain, and one only comes on rest days.",
      "Every week we finish plants a flower in the yard. You also get a vase for the shelf, with that week's flowers in it.",
      "In race week the gate is open for everyone. Go and have a look that week.",
      "The Garden is still our notebook. It just has a new frame around it.",
    ],
  },
  {
    id: "2026-12-27-stickers",
    date: "2026-12-27",
    title: "A Sticker Book, and our pet can do tricks",
    points: [
      "The smiling sticker in the pet's room opens the Sticker Book. There are 41 to collect, and our own pet is on every one of them.",
      "When you've earned one, it lies loose on its page. Tap it to stick it on. It keeps our pet the way it looked that day, so the book fills up with it growing.",
      "Six of them are secret. I'm not telling.",
      "On top are three things to do together each week. They pay coins, and what we've earned never runs out.",
      "Our pet learns six tricks as it grows. Tap its name to see them, and tap a trick to ask for it.",
      "All out of cuddles for the day? Tap it anyway.",
    ],
  },
  {
    id: "2026-12-27-arcade",
    date: "2026-12-27",
    title: "The Arcade is open",
    points: [
      "Play now opens the Arcade. All seven games are there every day: today's machine pays coins, the others are just for fun.",
      "Every machine has five lights. Play a few strong rounds and the next one comes on by itself: a bit faster, and later with something new in it. Lights never go out.",
      "There are three stars to win each day. All of our stars together fill a trophy for the shelf: bronze, silver, then gold.",
      "Most weeks have a twist: wind, golden snacks, or night.",
      "On Sundays we fill one bar together. When it's full, a gift waits in the wallet.",
      "If a call comes in, the game waits for you now.",
    ],
  },
  {
    id: "2026-12-27-friends",
    date: "2026-12-27",
    title: "Our pet has friends now",
    points: [
      "Put something on the little plate in the pet's room, and friends drop by.",
      "There are 18 friends to meet. Each one comes for something it likes.",
      "When they leave, tap the little pouches on the floor: there are coins inside. After five visits a friend leaves something special.",
      "The book button opens the Guest Book: who has been here, what they like, and hints about the ones you haven't met.",
      "The map button opens the road. Our miles together walk the pet around California, and every stop sends a postcard.",
      "Walks bring things home, too: a day with 5,000 steps means a small find the next morning.",
    ],
  },
  {
    id: "2026-12-27-shop",
    date: "2026-12-27",
    title: "The Corner Shop is open",
    points: [
      "Tap your coins in the pet's room to walk in. An alpaca in a straw hat runs it, and our pet comes along to try things on.",
      "There are 27 new outfits: shirts, jackets, shoes and whole sets. Tap Dress in the room to change clothes any time.",
      "There are toys now. Put a ball, a box or a pool in the room, and our pet plays with them by itself.",
      "New: ribbons. You earn them by training only, for a full week, a long run or a race, and rest days count. They buy the rarest things.",
      "Tap your wallet in the shop to see what's waiting for you, and collect it all at once.",
    ],
  },
  {
    id: "2026-12-26-home",
    date: "2026-12-26",
    title: "Our pet has a whole room now",
    points: [
      "The Pet tab is its room, as big as your screen. Tap the magnifying glass to go close up, like before, and drag to look around.",
      "Tap Decorate, then any blinking place. Try things in the room before you buy them: wallpaper, floors, rugs, lights, things for the shelf and the wall, and big pieces like a tent.",
      "There are whole themes too, like a beach house or a space station. The room changes with the time of day, and lamps glow at night.",
      "Food lands in its bowl now, and it walks over to eat.",
      "Tap its name to see everything about it: how it's growing, today's points, and its album.",
      "And the best part: it can't leave for good any more. If it ever gets too hungry it stays with a friend, and food and hugs bring it home.",
    ],
  },
  {
    id: "2026-12-26-route",
    date: "2026-12-26",
    title: "Your weeks, months and plan are easier to read",
    points: [
      "Week shows one week at a time. Swipe sideways or tap the arrows to go to any other week.",
      "Finish every workout of a week there and watch your stamps land one by one.",
      "Calendar opens right on the month, all on one screen. Pale days are planned, full color means done.",
      "Plan is much shorter now. Tap a part of the plan to see its weeks, and tap a week to see its days.",
      "Slide your finger over the chart in Plan to read any week. Our pet walks along it to where you are now.",
    ],
  },
  {
    id: "2026-12-26-today",
    date: "2026-12-26",
    title: "Today has a new look",
    points: [
      "Our pet is out by the bridge now, under your real weather. Tap it to go and say hi.",
      "The button to finish your workout is right there when you open the app. No more scrolling.",
      "Once you tap it, you're done. Miles, effort and notes open underneath if you want to add them. If you leave the miles alone, the planned ones count.",
      "Bigger buttons for mood, energy and effort. When you've picked both mood and energy, they tuck themselves away.",
      "Tapped it by accident? There's an Undo next to the stamp.",
    ],
  },
  {
    id: "2026-12-26-pocket-shell",
    date: "2026-12-26",
    title: "A new top and bottom, in your color",
    points: [
      "The buttons at the bottom are bigger now, and there are five: Today, Route, our pet, Garden and you.",
      "Week, Calendar and Plan moved in together under Route. Switch between them at the top of that page.",
      "Tap the little game console at the top right to pick your color, and light or night. Your color is only yours.",
      "On your phone, you can now close a pop-up page by swiping its top down.",
    ],
  },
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
