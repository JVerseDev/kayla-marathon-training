# Road to SF — Design System

A cozy, pastel, rounded look: warm neutral background, white pillowy cards, a single teal accent, and a pastel color per workout type. Friendly, calm, never loud — Kayla is balancing exam prep with marathon training, so the UI should feel like encouragement, not a spreadsheet.

Everything lives in `src/design-system/`. Import UI from `src/design-system/index.ts` only.

---

## 1. Principles

1. **Today first.** The first screen answers "what do I do today?" Upcoming work is second. The full 33-week plan is one tap away, never in the way.
2. **One accent.** Teal (`--accent`) marks the primary action, the selected state and progress. Don't introduce a second accent.
3. **Color = workout type.** Category colors carry meaning everywhere (calendar cells, check circles, tags, legend). Never use them decoratively.
4. **Soft, not flat.** Cards are white with a light shadow on the neutral background; nested panels use `--surface-2` without shadow.
5. **Round everything.** Pills for buttons/chips/tabs, 16–32px radii for cards, circles for checks and rating dots.
6. **Tokens only.** No raw hex values outside `tokens.css`. If a value is missing, add a token.

## 2. Color tokens (`tokens.css`)

| Role | Token | Light | Use |
|---|---|---|---|
| App background | `--bg` | `#f5f5f4` warm neutral | Page background |
| Hover on bg | `--bg-tint` | `#ebebe9` | Hover for things sitting on `--bg` |
| Card | `--surface` | `#ffffff` | Cards, sheet panels, tab bar |
| Nested panel | `--surface-2` | `#f3fbfb` | Panels inside cards, stats tiles, tables |
| Inputs / tracks | `--surface-3` | `#e9f5f5` | Inputs, chips, progress tracks |
| Hairline | `--line` | `#e1eeee` | Dividers |
| Text | `--fg` / `--fg-2` / `--muted` | | Primary / secondary / captions |
| Accent | `--accent` | `#36c5cf` | Primary button, selected day, logged miles, progress |
| Accent text | `--accent-strong` | `#19a8b3` | Links, big mileage numbers |
| Selected bg | `--accent-soft` + `--accent-ink` | | Active tab, soft buttons, "today" row |
| Missed | `--miss` / `--miss-soft` | coral red | Missed sessions, destructive actions |

Dark mode (`:root[data-theme="dark"]`) is a deep-teal "night" palette with the same token names. Components never branch on theme.

### Workout categories

Each category has three tokens: `--cat-<x>` (dot / solid), `--cat-<x>-soft` (fill), `--cat-<x>-ink` (text on fill). Use them through `CATEGORY` in `category.ts`.

| Category | Color | Examples from the plan |
|---|---|---|
| `easy` | green | Easy Run, Easy + Strides |
| `long` | lavender | Long Base Run, Long Hill Run, Half Marathon Sim, 20-mile peak |
| `quality` | pink | Hill Repeats, Tempo, MP Intervals, Sharpening |
| `recovery` | sky blue | Recovery Run, Active Recovery, Shakeout |
| `pilates` | butter yellow | Full-Body / Runner-Focused Pilates & Calisthenics |
| `speed` | pink (shares `--cat-quality*`) | Napa plan: Tempo, Intervals, Marathon Pace |
| `strength` | butter yellow (shares `--cat-pilates*`) | Napa plan: Friday strength |
| `rest` | gray | Rest / Mobility, Rest / Recovery, Carb-load rest |
| `race` | orange | The San Francisco Marathon |

Mapping from the CSV "Workout Type" column happens in `scripts/build-plan.mjs → category()`. Legends and filters show only the categories the current plan uses (`usedCategories()`).

### Phases & zones

- Phases: `--ph1` … `--ph5` (Base → Hills → Build → Peak → Taper), via `PHASE_COLOR[n]`.
- Pace zones: `--z1` … `--z5` (sky → green → yellow → orange → red), via `ZONE_COLOR[n]`.
- Check-in scales: `--mood` (orange), `--energy` (yellow).

## 3. Typography

| Token | Size | Use |
|---|---|---|
| `--font-display` | **Fredoka** 600 | Headings, workout titles, big numbers |
| `--font-body` | **Nunito** 400–800 | Everything else |
| `--fs-hero` | 40–68px | Today's workout title |
| `--fs-num` | 56–104px | Today's mileage |
| `--fs-3xl` | 34–46px | Section titles (`SectionHeader`) |
| `--fs-2xl` | 30px | Card titles, stat values |
| `--fs-xl` | 22px | Sub-card titles, accordion titles |
| `--fs-lg` / `--fs-md` / `--fs-sm` / `--fs-xs` | 17 / 15 / 13 / 11px | Body, secondary, captions |

