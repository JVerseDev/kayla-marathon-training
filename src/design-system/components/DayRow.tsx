import type { PlanDay } from "../../data/types";
import { CATEGORY } from "../category";
import { cx } from "./cx";
import { CheckCircle, type CheckState } from "./Inputs";

export interface DayRowProps {
  day: PlanDay;
  /** done | todo | miss — drives the check circle and strikethrough. */
  state: CheckState;
  isToday?: boolean;
  /** Miles to show (actual when logged, else planned). */
  miles: number;
  onOpen: () => void;
  onToggle?: () => void;
  /** Show the full date (Mon / Dec 7). Off in compact lists. */
  dateLabel: { dow: string; date: string };
  /** The last change to this day failed to save. */
  unsaved?: boolean;
}

const fmt = (n: number) => (Math.round(n * 10) / 10).toFixed(n % 1 ? 1 : 0);

/** One workout in a list: check · date · title/description · miles. Click opens details. */
export function DayRow({ day, state, isToday, miles, onOpen, onToggle, dateLabel, unsaved }: DayRowProps) {
  const c = CATEGORY[day.cat];
  return (
    <div
      role="button"
      tabIndex={0}
      className={cx("ds-dayrow", isToday && "ds-dayrow--today", state === "done" && "ds-dayrow--done", unsaved && "ds-dayrow--unsaved")}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <CheckCircle state={state} color={c.dot} onToggle={onToggle} label={`${state === "done" ? "Completed" : "Mark complete"}: ${day.type}${unsaved ? " (not saved)" : ""}`} />
      <span className="ds-dayrow__date">
        <span>{dateLabel.dow}</span>
        <b>{dateLabel.date}</b>
      </span>
      <span className="ds-dayrow__main">
        <b>
          <span>{day.type}</span>
          {isToday && <span className="ds-tag-today">TODAY</span>}
          {unsaved && <span className="ds-tag-unsaved">NOT SAVED</span>}
        </b>
        <span>{day.desc}</span>
      </span>
      <span className="ds-dayrow__mi">
        {day.miles ? (
          <>
            {fmt(miles)}
            <small>MI</small>
          </>
        ) : (
          <small>—</small>
        )}
      </span>
    </div>
  );
}
