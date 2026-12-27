import { Callout, FactCards, KeyValue, Pix, Timeline } from "../design-system/pocket";
import { NAPA_MACROS, NAPA_MEALS, NAPA_RACE_DAY, NAPA_STRENGTH, NAPA_ZONES } from "../data/napa";
import { Locker, Sub, ZoneName, type Topic } from "../components/Locker";

const PROFILE = [
  { k: "Goal", v: "3:59:59", p: "9:09 /mi · 5:41 /km" },
  { k: "Race", v: "Napa Valley Marathon", p: "Sun, March 7, 2027 · 7:00 AM" },
  { k: "Experience", v: "Honolulu Marathon", p: "Finished December 2025" },
  { k: "Half marathon", v: "1:48–1:52", p: "~8:15–8:33 /mi, Bay Area halves" },
  { k: "Cadence", v: "175–182 spm", p: "178 spm at goal pace" },
  { k: "Weekly rhythm", v: "5 run · 1 strength · 1 rest", p: "Peak 45 mi in Week 10" },
];
const COURSE = [
  { k: "Course", v: "Calistoga → Napa", p: "Point-to-point, net −350 ft, rolling hills" },
  { k: "Weather", v: "42°F start · 58°F finish", p: "Start in throwaway layers; hydrate early despite the chill" },
  { k: "Miles 7–20", v: "Silverado Trail cruise", p: "Exposed vineyard rollers, possible crosswind. Gel every 30–35 min." },
];
const FUEL = [
  { k: "Daily baseline", v: "2,400–2,700 kcal", p: "Base & build days" },
  { k: "Peak volume", v: "2,800–3,200 kcal", p: "60–65% carbs" },
  { k: "Long-run fuel", v: "50–60g carbs/hr", p: "One gel every 30–35 min from minute 30" },
  { k: "Sodium", v: "500–700 mg/hr", p: "SaltStick, Skratch, Nuun or LMNT" },
  { k: "Fluids", v: "16–24 oz/hr", p: "3–5 oz every 15 min" },
  { k: "Gut training", v: "2 → 3 → 4 → 5 gels", p: "Weeks 5, 7, 9, 10–11" },
];

const PLAYBOOK: Topic[] = [
  {
    id: "course",
    icon: "mountain",
    title: "Course",
    sub: "Calistoga → Napa · net −350 ft",
    body: () => (
      <>
        <KeyValue long items={COURSE} />
        <Callout icon={<Pix name="flag" />}>
          Run miles 1–6 at 9:15–9:20 to protect your quads on the early declines, then hold 9:05–9:09 along the Silverado Trail and finish strong in Napa.
        </Callout>
      </>
    ),
  },
  {
    id: "zones",
    icon: "pulse",
    title: "Zones",
    sub: "Goal pace 9:05–9:09 /mi",
    wide: true,
    body: () => (
      <FactCards
        label="Pace and heart-rate zones"
        header={["Zone", "Pace", "Per km", "% HRmax", "Purpose"]}
        rows={NAPA_ZONES.map((z) => [<ZoneName key="z" n={z.n} name={z.name} />, z.pace, z.km, z.pct, z.purpose])}
      />
    ),
  },
  {
    id: "fuel",
    icon: "fork",
    title: "Fuel",
    sub: "2,200 → 3,200 kcal · 50–60 g carbs/hr on long runs",
    wide: true,
    body: () => (
      <>
        <KeyValue items={FUEL} />
        <Sub>By day type</Sub>
        <FactCards label="Macros by day type" header={["Day type", "kcal", "Carbs", "Protein", "Fat", "Hydration"]} rows={NAPA_MACROS} />
        <Sub>Meals</Sub>
        <FactCards label="Meals" header={["Meal", "When", "What"]} rows={NAPA_MEALS} />
        <Callout icon={<Pix name="fork" />}>
          If your stomach feels sloshy, hold off 15 minutes, sip plain water and ease off 10–15 sec/mi. Ginger chews, Tums or flat Coke late in the race.
        </Callout>
        <Callout icon={<Pix name="info" />}>
          <span>
            <b>Nothing new on race day.</b> Test every gel, chew and pre-run meal at least twice on Saturday long runs, especially Weeks 9–11.
          </span>
        </Callout>
      </>
    ),
  },
  {
    id: "race-day",
    icon: "flag",
    title: "Race day",
    sub: "Sunday March 7, 2027 · 7:00 AM start",
    body: () => <Timeline items={NAPA_RACE_DAY.map((r) => ({ time: r[0], at: r[1], title: r[3], children: <p>{r[2]}</p> }))} />,
  },
  {
    id: "strength",
    icon: "weights",
    title: "Strength",
    sub: "Fridays, the day before the long run · 6 key moves",
    wide: true,
    body: () => (
      <>
        <p>Every Friday, before the Saturday long run. That leaves 72 hours before Tuesday speed work. 25–30g protein within 45 minutes after.</p>
        <FactCards label="Friday strength" header={["Exercise", "Works", "Base (1–4)", "Build (5–8)", "Peak (9–11)", "Taper (12–14)", "Why for Napa"]} rows={NAPA_STRENGTH} />
      </>
    ),
  },
  { id: "profile", icon: "person", title: "Profile", sub: "Napa Valley Marathon · goal 3:59:59", body: () => <KeyValue items={PROFILE} /> },
];

/** Jan's tab: the Napa playbook, laid out like Kayla's. */
export const JanView = () => <Locker race="Napa Valley Marathon" last={{ v: "Honolulu Marathon", p: "Finished December 2025" }} playbook={PLAYBOOK} />;
