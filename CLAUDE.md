# Road to SF — Kayla's SF Marathon 2027 tracker

React + TypeScript (Vite) app that shows Kayla Zamora's 33-week SF Marathon plan (Dec 7 2026 → Jul 25 2027): today's workout first, the next 7 days second, and the full plan/calendar a tab away. Progress is saved in the browser's localStorage. A React port of `~/Desktop/napa-tracker/index.html`.

## Commands

```bash
npm run dev     # http://localhost:5183
npm run data    # regenerate src/data/plan.generated.ts from data/*.csv
npm run build   # type-check + production build to dist/
```

`npm install` goes through the Workday Artifactory registry; if the token is expired, `npm install --offline` works from the local cache.

## Data pipeline

- Source of truth: `data/schedule.csv`, `data/overview.csv`, `data/nutrition.csv` (exports of the Google Sheet).
- `scripts/build-plan.mjs` parses them and writes `src/data/plan.generated.ts` (`WEEKS`, `DAYS`, `CONTENT`, `TOTAL_PLANNED`). **Never edit the generated file by hand** — change the CSV and run `npm run data`.
- Workout types → categories (`easy | long | quality | recovery | pilates | rest | race`) and pace zones are derived in `category()` / `zones()` in that script.
- Reference tables (profile, course, phases, microcycle, zones, macros, meals, gut training, race day) are kept as `{header, rows}` and read by column index in views — if CSV columns move, update `src/lib/fuel.ts`, `src/lib/plan.ts (ZONES)` and `src/views/KaylaView.tsx`.

## File map

```
src/
  design-system/   tokens.css, base.css, components.css, icons.tsx, category.ts, components/*, index.ts
  data/            types.ts, plan.generated.ts
  lib/             dates.ts (local-date helpers), plan.ts (status/weekStats/totals/streak, ZONES, parseCircuit), fuel.ts, garden.ts (bloomState, SPECIES, gardenStats, weekBouquet, weekBouquetSummary, newBouquets)
  state/           store.ts (localStorage store), log.ts (log + check-ins + backup), useTheme.ts, useToday.ts
  components/      App-specific composites: GreetingCard, WorkoutDetail, LogCard, CheckInCard, FuelCard, DayList, DaySheet, BridgeArt, BouquetCelebration, AppContext
  views/           TodayView, WeekView, CalendarView, PlanView, GardenView, KaylaView
  App.tsx          header, hash router (#today #week #calendar #plan #garden #kayla), day sheet
  app.css          layout + view styles
  assets/logo.png  header logo (capybara head crop)
public/            favicon-32/64, apple-touch-icon (180, iPhone "Add to Home Screen"), icon-192/512, manifest.webmanifest
art/               capybara-runner.jpg — source art for every icon. Re-crop with `sips` (full body for app icons, head for favicon/header).
```

## Storage

- `sfm27.log.v1` — `{ [isoDate]: { done, miles, hr, rpe, notes, bonus, updatedAt } }` (`bonus` = "went above & beyond", grows a rainbow flower)
- `sfm27.checkin.v1` — `{ [isoDate]: { mood, energy } }`
- `sfm27.garden.seen.v1` — `{ [isoDate]: bloomState }` as of the last Garden visit; drives the new-flower celebration. Not part of backups (it rebuilds itself); cleared by Reset.
- `sfm27.garden.bouquets.v1` — `{ [week]: "bouquet" | "gold" }` already celebrated (`null` until the first Garden visit, which records existing bouquets silently). Not in backups; cleared by Reset.
- `sfm27.theme` — `"light" | "dark"`
- Backup/restore/reset lives in the Kayla tab (`exportAll` / `importAll` / `resetAll` in `state/log.ts`). Keep these keys stable; bump the `.vN` suffix and migrate if the shape changes.

## Rules

- **Design system first.** Read `DESIGN.md` before UI work. Build UI from `src/design-system` components; add new primitives there (and document them in DESIGN.md §5) rather than one-off markup.
- **Tokens only.** No raw hex values outside `src/design-system/tokens.css`. Workout colors come from `CATEGORY`, phases from `PHASE_COLOR`, zones from `ZONE_COLOR`.
- **Dates are local.** Always use `parseISO`/`iso`/`diffDays` from `lib/dates.ts`; never `new Date("yyyy-mm-dd")` (UTC shift).
- **Priority of information:** Today → next 7 days / next week → everything else. Don't push the full plan onto the Today view.
- Past rest days are never "missed"; streaks skip rest days.
- **Garden:** flower state is derived from the log only (`bloomState` in `lib/garden.ts`) — never store flower state as data. Keep thresholds there (sprout < plan, rainbow ≥ plan + min(0.5 mi, 10%) or `bonus`). See DESIGN.md §6 Garden for drawing rules; new doodles go in `design-system/components/Flower.tsx`.
- **Bouquet celebration** plays once per week and kind (`newBouquets`), only on the Garden tab with the day sheet closed. Animate with the Web Animations API, keep timings in DESIGN.md §6 in sync, and never change `Flower` drawings for it — move/scale clones only.
- Keep it dependency-light: React only, no UI or router libraries.
- Icon-only buttons need a `label`; keep touch targets ≥ 40px.
