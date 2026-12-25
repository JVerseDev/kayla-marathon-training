import { Accordion, Callout, DataTable, Icon, KeyValueGrid, SectionHeader, ZONE_COLOR } from "../design-system";
import { NAPA_MACROS, NAPA_MEALS, NAPA_RACE_DAY, NAPA_STRENGTH, NAPA_ZONES } from "../data/napa";
import { DEMO } from "../lib/mode";
import { Account, Backup } from "./KaylaView";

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

/** Jan's tab: the Napa playbook, laid out like Kayla's. */
export function JanView() {
  return (
    <section className="view">
      <SectionHeader eyebrow="Athlete, course, pacing & fuel" title="Jan's playbook" />
      <div>
        <Accordion title="Profile & course" subtitle="Napa Valley Marathon · goal 3:59:59" defaultOpen>
          <KeyValueGrid items={PROFILE} />
          <Callout icon={<Icon.Flag />}>
            Run miles 1–6 at 9:15–9:20 to protect your quads on the early declines, then hold 9:05–9:09 along the Silverado Trail and finish strong in Napa.
          </Callout>
          <KeyValueGrid items={COURSE} />
        </Accordion>

        <Accordion title="Pace & heart-rate zones" subtitle="Goal pace 9:05–9:09 /mi">
          <DataTable
            minWidth={760}
            header={["Zone", "Pace", "Per km", "% HRmax", "Purpose"]}
            rows={NAPA_ZONES.map((z) => [
              <span key="z" className="zone-cell">
                <i style={{ background: ZONE_COLOR[z.n] }} />Z{z.n} {z.name}
              </span>,
              <span key="p" className="nowrap">{z.pace}</span>,
              <span key="k" className="nowrap">{z.km}</span>,
              z.pct,
              z.purpose,
            ])}
          />
        </Accordion>

        <Accordion title="Friday strength" subtitle="The day before the long run · 6 key moves">
          <p className="t-secondary">
            Every Friday, before the Saturday long run. That leaves 72 hours before Tuesday speed work. 25–30g protein within 45 minutes after.
          </p>
          <DataTable
            minWidth={960}
            header={["Exercise", "Works", "Base (1–4)", "Build (5–8)", "Peak (9–11)", "Taper (12–14)", "Why for Napa"]}
            rows={NAPA_STRENGTH.map((r) => [<b key="e">{r[0]}</b>, ...r.slice(1)])}
          />
        </Accordion>

        <Accordion title="Nutrition & fueling" subtitle="2,200 → 3,200 kcal · 50–60 g carbs/hr on long runs">
          <KeyValueGrid items={FUEL} />
          <DataTable minWidth={760} header={["Day type", "kcal", "Carbs", "Protein", "Fat", "Hydration"]} rows={NAPA_MACROS.map((r) => [<b key="d">{r[0]}</b>, ...r.slice(1)])} />
          <span className="t-eyebrow">Meals</span>
          <DataTable minWidth={640} header={["Meal", "When", "What"]} rows={NAPA_MEALS.map((r) => [<b key="m">{r[0]}</b>, ...r.slice(1)])} />
          <Callout icon={<Icon.Fuel />}>
            If your stomach feels sloshy, hold off 15 minutes, sip plain water and ease off 10–15 sec/mi. Ginger chews, Tums or flat Coke late in the race.
          </Callout>
          <Callout icon={<Icon.Info />}>
            <b>Nothing new on race day.</b> Test every gel, chew and pre-run meal at least twice on Saturday long runs, especially Weeks 9–11.
          </Callout>
        </Accordion>

        <Accordion title="Race day, hour by hour" subtitle="Sunday March 7, 2027 · 7:00 AM start">
          <div className="race-tl">
            {NAPA_RACE_DAY.map((r) => (
              <div key={r[0]} className="race-tl__row">
                <div>
                  <b>{r[0]}</b>
                  <span>{r[1]}</span>
                </div>
                <div>
                  <p>
                    <b>{r[3]}</b>
                  </p>
                  <p>{r[2]}</p>
                </div>
              </div>
            ))}
          </div>
        </Accordion>

        {!DEMO && (
          <Accordion title="Account" subtitle="Sign-in & sync">
            <Account />
          </Accordion>
        )}

        <Accordion title="Backup & restore" subtitle="Keep a copy of your progress">
          <Backup />
        </Accordion>
      </div>
    </section>
  );
}
