import { useState } from "react";
import { CATEGORY, CATEGORY_ORDER } from "../design-system";
import { Legend, MonthGrid, Pager, catColor, type MonthDay } from "../design-system/pocket";
import { useApp } from "../components/AppContext";
import type { Category } from "../data/types";
import { MON_LONG, diffDays, fmtDate, fmtMi } from "../lib/dates";
import { DAYS, RACE_DATE, START, actual, checkState, clampIdx, dateOf, isDone, status, usedCategories } from "../lib/plan";
import { useLog } from "../state/log";

/** What stands on a day without miles. */
const WORD: Partial<Record<Category, string>> = { pilates: "Pilates", strength: "Lift", rest: "Rest" };
const monthOf = (d: Date) => d.getFullYear() * 12 + d.getMonth();

/** One month, whole, on one screen. */
export function CalendarView() {
  const log = useLog();
  const { todayIdx, openDay } = useApp();
  const first = monthOf(START);
  const home = monthOf(dateOf(DAYS[clampIdx(todayIdx)])) - first;
  const [at, setAt] = useState(home);
  const y = Math.floor((first + at) / 12);
  const m = (first + at) % 12;
  const name = `${MON_LONG[m]} ${y}`;
  const days = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, k): MonthDay | null => {
    const i = diffDays(new Date(y, m, k + 1), START);
    const d = DAYS[i];
    if (!d) return null;
    const s = status(log, d, todayIdx);
    const miles = isDone(log, d) ? actual(log, d) : d.miles;
    return {
      id: i,
      cat: d.cat,
      miles: miles > 0 ? fmtMi(miles) : undefined,
      word: WORD[d.cat] ?? CATEGORY[d.cat].label.split(" ")[0],
      state: checkState(s),
      isToday: i === todayIdx,
      label: `${fmtDate(dateOf(d), true)}: ${d.type}${miles > 0 ? `, ${fmtMi(miles)} miles` : ""}${s === "done" ? ", done" : s === "miss" ? ", missed" : ""}`,
    };
  });
  const planned = DAYS.filter((d) => monthOf(dateOf(d)) === first + at).reduce((sum, d) => sum + d.miles, 0);

  return (
    <section className="route">
      <Pager
        unit="month"
        at={at}
        count={monthOf(RACE_DATE) - first + 1}
        onGo={setAt}
        home={{ at: home, label: todayIdx < 0 ? "First month" : todayIdx < DAYS.length ? "This month" : "Race month" }}
        title={name}
        note={`${fmtMi(planned)} miles planned`}
      >
        <MonthGrid label={name} lead={(new Date(y, m, 1).getDay() + 6) % 7} days={days} onOpen={openDay} />
      </Pager>
      <Legend items={usedCategories(CATEGORY_ORDER).map((c) => ({ color: catColor(c).dot, label: CATEGORY[c].label }))} />
    </section>
  );
}
