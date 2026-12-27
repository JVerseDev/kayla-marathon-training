import { Callout, FactCards, KeyValue, Legend, Pix, Timeline } from "../design-system/pocket";
import { CONTENT, DAYS } from "../data/plan.generated";
import { Locker, Sub, ZoneName, type Topic } from "../components/Locker";
import { ZONES, parseCircuit } from "../lib/plan";

const toSec = (p: string) => {
  const [m, s] = p.split(":").map(Number);
  return m * 60 + s;
};
/** Slower than this per mile gets the other color. */
const SLOW = 650;

/** Malibu Moves half splits, one bar per mile (longer = slower). */
function Splits() {
  const splits = CONTENT.profile.rows
    .filter((r) => r[0].startsWith("Benchmark Splits"))
    .flatMap((r) => [...r[2].matchAll(/Mi (\d+): (\d+:\d+)/g)].map((m) => ({ mi: +m[1], pace: m[2], sec: toSec(m[2]) })));
  const lo = Math.min(...splits.map((s) => s.sec)) - 30;
  const hi = Math.max(...splits.map((s) => s.sec));
  return (
    <>
      <ol className="splits">
        {splits.map((s) => (
          <li key={s.mi}>
            <span>Mi {s.mi}</span>
            <i>
              <i style={{ width: `${((s.sec - lo) / (hi - lo)) * 100}%`, background: s.sec > SLOW ? "var(--pk-cat-quality)" : "var(--pk-shell)" }} />
            </i>
            <b>{s.pace}</b>
          </li>
        ))}
      </ol>
      <Legend
        items={[
          { label: "Up to 10:50", color: "var(--pk-shell)" },
          { label: "Slower than 10:50", color: "var(--pk-cat-quality)" },
        ]}
      />
    </>
  );
}

const P = CONTENT.profile.rows;
const circuits = ["Full-Body Pilates & Calisthenics", "Runner-Focused"].map((t) => {
  const d = DAYS.find((x) => x.type.startsWith(t))!;
  return { d, c: parseCircuit(d.desc)! };
});

const PLAYBOOK: Topic[] = [
  {
    id: "course",
    icon: "mountain",
    title: "Course",
    sub: "+1,148 ft gain · 5 segments · 10:52–11:27 /mi",
    body: () => (
      <Timeline
        items={CONTENT.course.rows.map((r, i) => ({
          mark: i < 5 ? i + 1 : <Pix name="flag" />,
          title: r[0].replace(/^Segment \d:\s*/, ""),
          tag: r[6],
          children: (
            <>
              <small>
                {r[1]} · {r[2]}
              </small>
              <p>
                <b>Pace:</b> {r[4]}
              </p>
              <p>
                <b>Fuel:</b> {r[5]}
              </p>
              <small>{r[3]}</small>
            </>
          ),
        }))}
      />
    ),
  },
  {
    id: "zones",
    icon: "pulse",
    title: "Zones",
    sub: "Pace & heart rate, from the 2:18:40 benchmark",
    wide: true,
    body: () => (
      <FactCards
        label="Pace and heart-rate zones"
        header={["Zone", "Pace", "HR / RPE", "Purpose", "When", "Feel"]}
        rows={ZONES.map((z) => [<ZoneName key="z" n={z.n} name={z.name} />, z.pace, z.hr, z.purpose, z.sessions, z.feel])}
      />
    ),
  },
  {
    id: "fuel",
    icon: "fork",
    title: "Fuel",
    sub: "1,850 → 2,800 kcal · 1.8–2.2 g/kg protein",
    wide: true,
    body: () => (
      <>
        <KeyValue items={CONTENT.nutritionKpis.map((k) => ({ k: k.label, v: k.value, p: k.sub }))} />
        <Sub>By phase</Sub>
        <FactCards label="Nutrition by phase" header={CONTENT.macros.header} rows={CONTENT.macros.rows} />
        <Sub>Meal templates</Sub>
        <FactCards
          label="Meal templates"
          header={["Meal", "When", "Exam day (Stage 1)", "Build day (Stage 2)", "Macros", "Tip"]}
          rows={CONTENT.meals.rows.map((r) => [r[0], r[1], r[2], r[3], r[4], r[6]])}
        />
      </>
    ),
  },
  {
    id: "race-day",
    icon: "flag",
    title: "Race day",
    sub: "Sunday July 25, 2027 · 5:15 AM gun",
    body: () => (
      <Timeline
        items={CONTENT.raceDay.rows.map((r) => ({
          time: r[0],
          at: r[1],
          title: r[6],
          children: (
            <>
              <p>{r[2]}</p>
              <small>
                {r[3]} · {r[5]}
              </small>
            </>
          ),
        }))}
      />
    ),
  },
  {
    id: "rhythm",
    icon: "rhythm",
    title: "Weekly rhythm",
    sub: "Stage 1 (exam) vs Stage 2 (build)",
    wide: true,
    body: () => <FactCards label="Weekly rhythm" header={CONTENT.microcycle.header.slice(0, 6)} rows={CONTENT.microcycle.rows.map((r) => r.slice(0, 6))} />,
  },
  {
    id: "pilates",
    icon: "stretch",
    title: "Pilates",
    sub: "Wednesdays, alternating · 100% bodyweight · zero equipment",
    body: () =>
      circuits.map(({ d, c }) => (
        <section key={d.i} className="topic__circuit">
          <Sub>{d.type}</Sub>
          <p>{c.intro}</p>
          <ol>
            {c.items.map((it, i) => (
              <li key={i}>{it}</li>
            ))}
          </ol>
          <small>Focus: {d.note}</small>
        </section>
      )),
  },
  {
    id: "gut",
    icon: "jar",
    title: "Gut training",
    sub: "20 → 60 g carbs/hr, built week by week",
    wide: true,
    body: () => (
      <>
        <Callout icon={<Pix name="info" />}>
          <span>
            <b>Nothing new on race day.</b> Test every gel and pre-run meal on Saturday long runs first.
          </span>
        </Callout>
        <FactCards label="Long-run gut training" header={CONTENT.gut.header} rows={CONTENT.gut.rows} />
      </>
    ),
  },
  {
    id: "benchmark",
    icon: "stopwatch",
    title: "Benchmark",
    sub: "Malibu Moves half · 2:18:40 · Riegel → 4:49",
    body: () => (
      <>
        <KeyValue items={CONTENT.overviewKpis.map((k) => ({ k: k.label, v: k.value, p: k.sub }))} />
        <Sub>Malibu Moves mile splits</Sub>
        <Splits />
        <p>{P.find((r) => r[0].includes("10–13"))?.[3]} — the plan answers with progressive long runs and 45–60 g/hr gut training.</p>
        <Sub>Profile</Sub>
        <KeyValue long items={P.filter((r) => !r[0].startsWith("Benchmark Splits")).map((r) => ({ k: r[0], v: r[1], p: `${r[2]} · ${r[4]}` }))} />
      </>
    ),
  },
];

/** Kayla's tab: the SF playbook. */
export const KaylaView = () => <Locker race="San Francisco Marathon" last={{ v: "2:18:40", p: "Malibu Moves Half Marathon" }} playbook={PLAYBOOK} />;
