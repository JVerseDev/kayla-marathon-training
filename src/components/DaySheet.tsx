import { IconButton, Pix, Sheet } from "../design-system/pocket";
import { fmtDate } from "../lib/dates";
import { DAYS, N_WEEKS, dateOf } from "../lib/plan";
import { useApp } from "./AppContext";
import { CheckInCard } from "./CheckInCard";
import { FuelCard } from "./FuelCard";
import { LogCard } from "./LogCard";
import { WorkoutDetail } from "./WorkoutDetail";

/** One day over the page you're on: the same parts as Today. */
export function DaySheet({ index, onChange, onClose }: { index: number | null; onChange: (i: number) => void; onClose: () => void }) {
  const { todayIdx } = useApp();
  const d = index === null ? null : DAYS[index];
  return (
    <Sheet
      open={!!d}
      onClose={onClose}
      resetKey={index ?? undefined}
      eyebrow={d ? `Week ${d.week} of ${N_WEEKS}` : ""}
      title={d ? fmtDate(dateOf(d)) : ""}
      actions={
        d && (
          <>
            <IconButton label="Previous day" disabled={d.i === 0} onClick={() => onChange(d.i - 1)}>
              <Pix name="prev" />
            </IconButton>
            <IconButton label="Next day" disabled={d.i === DAYS.length - 1} onClick={() => onChange(d.i + 1)}>
              <Pix name="next" />
            </IconButton>
          </>
        )
      }
    >
      {d && (
        <>
          <WorkoutDetail day={d} heading="h3">
            <LogCard day={d} key={d.i} />
          </WorkoutDetail>
          {d.i <= todayIdx && <CheckInCard date={d.date} isToday={d.i === todayIdx} key={d.date} />}
          <FuelCard day={d} />
        </>
      )}
    </Sheet>
  );
}
