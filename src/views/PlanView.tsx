import { useEffect, useRef, useState } from "react";
import { CATEGORY, CATEGORY_ORDER } from "../design-system";
import { Chip, Fold, Panel, ProgressTrack, SeasonChart, StatusPill, catColor } from "../design-system/pocket";
import { useApp } from "../components/AppContext";
import { DayRows, WeekFacts, phaseColor } from "../components/DayRows";
import { PetFace } from "../components/pet/PetTab";
import type { Category } from "../data/types";
import { fmtMi, fmtRange } from "../lib/dates";
import { DAYS, N_WEEKS, PHASE_NAMES, PHASE_SHORT, PLAN, TOTAL_PLANNED, WEEKS, currentWeek, dateOf, totals, usedCategories, weekStats, type WeekStats } from "../lib/plan";
import { useLog } from "../state/log";
import { usePet } from "../state/pet";

const add = (s: Set<number>, n: number) => new Set(s).add(n);
const flip = (s: Set<number>, n: number, on: boolean) => {
  const next = new Set(s);
  if (on) next.add(n);
  else next.delete(n);
  return next;
};
const range = (s: WeekStats) => fmtRange(dateOf(s.ds[0]), dateOf(s.ds[s.ds.length - 1]));

/** The whole season: a chart on top, then its phases. A phase opens to its weeks, a week to its days. */
export function PlanView() {
  const log = useLog();
  const { todayIdx } = useApp();
  const pet = usePet();
  const now = currentWeek(todayIdx);
  const [reading, setReading] = useState(now);
  const [phases, setPhases] = useState(() => new Set([WEEKS[now - 1].phase]));
  const [weeks, setWeeks] = useState(() => new Set([now]));
  const [only, setOnly] = useState<Category | null>(null);
  const [jump, setJump] = useState<{ n: number } | null>(null);
  const root = useRef<HTMLElement>(null);
  const t = totals(log, todayIdx);
  const stats = WEEKS.map((w) => weekStats(log, w.n, todayIdx));
  const read = stats[reading - 1];

  const goTo = (n: number) => {
    setOnly(null);
    setPhases((s) => add(s, WEEKS[n - 1].phase));
    setWeeks((s) => add(s, n));
    setJump({ n });
  };
  // Once it's open.
  useEffect(() => {
    if (!jump) return;
    const week = root.current?.querySelector<HTMLElement>(`#week-${jump.n}`);
    week?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    week?.querySelector("summary")?.focus({ preventScroll: true });
  }, [jump]);

  return (
    <section className="route" ref={root}>
      <Panel>
        <div className="route__head">
          <h2>{PLAN.roadTitle}</h2>
          <p>{PLAN.planEyebrow}</p>
        </div>
        <div className="route__sum">
          <b>
            {fmtMi(t.miles)} <small>/ {fmtMi(TOTAL_PLANNED)} mi</small>
          </b>
          <span className="pk-second">
            {t.sessionsDone} of {t.sessionsTotal} sessions
          </span>
        </div>
        <SeasonChart
          label="Miles by week"
          weeks={stats.map((s) => ({
            n: s.w.n,
            miles: s.w.miles,
            logged: s.logged,
            color: phaseColor(s.w.phase),
            star: s.w.n === PLAN.starWeek,
            label: `Week ${s.w.n}, ${range(s)}: ${fmtMi(s.logged)} of ${fmtMi(s.w.miles)} miles. ${s.w.focus}`,
          }))}
          spans={PLAN.phases.map((_, i) => ({ label: PHASE_SHORT[i + 1], weeks: stats.filter((s) => s.w.phase === i + 1).length, color: phaseColor(i + 1) }))}
          notes={PLAN.stages}
          now={now}
          marker={<PetFace view={pet} scale={1} />}
          value={reading}
          onChange={setReading}
          onOpen={() => goTo(reading)}
          readout={
            <>
              <b>
                Week {reading} · {read.logged > 0 ? `${fmtMi(read.logged)} / ` : ""}
                {fmtMi(read.w.miles)} mi
              </b>
              {range(read)} · long run {fmtMi(read.w.longRun)} mi
            </>
          }
        />
      </Panel>

      <div className="route__only" role="group" aria-label="Show">
        <Chip selected={!only} onClick={() => setOnly(null)}>
          All
        </Chip>
        {usedCategories(CATEGORY_ORDER)
          .filter((c) => c !== "race")
          .map((c) => (
            <Chip key={c} dot={catColor(c).dot} selected={only === c} onClick={() => setOnly(only === c ? null : c)}>
              {CATEGORY[c].label}
            </Chip>
          ))}
      </div>

      <div className="route__phases">
        {PLAN.phases.map((p, i) => {
          const ph = i + 1;
          const mine = stats.filter((s) => s.w.phase === ph);
          const planned = mine.reduce((sum, s) => sum + s.w.miles, 0);
          const logged = mine.reduce((sum, s) => sum + s.logged, 0);
          const days = only ? mine.flatMap((s) => s.ds).filter((d) => d.cat === only) : [];
          const open = phases.has(ph);
          return (
            <Fold
              key={ph}
              label={
                <>
                  <i className="route__dot" style={{ background: phaseColor(ph) }} />
                  {p.stage && `${p.stage} · `}Phase {ph}
                </>
              }
              title={PHASE_NAMES[ph]}
              meta={
                only ? (
                  `${days.length} day${days.length === 1 ? "" : "s"}`
                ) : (
                  <>
                    {logged > 0 ? `${fmtMi(logged)} / ` : ""}
                    {fmtMi(planned)} mi
                  </>
                )
              }
              open={open}
              onOpenChange={(on) => setPhases((s) => flip(s, ph, on))}
            >
              {open && only && (days.length ? <DayRows days={days} /> : <p className="pk-muted">None in this phase.</p>)}
              {open && !only && (
                <>
                  <ProgressTrack value={logged / planned} color={phaseColor(ph)} label={`Phase ${ph} miles`} />
                  <p>{p.goal}</p>
                  <p className="pk-second">
                    {p.dates} · {p.milestone}
                  </p>
                  <div>
                    {mine.map((s) => (
                      <WeekFold key={s.w.n} week={s} open={weeks.has(s.w.n)} onOpenChange={(on) => setWeeks((x) => flip(x, s.w.n, on))} />
                    ))}
                  </div>
                </>
              )}
            </Fold>
          );
        })}
      </div>
      <p className="route__end">
        {N_WEEKS} weeks · {DAYS.length} days · Race day {PLAN.raceText} · Finish target {PLAN.finishTarget}
      </p>
    </section>
  );
}

function WeekFold({ week: s, open, onOpenChange }: { week: WeekStats; open: boolean; onOpenChange: (on: boolean) => void }) {
  const past = s.status === "complete" || s.status === "missed";
  return (
    <Fold
      id={`week-${s.w.n}`}
      variant="row"
      label={s.isCurrent ? `This week · ${range(s)}` : range(s)}
      title={`Week ${s.w.n}`}
      meta={
        <>
          {past || s.logged > 0 ? `${fmtMi(s.logged)} / ` : ""}
          {fmtMi(s.w.miles)} mi
          <small>{past ? s.statusLabel : `Long ${fmtMi(s.w.longRun)} mi`}</small>
        </>
      }
      open={open}
      onOpenChange={onOpenChange}
    >
      {open && (
        <>
          <div className="route__focus">
            <p>{s.w.focus}</p>
            <StatusPill status={s.status}>{s.statusLabel}</StatusPill>
          </div>
          <DayRows days={s.ds} />
          <WeekFacts week={s} />
        </>
      )}
    </Fold>
  );
}
