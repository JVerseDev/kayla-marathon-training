import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "../../cx";
import { Pix } from "../icons";
import { CheckStamp, type StampState } from "./Controls";

/** Pocket's names for the workout colors. Same meanings as the old `CATEGORY`. */
export type CatId = "easy" | "long" | "quality" | "recovery" | "pilates" | "speed" | "strength" | "rest" | "race";
const CAT_TOKEN: Record<CatId, string> = { easy: "easy", long: "long", quality: "quality", speed: "quality", recovery: "recovery", pilates: "pilates", strength: "pilates", rest: "rest", race: "race" };
const CAT_LABEL: Record<CatId, string> = { easy: "Easy", long: "Long", quality: "Quality", speed: "Speed", recovery: "Recovery", pilates: "Pilates", strength: "Strength", rest: "Rest", race: "Race" };
export const catColor = (c: CatId) => ({ dot: `var(--pk-cat-${CAT_TOKEN[c]})`, soft: `var(--pk-cat-${CAT_TOKEN[c]}-soft)`, ink: `var(--pk-cat-${CAT_TOKEN[c]}-ink)` });

/**
 * The pet's bars, in ten segments. Only for the pet and games: training progress uses `ProgressTrack`.
 * `size="sm"`: icon and bar only, for three side by side under the room; the number and the word are still read out.
 */
export function Meter({ icon, label, value, color, low, size = "md" }: { icon?: ReactNode; label: string; value: number; color?: string; low?: boolean; size?: "md" | "sm" }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cx("pk-meter", low && "pk-meter--low", size === "sm" && "pk-meter--sm")}>
      {icon ?? <span />}
      {size === "md" && <span>{label}</span>}
      <div className="pk-meter__track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)}>
        <div className="pk-meter__fill" style={{ width: `${v}%`, "--_c": color } as CSSProperties} />
      </div>
      {size === "md" && <b>{Math.round(v)}</b>}
    </div>
  );
}

/** A smooth bar for miles and weeks. `value` runs from 0 to 1. */
export function ProgressTrack({ value, from, color, label, onFilled }: { value: number; /** Fills from here when it first shows: something was just added. */ from?: number; color?: string; label: string; /** Once that filling is done. Never called with reduced motion. */ onFilled?: () => void }) {
  const cut = (n: number) => Math.max(0, Math.min(1, n));
  const v = cut(value);
  return (
    <div className="pk-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}>
      <i className={from === undefined ? undefined : "is-filling"} style={{ width: `${v * 100}%`, "--_c": color, "--_from": `${cut(from ?? 0) * 100}%` } as CSSProperties} onAnimationEnd={onFilled} />
    </div>
  );
}

export interface GoalStripProps {
  icon: ReactNode;
  value: number;
  goal: number;
  /** What is counted: "steps". */
  unit: string;
  loading?: boolean;
  onOpen: () => void;
}
/** One daily goal in one slim line: how far you are, and a tap for the rest. Met, it says so and stays quiet. */
export function GoalStrip({ icon, value, goal, unit, loading, onOpen }: GoalStripProps) {
  const met = value >= goal;
  const [now, of] = [value.toLocaleString(), goal.toLocaleString()];
  const label = loading ? `Getting your ${unit}` : `${now} ${met ? "" : `of ${of} `}${unit} today${met ? ", goal met" : ""}. Open`;
  return (
    <button type="button" className="pk-goal" data-met={met || undefined} disabled={loading} aria-label={label} onClick={onOpen}>
      {icon}
      <span className="pk-goal__main">
        <span className="pk-goal__words">
          <span>
            <b>{loading ? "…" : now}</b> {met ? unit : `of ${of} ${unit}`}
          </span>
          {met && <em>Goal met</em>}
        </span>
        <span className="pk-track">
          <i style={{ width: `${Math.min(1, value / goal) * 100}%` }} />
        </span>
      </span>
      <Pix name={met ? "check" : "next"} />
    </button>
  );
}

