# Road to SF — Design System

The app is a small handheld called **Pocket**: a colored shell around a warm, lit screen. Training is calm, the pet is loud. Two people use it, on their phones.

**The live guide is the reference:** `/design/` on the dev server (`src/design-guide/`) shows the direction, every token and every component in all its states, each with the rule for using it. This file holds what a guide can't show: principles, patterns, and how the Garden and the pet are drawn. The game's own direction is in `GAME.md`.

| Folder in `src/design-system/` | What | Prefix | Its colors |
|---|---|---|---|
| `pocket/` | Everything you read, press or fill in | `pk-` | `pocket/tokens.css` (`--pk-*`) |
| `pixel/` | The pet's world, drawn in code | `px-art` | `pixel/pixel.css` (`--px-*`) |
| `notebook/` | The Garden's paper, flowers and handwriting | `nb-` | `notebook/tokens.css` |

`category.ts` names the kinds of workout; `cx.ts` joins class names. There was an earlier system (`ds-`, `--sp-*`, `--accent`…); it's gone, and `scripts/test-look.mjs` fails if any of it comes back.

---

## 1. Principles

1. **Today first.** The first screen answers "what do I do today?" Upcoming work is second. The full plan is one tap away, never in the way.
2. **Phone first.** Design at 375px and make it good there. A wider screen is the same design with more room. Main actions sit in the lower half.
3. **Calm training, loud pet.** Pages about running lie flat and quiet. The pet, the shop, friends and parties get deep lips, stepped corners and the pixel font (`data-pk-volume="loud"`).
4. **One shell color.** Yours marks the main action, the selected state and progress. It's a personal choice, so no meaning may depend on which one it is.
5. **Color = workout type.** Category colors carry meaning everywhere. Never decorate with them.
6. **What you can press has a lip,** and squashes when you do. What has none can't be pressed.
7. **Tokens only.** Raw colors live in the three token files above and nowhere else.

## 2. Color

- **Roles, not colors:** `--pk-screen` (page), `--pk-panel` (panels, sheets), `--pk-inset` (wells: fields, tracks), `--pk-ink` / `-2` / `-3` (text), `--pk-outline` (frame of what you can press), `--pk-line` and `--pk-edge` (quiet lines), `--pk-shell*` (your shell), `--pk-good*`, `--pk-miss*`, `--pk-coin*`, `--pk-ribbon*`. Components never branch on theme: night gives the same names other values.
- **Text on the shell color is always ink,** never white. After changing any color, open `/design/#color` in light, night and every shell: the contrast table must show no "Too low".
- **Workouts:** `--pk-cat-<x>` (solid), `-soft` (fill), `-ink` (text on the fill), through `catColor` from Pocket. `easy` green · `long` lavender · `quality` and `speed` pink · `recovery` blue · `pilates` and `strength` yellow · `rest` gray · `race` orange. The mapping from the CSV is `category()` in `scripts/build-plan.mjs`; legends show only what the current plan uses (`usedCategories()`).
- **Phases:** `--pk-ph1` … `--pk-ph5` via `phaseColor(n)` in `components/DayRows.tsx`. They stand side by side in the season chart, so their steps were picked to stay apart for colorblind eyes; check any change the same way.
- **Zones:** `--pk-z1` … `--pk-z5`. **Check-in:** `--pk-mood`, `--pk-energy`.

## 3. Type

Three voices: **Nunito**, the manual (`--pk-font-manual`: body text), **Fredoka**, the readout (`--pk-font-readout`: numbers and calm headings), **Pixelify Sans**, the game (`--pk-font-game`). Use the ready-made styles: `--pk-t-hero`, `-num`, `-title-l/m/s`, `-body`, `-small`, `-label`, and `--pk-hud-l/m/s` for the game. What you use to find your way (the tab bar, the switch in the header, the greeting on Today) is never in the pixel font: it has to be read at a glance. Numbers are tabular everywhere. Caveat (`--font-hand`) is only ever on the Garden's paper.

## 4. Shape, space, motion

- Radius `--pk-r-s` 8 · `-m` 14 · `-l` 20 · `-xl` 28 · `-pill`. Depth is a lip (`--pk-lip-s/m/l`), not a shadow; only sheets and dialogs cast one (`--pk-shade`).
- Spacing is a 4px scale, `--pk-1` … `--pk-12`. Touch targets are `--pk-tap` (44px) or more.
- Movement follows the guide's Motion section (`/design/#moments`): four kinds, six rules, a budget. Timings are `--pk-t-*` tokens. `prefers-reduced-motion` stops all of it (`pocket/base.css`), and every moment must still make sense standing still.

