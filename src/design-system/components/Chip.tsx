import type { ReactNode } from "react";
import type { Category } from "../../data/types";
import { CATEGORY } from "../category";

export interface ChipProps {
  children: ReactNode;
  /** Color for a leading dot (token reference, e.g. `var(--z2)`). */
  dot?: string;
  /** When given, the chip becomes a toggle button. */
  onClick?: () => void;
  selected?: boolean;
}

/** Small rounded label; becomes a filter toggle when `onClick` is passed. */
export function Chip({ children, dot, onClick, selected }: ChipProps) {
  const inner = (
    <>
      {dot && <i className="ds-chip__dot" style={{ background: dot }} />}
      {children}
    </>
  );
  return onClick ? (
    <button type="button" className="ds-chip" aria-pressed={!!selected} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <span className="ds-chip">{inner}</span>
  );
}

/** Soft pill tinted with a workout category's colors. */
export function CategoryTag({ cat, children }: { cat: Category; children?: ReactNode }) {
  const c = CATEGORY[cat];
  return (
    <span className="ds-cat-tag" style={{ background: c.soft, color: c.ink }}>
      <i className="ds-chip__dot" style={{ background: c.dot }} />
      {children ?? c.label}
    </span>
  );
}

export type Status = "complete" | "progress" | "missed" | "upcoming";

export function StatusPill({ status, children }: { status: Status; children: ReactNode }) {
  return <span className={`ds-status ds-status--${status}`}>{children}</span>;
}
