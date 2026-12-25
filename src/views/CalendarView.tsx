import { useRef, useState } from "react";
import { CATEGORY, CATEGORY_ORDER, Card, Icon, IconButton, Legend, PHASE_COLOR, SectionHeader, cx } from "../design-system";
import { useApp } from "../components/AppContext";
import { useLog } from "../state/log";
import { DOW, MON_LONG, diffDays, fmtDate, fmtMi } from "../lib/dates";
import { DAYS, N_WEEKS, PHASE_NAMES, PHASE_SHORT, PLAN, RACE_DATE, START, TOTAL_PLANNED, WEEKS, clampIdx, dateOf, status, usedCategories, weekStats } from "../lib/plan";

/** Weekly bars: height = planned miles, fill = logged, top strip = phase. */
function Timeline({ onWeek }: { onWeek: (n: number) => void }) {
  const log = useLog();
  const { todayIdx } = useApp();
  const maxWeek = Math.max(...WEEKS.map((w) => w.miles));
  // Phase spans for the label row.
  const spans: Array<{ ph: number; n: number }> = [];
  WEEKS.forEach((w) => {
    const last = spans[spans.length - 1];
    if (last && last.ph === w.phase) last.n++;
    else spans.push({ ph: w.phase, n: 1 });
  });
  return (
    <Card size="lg" as="section">
      <SectionHeader
        eyebrow={`${N_WEEKS}-week timeline · ${fmtMi(TOTAL_PLANNED)} planned miles`}
        title={PLAN.roadTitle}
        meta={
          <Legend
            items={[
              { color: "var(--surface-3)", label: "Planned" },
              { color: "var(--accent)", label: "Logged" },
            ]}
          />
        }
      />
      <div className="tl" style={{ ["--n" as string]: N_WEEKS }}>
        <div className="tl__bars">
          {WEEKS.map((w) => {
            const s = weekStats(log, w.n, todayIdx);
            return (
              <button
                key={w.n}
                type="button"
                className={cx("tl__col", s.isCurrent && "is-cur", w.n === N_WEEKS && "is-race", w.n === PLAN.starWeek && "is-exam")}
                onClick={() => onWeek(w.n)}
                aria-label={`Week ${w.n}: ${fmtMi(w.miles)} miles planned, ${fmtMi(s.logged)} logged. ${w.focus}`}
                title={`Week ${w.n} · ${w.range}\n${w.focus}`}
              >
                <span className="tl__mi">{Math.round(w.miles)}</span>
                <span className="tl__bar" style={{ height: `${(w.miles / maxWeek) * 100}%` }}>
                  <span className="tl__ph" style={{ background: PHASE_COLOR[w.phase] }} />
                  <span className="tl__fill" style={{ height: `${Math.min(100, (s.logged / w.miles) * 100)}%` }} />
                </span>
                <span className={cx("tl__lab", w.n % 4 !== 1 && w.n !== N_WEEKS && "tl__lab--minor")}>{w.n}</span>
              </button>
            );
          })}
        </div>
        <div className="tl__phases">
          {spans.map((s) => (
            <div key={s.ph} style={{ gridColumn: `span ${s.n}`, borderColor: PHASE_COLOR[s.ph] }} title={PHASE_NAMES[s.ph]}>
              {PHASE_SHORT[s.ph]}
            </div>
          ))}
        </div>
        {PLAN.stages.length > 0 && (
          <div className="tl__stages">
            {PLAN.stages.map((s) => (
              <div key={s.label} style={{ gridColumn: `span ${s.weeks}` }}>
                {s.label}
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

const mIndex = (p: { y: number; m: number }) => p.y * 12 + p.m;
const monthOf = (d: Date) => ({ y: d.getFullYear(), m: d.getMonth() });

export function CalendarView() {
  const log = useLog();
  const { todayIdx, openDay } = useApp();
  const [month, setMonth] = useState(() => {
    const d = dateOf(DAYS[clampIdx(todayIdx)]);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const FIRST = monthOf(START);
  const LAST = monthOf(RACE_DATE);
  const sx = useRef<number | null>(null);
  const step = (k: number) => {
    const idx = mIndex(month) + k;
    if (idx < mIndex(FIRST) || idx > mIndex(LAST)) return;
    setMonth({ y: Math.floor(idx / 12), m: idx % 12 });
  };
  const goWeek = (n: number) => {
    const d = DAYS[(n - 1) * 7];
    const dt = dateOf(d);
    setMonth({ y: dt.getFullYear(), m: dt.getMonth() });
    openDay(d.i);
  };

  const { y, m } = month;
  const first = new Date(y, m, 1);
  const lead = (first.getDay() + 6) % 7; // Monday-first grid
  const len = new Date(y, m + 1, 0).getDate();
  const monthMiles = DAYS.filter((d) => {
    const dt = dateOf(d);
    return dt.getFullYear() === y && dt.getMonth() === m;
  }).reduce((s, d) => s + d.miles, 0);

  return (
    <section className="view">
      <Timeline onWeek={goWeek} />
      <Card size="lg" as="section">
        <div className="cal-head">
          <div>
            <span className="t-eyebrow">{fmtMi(monthMiles)} miles planned this month</span>
            <h2 className="h-card cal-title">
              {MON_LONG[m]} {y}
            </h2>
          </div>
          <IconButton label="Previous month" disabled={mIndex(month) <= mIndex(FIRST)} onClick={() => step(-1)}>
            <Icon.Prev />
          </IconButton>
          <IconButton label="Next month" disabled={mIndex(month) >= mIndex(LAST)} onClick={() => step(1)}>
            <Icon.Next />
          </IconButton>
        </div>
        <div
          className="cal"
          onTouchStart={(e) => (sx.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (sx.current === null) return;
            const dx = e.changedTouches[0].clientX - sx.current;
            if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
            sx.current = null;
          }}
        >
          {[1, 2, 3, 4, 5, 6, 0].map((w) => (
            <div key={w} className="cal__dow">
              {DOW[w]}
            </div>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <div key={"e" + i} className="cal__cell is-empty" />
          ))}
          {Array.from({ length: len }, (_, k) => {
            const dn = k + 1;
            const i = diffDays(new Date(y, m, dn), START);
            if (i < 0 || i >= DAYS.length)
              return (
                <div key={dn} className="cal__cell is-off">
                  <span className="cal__dn">{dn}</span>
                </div>
              );
            const d = DAYS[i];
            const s = status(log, d, todayIdx);
            const c = CATEGORY[d.cat];
            return (
              <button
                key={dn}
                type="button"
                className={cx("cal__cell", s === "done" && "is-done", s === "miss" && "is-miss", i === todayIdx && "is-today", d.cat === "race" && "is-race")}
                style={{ ["--soft" as string]: c.soft, ["--ink" as string]: c.ink, ["--dot" as string]: c.dot }}
                onClick={() => openDay(i)}
                aria-label={`${fmtDate(dateOf(d), true)}: ${d.type}${d.miles ? `, ${d.miles} miles` : ""}${s === "done" ? ", done" : ""}`}
              >
                <span className="cal__dn">
                  {dn}
                  {s === "done" && <Icon.Check />}
                </span>
                <span className="cal__mi">{d.miles ? fmtMi(d.miles) : ""}</span>
                <span className="cal__type">{c.short}</span>
              </button>
            );
          })}
        </div>
        <Legend items={usedCategories(CATEGORY_ORDER).map((k) => ({ color: CATEGORY[k].dot, label: CATEGORY[k].label }))} />
      </Card>
    </section>
  );
}
