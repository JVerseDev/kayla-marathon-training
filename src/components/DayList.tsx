import { DayRow } from "../design-system";
import type { PlanDay } from "../data/types";
import { DOW, fmtShort } from "../lib/dates";
import { actual, checkState, dateOf, isDone, status } from "../lib/plan";
import { toggleDone, useLog } from "../state/log";
import { useApp } from "./AppContext";

/** A list of DayRows wired to the log and the detail sheet. */
export function DayList({ days }: { days: PlanDay[] }) {
  const log = useLog();
  const { todayIdx, openDay } = useApp();
  return (
    <div className="rows">
      {days.map((d) => {
        const dt = dateOf(d);
        return (
          <DayRow
            key={d.i}
            day={d}
            state={checkState(status(log, d, todayIdx))}
            isToday={d.i === todayIdx}
            miles={isDone(log, d) ? actual(log, d) : d.miles}
            dateLabel={{ dow: DOW[dt.getDay()], date: fmtShort(dt) }}
            onOpen={() => openDay(d.i)}
            onToggle={() => toggleDone(d)}
          />
        );
      })}
    </div>
  );
}
