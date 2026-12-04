import { Icon, IconButton, Sheet } from "../design-system";
import { fmtDate } from "../lib/dates";
import { DAYS, dateOf } from "../lib/plan";
import { WorkoutDetail } from "./WorkoutDetail";
import { LogCard } from "./LogCard";
import { FuelCard } from "./FuelCard";
import { CheckInCard } from "./CheckInCard";
import { useApp } from "./AppContext";

export function DaySheet({ index, onChange, onClose }: { index: number | null; onChange: (i: number) => void; onClose: () => void }) {
  const { todayIdx } = useApp();
  const d = index === null ? null : DAYS[index];
  return (
    <Sheet
      open={!!d}
      onClose={onClose}
      label="Workout detail"
      eyebrow={d ? `${fmtDate(dateOf(d), true)} · Wk ${d.week}` : ""}
      actions={
        d && (
          <>
            <IconButton label="Previous day" disabled={d.i === 0} onClick={() => onChange(d.i - 1)}>
              <Icon.Prev />
            </IconButton>
            <IconButton label="Next day" disabled={d.i === DAYS.length - 1} onClick={() => onChange(d.i + 1)}>
              <Icon.Next />
            </IconButton>
          </>
        )
      }
    >
      {d && (
        <>
          <WorkoutDetail day={d} size="sheet" />
          <LogCard day={d} />
          {d.i <= todayIdx && <CheckInCard date={d.date} isToday={d.i === todayIdx} />}
          <FuelCard day={d} />
        </>
      )}
    </Sheet>
  );
}
