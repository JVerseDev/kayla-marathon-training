import { Chip, DayRow, Pix } from "../design-system/pocket";
import type { PlanDay } from "../data/types";
import { DOW, fmtMi, fmtShort } from "../lib/dates";
import { PHASE_NAMES, actual, checkState, dateOf, isDone, status, type WeekStats } from "../lib/plan";
import { logKey, toggleDone, useLog } from "../state/log";
import { useSaveStatuses } from "../state/sync";
import { useApp } from "./AppContext";

/** Phase colors in Pocket. Phase 1 is at 1. */
export const phaseColor = (phase: number) => `var(--pk-ph${phase})`;

/** Days as rows: tap one to open it, tap its stamp to finish it. */
export function DayRows({ days, onToggle = toggleDone }: { days: PlanDay[]; onToggle?: (d: PlanDay) => void }) {
  const log = useLog();
  const saves = useSaveStatuses();
  const { todayIdx, openDay } = useApp();
  return (
    <div className="day-rows">
      {days.map((d) => {
        const at = dateOf(d);
        const miles = isDone(log, d) ? actual(log, d) : d.miles;
        return (
          <DayRow
            key={d.i}
            weekday={DOW[at.getDay()]}
            date={fmtShort(at)}
            title={d.type}
            cat={d.cat}
            state={checkState(status(log, d, todayIdx))}
            isToday={d.i === todayIdx}
            miles={miles > 0 ? `${fmtMi(miles)} mi` : undefined}
            onOpen={() => openDay(d.i)}
            onToggle={() => onToggle(d)}
            unsaved={saves[logKey(d.date)]?.state === "error"}
          />
        );
      })}
    </div>
  );
}

/** What kind of week it is: phase, sessions, long run, terrain and milestone. */
export function WeekFacts({ week, phase }: { week: WeekStats; /** Also say which phase. */ phase?: boolean }) {
  const { w, done, sessions } = week;
  return (
    <div className="week-facts">
      {phase && (
        <Chip dot={phaseColor(w.phase)}>{PHASE_NAMES[w.phase]}</Chip>
      )}
      <Chip>
        {done} of {sessions} sessions
      </Chip>
      <Chip>Long run {fmtMi(w.longRun)} mi</Chip>
      {w.terrain && <Chip>{w.terrain}</Chip>}
      <Chip>
        <Pix name="flag" />
        {w.milestone}
      </Chip>
    </div>
  );
}
