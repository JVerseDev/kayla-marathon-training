# Road to SF — Kayla's SF Marathon 2027 tracker

React + TypeScript (Vite) app that shows Kayla Zamora's 33-week SF Marathon plan (Dec 7 2026 → Jul 25 2027): today's workout first, the next 7 days second, and the full plan/calendar a tab away. Progress is saved to Supabase (email + password sign-in with an emailed-link fallback, syncs across devices). A React port of `~/Desktop/napa-tracker/index.html`.

**Two plans, one app.** Each account follows one plan (`profiles.plan`): `sf27` = Kayla's SF plan (the default for everyone, and for any missing/unknown value), `napa27` = Jan's 14-week Napa Valley Marathon plan (Nov 30 2026 → Mar 7 2027). Same features and design; plan data, wording, fuel rules and the last tab (`#kayla` / `#jan`) differ. Changes for one plan must not alter the other's screens.

**One shared pet.** Kayla and Jan raise one pixel pet together (Pet tab, the raised middle tab), across both plans. It grows from logged workouts, honored rest days and 10,000-step days. See "Pet" below.

**Public demo** at `/demo/` (`demo/index.html`, second Vite page): the same app with no sign-in and no Supabase. Progress is saved only in the visitor's browser (localStorage `sfm27.demo.v1`), and developer notes plus the Account section are hidden. On windows ≥ 700px wide it shows the app at phone size inside a drawn iPhone (`components/DemoFrame` + design-system `DeviceFrame`, an iframe of the same page). `DEMO` in `src/lib/mode.ts` switches this; writes go through `persist()` in `state/log.ts`.

