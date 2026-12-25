import { Card, Chip, Icon, PHASE_COLOR, ProgressBar, SectionHeader, StatusPill } from "../design-system";
import { DayList } from "../components/DayList";
import { useApp } from "../components/AppContext";
import { useLog } from "../state/log";
import { fmtMi, fmtRange } from "../lib/dates";
import { N_WEEKS, PHASE_NAMES, currentWeek, dateOf, weekStats } from "../lib/plan";

function WeekBlock({ n, label }: { n: number; label: string }) {
  const log = useLog();
  const { todayIdx } = useApp();
  const s = weekStats(log, n, todayIdx);
  const range = fmtRange(dateOf(s.ds[0]), dateOf(s.ds[s.ds.length - 1]));
  return (
    <Card size="lg" as="section">
      <SectionHeader
        eyebrow={`${label} · ${range}`}
        title={`Week ${n}`}
        meta={
          <>
            <b className="t-display" style={{ fontSize: "var(--fs-xl)" }}>
              {fmtMi(s.logged)} / {fmtMi(s.w.miles)} mi
            </b>
            <StatusPill status={s.status}>{s.statusLabel}</StatusPill>
          </>
        }
      />
      <ProgressBar value={s.logged / s.w.miles} label={`Week ${n} mileage`} />
      <p className="week-focus">{s.w.focus}</p>
      <div className="chips">
        <Chip dot={PHASE_COLOR[s.w.phase]}>{PHASE_NAMES[s.w.phase]}</Chip>
        <Chip>Long run {fmtMi(s.w.longRun)} mi</Chip>
        {s.w.terrain && (
          <Chip>
            <Icon.Mountain style={{ width: 14, height: 14 }} />
            {s.w.terrain}
          </Chip>
        )}
        <Chip>
          <Icon.Flag style={{ width: 14, height: 14 }} />
          {s.w.milestone}
        </Chip>
      </div>
      <DayList days={s.ds} />
    </Card>
  );
}

export function WeekView() {
  const { todayIdx } = useApp();
  const cur = currentWeek(todayIdx);
  return (
    <section className="view">
      <WeekBlock n={cur} label={todayIdx < 0 ? "First week" : "This week"} />
      {cur < N_WEEKS && <WeekBlock n={cur + 1} label="Next week" />}
    </section>
  );
}