Helpers in `base.css`: `.t-display`, `.t-eyebrow` (11px, 800, uppercase, tracked, muted), `.t-muted`, `.t-secondary`, `.t-strike`.

Numbers use `font-variant-numeric: tabular-nums` globally.

## 4. Shape, depth, spacing, motion

- Radius: `--r-sm` 10 · `--r-md` 16 · `--r-lg` 24 · `--r-xl` 32 · `--r-pill`.
- Shadow: `--shadow-sm` (cards), `--shadow-md` (floating tab bar), `--shadow-lg` (sheet).
- Spacing: 4px scale `--sp-1` … `--sp-12`. Card padding `--sp-5`; large cards `--sp-6`; gap between cards `--sp-5`.
- Motion: `--dur-fast` 140ms for hovers, `--dur` 220ms for sheets, `--ease` for everything. Pressed elements scale to ~0.96. `prefers-reduced-motion` disables all transitions.

## 5. Components (`src/design-system/components/`)

| Component | Props (key) | Use it for |
|---|---|---|
| `Card` | `variant: raised \| flat \| tint`, `size: sm \| md \| lg` | Every block of content |
| `Button` | `variant: primary \| secondary \| soft \| ghost \| danger`, `size`, `block`, `icon`, `loading` | Actions. Max one `primary` per card. `loading` swaps the icon for a `Spinner`, disables, sets `aria-busy` |
| `IconButton` | `label` (required), `plain`, `badge` | Prev/next, close, theme toggle, the bell. `badge` = small dot, something new is behind it (also said in its label) |
| `Chip` | `dot`, `onClick`, `selected` | Labels (zone, terrain); filter toggles when clickable |
| `CategoryTag` | `cat` | Workout type pill in its category colors |
| `StatusPill` | `status: complete \| progress \| missed \| upcoming` | Week status |
| `ProgressBar` | `value` 0–1, `color` | Week/phase mileage progress |
| `Stat` | `value`, `unit`, `label` | KPI tiles |
| `SectionHeader` | `eyebrow`, `title`, `meta` | Top of each major section |
| `Legend` | `items` | Explaining colors in charts/calendar |
| `KeyValueGrid` | `items: {k, v, p}` | Profile facts, KPIs |
| `Callout` | `icon`, `tone: info \| error` | Info banners (pre-start, race done); `error` (miss colors, `role=alert`) for failed loads/sign-in/restore |
| `Spinner` | `size`, `label` | Indeterminate loader in `currentColor`. Pulses instead of spinning under reduced motion |
| `SaveStatus` | `state: idle \| saving \| saved \| offline \| error`, `savedAt`, `idleText`, `onRetry` | The line under any auto-saving form (Log it, check-in) |
| `DataTable` | `header`, `rows`, `numeric`, `currentRow` | Rollups and reference tables (scrolls horizontally) |
| `CheckCircle` | `state: done \| todo \| miss`, `color`, `onToggle` | Completing a workout inline |
| `RatingScale` | `value`, `onChange`, `tone`, `mode: cumulative \| single` | Mood/energy (cumulative), RPE (single) |
| `TextField` / `TextArea` | `label` + native props | Log form |
| `DayRow` | `day`, `state`, `isToday`, `miles`, `onOpen`, `onToggle`, `unsaved` | Any list of workouts. `unsaved` = red edge + NOT SAVED tag |
| `Accordion` | `title`, `subtitle`, `defaultOpen` | Long reference content, day-by-day weeks |
| `Dialog` | `open`, `onClose`, `label`, `footer`, `sticky` | Centered pop-up for a short one-off message (developer notes, welcome guide). Escape, scrim and × close it; `sticky` ignores the scrim, for things people should finish or skip on purpose. Footer buttons go full-width on phones |
| `StepDots` | `step`, `count` | Where you are in a short series of pages (`components/Guide`: welcome guide, new egg) |
| `Sheet` | `open`, `onClose`, `eyebrow`, `actions` | Day detail (side on desktop, bottom on phone) |
| `TabBar` | `items` (each may have `raised`, `badge`), `current` | Main nav (top pills on desktop, floating bottom bar ≤760px). One `raised` tab at most: a 60px circle lifted above the bar on phones, a normal pill on desktop. `badge` = small dot, something is waiting |
| `PixelSprite` | `look: {species, stage, wear, radiant, mud}`, `anim`, `take`, `scale`, `crop`, `still`, `label` | The pet in any movement (Pet tab, tab bar, pet note in Log it). Whole-number `scale` only. A new `anim`, or a new `take`, starts from its first frame. Crop with `PET_CROP`, `EGG_CROP` or `artCrop(x, y, w, h)`, never raw numbers |
| `PixelItem` | `id`, `scale`, `label` | 16×16 pixel art: food, coin, heart, gift, chest… (`pixel/items.ts`) |
| `PixelStrip` | `strip`, `take`, `scale`, `crop`, `still` | Lower-level player for any frame strip (room, moving window, hatching egg) |
| `Flower` | `species`, `state`, `size`, `fresh`, `title` | Doodle flower for a garden plot; also the mini flower in Log it and the week strip |
| `NotebookPage` | `--cell` CSS var (default 44px) | Grid-notebook paper container (Garden tab) |
| `Hand` | `as: span \| h2 \| h3 \| p` | Handwritten text (Caveat) — only on notebook paper |
| `BouquetWrapArt` | `kind: bouquet \| gold`, `layer: back \| front` | SVG `<g>` paper cone + ribbon bow (160×150, stems gather at `WRAP_GATHER`); shared by the margin sticker and the celebration |
| `DeviceFrame` | `children`, `time` | Drawn iPhone Pro (402×874 screen, titanium rim, Dynamic Island, status bar, home bar) around a screen. Only for the public demo on wide windows (`components/DemoFrame` scales it to fit and puts the app in an iframe). Colors: `--device-*` tokens |

