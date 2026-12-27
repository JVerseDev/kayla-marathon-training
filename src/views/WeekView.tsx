import { useState } from "react";
import { cx } from "../design-system";
import { Pager, Panel, ProgressTrack, StatusPill } from "../design-system/pocket";
import { useApp } from "../components/AppContext";
import { DayRows, WeekFacts } from "../components/DayRows";
import type { PlanDay } from "../data/types";
import { fmtMi, fmtRange } from "../lib/dates";
import { DAYS, N_WEEKS, currentWeek, dateOf, isDone, weekStats } from "../lib/plan";
import { toggleDone, useLog } from "../state/log";

/** One week on one screen. Arrows or a swipe go to any other. */
export function WeekView() {
  const { todayIdx } = useApp();
  const log = useLog();
  const now = currentWeek(todayIdx);
  const during = todayIdx >= 0 && todayIdx < DAYS.length;
  const [n, setN] = useState(now);
  // The week that was just finished here, by its last stamp.
  const [won, setWon] = useState(0);
  const week = weekStats(log, n, todayIdx);
  const { w, ds } = week;

  const onToggle = (d: PlanDay) => {
    const last = !isDone(log, d) && d.cat !== "rest" && ds.every((x) => x.cat === "rest" || x.i === d.i || isDone(log, x));
    setWon(last ? n : 0);
    toggleDone(d);
  };

  return (
    <section className="route">
      <Pager
        unit="week"
        at={n - 1}
        count={N_WEEKS}
        onGo={(at) => {
          setN(at + 1);
          setWon(0);
        }}
        home={{ at: now - 1, label: during ? "This week" : todayIdx < 0 ? "First week" : "Race week" }}
        title={`Week ${n}`}
        note={`${week.isCurrent ? "This week · " : ""}${fmtRange(dateOf(ds[0]), dateOf(ds[ds.length - 1]))}`}
      >
        <Panel className={cx("route__week", won === n && week.status === "complete" && "is-won")}>
          <div className="route__sum">
            <b>
              {fmtMi(week.logged)} <small>/ {fmtMi(w.miles)} mi</small>
            </b>
            <StatusPill status={week.status}>{week.statusLabel}</StatusPill>
          </div>
          <ProgressTrack value={week.logged / w.miles} label={`Week ${n} miles`} />
          <p>{w.focus}</p>
          <DayRows days={ds} onToggle={onToggle} />
        </Panel>
        <WeekFacts week={week} phase />
      </Pager>
    </section>
  );
}