## 5. Components

Import from `src/design-system/pocket`. The guide lists all of them; when to reach for what:

| You need | Use |
|---|---|
| A block of content | `Panel` (raised, inset, tint) |
| An action | `Button`: one primary per panel; `IconButton` always with a `label` |
| A label or a filter | `Chip` |
| Something to fill in | `Field`, `TextArea`, `Stepper`, `Select`, `Switch`, `Segmented`, `RatingPips` |
| More detail in place | `Fold` |
| More detail on top | `Sheet` (`wide` for tables). A short message: `Dialog`. A few short pages: `Tour` |
| Facts | `KeyValue` for two columns, `FactCards` for more, `Timeline` for what comes in order. Nothing scrolls sideways on a phone |
| A workout in a list | `DayRows` (`components/DayRows.tsx`), never one of your own |
| Waiting, or saving | `Loader`, `SaveLight`, `Button loading` |
| Something went wrong | `Callout tone="error"`: what happened, and a way to try again |
| Before the app is open | `Handheld` |

Pixel art goes on the page with `PixelSprite` (the pet: `look`, `anim`, `take`), `PixelItem` (a 16×16 thing) and `PixelStrip` (any strip of frames), from `src/design-system`. Whole-number `scale` only; crop with `PET_CROP`, `EGG_CROP` or `artCrop()`, never raw numbers.

The notebook has `Flower`, `NotebookPage`, `Hand` and `BouquetWrapArt`: only on the Garden's paper, and small flowers in Today's log and week strip.

`components/DeviceFrame` draws the iPhone around the public demo on a wide window.

## 6. Patterns

