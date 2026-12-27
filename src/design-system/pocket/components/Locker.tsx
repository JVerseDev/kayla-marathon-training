import type { ReactNode } from "react";
import { cx } from "../../cx";
import { Pix, type PixName } from "../icons";

/* The Locker: one card per topic, and what's behind them. */

/** Opens one topic. `card` for the playbook, two in a row on a phone; `row` for a plain list. It's a link, so Back closes what it opened. */
export function LockerCard({ icon, title, sub, href, variant = "card" }: { icon: PixName; title: string; sub: ReactNode; href: string; variant?: "card" | "row" }) {
  return (
    <a className={cx("pk-locker", `pk-locker--${variant}`)} href={href}>
      <i aria-hidden="true">
        <Pix name={icon} scale={variant === "card" ? 2 : 1} />
      </i>
      <span>
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      {variant === "row" && <Pix name="next" />}
    </a>
  );
}

/**
 * A table that never scrolls sideways. Where it's narrow, every row is a card of its own: the first cell is its name, and every
 * other cell has the column's name over it. Where there's room (640px) it's a table.
 */
export function FactCards({ header, rows, label }: { header: string[]; rows: ReactNode[][]; label: string }) {
  return (
    <div className="pk-facts">
      <table role="table" aria-label={label}>
        <thead role="rowgroup">
          <tr role="row">
            {header.map((h) => (
              <th key={h} role="columnheader">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((r, i) => (
            <tr key={i} role="row">
              {r.map((c, n) => (
                <td key={n} role={n ? "cell" : "rowheader"}>
                  {n > 0 && (
                    <span className="pk-label" aria-hidden="true">
                      {header[n]}
                    </span>
                  )}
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

export interface TimelineItem {
  /** On the left: a clock time, or nothing. */
  time?: string;
  /** Under the time: how long before the start, or which mile. */
  at?: string;
  /** In the stamp. A small dot without it. */
  mark?: ReactNode;
  title: ReactNode;
  /** A short fact beside the title. */
  tag?: ReactNode;
  children?: ReactNode;
}
/** Things in their order: a race day hour by hour, a course from start to finish. A dotted line runs from stamp to stamp. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className={cx("pk-line", items.some((x) => x.time) && "pk-line--timed")}>
      {items.map((it, i) => (
        <li key={i}>
          {it.time && (
            <span className="pk-line__time">
              <b>{it.time}</b>
              <small>{it.at}</small>
            </span>
          )}
          <i className={cx("pk-line__mark", !it.mark && "pk-line__mark--dot")}>{it.mark}</i>
          <div>
            <b>{it.title}</b>
            {it.tag && <span className="pk-chip">{it.tag}</span>}
            {it.children}
          </div>
        </li>
      ))}
    </ol>
  );
}