/** A number that runs up from `from` when it first shows. After that it just changes. */
export function CountUp({ value, from, format = String }: { value: number; from?: number; format?: (n: number) => string }) {
  const el = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(from ?? value);
  const [running, setRunning] = useState(from !== undefined && from !== value);
  const to = useRef(value);
  to.current = value;
  useEffect(() => {
    if (!running) return;
    // The timing comes from the tokens in pocket.css, so the speed dial and reduced motion count here too.
    const css = getComputedStyle(el.current!);
    const wait = parseFloat(css.transitionDelay) * 1000;
    const ms = Math.max(1, parseFloat(css.transitionDuration) * 1000);
    // From the first frame that is drawn, like the bar beside it.
    let start = 0;
    let frame = 0;
    const tick = (t: number) => {
      start ||= t + wait;
      const p = Math.max(0, Math.min(1, (t - start) / ms));
      setShown(from! + (to.current - from!) * p);
      if (p < 1) frame = requestAnimationFrame(tick);
      else setRunning(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span ref={el} className="pk-count">
      <span className="pk-sr">{format(value)}</span>
      <span aria-hidden="true">{format(running ? shown : value)}</span>
    </span>
  );
}

/** One number with its name: a tile in a row of figures. */
export function Stat({ value, unit, label }: { value: ReactNode; unit?: ReactNode; label: string }) {
  return (
    <div className="pk-stat">
      <span className="pk-label">{label}</span>
      <b>
        {value}
        {unit && <small>{unit}</small>}
      </b>
    </div>
  );
}

/** Facts in two lines each: name on top, value below, and a small note under that if there's one. `long`: values are sentences, so one per line. */
export function KeyValue({ items, long }: { items: Array<{ k: string; v: ReactNode; p?: ReactNode }>; long?: boolean }) {
  return (
    <dl className={cx("pk-kv", long && "pk-kv--long")}>
      {items.map((it) => (
        <div key={it.k}>
          <dt className="pk-label">{it.k}</dt>
          <dd>{it.v}</dd>
          {it.p && <dd className="pk-kv__note">{it.p}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** What the colors in a chart or calendar mean. */
export function Legend({ items }: { items: Array<{ label: string; color: string }> }) {
  return (
    <div className="pk-legend">
      {items.map((it) => (
        <span key={it.label}>
          <i style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** A reference table. Scrolls sideways on a phone. */
export function DataTable({ header, rows, numeric = [], currentRow }: { header: string[]; rows: ReactNode[][]; numeric?: number[]; currentRow?: number }) {
  return (
    <div className="pk-tablewrap">
      <table className="pk-table">
        <thead>
          <tr>
            {header.map((h, i) => (
              <th key={i} className={numeric.includes(i) ? "is-num" : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, n) => (
            <tr key={n} className={n === currentRow ? "is-current" : undefined}>
              {r.map((c, i) => (
                <td key={i} className={numeric.includes(i) ? "is-num" : undefined}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The workout type, in its own color. */
export function CategoryTag({ cat, children }: { cat: CatId; children?: ReactNode }) {
  const c = catColor(cat);
  return (
    <span className="pk-cat" style={{ "--_dot": c.dot, "--_soft": c.soft, "--_ink": c.ink } as CSSProperties}>
      <i />
      {children ?? CAT_LABEL[cat]}
    </span>
  );
}

export type Status = "complete" | "progress" | "missed" | "upcoming";
const STATUS_TEXT: Record<Status, string> = { complete: "Complete", progress: "In progress", missed: "Missed", upcoming: "Upcoming" };
/** How a week went. */
export const StatusPill = ({ status, children }: { status: Status; children?: ReactNode }) => <span className={cx("pk-status", `pk-status--${status}`)}>{children ?? STATUS_TEXT[status]}</span>;

export interface DayRowProps {
  weekday: string;
  date: string;
  title: string;
  sub?: string;
  cat: CatId;
  state: StampState;
  isToday?: boolean;
  miles?: string;
  onOpen: () => void;
  onToggle?: () => void;
  /** This row hasn't reached the server yet. */
  unsaved?: boolean;
}

/** One workout in any list. The whole row opens the day; the stamp completes it. */
export function DayRow({ weekday, date, title, sub, cat, state, isToday, miles, onOpen, onToggle, unsaved }: DayRowProps) {
  return (
    <div
      className={cx("pk-day", isToday && "pk-day--today", state === "done" && "pk-day--done", unsaved && "pk-day--unsaved")}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        onOpen();
      }}
    >
      <CheckStamp state={state} color={catColor(cat).dot} onToggle={onToggle} label={state === "done" ? `Completed: ${title}` : `Mark complete: ${title}`} />
      <span className="pk-day__when">
        {weekday}
        <b>{date}</b>
      </span>
      <span className="pk-day__what">
        <b>{title}</b>
        {sub && <span>{sub}</span>}
      </span>
      <span className="pk-day__mi">{unsaved ? "Not saved" : miles}</span>
    </div>
  );
}

export interface StripDay {
  id: string | number;
  weekday: string;
  date: ReactNode;
  /** A dot in the workout's color, or what the day grew. */
  mark?: ReactNode;
  isToday?: boolean;
  /** The day in words, for screen readers. */
  label: string;
}
/** One week in a row: tap a day to see it below. The day you see is filled, today is underlined. */
export function WeekStrip({ days, current, onPick, label }: { days: StripDay[]; current: StripDay["id"]; onPick: (id: StripDay["id"]) => void; label: string }) {
  return (
    <div className="pk-week" role="group" aria-label={label}>
      {days.map((d) => (
        <button key={d.id} type="button" className={d.isToday ? "is-today" : undefined} aria-pressed={d.id === current} aria-label={d.label} onClick={() => onPick(d.id)}>
          <small>{d.weekday}</small>
          <b>{d.date}</b>
          <span className="pk-week__mark">{d.mark}</span>
        </button>
      ))}
    </div>
  );
}

export interface FoldProps {
  title: ReactNode;
  /** A small line over the title. */
  label?: ReactNode;
  icon?: ReactNode;
  /** Short facts on the right: miles, a count. */
  meta?: ReactNode;
  defaultOpen?: boolean;
  /** To open or close it from outside. Pass both. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** `panel` (default) is a block of its own; `plain` is a quiet line inside a panel; `row` is one of a list. */
  variant?: "panel" | "plain" | "row";
  id?: string;
  children: ReactNode;
}
/** One line that opens. For things people look up now and then, never for the main thing on a page. */
export function Fold({ title, label, icon, meta, defaultOpen = false, open: held, onOpenChange, variant = "panel", id, children }: FoldProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = held ?? own;
  const onToggle = (now: boolean) => {
    if (now === open) return;
    setOwn(now);
    onOpenChange?.(now);
  };
  return (
    <details id={id} className={cx("pk-fold", variant === "panel" ? "pk-panel" : `pk-fold--${variant}`)} open={open} onToggle={(e) => e.target === e.currentTarget && onToggle(e.currentTarget.open)}>
      <summary>
        {icon}
        <span className="pk-fold__title">
          {label && <span className="pk-label">{label}</span>}
          <b>{title}</b>
        </span>
        {meta && <span className="pk-fold__meta">{meta}</span>}
        <Pix name="next" className="pk-fold__chev" />
      </summary>
      <div className="pk-fold__body">{children}</div>
    </details>
  );
}

/** A short notice inside a page. `error` for something that failed; `win` for good news, in the game's voice. */
export function Callout({ icon, tone = "info", children }: { icon?: ReactNode; tone?: "info" | "error" | "win"; children: ReactNode }) {
  return (
    <div className={cx("pk-callout", tone !== "info" && `pk-callout--${tone}`)} role={tone === "error" ? "alert" : undefined}>
      {icon ?? <span />}
      <div>{children}</div>
    </div>
  );
}

/** Three pixels hopping: something is on its way. Takes the color of the text around it. */
export function Loader({ size = 6, label }: { size?: number; label?: string }) {
  return (
    <span className="pk-loader" role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ "--_s": `${size}px` } as CSSProperties}>
      <i />
      <i />
      <i />
    </span>
  );
}

export type SaveState = "idle" | "saving" | "saved" | "offline" | "error";
/** The small light under anything that saves itself. */
export function SaveLight({ state, idleText = "Saves by itself", savedText = "Saved", onRetry, pill }: { state: SaveState; idleText?: string; savedText?: string; onRetry?: () => void; /** Short, in its own frame: for the shell bar. */ pill?: boolean }) {
  const text = { idle: idleText, saving: "Saving…", saved: savedText, offline: "Offline. It will save when you're back.", error: "Not saved." }[state];
  if (pill) {
    const short = { idle: idleText, saving: "Saving…", saved: savedText, offline: "Offline", error: "Not saved" }[state];
    const title = { idle: undefined, saving: undefined, saved: undefined, offline: "You're offline. Changes will save when you reconnect.", error: "Some changes didn't save. Tap to try again." }[state];
    const cls = cx("pk-save pk-save--pill", `pk-save--${state}`);
    // Not saved: the whole pill is the button.
    return state === "error" && onRetry ? (
      <button type="button" className={cls} onClick={onRetry} title={title}>
        <i aria-hidden="true" />
        <span>{short}</span>
        <b>Retry</b>
      </button>
    ) : (
      <span className={cls} role="status" title={title} aria-label={short}>
        <i aria-hidden="true" />
        <span>{short}</span>
      </span>
    );
  }
  return (
    <span className={cx("pk-save", `pk-save--${state}`)} role="status">
      <i aria-hidden="true" />
      {text}
      {state === "error" && onRetry && (
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </span>
  );
}