- **Starting up** — `Handheld` in your shell color, the loading pixels, "Loading your plan…", at least 450 ms. Sign-in and a failed load are on the same screen, so nothing jumps. While you type on a phone its keys give their room to the keyboard.
- **Saving** — Edits are optimistic: never block input on the network. Status lives next to the thing that changed (`SaveLight`, or a row marked “Not saved”); everything else rolls up into the header's light, hidden when all is saved. Errors always say what happened and offer Retry.
- **First open** — Never two pop-ups on one visit to a page, in this order: birthday party, the new year, the finish line of a race (both on the Pet tab), welcome guide, tour, one developer note (`state/firstOpen.ts`; the notes are hidden for now, `SHOW_UPDATES` in `data/updates.ts`). A phone that never had the app gets no old notes.
- **Today (Pocket)** — top to bottom: scene, week strip, your steps, workout, check-in, fuel, next 7 days, this week. The page answers one question, so the workout's button must be above the tab bar on a 375 × 812 phone for every day of both plans: title, miles, button, and only then the details.
  - **Scene** (`TodayScene` + Pocket's `BayScene`, drawn in `pixel/scene.ts`): the bridge under the real weather. Words live in the upper half, so nothing drifts above `SKY_LINE`, and no star sits between them. The pet stands on the headland and lives quietly (`Life.quiet`); it comes from `usePet()`'s `world` and `state`, never `real`. Loading = hopping pixels + "Checking the weather…"; failure = "Weather unavailable · Retry" over a partly cloudy sky.
  - **After "Mark complete"**: the stamp lands, the miles run up while the week's bar fills, then the pet hops once if it's awake and well. Each step starts when the one before ends (animation events, no timers), only when you just finished, and never with reduced motion. It's all saved from the first tap; every field below is optional, and miles left alone count as planned.
  - **Steps** (`components/Steps.tsx`, Pocket's `GoalStrip`): one slim line with your own steps of today, whichever day is shown below. Tapping it opens a sheet to sync or type them in. Never the other person's steps here, and never a warning: a low number is only a number.
  - **Check-in** folds to one line once both numbers are picked. **Fuel** is one line that opens.
- **Day status** — `done` = filled check in teal/category color + strikethrough title; `miss` = red ring + dot; past rest days are never "missed".
- **The Route (Pocket)** — Week, Calendar and Plan, each short enough to take in on a phone.
  - **Week**: one week (`Pager`): miles, status, bar, focus, seven `DayRows`, then what kind of week it is (`WeekFacts`). Opens on this week; a button brings you back. When the last session is ticked off here, the stamps land one after another and then the status pops in (`is-won`, CSS only, at most 1.5 s).
  - **Calendar**: the month comes first and fits on one 375 × 812 screen, also with six rows (`MonthGrid`). Pale = planned, full color = done, small red dot = missed, ring = today, flag = race day. Days without miles say what they are in a word.
  - **Plan**: `SeasonChart`, the type filter, then one `Fold` per phase; a phase opens to its weeks, a week to its days. Every number about a week lives in its row or inside it: don't bring back a table that scrolls sideways. With a filter on, a phase lists only those days.
  - **Season chart**: pale bar = planned miles, full = run, colored by phase, phases named underneath. One slider for the whole chart (`role="slider"`), so a thin bar never has to be hit; the line below reads the week and goes to it. The pet walks to this week; it comes from `usePet()`'s `world` and `state`, never `real`.
  - **Swipes** sideways are `Pager`'s; up and down stays the browser's (`touch-action`), and the outer 24px belong to the phone's own back gesture.

### The Feed (the bell)

- A sheet with one panel per day, newest first, one `FeedEntry` per thing. A stamp in the workout's color; the pet's own face for its news.
- Two tabs, always opening on **Activity**. **Lately** is what you two did with the pet (meals, cuddles, baths, games, things bought), one short line each with its time. Both go back to the first egg by day: Today, Yesterday, then dates; 14 days at first, "Show earlier days" for more.
- New entries and comments are marked while the sheet is open. Opening it clears the dot on the bell.
- One comment field at a time, inside its entry, above the keyboard. Comments are bubbles, yours on the right.
- What needs you is on top: the pet's care, then a birthday. They go away by themselves.

### The Locker (Kayla / Jan)

- On top the race, the days to go, the goal and the last result. Then one `LockerCard` per topic, with a line that already says something. Then rows for account, birthdays and backup (and the developer's notes, hidden for now).
- A topic is a sheet with an address of its own (`#kayla/fuel`): Back closes it, and so does a swipe. Topics are listed in `views/KaylaView.tsx` and `views/JanView.tsx`; the page itself is `components/Locker.tsx`.

### Birthdays

- The party (`components/pet/Party.tsx`) is a scene in the real room: dark, the pet brings the cake, candles out, guests, the card, the gift. Every step moves on with a tap, and Skip is always there. It never comes before a workout is saved, and never over another pop-up.
- All day: balloons, bunting and the cake in the room, hats, balloons over the bay on Today, one line on top of the Feed.
- **The birthday phone never gives the card away:** no hint, no dot, no reminder, no line in the history. No year and no age anywhere.

### Kayla and Jan (pixel people)

- Drawn in `pixel/people.ts` like everyone else: same outline, light and block eyes, a good head taller than a grown pet. Three outfits (`photo`, `race`, `winter`), front, side (left is the side mirrored) and back, and a loop for every movement. Jan: thick straight eyebrows, swept-up hair. Kayla: a white lace bow that shows from every side.
- **Special moments only,** never an ordinary day (`lib/people.ts`), never in the public demo (`PEOPLE_ON`). The hatching, birthdays, race week and race day, the finish line, the pet coming home, New Year's Eve and Day, and the welcome to the new year. One place at a time, in the order of `togetherOn`. The photo they were drawn from never goes into the repo.
- Side by side, Jan is on the left. They stand behind the pet, by the wall or the fence. Nobody covers their faces, and they cover no button, gift or plate: `seatsFor` and `crowdOf` keep their place free (`keep`, `theirGround`), and the royal couple moves over. The pet's own small talk waits while they're there, because its bubble would hide them.
- A tap: a wave and one short line (`data/peopleLines.ts`), while the pet is quiet.
- **Hatching:** behind the egg and facing you all the way through. `hatchBeat` has one pose for each of the egg's pictures.
- **Birthday** (`PartyPair`): the wish, half a second of blowing before the candles go out, a jump, a walk over, a hug. Guests by the wall move to the front (`partySpots`).
- **Races:** race week both in race kit, stretching and jogging. On the day the runner wears kit and bib, the other one stays dressed as usual and holds the sign. They jog only where there's room (`lapsOf`), else on the spot. The banner over the gate hangs high enough to stand under.
- **Finish line** (`pixel/finish.ts`, `components/pet/FinishLine.tsx`): four short steps, about nine seconds, and a tap skips to the hug. The arch has the race's color. Reduce Motion: the hug as a still picture. Nothing is given.
- **Coming home:** arms up on both sides of the pet's spot, then down to it for `WELCOMED` ms. Nothing pops up meanwhile.
- **Fireworks** (`pixel/fireworks.ts`, `components/pet/NewYear.tsx`): whole pixels, 12 pictures a second, never a flash over the screen. Three seconds of counting that end on midnight at home, the year in lights, then shells; a tap on the sky adds one. Reduce Motion: one still picture. Nothing is given.

### Garden (notebook page)

The Garden tab is a playful habit tracker: every workout day is one square on a grid-notebook page, and completing workouts grows a hand-drawn flower in it.

**Look.** Cream paper (`--paper`) with light gray grid squares (`--paper-line`), a lavender bound spine on the left (`--paper-spine`), a pink margin rule (`--paper-margin`) and a soft folded corner. Washi-tape labels use `--tape`. All text on the paper is handwritten (`--font-hand`, Caveat). The paper stays cream in dark mode, like a real notebook on a dark desk, so ink stays dark.

**Doodle style.** Black ink outlines (`--ink`, 1.6px round strokes) over a pastel fill offset by ~1.5px, like the fill was colored in by hand. Fills use only `--petal-pink`, `--petal-yellow` and `--leaf`; soil and seeds use `--soil`; faint marks use `--pencil`. Drawn on a 48×48 grid with the stem rooted at the bottom.

**States** (`lib/garden.ts → bloomState`):

| State | Rule | Drawing |
|---|---|---|
| `empty` | future session | faint pencil dot |
| `today` | today, not done | dashed teal circle + seed, gentle bob |
| `seed` | past session not done | seed in a soil line (no sprout) |
| `sprout` | done, logged miles below plan | stem + two leaves |
| `bloom` | done, full planned mileage (or no miles entered; Pilates done) | full flower |
| `rainbow` | logged ≥ plan + min(0.5 mi, 10%), or "✨ Went above & beyond" | flower whose fill cycles the category palette, with twinkling stars |
| `rest` / `clover` | rest day / rest day checked off | tiny leaf / three-leaf clover |

**Species by category** (`SPECIES`): easy = buttercup, long = rose (cupped bloom with a spiral heart, sepals, a thorn and one leaf), quality = tulip, recovery = sprig (baby's breath), pilates / strength = daisy pair, speed = tulip, race = big star bloom (drawn larger than its square).

**Frame.** Around the paper everything is Pocket (`src/garden.css`): the title, the switch between Garden and Notes, the line about new flowers, the tally with its progress, and the celebration's buttons. Inside the paper nothing is: no Pocket part, font or color goes on it.

**Layout.** The garden is the centerpiece: the paper holds only the bed. Everything aligns to the `--cell` grid — the page is 10 cells wide on desktop (pad · week · 7 days · pad, cells up to 72px, centered) and 9 on phones (week · 7 days · pad, so the squares stay big). Bed = 33 rows × 7 columns (Mon–Sun) under a `wk M T W T F S S` header row; the 1-cell week column shows the week number, plus a small bouquet sticker when every session that week has grown (gold wrapping when all are full bloom or better). No other labels sit in the bed.

**Two pages.** Garden (the bed) and Notes (today's plot, the state legend and the species legend; tally and progress sit in a panel above the paper). Keep supporting info on the notes tab so the bed stays big.

**Celebration.** States seen on the last visit are stored; flowers that grew since then play the grow/pop animation (`nb-flower--fresh`) and a line above the paper says how many are new. All garden motion stops under `prefers-reduced-motion`.

**Bouquet celebration** (`components/BouquetCelebration.tsx`). Plays once when a week newly earns a bouquet (or upgrades to gold), the next time the Garden tab is in front and the day sheet is closed; tapping a week's sticker replays it. The flower drawings are never altered: the animation only moves, rotates and scales `Flower` clones.

| t (ms) | Beat | Principle |
|---|---|---|
| 0 | Scrim (ink 38% + 3px blur) fades in; the week's row is lifted above it on a paper strip | staging |
| 250+ | Each session flower squashes (1.1 / 0.82), hops, then arcs to center, growing to 96px and rotating into its fan slot (±20–38°, center flowers lifted and on top). Outer days leave first, 60ms apart; plots ghost to 18% | anticipation, arcs, overlap |
| ~1100 | The lifted row fades and settles back into the dimmed page | staging |
| 1280 | Paper wrap (back flap, then cone) slides up with an overshoot | follow-through |
| 1720 | Ribbon bow draws in (`stroke-dashoffset`), fill fades in; whole bouquet squashes on landing (1.07 / 0.92 → 0.97 / 1.04) | squash & stretch |
| 1880 | 16 petal confetti burst and fall with gravity; twinkles; gold adds a warm glow | secondary action |
| 2250 | Notebook-paper popup springs in (tape, handwritten title, sessions · miles, next week, "Keep growing 🌱") | |
| close | Popup drops, bouquet arcs and shrinks into the week's margin square, sticker pops (`nb-grow`) | |

Close with ✕, Esc, the scrim or the button; during the flight a click or Esc skips straight to the popup. Focus goes to ✕ and returns afterwards; page scroll is locked while it plays. Under `prefers-reduced-motion` the bouquet appears already assembled with the popup, no flight or confetti.

### Pet (pixel room)

The Pet tab is one shared Tamagotchi-style pet raised by real training. Mood of the screen: a cozy handheld game inside the normal app.

The Pet tab, its settings and its scenes are Pocket like everything else (`home.css`). Every part has an example and a rule in the guide (`/design/#game`).

- **Drawing** (`design-system/pixel/`). Everything is drawn in code on a pixel grid by `Painter` (shapes → automatic dark outline and shading), never from image files. A sprite is 52×62 art pixels (a 40-wide drawing grid with its feet at y = 41, plus room around it for jumps, raised arms and tall hats), an item 16×16. The room has no fixed size: it's drawn to fit the screen, 150×170 art pixels at the least (`home.ts`, `layoutOf(w, h)` says where every place is). `species.ts` holds the 8 animals × 3 bodies (golden retriever, pig, panda, highland cow, capybara, alpaca, red panda, bunny), `accessories.ts` what they wear (anchored to head, face, neck, body, back and feet), `compose.ts` puts a pose together, `motion.ts` every movement as a list of poses, `hatch.ts` the egg breaking open, `props.ts` small things that fly in (ball, bird, bamboo), `home.ts` the room at any size (wallpapers, floors, window, light, what moves in it), `decor.ts` every room piece as its own little picture, `render.ts` turns frames into cached images.
- **House style for animals** (from the reference pictures Jan picked, Dec 2026). A big round head on a small sitting body; thick dark-brown outline (`--px-ink`; the panda uses near-black `--px-line`); `Painter.fur()` puts a light rim along the top and shade down the sides and underneath; block eyes (2×3) with a light lid above; block blush; two straight front legs with a line on each side; and an open neck, so head and body read as one shape. Every coat has three tones: `-1` light, plain, `-2` shade. Match the style, but draw every animal from scratch: don't trace pictures.
- **Color.** A palette key maps to a token: `"gold"` → `--px-gold`. `--px-*` tokens (`pixel/pixel.css`) are for pixel art and the pet's own meters and scenes only; panels, buttons and text use Pocket's. Night variants end in `-n`, radiant coats in `-r1`, `-r`, `-r2`.
- **Type.** `--pk-font-game` (Pixelify Sans) for the pet's name, speech, scene titles and the mini-games. Its 2, 5 and 8 look alike, so the HTML pages load it **without digits** and numbers fall back to Fredoka by themselves. Using a new sign or accented letter in this font means adding it to that link in all three HTML pages.
- **Scale.** Whole numbers only (`RoomStage` picks them: 2 or more for the whole room, one more or up to 6 for the close-up), `image-rendering: pixelated`, frames play with CSS `steps()`. Under `prefers-reduced-motion` every sprite shows its first frame and scenes jump to their last step.
- **Movement: the pet.** Every stage moves in its own way: the egg rocks, then hops and taps, then shakes with light in its cracks; the baby hops and topples over; the junior scampers, pounces and plays; the adult breathes slowly, stretches and watches the window; the champion stands tall, warms up and does victory jumps. Each animal has one signature move, from junior on. In between it rests: a 7–9 second loop with uneven blinks and ear flicks. `lib/petLife.ts` picks what comes next from stage, mood, hour, training and what's waiting; `EVERY` there sets how often (about every 7 seconds at half Glow, never the same twice in a row). **A pet that is hungry, sad, weak or asleep never does anything lively.**
- **Movement: rules for new ones.** Start and end close to the resting pose. The first frame must work as a still picture. Vary the timing by holding a frame, not by adding pictures. Feet stay on the floor unless it hops. Things come in and leave through the top or the side of the picture. `npm test` checks all of this for every animal, stage and outfit.
- **Movement: the room.** One still picture (wall, floor, window, shelf) with every placed piece as its own picture on top, then small moving pieces (`homeLife`): the view from the window (43×40, `WINDOW` in `home.ts`; everything in it follows that one size), which follows the real weather, and the light it throws in (a sunbeam with dust on clear days, a still patch of moonlight on clear nights). A piece may have one small loop of its own (a clock's hand, a fish, a flame, lights that twinkle): a frame lasts 240ms or more and less than half of the piece changes at a time, so it always stays paler and slower than the pet. `npm test` checks that for every piece. A gull or a shooting star passes every minute or two. A storm is one soft glow every 11 seconds, never a flash.
- **Light.** Dawn, day, dusk and night are one tint over the whole room (`--px-light-*`), never a second drawing of anything. At night, pieces marked `glow` in `decor.ts` (lamps, lights, the stove, screens) are drawn once more on top of the tint with a soft halo, and so is the window. The pet, its bowl and whatever waits on the floor stay in full color: they're what you came for.
- **Room pieces** (`decor.ts`). Wall pieces fit 23×24, shelf pieces 16×18, big pieces 44×50 and stand on their bottom edge, rugs 88×28 seen from above, lights run the room's width. Soft outlines (`--px-ink` at the piece's own darkest tone), lit from the top left like the animals. A piece is offered only if it has a drawing (`isDrawn`); `npm test` checks that everything that can be owned has one. Look at a new piece at `/demo/?sprites`: alone, in a room by day and at night, and with its theme.
- **Two views.** Whole room by default; the close-up shows the pet as big as it used to be. In the close-up, drag to look around; a moment after letting go the view steps back to the pet, and it follows the pet when it walks. Each phone remembers its view. Arranging always shows the whole room.
- **Decorate.** Every place blinks until one is picked. Wallpaper and floor are two samples in the top corners. The tray lies over the buttons, and the room slides up from under it, so every place stays in view; it comes back down while you choose lights. Owned pieces go in with one tap; anything else is tried in the room first, and its price is always shown, also when it can't be afforded yet. A placed piece drops with a squash and a puff of dust; a rug unrolls.
- **The Corner Shop.** Tap Shop in the room to walk in (`ShopButton`, with your coins on it). From top to bottom: back and wallet, the counter (keeper on the left, your pet on the right), six shelves, the goods, and what you picked right above the tab bar. Only the goods scroll; on a window under 640px high the counter scrolls away with them. An outfit is tried on by your pet; anything else stands on the counter. Too expensive never hides a price: the bar says how much is missing, and a tap makes it shake its head twice.
- **Dress.** The closet is a tray in the room, like Decorate: what you own first, then what you could buy (try first), then what's earned and how.
- **Outfits.** Six kinds. Tops and shoes are cut from the pet's own body shape, so they fit every animal and stage, and lie under a mane or a beard. `npm test` draws each one on every animal, stage and movement.
- **Ribbons.** Red and cream, always `Pix ribbon`; coins stay gold. A ribbon price has its own color, so the two are never mixed up. New ones drop in as one ribbon with a card: how many, and what for.
- **Toys.** Small ones fit 24×22 and stand at the front of the floor, big ones in the big spots, two hang in the window. The pet walks over, plays for a few seconds and walks back; what's in front of it (a box's edge, a pool's rim) is drawn over it.
- **Friends.** Same grid, outline and light as the pet, feet on the same line, drawn facing right (`pixel/friends.ts`): standing, walking, playing, resting, waving. Neighbors are the eight animals with something of their own on (`pixel/neighbors.ts`). `lib/seats.ts` seats everyone: at the thing they came for, else in a free spot, never over the pet's middle or a button, also in the smallest room; `npm test` checks every size. In a box or a pool they sit behind its front edge. At most three (and one rare guest or couple in the yard), one hello bubble at a time (a couple: one speaks, then the other), and the pet stays the loudest thing in the room. What they leave is a small pouch, the same for everyone.
- **Meeting someone.** A dialog, one friend (or a couple, side by side) per visit to the tab, never over another pop-up: the shape fills with color, the name is typed, "Say hello" is there from the start.
- **The Guest Book.** Four friends to a page, side by side pages. Not met: a shape and one hint. What a friend likes appears once you've seen it there, never as a list to complete.
- **The Sticker Book.** The week's three quests on top, then one page of three to six stickers at a time. A sticker is a round badge of 48×56 art pixels, shown at twice that (`pixel/stickers.ts`): the pet stands in front of it, ears and all, one 16×16 thing at its feet, a color behind it that no neighbor on the page has. The rim is bronze, silver or gold. An empty place is a dashed ring with the thing's shape and what to do; a secret one only “?”. A loose one lies tilted, with a shadow, and lifts a corner now and then.
- **Tricks.** Bigger than what it does by itself, five seconds at most, and they end where they began (the moonwalk too, a few steps back). Asked for, the pet's bubble says one line at most. With reduced motion it holds the best moment of the trick for three seconds.
- **The road.** The map fills the page and scrolls inside its frame (`pixel/road.ts`: a storybook California, not to scale; at night one darker filter). The trail is 2×2 dots: walked ones in color, the rest pale. Reached stops are 44px buttons with the souvenir; the ones ahead a small dashed ring, name and miles. Trees, hills and mountains keep clear of the trail and the labels by themselves. A postcard picture is 140×60: one clear subject, no small print.
- **Finds, keepsakes and photos.** Small shelf pieces with one idea each. In Decorate they sit behind one tile per group, so the tray stays short.
- **Feeding.** The food drops into the bowl, the pet walks over at its own pace and eats, and the tummy meter fills a segment at a time. A tap on the pet or on Feed skips it; the meal counts from the first tap.
- **Away.** The room without the pet, with a postcard where it stood (it says which friend it's staying with), two bars (food, hugs) that fill to coming home, and two buttons. Coming home plays once on each phone: it walks in from the left with its bag, sets it down and says hello, and two friends come along for a moment.
- **Movement: when it stops.** Nothing on the stage plays while it's scrolled away or behind a sheet, scene or game. Shop tiles, album and stages not reached yet stay still.
- **Screen order:** the room fills the screen (pet, one speech bubble; name on top left; Shop with your coins, map, Guest Book and Sticker Book on top right, with a dot when there's something new; sound and the view switch at the bottom) → three small meters → five care buttons, above the tab bar. Nothing scrolls on a phone. Everything else is on the pet's page, behind the name: stage and streak → growing up → today (you first) and points today → the three meters with numbers → level and tricks → personality → album → pet settings. On a window of 761px or more that page sits beside the room. Waiting things sit in the room as objects to tap: gift, team chest.
- **Points.** One total for both people. "Points today" is a small receipt in the team card (nested `--surface-2` panel): a line per person with what it was for, a line for meeting the goal together, one for the steady week, then the sum in `--accent-ink`. Same type and color for both people, no bars, no shares, no order by points. Wherever points show up there's a plain 40px info button (`PointsButton`) that opens the legend in a sheet; while it's an egg that's next to Warmth, later on "Growing up". Warmth is the egg's points out of 100, so the meter's number and the points are the same.
- **New egg guide** (`EggGuide`, same pop-up as the welcome guide): the egg → what adds points → an example day for the two of you, drawn as the same receipt → the four stages as silhouettes, so their looks stay a surprise. Opens 0.7s after the egg is first seen.
- **Voice.** The pet speaks in short, warm lines (`data/petLines.ts`), never guilt-tripping. Rest days are praised like workouts.
- **Scenes** (full screen, `PetScenes`): evolution = 1.2s of wobble, then old and new shapes flicker faster and faster as white silhouettes, flash at 3.3s, reveal with pixel confetti at 3.55s, then the new stage shows its own move. Hatching (`HatchScene`, pictures in `pixel/hatch.ts`, about 6s) waits for a tap on the egg, because phones only allow sound after one: three knocks, each with a longer crack → the lid lifts and two eyes look out → shy, it shuts → pop! the baby sits in the lower half with the lid as a hat and says its first word → the shell falls apart and stays on the floor. Nobody shows before the pop. "Not now" leaves the egg rocking in its room. It also stays there, shaking, when it gets ready while you're on the tab: the screen is only covered when you open the app, come to the tab, or tap. It ends with its name: `NamePet` sits on its own `--surface` card, because the night sky stays dark in both themes, and on screens under 720px high the pet is drawn at 4× instead of 6× so the form fits. The other person sees who gets to name it. Closing without a name leaves a "What's its name?" card on the Pet tab. Farewell = the pet walks off with its bag (4.2s), then its letter. All of them lock scrolling, hold focus, and close with Esc once finished (hatching also before it starts). Developer notes never open on this tab.
- **Mini-games** (full screen, `GameShell` + one painter each in `components/pet/games/`):
  - The field is 120×200 art pixels at one whole-pixel scale; a bigger screen shows more sky and ground around it, never less field. On a phone held sideways the picture is on the left and the words on the right.
  - Always the same frame: treats, hearts (only in games you can lose) and ×2 on top; one short hint underneath, always on one line. How to play, the stars and the week's twist are on the Arcade page, never in the way of a round.
  - Ready, set, go before a round; it pauses by itself when the app is left and waits for a tap. At the end treats become coins, stars land, a light comes on: under two seconds, and a tap skips it.
  - The machine on the Arcade page runs the real game with your own pet (`Attract`, played by `lib/games/demo.ts`). With reduced motion it's a still picture.
  - Night is one dark layer with holes where the lamps are (`night()` in `games/paint.ts`), never a second drawing. Gold is always a sparkle and a shape, not only yellow.
  - Your own pet is the star, at its real stage and in its outfit, moving with the poses it already has. Every stage plays exactly the same.
  - What helps and what hurts must differ in shape, not only in color. Obstacles are outlined and drawn in full color; scenery is paler and flat.
  - One thumb, anywhere on the screen. Only Copycat has buttons (84px tall, each with its own picture and word). Everything also works with Space and the arrow keys, and Esc leaves.
  - Good things float up in white, bumps say "Oops!" in pink. No flashing and no shaking screen. Under `prefers-reduced-motion` the scenery stands still and only the newest word shows, fading out in place.
- **Sound** (soft retro game sounds, made in code like the art). It supports the pet, it never leads:
  - A sound answers something you did to the pet, or marks a big moment. Tabs, sheets, browsing the shop, typing and walking stay silent, and so does everything outside the pet. No background music.
  - Sound never carries information alone: everything it says also shows on screen.
  - Every note comes from one five-note scale (`note()` in `data/petSounds.ts`), so any two sounds fit together. Round tones, soft starts and ends, nothing shrill.
  - Short: most are under a third of a second. Only growing up, naming and goodbye get a tune. Quiet: pick a level from `LOUD`; the more often it's heard, the quieter it is.
  - Vary the pitch a little each time (`vary`), or take turns between versions (`takes`).
  - At most four at once. A new pet sound fades out the last one, and quick petting lets it finish its word first.
  - By itself the pet is heard at most once a minute, very softly, never right after another sound, and never asleep, weak or scrolled away.
  - Voices: one per animal, high as a baby and deeper with every stage. Crunches and splashes land on the frames in `motion.ts`.
  - On by default, with a speaker button (`SoundSwitch` on Home, `SoundButton` in the games) in the bottom-left corner of the room, beside the intro when choosing an egg, and in every game's top bar. Keep that corner of the room free. Each phone remembers its own choice.
- **Adding art:** draw it in the matching file, add any color to `pixel/pixel.css`, and check it on every animal at `/demo/?sprites` (dev server only). All art is drawn here, never copied.

## 7. Responsive

- The room and the games fill the screen; everything else is one column on a phone.
- ≤ 760px: tab bar at the bottom, sheets from below, garden `--cell` scales to fit 9 cells across. ≥ 761px: the tabs sit in the header, sheets come from the side.
- Header: the app name gives way first (761–1240px, and on phones ≤ 420px while the save light shows words), then the tab icons (761–1020px).
- ≥ 900px: Today puts the workout on the left, check-in and fuel on the right; Plan shows its phases in two columns; the pet's page stands beside the room.
- Public demo (`/demo/`) at ≥ 700px: the app at phone size inside `DeviceFrame`, scaled to fit; on smaller screens it's the plain app.
- Leave room for the notch and the home bar (`env(safe-area-inset-*)`), and check fields with the phone's keyboard open.

## 8. Do / Don't

- ✅ Add a token before using a new color. ✅ Reuse `DayRows` for any workout list. ✅ Give icon-only buttons a `label`.
- ❌ No raw colors outside the token files. ❌ No category color for anything else. ❌ Don't copy third-party mascots or brand art: every picture is drawn here.
- ✅ Garden doodles: ink outline + offset pastel fill, notebook tokens only. ❌ No handwriting or paper outside the Garden, and nothing of Pocket on the paper. The yard and the vase have pixel flowers of their own (`pixel/flowers.ts`).
- ❌ Don't scale sprites by fractions, or mix them with the garden's doodles.

## 9. Adding a component

1. Create it in `src/design-system/pocket/components/`, styles in `pocket.css` under a `/* ---- Name ---- */` block with `pk-` classes, and export it from `pocket/index.ts`.
2. Add an example to the guide with its states and one rule for using it (`src/design-guide/`), and look at it in light, night and every shell, at 320px and wide.
3. Run `npm test`.
