import { CATEGORY, Flower, Icon, Spinner, cx } from "../design-system";
import { SPECIES, bloomState } from "../lib/garden";
import { DOW, diffDays, fmtDate, greeting } from "../lib/dates";
import { DAYS, N_WEEKS, PLAN, RACE_DATE, dateOf, isDone } from "../lib/plan";
import { useLog } from "../state/log";
import { BridgeArt } from "./BridgeArt";
import { useApp } from "./AppContext";
import { useWeather } from "../state/useWeather";

/** Hello + countdown, plus a 7-day strip of the week that holds the selected day. */
export function GreetingCard({ selected, onSelect }: { selected: number; onSelect: (i: number) => void }) {
  const { today, todayIdx } = useApp();
  const log = useLog();
  const toRace = Math.max(0, diffDays(RACE_DATE, today));
  const week = DAYS[selected].week;
  const strip = DAYS.filter((d) => d.week === week);
  const { state: wx, retry } = useWeather();
  const w = wx.status === "ready" ? wx.weather : null;
  return (
    <section className="greet">
      <div className="greet__top">
        <div className="greet__text">
          <h1>{greeting(new Date())}, {PLAN.athlete}</h1>
          <span className="t-secondary">{fmtDate(today, true)}</span>
          <span className="greet__count">
            <Icon.Flag /> <b>{toRace}</b> days to race day
          </span>
          <span className="greet__wx" aria-live="polite">
            {w ? (
              <>
                <b>{w.tempF}°F</b> {w.label} <span className="t-muted">· {w.place}</span>
              </>
            ) : wx.status === "loading" ? (
              <span className="t-muted">
                <Spinner size={12} /> Checking the weather…
              </span>
            ) : (
              <span className="t-muted">
                Weather unavailable ·{" "}
                <button type="button" className="greet__retry" onClick={retry}>
                  Retry
                </button>
              </span>
            )}
          </span>
        </div>
        <BridgeArt className="greet__art" weather={w?.kind} night={w?.night} />
      </div>
      <div className="strip" role="group" aria-label={`Week ${week} of ${N_WEEKS}`}>
        {strip.map((d) => {
          const dt = dateOf(d);
          const done = isDone(log, d);
          return (
            <button
              key={d.i}
              type="button"
              className={cx("strip__day", d.i === selected && "is-sel", d.i === todayIdx && "is-today")}
              onClick={() => onSelect(d.i)}
              aria-pressed={d.i === selected}
              aria-label={`${fmtDate(dt, true)}: ${d.type}${done ? ", done" : ""}`}
            >
              <span className="strip__dow">{DOW[dt.getDay()]}</span>
              <span className="strip__n">{dt.getDate()}</span>
              {done ? (
                <span className="strip__flower">
                  <Flower species={SPECIES[d.cat]} state={bloomState(log, d, todayIdx)} size={26} />
                </span>
              ) : (
                <span className="strip__dot" style={{ background: CATEGORY[d.cat].dot }} />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
