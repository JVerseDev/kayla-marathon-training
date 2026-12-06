import type { CSSProperties, ReactNode } from "react";
import { Icon } from "../icons";
import { cx } from "./cx";

/** Indeterminate spinner in `currentColor`. With `label` it announces itself as a status; without, it's decorative. */
export function Spinner({ size = 18, label, className }: { size?: number; label?: string; className?: string }) {
  return (
    <span
      className={cx("ds-spinner", className)}
      style={{ "--size": `${size}px` } as CSSProperties}
      {...(label ? { role: "status", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}

export type SaveState = "idle" | "saving" | "saved" | "offline" | "error";

const fmtSaved = (at: string) =>
  new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Inline "Saving… / Saved / Couldn't save · Retry" line under a form. */
export function SaveStatus({
  state,
  savedAt,
  idleText,
  onRetry,
}: {
  state: SaveState;
  /** ISO time of the last successful save. */
  savedAt?: string;
  /** Shown when nothing has been saved this visit and there's no `savedAt`. */
  idleText?: ReactNode;
  onRetry?: () => void;
}) {
  let body: ReactNode;
  if (state === "saving") body = (<><Spinner size={14} />Saving…</>);
  else if (state === "offline") body = "Offline: this will save when you're back online";
  else if (state === "error")
    body = (
      <>
        Couldn't save.
        {onRetry && (
          <button type="button" className="ds-save__retry" onClick={onRetry}>
            Retry
          </button>
        )}
      </>
    );
  else if (savedAt) body = (<><Icon.Check />Saved {fmtSaved(savedAt)}</>);
  else body = idleText ?? null;
  return (
    <span className={cx("ds-save", (state === "error" || state === "offline") && "ds-save--warn")} aria-live="polite">
      {body}
    </span>
  );
}
