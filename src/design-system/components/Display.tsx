import type { ReactNode } from "react";

/** Thin rounded progress track. `value` is 0–1. */
export function ProgressBar({ value, color, label }: { value: number; color?: string; label?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className="ds-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

/** Big number + small unit + uppercase caption. */
export function Stat({ value, unit, label }: { value: ReactNode; unit?: ReactNode; label: ReactNode }) {
  return (
    <div className="ds-stat">
      <span className="ds-stat__v">
        {value}
        {unit != null && <small>{unit}</small>}
      </span>
      <span className="ds-stat__k">{label}</span>
    </div>
  );
}

export function SectionHeader({ eyebrow, title, meta }: { eyebrow?: ReactNode; title: ReactNode; meta?: ReactNode }) {
  return (
    <div className="ds-section-head">
      <div className="ds-section-head__text">
        {eyebrow && <span className="t-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {meta && <div className="ds-section-head__meta">{meta}</div>}
    </div>
  );
}

export function Legend({ items }: { items: Array<{ color: string; label: string }> }) {
  return (
    <div className="ds-legend">
      {items.map((it) => (
        <span key={it.label}>
          <i style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

export function KeyValueGrid({ items }: { items: Array<{ k: ReactNode; v: ReactNode; p?: ReactNode }> }) {
  return (
    <div className="ds-kv">
      {items.map((it, i) => (
        <div key={i}>
          <span>{it.k}</span>
          <b>{it.v}</b>
          {it.p && <p>{it.p}</p>}
        </div>
      ))}
    </div>
  );
}

export function Callout({ icon, tone = "info", children }: { icon?: ReactNode; tone?: "info" | "error"; children: ReactNode }) {
  return (
    <div className={tone === "error" ? "ds-callout ds-callout--error" : "ds-callout"} role={tone === "error" ? "alert" : undefined}>
      {icon}
      <div>{children}</div>
    </div>
  );
}

export interface DataTableProps {
  header: ReactNode[];
  rows: ReactNode[][];
  /** Column indexes rendered right-aligned. */
  numeric?: number[];
  minWidth?: number;
  currentRow?: number;
}

/** Scrollable table on a tinted panel. */
export function DataTable({ header, rows, numeric = [], minWidth = 640, currentRow }: DataTableProps) {
  return (
    <div className="ds-table-wrap">
      <table className="ds-table" style={{ minWidth }}>
        <thead>
          <tr>
            {header.map((h, i) => (
              <th key={i} className={numeric.includes(i) ? "num" : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} data-current={ri === currentRow || undefined}>
              {r.map((c, i) => (
                <td key={i} className={numeric.includes(i) ? "num" : undefined}>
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