**Pet playground** at `/playground/` on the dev server: the demo app plus a panel that sets the animal, stage, coins, mood, time and weather. `npm run playground` builds it as a page of its own (`dist-playground/`, no Supabase keys) to open on a phone. It keeps its own save, and the real site must never contain it (`PLAYGROUND` in `lib/mode.ts` is false there when it's built). How it works: `lib/petTest.ts` writes a made-up past, then the real rules in `lib/pet.ts` take over; the only extra is `boost` (coins, growth, meters, outfits), which no real pet has. New kinds of pet content should get a control in `components/pet/Playground.tsx`.

**Activity feed** (the bell in the header): what Kayla and Jan finished and how the pet is growing, with high-fives and comments. See "Activity feed" below.

## Commands

```bash
npm run dev     # http://localhost:5183
npm run data    # regenerate src/data/plan.generated.ts from data/*.csv
npm run build   # type-check + production build to dist/
npm run playground  # type-check + the pet playground on its own, to dist-playground/
npm test        # pet game rules + reminder rules and encryption (scripts/test-pet.mjs), then the activity feed (scripts/test-feed.mjs), then a whole simulated season (scripts/test-pet-year.mjs), then every movement of every animal (scripts/test-pet-motion.mjs),
                # then every sound (scripts/test-pet-sounds.mjs; `list` prints the measurements, `wav <folder>` saves them to listen to),
                # then thousands of rounds of the seven mini-games (scripts/test-pet-games.mjs; ONLY=dash,drop runs some, TRIES=n sets how many layouts)
```

Supabase env: copy `.env.example` → `.env.local` and fill in `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (restart `npm run dev` after). Without them the app shows a setup screen.

`npm install` goes through the Workday Artifactory registry; if the token is expired, `npm install --offline` works from the local cache.

## Data pipeline

- Source of truth: `data/schedule.csv`, `data/overview.csv`, `data/nutrition.csv` (exports of the Google Sheet).
- `scripts/build-plan.mjs` parses them and writes `src/data/plan.generated.ts` (`WEEKS`, `DAYS`, `CONTENT`, `TOTAL_PLANNED`). **Never edit the generated file by hand** — change the CSV and run `npm run data`.
- Workout types → categories (`easy | long | quality | recovery | pilates | rest | race`) and pace zones are derived in `category()` / `zones()` in that script.
- Reference tables (profile, course, phases, microcycle, zones, macros, meals, gut training, race day) are kept as `{header, rows}` and read by column index in views — if CSV columns move, update `src/lib/fuel.ts`, `src/lib/plan.ts (ZONES)` and `src/views/KaylaView.tsx`.

- **Napa plan:** `src/data/napa.ts` was converted once from `~/Desktop/napa-tracker/index.html`; edit it directly. The repo is public: keep Jan's body stats (height, weight, resting/max HR, bpm zones) out of it.
- **Switching:** `setPlan()` in `lib/plan.ts` reassigns the live exports (`PLAN`, `DAYS`, `WEEKS`, `START`, `ZONES`…) when `loadAll()` reads the profile; `Boot` keys `<App>` by plan. Never copy these into module-level constants. Per-plan wording lives in `PLANS` there, not in views. Preview locally with `/demo/?plan=napa27` (dev server only, window < 700px).

## File map

```
src/
  design-system/   tokens.css, base.css, components.css, icons.tsx, category.ts, components/*, index.ts, pixel/* (the pet's art, drawn in code: painter, species, accessories, items, props, room, compose, motion = every movement, hatch = the egg breaking open, gameArt = the mini-games' own pieces, render)
  data/            types.ts, plan.generated.ts, napa.ts (Jan's plan + playbook tables), updates.ts (developer notes, newest first), petCatalog.ts (species, food, outfits, room pieces, themes, prices), petGoals.ts (levels, tricks, stickers, personality, what a claim pays), petRoad.ts (stops and friends), petGames.ts (the seven mini-games: name, weekday, how to play), petLines.ts (what the pet says), petSounds.ts (every sound, written as notes)
  lib/             mode.ts (DEMO flag for /demo/, PLAYGROUND), petTest.ts (playground: arranges a pet's past), supabase.ts (client + configError), dates.ts (local-date helpers), plan.ts (PLAN/setPlan, status/weekStats/totals/streak, ZONES, parseCircuit), fuel.ts, weather.ts (Open-Meteo current conditions, WMO code → kind/label, geolocation), garden.ts (bloomState, SPECIES, gardenStats, weekBouquet, weekBouquetSummary, newBouquets), pet.ts (the pet's rules, pure), petLife.ts (what the pet does by itself, pure), petRoad.ts (road, visiting friends), feed.ts (the activity feed's rules, pure), petGoals.ts (stickers, team quests, relay, the reward basket, personality), games/* (one file of pure rules per mini-game + core.ts, what they share), petPlays.ts (game of the day, coins for treats, best scores), seeded.ts (same text → same random number on every phone), synth.ts (turns notes into sound, pure)
  state/           store.ts (in-memory store), seenUpdates.ts (developer notes dismissed on this device), session.ts (auth: password sign-in, set password, email link/code fallback), sync.ts (write queue + save status), log.ts (load/write log, check-ins, profile, backup), useTheme.ts, useToday.ts, useWeather.ts (in-memory, refreshes every 30 min on focus; device location, falls back to SF), pet.ts (load/write the pet, activity mirror, usePet), petStore.ts, seenPet.ts (scenes watched on this device), feed.ts (the feed for this person, high-fives and comments), seenFeed.ts (what this device has shown in the feed), hatchCall.ts (takes you to the hatching when the app opens), playground.ts (the test controls), sound.ts (plays the pet's sounds, on/off on this device), steps.ts (Apple Health Shortcut key), push.ts (phone reminders), welcome.ts (when the welcome guide shows)
  components/      App-specific composites: Boot (splash/sign-in/load gate), DemoFrame (public demo inside a phone on desktop), SyncIndicator, UpdatesDialog (+ UpdateNote), FeedSheet (the bell's sheet), Guide (short pages in a pop-up), Welcome (first-time guide), GreetingCard, WorkoutDetail, LogCard, CheckInCard, FuelCard, DayList, DaySheet, BridgeArt, BouquetCelebration, AppContext, pet/* (PetStage, PetSheets, PetCards, PetScenes, AdoptPet, NamePet (names it when it hatches), EggGuide (what a new egg is and how it hatches), PetPoints (points today, the info button and its legend), PlayGame (loads a mini-game when it's opened), games/* (GameShell = everything around a game, plus one painter per game), PetConnect, PetTab, PetNote, SoundButton, usePetLife (plays the pet's own moments); never in the real site: Playground, SpriteGallery)
  views/           SignInView, TodayView, WeekView, CalendarView, PetView, PlanView, GardenView, KaylaView, JanView (Napa playbook; reuses Account + Backup from KaylaView)
  App.tsx          header, hash router (#today #week #calendar #pet #plan #garden #kayla), day sheet
  app.css          layout + view styles; pet.css (Pet tab)
  assets/logo.png  header logo (capybara head crop); developer.jpg (developer avatar, cropped from art/developer-capybara.jpg)
supabase/          migrations/*.sql — run in the Supabase SQL editor; local/ (gitignored) one-off scripts that contain emails; checks/pet_privacy.sql (safe to run on the live project, undoes itself); functions/nudge (reminder service); nudge-cron.example.sql
public/            favicon-32/64, apple-touch-icon (180, iPhone "Add to Home Screen"), icon-192/512, manifest.webmanifest, sw.js (shows reminders; no caching)
art/               capybara-runner.jpg — source art for every icon. Re-crop with `sips` (full body for app icons, head for favicon/header).
```

## Supabase setup (one time)

1. Create a project at supabase.com; copy the Project URL and anon public key into `.env.local`.
2. SQL editor → run every file in `supabase/migrations/` in order: `0001_init.sql` (tables, `updated_at` triggers, profile-on-signup trigger, RLS "own rows" policies), `0002_updates_seen.sql` (`profiles.updates_seen`), `0003_plan.sql` (`profiles.plan`), `0004_pet.sql`, `0005_steps.sql`, `0006_reminders.sql`, `0007_pet_more.sql`. Then run `supabase/checks/pet_privacy.sql`: it must end with "All pet checks passed".
3. Authentication → URL Configuration: Site URL + Redirect URLs = `http://localhost:5183` and the deployed URL.
4. Authentication → Sign In / Providers → Email: keep Email enabled and turn **off "Confirm email"** (so no email is needed to start an account).
5. Authentication → Users → **Add user**: Kayla's email + a starting password, "Auto confirm user" ticked. Then turn off "Allow new users to sign up". Accounts first made with a sign-in link have no password: sign in with a link once, then use Kayla tab → Account → "Set a new password".
6. Optional (needs custom SMTP on the free plan): Email Templates → Magic Link: add `{{ .Token }}` so the fallback email also carries a 6-digit code. The built-in sender only reaches project team members, 2 emails/hour for the whole project.

7. Phone reminders (optional): `node scripts/vapid.mjs` prints the keys. Public key → `VITE_VAPID_PUBLIC_KEY` in `.env.local` and Netlify; the other three plus `APP_URL` → Supabase Edge Function secrets. `supabase functions deploy nudge --no-verify-jwt`, then run a filled-in copy of `supabase/nudge-cron.example.sql` (never commit the secret). On iPhone, reminders need the Home Screen app.
8. Automatic steps (optional): Pet tab → tap the pet's name → Connect Apple Health, and follow the recipe on the phone (`ShortcutGuide` in `components/pet/PetConnect.tsx`; keep its action and field names in step with `ingest_steps`). “Reset step sync” in the pet's settings deletes the key and leaves saved steps alone. Once built, share the Shortcut by iCloud link and set `VITE_STEPS_SHORTCUT_URL`.

## Storage (Supabase)

All rows are keyed by `user_id` (= `auth.uid()`, RLS-protected).

- `workout_logs` — `(user_id, date)` → `done, miles, hr, rpe, notes, bonus, created_at, updated_at`. `bonus` = "went above & beyond", grows a rainbow flower.
- `checkins` — `(user_id, date)` → `mood, energy` (1–10).
- `profiles` — `user_id` → `plan` (`sf27` default | `napa27`; read-only in the app, changed only by SQL), `theme` (`light|dark|null` = system), `garden_seen` (`{ [isoDate]: bloomState }` as of the last Garden visit; drives the new-flower celebration), `bouquets_seen` (`{ [week]: "bouquet"|"gold" }`, `null` until the first Garden visit, which records existing bouquets silently). `welcome_seen` (been through the welcome guide). (`updates_seen` from migration 0002 is no longer used — dismissals are per device now.)
- Pet tables are shared by a "home" of at most two people: `homes`, `home_members`, `pets`, `pet_events` (append-only care log), and `activity_days` (one row per person per day: planned kind, result, miles, steps). `step_keys`, `push_subscriptions` and `push_log` are private.
- localStorage holds only the Supabase auth session (managed by supabase-js), `sfm27.updates.seen.v1` (developer notes dismissed on this device), `sfm27.pet.seen.v1` (pet scenes watched on this device), `sfm27.feed.seen.v1` (feed entries already shown on this device) and `sfm27.sound.v1` (`off` when this device's pet sounds are off). On the `/demo/` page it also holds `sfm27.demo.v1` (`{ log, checkins, profile, pet }`), and nothing goes to Supabase. The playground uses `sfm27.playground.v1` and `sfm27.playground.clock.v1` (its moved clock).
- Flow: `Boot` (components/Boot.tsx) waits for the session, then `loadAll()` fills the in-memory stores (`state/log.ts`); writes are optimistic and go through the queue in `state/sync.ts` (coalesced per row key `log:<date>` / `checkin:<date>` / `profile`, retried with backoff and on reconnect). Show per-row status with `useSaveStatus(key)` + `SaveStatus`; the header `SyncIndicator` covers the rest. Data refreshes on tab refocus when nothing is pending.
- Backup/restore/reset lives in the Kayla tab (`exportAll` / `importAll` / `resetAll`, async). Backup text format is unchanged (`{ app, version: 1, log, checkins }`). Schema changes go in a new `supabase/migrations/000N_*.sql`.

## Rules

- **Design system first.** Read `DESIGN.md` before UI work. Build UI from `src/design-system` components; add new primitives there (and document them in DESIGN.md §5) rather than one-off markup.
- **Tokens only.** No raw hex values outside `src/design-system/tokens.css`. Workout colors come from `CATEGORY`, phases from `PHASE_COLOR`, zones from `ZONE_COLOR`.
- **Dates are local.** Always use `parseISO`/`iso`/`diffDays` from `lib/dates.ts`; never `new Date("yyyy-mm-dd")` (UTC shift).
- **Priority of information:** Today → next 7 days / next week → everything else. Don't push the full plan onto the Today view.
- Past rest days are never "missed"; streaks skip rest days.
- **Garden:** flower state is derived from the log only (`bloomState` in `lib/garden.ts`) — never store flower state as data. Keep thresholds there (sprout < plan, rainbow ≥ plan + min(0.5 mi, 10%) or `bonus`). See DESIGN.md §6 Garden for drawing rules; new doodles go in `design-system/components/Flower.tsx`.
- **Bouquet celebration** plays once per week and kind (`newBouquets`), only on the Garden tab with the day sheet closed. Animate with the Web Animations API, keep timings in DESIGN.md §6 in sync, and never change `Flower` drawings for it — move/scale clones only.
- **Welcome guide** (`components/Welcome.tsx`): opens by itself once per person, saved in `profiles.welcome_seen` so another phone doesn't repeat it. Finishing, Skip, × and Escape all count as seen; closing the app halfway doesn't. "Replay the welcome guide" sits in the athlete tab → Account and in the pet's settings. Testing in Kayla's account uses up Kayla's first time: leave with the tab open, or put it back with `update profiles set welcome_seen = false`. Never shown in the demo.
- **Activity feed:**
  - Entries are worked out by `feedOf` in `lib/feed.ts` from `activity_days`, `pets` and `pet_events`; never store them. Only reactions are saved, as `highfive`, `comment` and `uncomment` events that point at an entry's id, so never change how ids are built. Comments are at most 120 characters (`item` holds 160).
  - Keep it short: one workout entry per person per day (10,000 steps fold into it), finished weeks, the pet's stages, and one line on top while it needs a meal. No rest days, care, shopping, games, stickers or levels.
  - Build it from `usePet()`'s `world` and `state`, never `real`, or it gives away the hatching.
  - The first high-five of the day on the other person's entry also sends the pet's own `cheer`.
  - Nothing pops up over an open feed, also on the Pet tab: the egg guide, the hatching and growing up all wait for `sheetOpen` (`useApp`).
  - What's new is kept per device. `#feed` opens the feed over Today; reminders about comments point there and never show the words.
- **Pet:**
  - Kayla chooses every pet, including after one leaves (`PLAN.picksPet`, `canPick()` in `state/pet.ts`). Jan's side shows `WaitForPet` and joins with the code. Don't enforce this with a database policy on `pets`: both phones save to the pet's row.
  - The pet gets its name when it hatches (`NamePet`, on Kayla's side only). Until then it's saved as `LITTLE_ONE` in `lib/pet.ts`: check `isNamed()` before putting the name in a sentence. The name is saved on its own (`renamePet`), and `savePet` never sends it, so a phone that hasn't heard the new name can't put the old one back.
  - **Points:** `POINTS` and `STAGES` at the top of `lib/pet.ts` hold every number, and the legend, the egg guide and its example day read them from there: never type one into a text. "Points today" shows what each person added to the one shared total (`state.points`, the pet's own day), always you first. It never ranks, compares or shows shares. The guide's promise that three example days hatch the egg is checked by `npm test`. `EggGuide` opens once for every new egg on each phone (`knowsEgg` in `seenPet.ts`), and again from the pet's settings while it's an egg.
  - **Each phone shows the hatching once**, no matter who watched it first. Until then `usePet()` gives that phone an egg without a name (`stillEgg` in `lib/pet.ts`), so nothing gives it away; `real` in there is how the pet is really doing. What was watched is kept per device (`seenPet.ts`), never on the account, so looking at Kayla's account on another phone doesn't use up hers. The egg never hatches by itself: opening the app takes you to it (`useHatchCall`, once per opening and only before you touch anything), and it waits for a tap. If it gets ready while you're on the Pet tab, nothing covers the screen: it shakes in its room until you tap it or the button. Whoever taps first saves the `evolve` event. Try both sides in the Playground ("Already hatched on the other phone").
  - Growth, meters, coins and mood are worked out by `petState` in `lib/pet.ts` from events + activity. Never store them; tune the constants at the top of that file and run `npm test`. Change event formats only in a backward-compatible way: old events are replayed forever.
  - Rewards (levels, stickers, quests, relay prizes) are `claim` events; `claimCoins` in `data/petGoals.ts` says what each pays, once per item. `basket()` lists what's waiting.
  - Quests and stickers never ask for more than the plan, count rest like running, never compare the two people, and never expire. `npm test` checks every week of both plans.
  - New movement: add the poses to `pixel/motion.ts` and, if the pet does it by itself, its weight to `lib/petLife.ts`; run `npm test` and look at it on all eight animals at `/demo/?sprites`. See DESIGN.md §6 Pet.
  - **Sounds:** recipes in `data/petSounds.ts`, no sound files. Play one with `play(id, { who })` from the tap that causes it; iPhones only allow sound that starts in a tap. Games never play sounds: their rules call `cue(s, "treat")`, `GameShell` plays it, and `GAME_SOUNDS` lists what each game may ask for. A new sound needs a recipe, a button in the Playground's sound board, and `npm test` (loudness, length, clicks, pitch). When to use sound: DESIGN.md §6 Pet.
  - **Mini-games:** one for each weekday (`data/petGames.ts`), the same one every week. The rules live in `lib/games/*` with no drawing and no clock; the look lives in `components/pet/games/*`. Speeds and gaps sit in one list at the top of each rules file: to make a game harder or easier, change them there and run `npm test`, which has computer players check that every layout can be won, a beginner earns 3–6 coins, a practiced player 8–10, and tapping wildly earns almost nothing.
  - Mini-game layouts come from the date (`layoutOf`), so both people get the same one. Treats are the score everywhere (5 = 1 coin, at most 10 coins, two paid games a day). A round is saved as a `play` event with `<game>:<treats>`; one without an item is an old Treat Dash. Never compare the two people's scores.
  - Prices, stop distances and stage XP are balanced by `scripts/test-pet-year.mjs`: after changing any, run it and read the summary lines. Without a plan, each week's first two missed days count as rest (`freeRestDays`).
  - The partner sees `activity_days` only. Never copy notes, heart rate, RPE or mood into it, and never let one person read the other's `workout_logs`.
  - A planned rest day meets the goal by itself. Steps never lower anything. Neglect: empty tummy → 24h weak → 48h packed bag → 72h gone for good; the pet sitter pauses it.
  - Reminder rules live in `supabase/functions/nudge/decide.ts` (one a day, four a week, 8am–9pm, silent after three unanswered). Keep them gentle and covered by `npm test`; redeploy the function after changing them.
  - `resetAll` clears training data only; the pet belongs to both people.
- Keep it dependency-light: React + `@supabase/supabase-js` only, no UI or router libraries.
- Every data write goes through `state/log.ts` → `state/sync.ts`; never call `supabase.from(...)` from components. Anything that waits on the network needs a loading state (`Button loading`, `Spinner`) and an error state with a way to retry.
- Icon-only buttons need a `label`; keep touch targets ≥ 40px.
- **Developer notes:** to tell Kayla about a change, add an entry at the top of `src/data/updates.ts` with a new unique `id` (never reuse or edit an id). It pops up once per device (not on Garden or over the day sheet); any way of closing it marks it seen in this browser's localStorage (`state/seenUpdates.ts`, key `sfm27.updates.seen.v1`) — per device on purpose, so testing Kayla's account on another computer doesn't hide notes from her. Every note stays listed in the Kayla tab. Write in plain, friendly words — no tech terms. Notes are signed "From Babe, the Developer" and every title is shown as "Bloop! <title>" (added by `UpdateNote` — don't type "Bloop!" into `title`).