All component CSS is in `components.css`, classes prefixed `ds-`. App/view layout CSS is in `src/app.css` (no `ds-` prefix).

## 6. Patterns

- **Loading & sync** — First load: `SplashScreen` (logo inside a 124px accent `Spinner` ring, "Loading your plan…", min 450 ms). Edits are optimistic: never block input on the network. Status lives next to the thing that changed (`SaveStatus`, `DayRow unsaved`); everything else rolls up into the header `SyncIndicator` pill (Saving… → Offline → Not saved · Retry), hidden when all is saved. Errors always say what happened and offer Retry.

- **Greeting card** — gradient from `--accent-soft` to `--surface`, illustration on the right, 7-day strip below. Selected day = solid teal tile. Under the countdown, one weather line (`48°F Cloudy · San Francisco`); `BridgeArt weather night` swaps only the sky (sun/moon, clouds, rain, storm, snow, high fog) — weather marks sit right of the right tower so they never hide behind it. Loading = small spinner + "Checking the weather…"; failure = "Weather unavailable · Retry", and the art falls back to a sunny morning.
- **Day status** — `done` = filled check in teal/category color + strikethrough title; `miss` = red ring + dot; past rest days are never "missed".
- **Calendar cell** — fill with `--cat-*-soft`, text in `--cat-*-ink`; today = inset 3px `--accent-strong` ring; race = solid `--cat-race`.
- **Timeline bar** — `--surface-3` track sized by planned miles, `--accent` fill for logged miles, 5px phase-color cap.
- **Fuel** — yellow icon bubble (`--cat-pilates-soft`), macros line on `--surface-2`, bulleted list.

### Activity feed (the bell)

- A `Sheet` with one card per entry, grouped by day under a `t-eyebrow` heading, newest first. A 40px round badge says what it is: the workout's category colors with a check, a flag for a race, a calendar for a finished week, a small pixel item for steps and the pet.
- New entries and comments get a 2px accent outline while the sheet is open. Opening the sheet clears the dot on the bell.
- Buttons stay quiet: `soft` High-five, `ghost` Comment. The text box opens inside its card, one at a time.
- The pet's care line is the only colored card (`--accent-soft`), always on top, and goes away once the pet is fed.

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

**Layout.** The garden is the centerpiece: the page holds only the title, two handwritten tabs and the bed. Everything aligns to the `--cell` grid — the page is 10 cells wide on desktop (pad · week · 7 days · pad, cells up to 72px, centered) and 9 on phones (week · 7 days · pad, so the squares stay big). Bed = 33 rows × 7 columns (Mon–Sun) under a `wk M T W T F S S` header row; the 1-cell week column shows the week number, plus a small bouquet sticker when every session that week has grown (gold wrapping when all are full bloom or better). No other labels sit in the bed.

