import { useState } from "react";
import { Accordion, CATEGORY, CATEGORY_ORDER, Card, Chip, DataTable, PHASE_COLOR, ProgressBar, SectionHeader, StatusPill } from "../design-system";
import { DayList } from "../components/DayList";
import { useApp } from "../components/AppContext";
import { useLog } from "../state/log";
import { fmtMi, fmtRange } from "../lib/dates";
import { DAYS, N_WEEKS, PHASE_NAMES, PLAN, TOTAL_PLANNED, WEEKS, dateOf, totals, usedCategories, weekStats } from "../lib/plan";
import type { Category } from "../data/types";

export function PlanView() {
  const log = useLog();
  const { todayIdx } = useApp();
  const tt = totals(log, todayIdx);
  const [filter, setFilter] = useState<Category | null>(null);
  const stats = WEEKS.map((w) => weekStats(log, w.n, todayIdx));

  return (
    <section className="view">
      <Card size="lg" as="section">
        <SectionHeader
          eyebrow={PLAN.planEyebrow}
          title="The whole plan"
          meta={
            <>
              <b className="t-display" style={{ fontSize: "var(--fs-xl)" }}>
                {fmtMi(tt.miles)} / {fmtMi(TOTAL_PLANNED)} mi
              </b>
              <span className="t-muted" style={{ fontSize: "var(--fs-sm)", fontWeight: 700 }}>
                {tt.sessionsDone} of {tt.sessionsTotal} sessions logged
              </span>
            </>
          }
        />
        <div className="phase-grid">
          {PLAN.phases.map((p, i) => {
            const ph = i + 1;
            const ws = stats.filter((s) => s.w.phase === ph);
            const planned = ws.reduce((a, s) => a + s.w.miles, 0);
            const logged = ws.reduce((a, s) => a + s.logged, 0);
            return (
              <div key={ph} className="phase-card" style={{ ["--ph" as string]: PHASE_COLOR[ph] }}>
                <span className="t-eyebrow">
                  {p.stage && `${p.stage} · `}Phase {ph}
                </span>
                <b>{PHASE_NAMES[ph]}</b>
                <span className="t-muted">{p.dates}</span>
                <p>{p.goal}</p>
                <ProgressBar value={logged / planned} color={PHASE_COLOR[ph]} label={`Phase ${ph} progress`} />
                <span className="phase-card__foot">
                  {fmtMi(logged)} / {fmtMi(planned)} mi · {p.milestone}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card size="lg" as="section">
        <SectionHeader eyebrow="Mileage, long runs and status by week" title="Weekly rollup" />
        <DataTable
          minWidth={860}
          numeric={[3, 4, 5, 6]}
          currentRow={stats.findIndex((s) => s.isCurrent)}
          header={["Week", "Phase", "Dates", "Long", "Planned", "Actual", "Sessions", "Focus", "Status"]}
          rows={[
            ...stats.map((s) => [
              <b key="w">Wk {s.w.n}</b>,
              <span key="p" className="nowrap">
                <i className="phase-dot" style={{ background: PHASE_COLOR[s.w.phase] }} />
                {PHASE_NAMES[s.w.phase]}
              </span>,
              <span key="d" className="nowrap">{fmtRange(dateOf(s.ds[0]), dateOf(s.ds[6]))}</span>,
              fmtMi(s.w.longRun),
              fmtMi(s.w.miles),
              fmtMi(s.logged),
              `${s.done} / ${s.sessions}`,
              s.w.focus,
              <StatusPill key="s" status={s.status}>
                {s.statusLabel}
              </StatusPill>,
            ]),
            [<b key="t">Total</b>, `${PLAN.phases.length} phases`, `${N_WEEKS} weeks`, "26.2", <b key="pl">{fmtMi(TOTAL_PLANNED)}</b>, <b key="a">{fmtMi(tt.miles)}</b>, `${tt.sessionsDone} / ${tt.sessionsTotal}`, `Finish target ${PLAN.finishTarget}`, ""],
          ]}
        />
      </Card>

      <section className="stack">
        <div className="plan-days-head">
          <SectionHeader eyebrow={`Every day, all ${DAYS.length}`} title="Day by day" />
          <div className="chips">
            <Chip onClick={() => setFilter(null)} selected={!filter}>
              All
            </Chip>
            {usedCategories(CATEGORY_ORDER).filter((c) => c !== "race").map((c) => (
              <Chip key={c} dot={CATEGORY[c].dot} selected={filter === c} onClick={() => setFilter(filter === c ? null : c)}>
                {CATEGORY[c].label}
              </Chip>
            ))}
          </div>
        </div>
        {stats.map((s) => {
          const days = filter ? s.ds.filter((d) => d.cat === filter) : s.ds;
          if (!days.length) return null;
          return (
            <Accordion
              key={s.w.n}
              defaultOpen={s.isCurrent || (todayIdx < 0 && s.w.n === 1)}
              title={
                <>
                  Week {s.w.n} {s.isCurrent && <span className="ds-tag-today">NOW</span>}
                </>
              }
              subtitle={
                <span className="acc-sub">
                  <i className="phase-dot" style={{ background: PHASE_COLOR[s.w.phase] }} />
                  {fmtRange(dateOf(s.ds[0]), dateOf(s.ds[6]))} · {fmtMi(s.logged)} / {fmtMi(s.w.miles)} mi · {s.w.focus}
                </span>
              }
            >
              <DayList days={days} />
            </Accordion>
          );
        })}
        <p className="t-muted" style={{ textAlign: "center", fontSize: "var(--fs-sm)" }}>
          {N_WEEKS} weeks · {fmtMi(TOTAL_PLANNED)} planned miles · Race day {PLAN.raceText}
        </p>
      </section>
    </section>
  );
}
