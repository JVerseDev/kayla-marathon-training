import { useState } from "react";
import { Flower } from "../design-system/notebook";
import { Button, Callout, IconButton, Panel, Pix, ProgressTrack, Stat, WeekStrip, catColor } from "../design-system/pocket";
import { useApp } from "../components/AppContext";
import { BirthdayLine } from "../components/Birthdays";
import { CheckInCard } from "../components/CheckInCard";
import { DayRows } from "../components/DayRows";
import { FreeWeek } from "../components/FreeWeek";
import { FuelCard } from "../components/FuelCard";
import { LogCard } from "../components/LogCard";
import { StepsToday } from "../components/Steps";
import { TodayScene } from "../components/TodayScene";
import { WorkoutDetail } from "../components/WorkoutDetail";
import type { PlanDay } from "../data/types";
import { DOW, fmtDate, fmtMi } from "../lib/dates";
import { SPECIES, bloomState } from "../lib/garden";
import { DAYS, N_WEEKS, PLAN, TOTAL_PLANNED, WEEKS, clampIdx, currentWeek, dateOf, isDone, totals, weekStats } from "../lib/plan";
import { useLog } from "../state/log";

/** What do I do today? The workout and its one button come first; everything else is shorter, and below. */
export function TodayView() {
  const { todayIdx } = useApp();
  const [sel, setSel] = useState(() => clampIdx(todayIdx));
  const [cheer, setCheer] = useState(0);
  const d = DAYS[sel];
  const isToday = sel === todayIdx;
  const during = todayIdx >= 0 && todayIdx < DAYS.length;

  return (
    <section className="today">
      <TodayScene cheer={cheer} />
      <BirthdayLine />
      <Week selected={sel} onSelect={setSel} />
      <StepsToday />
      {todayIdx < 0 && (
        <Callout icon={<Pix name="info" />}>
          <b>
            Training starts in {-todayIdx} day{todayIdx === -1 ? "" : "s"}
          </b>
          , {PLAN.startText}. Here is your first workout so you can get ready.
        </Callout>
      )}
      {todayIdx >= DAYS.length && (
        <>
          <Finished />
          <FreeWeek />
        </>
      )}

      <Panel as="article" className="today__workout">
        <div className="today__nav">
          <span className="pk-label">
            {isToday ? "Today · " : ""}
            {fmtDate(dateOf(d))}
          </span>
          {!isToday && during && (
            <Button size="sm" variant="quiet" onClick={() => setSel(todayIdx)}>
              Back to today
            </Button>
          )}
          <IconButton label="Previous day" variant="plain" disabled={sel === 0} onClick={() => setSel(clampIdx(sel - 1))}>
            <Pix name="prev" />
          </IconButton>
          <IconButton label="Next day" variant="plain" disabled={sel === DAYS.length - 1} onClick={() => setSel(clampIdx(sel + 1))}>
            <Pix name="next" />
          </IconButton>
        </div>
        <WorkoutDetail day={d}>
          <LogCard day={d} key={d.i} onCheer={() => setCheer((n) => n + 1)} />
        </WorkoutDetail>
      </Panel>

      <div className="today__side">
        {/* Mood and energy belong to the day shown: none for days that haven't happened yet. */}
        {d.i <= todayIdx && <CheckInCard date={d.date} isToday={isToday} key={d.date} />}
        <FuelCard day={d} />
      </div>

      <UpNext after={d} />
      <ThisWeek />
    </section>
  );
}

/** The seven days of the week that holds the selected day. A finished day shows the flower it grew. */
function Week({ selected, onSelect }: { selected: number; onSelect: (i: number) => void }) {
  const { todayIdx } = useApp();
  const log = useLog();
  const week = DAYS[selected].week;
  return (
    <WeekStrip
      label={`Week ${week} of ${N_WEEKS}`}
      current={selected}
      onPick={(id) => onSelect(Number(id))}
      days={DAYS.filter((d) => d.week === week).map((d) => {
        const at = dateOf(d);
        const done = isDone(log, d);
        return {
          id: d.i,
          weekday: DOW[at.getDay()],
          date: at.getDate(),
          isToday: d.i === todayIdx,
          label: `${fmtDate(at, true)}: ${d.type}${done ? ", done" : ""}`,
          mark: done ? <span className="grown"><Flower species={SPECIES[d.cat]} state={bloomState(log, d, todayIdx)} size={22} /></span> : <i style={{ background: catColor(d.cat).dot }} />,
        };
      })}
    />
  );
}

function Finished() {
  const { todayIdx } = useApp();
  const t = totals(useLog(), todayIdx);
  return (
    <Callout tone="win" icon={<Pix name="flag" />}>
      <b>You are a marathoner!</b> {t.sessionsDone} sessions and {fmtMi(t.miles)} miles logged.
    </Callout>
  );
}

function UpNext({ after }: { after: PlanDay }) {
  const days = DAYS.slice(after.i + 1, after.i + 8);
  const next = WEEKS[Math.min(N_WEEKS, after.week + 1) - 1];
  return (
    <Panel className="today__next">
      <div className="today__head">
        <h2 className="pk-panel__title">Next 7 days</h2>
        <a href="#week">
          Whole week <Pix name="next" />
        </a>
      </div>
      {days.length ? (
        <DayRows days={days} />
      ) : (
        <p className="pk-muted">That's the whole plan. Enjoy the medal!</p>
      )}
      {after.week < N_WEEKS && (
        <p className="today__ahead">
          <span className="pk-label">Then week {next.n}</span>
          <b>{next.focus}</b>
          <span>
            {fmtMi(next.miles)} mi planned · long run {fmtMi(next.longRun)} mi · {next.milestone}
          </span>
        </p>
      )}
    </Panel>
  );
}

function ThisWeek() {
  const log = useLog();
  const { todayIdx } = useApp();
  const n = currentWeek(todayIdx);
  const w = weekStats(log, n, todayIdx);
  const t = totals(log, todayIdx);
  return (
    <Panel className="today__stats">
      <div className="today__head">
        <h2 className="pk-panel__title">
          This week: {fmtMi(w.logged)} / {fmtMi(w.w.miles)} mi
        </h2>
        <span className="pk-second">
          {w.done} of {w.sessions} sessions
        </span>
      </div>
      <ProgressTrack value={w.logged / w.w.miles} label="Miles this week" />
      <div className="today__numbers">
        <Stat value={Math.max(0, DAYS.length - 1 - todayIdx)} unit="days" label="To race day" />
        <Stat value={n} unit={`/ ${N_WEEKS}`} label="Week" />
        <Stat value={fmtMi(t.miles)} unit={`/ ${fmtMi(TOTAL_PLANNED)}`} label="Miles run" />
        <Stat value={Math.round(t.adherence * 100)} unit="%" label="Of plan to date" />
        <Stat value={t.streak} unit={t.streak === 1 ? "session" : "sessions"} label="Streak" />
      </div>
    </Panel>
  );
}