**Tabs.** `garden` (the bed) and `notes & key` (tally + progress, today's plot, the state legend and the species legend). The selected tab is a strip of `--tape`. Keep supporting info on the notes tab so the bed stays big.

**Celebration.** States seen on the last visit are stored; flowers that grew since then play the grow/pop animation (`ds-flower--fresh`) and a taped banner says how many are new. All garden motion stops under `prefers-reduced-motion`.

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
| close | Popup drops, bouquet arcs and shrinks into the week's margin square, sticker pops (`ds-grow`) | |

Close with ✕, Esc, the scrim or the button; during the flight a click or Esc skips straight to the popup. Focus goes to ✕ and returns afterwards; page scroll is locked while it plays. Under `prefers-reduced-motion` the bouquet appears already assembled with the popup, no flight or confetti.

### Pet (pixel room)

The Pet tab is one shared Tamagotchi-style pet raised by real training. Mood of the screen: a cozy handheld game inside the normal app.

- **Drawing** (`design-system/pixel/`). Everything is drawn in code on a pixel grid by `Painter` (shapes → automatic dark outline and shading), never from image files. A sprite is 52×62 art pixels (a 40-wide drawing grid with its feet at y = 41, plus room around it for jumps, raised arms and tall hats), an item 16×16, the room 60 tall at any width. `species.ts` holds the 8 animals × 3 bodies (golden retriever, pig, panda, highland cow, capybara, alpaca, red panda, bunny), `accessories.ts` what they wear (anchored to head, face, neck, back), `compose.ts` puts a pose together, `motion.ts` every movement as a list of poses, `hatch.ts` the egg breaking open, `props.ts` small things that fly in (ball, bird, bamboo), `room.ts` the room and what moves in it, `render.ts` turns frames into cached images.
- **House style for animals** (from the reference pictures Jan picked, Dec 2026). A big round head on a small sitting body; thick dark-brown outline (`--px-ink`; the panda uses near-black `--px-line`); `Painter.fur()` puts a light rim along the top and shade down the sides and underneath; block eyes (2×3) with a light lid above; block blush; two straight front legs with a line on each side; and an open neck, so head and body read as one shape. Every coat has three tones: `-1` light, plain, `-2` shade. Match the style, but draw every animal from scratch: don't trace pictures.
- **Color.** A palette key maps to a token: `"gold"` → `--px-gold`. `--px-*` tokens are for pixel art and the pet's own meters and scenes only; cards, buttons and text keep the normal tokens. Night variants end in `-n`, radiant coats in `-r1`, `-r`, `-r2`.
- **Type.** `--font-pixel` (Pixelify Sans) for the pet's name, speech, scene titles and the mini-games. Its 2, 5 and 8 look alike, so the HTML pages load it **without digits** and numbers fall back to Fredoka by themselves. Using a new sign or accented letter in this font means adding it to that link in all three HTML pages.
- **Scale.** Whole numbers only (`PetStage` picks 3–6 to fit), `image-rendering: pixelated`, frames play with CSS `steps()`. Under `prefers-reduced-motion` every sprite shows its first frame and scenes jump to their last step.
- **Movement: the pet.** Every stage moves in its own way: the egg rocks, then hops and taps, then shakes with light in its cracks; the baby hops and topples over; the junior scampers, pounces and plays; the adult breathes slowly, stretches and watches the window; the champion stands tall, warms up and does victory jumps. Each animal has one signature move, from junior on. In between it rests: a 7–9 second loop with uneven blinks and ear flicks. `lib/petLife.ts` picks what comes next from stage, mood, hour, training and what's waiting; `EVERY` there sets how often (about every 7 seconds at half Glow, never the same twice in a row). **A pet that is hungry, sad, weak or asleep never does anything lively.**
- **Movement: rules for new ones.** Start and end close to the resting pose. The first frame must work as a still picture. Vary the timing by holding a frame, not by adding pictures. Feet stay on the floor unless it hops. Things come in and leave through the top or the side of the picture. `npm test` checks all of this for every animal, stage and outfit.
- **Movement: the room.** One still picture with small moving pieces on top (`roomLife`): the view from the window, which follows the real weather, plus one thing inside (dust in a sunbeam on clear days, a still patch of moonlight on clear nights, otherwise the plant swaying). At most two things move behind the pet, always paler and slower than the pet. A gull or a shooting star passes every minute or two. A storm is one soft glow every 11 seconds, never a flash.
- **Movement: when it stops.** Nothing on the stage plays while it's scrolled away or behind a sheet, scene or game. Shop, closet tiles, album and stages not reached yet stay still.
- **Screen order:** stage (room, pet, one speech bubble, name / streak / coins) → meters and five care buttons → today's team → growth → lately → album. Waiting things sit in the room as objects to tap: gift, team chest.
- **Points.** One total for both people. "Points today" is a small receipt in the team card (nested `--surface-2` panel): a line per person with what it was for, a line for meeting the goal together, one for the steady week, then the sum in `--accent-ink`. Same type and color for both people, no bars, no shares, no order by points. Wherever points show up there's a plain 40px info button (`PointsButton`) that opens the legend in a sheet; while it's an egg that's next to Warmth, later on "Growing up". Warmth is the egg's points out of 100, so the meter's number and the points are the same.
- **New egg guide** (`EggGuide`, same pop-up as the welcome guide): the egg → what adds points → an example day for the two of you, drawn as the same receipt → the four stages as silhouettes, so their looks stay a surprise. Opens 0.7s after the egg is first seen.
- **Voice.** The pet speaks in short, warm lines (`data/petLines.ts`), never guilt-tripping. Rest days are praised like workouts.
- **Scenes** (full screen, `PetScenes`): evolution = 1.2s of wobble, then old and new shapes flicker faster and faster as white silhouettes, flash at 3.3s, reveal with pixel confetti at 3.55s, then the new stage shows its own move. Hatching (`HatchScene`, pictures in `pixel/hatch.ts`, about 6s) waits for a tap on the egg, because phones only allow sound after one: three knocks, each with a longer crack → the lid lifts and two eyes look out → shy, it shuts → pop! the baby sits in the lower half with the lid as a hat and says its first word → the shell falls apart and stays on the floor. Nobody shows before the pop. "Not now" leaves the egg rocking in its room. It also stays there, shaking, when it gets ready while you're on the tab: the screen is only covered when you open the app, come to the tab, or tap. It ends with its name: `NamePet` sits on its own `--surface` card, because the night sky stays dark in both themes, and on screens under 720px high the pet is drawn at 4× instead of 6× so the form fits. The other person sees who gets to name it. Closing without a name leaves a "What's its name?" card on the Pet tab. Farewell = the pet walks off with its bag (4.2s), then its letter. All of them lock scrolling, hold focus, and close with Esc once finished (hatching also before it starts). Developer notes never open on this tab.
- **Mini-games** (full screen, `GameShell` + one painter each in `components/pet/games/`):
  - The field is 120×200 art pixels at one whole-pixel scale; a bigger screen shows more sky and ground around it, never less field. On a phone held sideways the picture is on the left and the words on the right.
  - Always the same frame: treats, hearts (only in games you can lose) and ×2 on top; one short hint underneath, always on one line; a panel with the day, the name, one line on how to play and one big button before, and treats = coins and tomorrow's game after.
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
  - On by default, with a speaker button (`SoundButton`) in the bottom-left corner of the room, beside the intro when choosing an egg, and in every game's top bar. Keep that corner of the room free. Each phone remembers its own choice.
- **Adding art:** draw it in the matching file, add any color to the "Pixel pet" block in `tokens.css`, and check it on every animal at `/demo/?sprites` (dev server only). All art is drawn here, never copied.

## 7. Responsive

- ≤ 980px: phase grid 2-up, stats 3-up.
- Header: the app name gives way first (761–1240px, and on phones ≤ 420px while the sync pill shows), then the tab icons (761–1020px).
- ≤ 900px: Today becomes one column (hero → log → check-in → fuel), and so does Pet (stage and care → everything else).
- ≤ 760px: bottom tab bar, bottom sheet, compressed calendar and timeline (every 4th week label), garden `--cell` scales to fit 9 cells across.
- ≤ 480px: stats 2-up, log fields stacked.
- Public demo (`/demo/`) at ≥ 700px: the app is shown at phone size inside `DeviceFrame`, scaled down to fit the window; on smaller screens it's the plain app.

## 8. Do / Don't

- ✅ Add a token before using a new color. ✅ Reuse `DayRow` for any workout list. ✅ Give icon-only buttons a `label`.
- ❌ No raw hex in TSX or `app.css`. ❌ No second accent color. ❌ No category color used for non-category meaning. ❌ Don't copy third-party mascots or brand art — illustrations are original (`BridgeArt`, `Flower`).
- ✅ Garden doodles: ink outline + offset pastel fill, garden tokens only. ❌ Don't use the handwritten font or paper styling outside the Garden (except the small garden note in Log it).
- ✅ Pixel art and the pixel font live in the Pet tab (plus the tab bar face, the pet note in Log it and small items in the activity feed). ❌ Don't scale sprites by fractions or mix them with the garden's doodles.

## 9. Adding a component

1. Create it in `src/design-system/components/`, styles in `components.css` under a `/* ---- Name ---- */` block with `ds-` classes.
2. Export it from `src/design-system/index.ts`.
3. Add a row to the table in section 5.
