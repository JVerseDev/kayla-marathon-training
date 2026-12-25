import { useState } from "react";
import { Button, Callout, Card, IconButton, Icon, ProgressBar, Stat } from "../design-system";
import { GreetingCard } from "../components/GreetingCard";
import { WorkoutDetail } from "../components/WorkoutDetail";
import { LogCard } from "../components/LogCard";
import { FuelCard } from "../components/FuelCard";
import { CheckInCard } from "../components/CheckInCard";
import { DayList } from "../components/DayList";
import { useApp } from "../components/AppContext";
import { useLog } from "../state/log";
import { fmtDate, fmtMi } from "../lib/dates";
import { DAYS, N_WEEKS, PLAN, TOTAL_PLANNED, WEEKS, clampIdx, currentWeek, dateOf, totals, weekStats } from "../lib/plan";

export function TodayView() {
  const { todayIdx } = useApp();
  const log = useLog();
  const [sel, setSel] = useState(() => clampIdx(todayIdx));
  const d = DAYS[sel];
  const isToday = sel === todayIdx;
  const tt = totals(log, todayIdx);
  const wk = currentWeek(todayIdx);
  const ws = weekStats(log, wk, todayIdx);

  // Up next: the 7 days after the selected one.
  const upNext = DAYS.slice(sel + 1, sel + 8);
  const nextWeek = WEEKS[Math.min(N_WEEKS, d.week + 1) - 1];

  let banner = null;
  if (todayIdx < 0)
    banner = (
      <Callout icon={<Icon.Info />}>
        <b>
          Training starts in {-todayIdx} day{-todayIdx === 1 ? "" : "s"}
        </b>{" "}
        — {PLAN.startText}. Here is your first workout so you can get ready.
      </Callout>
    );
  else if (todayIdx >= DAYS.length)
    banner = (
      <Callout icon={<Icon.Flag />}>
        <b>You are a marathoner!</b> {tt.sessionsDone} sessions and {fmtMi(tt.miles)} miles logged.
      </Callout>
    );

  return (
    <section className="view">
      <GreetingCard selected={sel} onSelect={setSel} />
      {banner}

      <div className="today-grid">
        <Card size="lg" className="today-hero" as="article">
          <div className="daynav">
            <span className="t-eyebrow">
              {isToday ? "Today · " : ""}
              {fmtDate(dateOf(d), true)} · Week {d.week} of {N_WEEKS}
            </span>
            {!isToday && todayIdx >= 0 && todayIdx < DAYS.length && (
              <Button size="sm" variant="soft" onClick={() => setSel(todayIdx)}>
                Back to today
              </Button>
            )}
            <IconButton label="Previous day" disabled={sel === 0} onClick={() => setSel(clampIdx(sel - 1))}>
              <Icon.Prev />
            </IconButton>
            <IconButton label="Next day" disabled={sel === DAYS.length - 1} onClick={() => setSel(clampIdx(sel + 1))}>
              <Icon.Next />
            </IconButton>
          </div>
          <WorkoutDetail day={d} />
        </Card>

        <div className="today-side">
          <LogCard day={d} />
          {/* Mood & energy belong to the day shown (none for days that haven't happened yet), same as the day sheet. */}
          {d.i <= todayIdx && <CheckInCard date={d.date} isToday={isToday} />}
        </div>

        <div className="today-fuel">
          <FuelCard day={d} />
        </div>
      </div>

      <Card size="lg">
        <div className="upnext-head">
          <div>
            <span className="t-eyebrow">Coming up</span>
            <h2 className="h-card">Next 7 days</h2>
          </div>
          <a className="link" href="#week">
            Full week view <Icon.Next />
          </a>
        </div>
        {upNext.length ? <DayList days={upNext} /> : <p className="t-muted">That's the whole plan. Enjoy the medal!</p>}
        {d.week < N_WEEKS && (
          <div className="next-week">
            <span className="t-eyebrow">Next week · Week {nextWeek.n}</span>
            <b>{nextWeek.focus}</b>
            <span className="t-muted">
              {fmtMi(nextWeek.miles)} mi planned · long run {fmtMi(nextWeek.longRun)} mi · {nextWeek.milestone}
            </span>
          </div>
        )}
      </Card>

      <Card size="lg">
        <div className="upnext-head">
          <div>
            <span className="t-eyebrow">This week · Week {wk}</span>
            <h2 className="h-card">
              {fmtMi(ws.logged)} / {fmtMi(ws.w.miles)} mi
            </h2>
          </div>
          <span className="t-muted" style={{ fontWeight: 700 }}>
            {ws.done} of {ws.sessions} sessions
          </span>
        </div>
        <ProgressBar value={ws.logged / ws.w.miles} label="Week mileage" />
        <div className="stats">
          <Stat value={Math.max(0, DAYS.length - 1 - todayIdx)} unit="days" label="To race day" />
          <Stat value={wk} unit={`/ ${N_WEEKS}`} label="Week" />
          <Stat value={fmtMi(tt.miles)} unit={`/ ${fmtMi(TOTAL_PLANNED)}`} label="Miles run" />
          <Stat value={Math.round(tt.adherence * 100)} unit="%" label="Of plan to date" />
          <Stat value={tt.streak} unit={tt.streak === 1 ? "session" : "sessions"} label="Streak" />
        </div>
      </Card>
    </section>
  );
}
