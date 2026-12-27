import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cx } from "../../cx";
import { Pix } from "../icons";
import { useSwipe } from "../useSwipe";
import { Button, IconButton, type StampState } from "./Controls";
import { catColor, type CatId } from "./Data";

/* The Route: moving through weeks and months, one month as a grid, and the whole season as one chart. */

export interface PagerProps {
  title: ReactNode;
  /** A short line under the title: dates, miles. */
  note?: ReactNode;
  /** The page you see, from 0 to `count` - 1. */
  at: number;
  count: number;
  onGo: (at: number) => void;
  /** What one page is, for the arrows: "week", "month". */
  unit: string;
  /** The page to come back to, with the button that does. */
  home?: { at: number; label: string };
  children: ReactNode;
}
/** Goes through pages of time one by one: arrows, or a swipe sideways. The new page comes in from the side you're going to. */
export function Pager({ title, note, at, count, onGo, unit, home, children }: PagerProps) {
  const [move, setMove] = useState({ at, from: "" });
  if (move.at !== at) setMove({ at, from: at > move.at ? "right" : "left" });
  const go = (n: number) => n >= 0 && n < count && onGo(n);
  const swipe = useSwipe((dir) => go(at + dir));
  return (
    <div className="pk-pager">
      <div className="pk-pager__head">
        <IconButton label={`Previous ${unit}`} disabled={at <= 0} onClick={() => go(at - 1)}>
          <Pix name="prev" />
        </IconButton>
        <div className="pk-pager__title">
          <h2 aria-live="polite">{title}</h2>
          <p>
            {note}
            {home && home.at !== at && (
              <Button size="sm" variant="quiet" onClick={() => go(home.at)}>
                {home.label}
              </Button>
            )}
          </p>
        </div>
        <IconButton label={`Next ${unit}`} disabled={at >= count - 1} onClick={() => go(at + 1)}>
          <Pix name="next" />
        </IconButton>
      </div>
      <div
        className="pk-pager__view"
        {...swipe}
      >
        <div key={at} className={cx("pk-pager__page", move.from && `is-from-${move.from}`)}>
          {children}
        </div>
      </div>
    </div>
  );
}

export interface MonthDay {
  id: number;
  cat: CatId;
  /** Planned miles, or what was run. Without miles, `word` stands there. */
  miles?: string;
  word?: string;
  state: StampState;
  isToday?: boolean;
  /** The day in words, for screen readers. */
  label: string;
}
/** One month, Monday first. Each day wears its workout's color. Days outside the plan are only a number. */
export function MonthGrid({ lead, days, onOpen, label }: { /** Empty places before the 1st. */ lead: number; days: Array<MonthDay | null>; onOpen: (id: number) => void; label: string }) {
  return (
    <div className="pk-monthbox">
      <div className="pk-month" role="group" aria-label={label}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="pk-month__dow" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {days.map((d, i) => {
          if (!d)
            return (
              <span key={i} className="pk-month__off">
                {i + 1}
              </span>
            );
          const c = catColor(d.cat);
          return (
            <button
              key={i}
              type="button"
              className={cx(`is-${d.state}`, d.isToday && "is-today", d.cat === "race" && "is-race")}
              style={{ "--_dot": c.dot, "--_soft": c.soft, "--_ink": c.ink } as CSSProperties}
              aria-label={d.label}
              aria-current={d.isToday ? "date" : undefined}
              onClick={() => onOpen(d.id)}
            >
              <span className="pk-month__n">
                {i + 1}
                {d.state === "done" ? <Pix name="check" /> : d.cat === "race" ? <Pix name="flag" /> : null}
              </span>
              {d.miles ? <b>{d.miles}</b> : <small>{d.word}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface SeasonWeek {
  n: number;
  miles: number;
  logged: number;
  color: string;
  /** Marked with a star. */
  star?: boolean;
  /** The week in words, for screen readers. */
  label: string;
}
export interface SeasonChartProps {
  weeks: SeasonWeek[];
  /** The week being read, from 1. */
  value: number;
  onChange: (n: number) => void;
  /** Stretches of the season under the bars, each as many weeks wide. */
  spans: Array<{ label: string; weeks: number; color: string }>;
  notes?: Array<{ label: string; weeks: number }>;
  /** The week you're in, and who stands there. */
  now: number;
  marker: ReactNode;
  label: string;
  /** What the chosen week says. Tapping it calls `onOpen`. */
  readout: ReactNode;
  onOpen: () => void;
}
/** All weeks at once: pale is planned, full is run. The whole chart is one slider, so no bar has to be hit. */
export function SeasonChart({ weeks, value, onChange, spans, notes, now, marker, label, readout, onOpen }: SeasonChartProps) {
  const plot = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const count = weeks.length;
  const most = Math.max(...weeks.map((w) => w.miles));
  const set = (n: number) => {
    const next = Math.max(1, Math.min(count, n));
    if (next !== value) onChange(next);
  };
  const read = (e: ReactPointerEvent) => {
    const r = plot.current!.getBoundingClientRect();
    set(Math.floor(((e.clientX - r.left) / r.width) * count) + 1);
  };
  const keys: Record<string, number> = { ArrowRight: value + 1, ArrowUp: value + 1, ArrowLeft: value - 1, ArrowDown: value - 1, PageUp: value + 4, PageDown: value - 4, Home: 1, End: count };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") return onOpen();
    if (!(e.key in keys)) return;
    e.preventDefault();
    set(keys[e.key]);
  };
  return (
    <div className="pk-season" style={{ "--_n": count, "--_now": now } as CSSProperties}>
      <div
        ref={plot}
        className="pk-season__plot"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={value}
        aria-valuetext={weeks[value - 1].label}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          // With a finger, wait: this may be the start of a scroll.
          if (e.pointerType === "mouse") read(e);
        }}
        onPointerMove={(e) => dragging.current && read(e)}
        onPointerUp={(e) => {
          if (dragging.current) read(e);
          dragging.current = false;
        }}
        onPointerCancel={() => (dragging.current = false)}
      >
        <div className="pk-season__bars" aria-hidden="true">
          {weeks.map((w) => (
            <span key={w.n} className={w.n === value ? "is-read" : undefined} style={{ "--_c": w.color } as CSSProperties}>
              {w.star && <Pix name="star" />}
              <i style={{ height: `${(w.miles / most) * 100}%` }}>
                <i style={{ height: `${Math.min(100, w.miles ? (w.logged / w.miles) * 100 : 0)}%` }} />
              </i>
            </span>
          ))}
        </div>
        <div className="pk-season__road" aria-hidden="true">
          <Pix name="flag" className="pk-season__flag" />
          <span className="pk-season__who">{marker}</span>
        </div>
      </div>
      <div className="pk-season__spans">
        {spans.map((s, i) => (
          <span key={i} style={{ gridColumn: `span ${s.weeks}`, "--_c": s.color } as CSSProperties}>
            {s.label}
          </span>
        ))}
      </div>
      {!!notes?.length && (
        <div className="pk-season__notes">
          {notes.map((s) => (
            <span key={s.label} style={{ gridColumn: `span ${s.weeks}` }}>
              {s.label}
            </span>
          ))}
        </div>
      )}
      <button type="button" className="pk-season__read" onClick={onOpen}>
        <span>{readout}</span>
        <Pix name="next" />
      </button>
    </div>
  );
}
