import { forwardRef, useId, useState, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "../../cx";
import { Pix } from "../icons";
import { Loader } from "./Data";
import { FREE_SHELLS, SHELL_NAMES, type Shell } from "./Foundations";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `primary`: the one main action. `secondary`: any other. `soft`: a lighter main action. `quiet`: the second action beside a real button. `coin`: spends coins. */
  variant?: "primary" | "secondary" | "soft" | "quiet" | "danger" | "coin";
  size?: "sm" | "md" | "lg";
  block?: boolean;
  icon?: ReactNode;
  /** Shows the loader in place of the icon and disables the button while something runs. */
  loading?: boolean;
}

/** A chunky button: a face, a lip, and it squashes when pressed. One `primary` per panel at most. */
export function Button({ variant = "secondary", size = "md", block, icon, loading, className, children, type = "button", disabled, ...rest }: ButtonProps) {
  return (
    <button type={type} className={cx("pk-btn", `pk-btn--${variant}`, size !== "md" && `pk-btn--${size}`, block && "pk-btn--block", className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <Loader size={4} /> : icon}
      {children}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Its name for screen readers: there is no visible text. */
  label: string;
  variant?: "raised" | "shell" | "plain";
  /** Small dot: something new is behind it. */
  badge?: boolean;
}

/** A 44px square button with only a picture on it. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ label, variant = "raised", badge, className, children, type = "button", ...rest }, ref) {
  return (
    <button ref={ref} type={type} aria-label={badge ? `${label}, something new` : label} title={label} className={cx("pk-iconbtn", variant !== "raised" && `pk-iconbtn--${variant}`, className)} {...rest}>
      {children}
      {badge && <i className="pk-iconbtn__dot" aria-hidden="true" />}
    </button>
  );
});

/** On or off, right away. For settings (sound, reminders), never for something that needs a Save. */
export function Switch({ checked, onChange, children, disabled }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <label className="pk-switch">
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="pk-switch__track" aria-hidden="true" />
      <span>{children}</span>
    </label>
  );
}

/** Pick one of two to five views or filters. */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: Array<{ id: T; label: ReactNode }>; label: string }) {
  return (
    <div className="pk-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Pick the handheld's color. Every swatch shows its own shell, whatever the page's is. */
export function ShellPicker({ value, onChange, shells = FREE_SHELLS, label = "Shell color" }: { value: Shell; onChange: (s: Shell) => void; shells?: Shell[]; label?: string }) {
  return (
    <div className="pk-shells" role="group" aria-label={label}>
      {shells.map((s) => (
        <button key={s} type="button" data-pk-shell={s} aria-pressed={s === value} aria-label={SHELL_NAMES[s]} title={SHELL_NAMES[s]} onClick={() => onChange(s)}>
          {s === value && <Pix name="check" />}
        </button>
      ))}
    </div>
  );
}

/** A small label. With `onClick` it becomes a filter you can toggle. */
export function Chip({ dot, selected, onClick, children }: { dot?: string; selected?: boolean; onClick?: () => void; children: ReactNode }) {
  const inner = (
    <>
      {dot && <i style={{ background: dot }} />}
      {children}
    </>
  );
  return onClick ? (
    <button type="button" className="pk-chip" aria-pressed={!!selected} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <span className="pk-chip">{inner}</span>
  );
}

interface FieldBase {
  label: string;
  hint?: ReactNode;
  /** Says what's wrong, in place of the hint. */
  error?: ReactNode;
}

/** One line of text or a number. */
export function Field({ label, hint, error, className, id, ...rest }: FieldBase & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const name = id ?? auto;
  return (
    <div className={cx("pk-field", !!error && "pk-field--error", className)}>
      <label className="pk-label" htmlFor={name}>
        {label}
      </label>
      <input id={name} aria-invalid={!!error || undefined} aria-describedby={hint || error ? `${name}-hint` : undefined} {...rest} />
      {(error || hint) && (
        <span className="pk-field__hint" id={`${name}-hint`} role={error ? "alert" : undefined}>
          {error || hint}
        </span>
      )}
    </div>
  );
}

/** One of many, from the phone's own list: a month, a day. For up to five, use `Segmented`. Pass `<option>`s. */
export function Select({ label, className, id, children, ...rest }: { label: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const name = id ?? auto;
  return (
    <div className={cx("pk-field pk-select", className)}>
      <label className="pk-label" htmlFor={name}>
        {label}
      </label>
      <select id={name} {...rest}>
        {children}
      </select>
      <Pix name="next" />
    </div>
  );
}

/** A few lines of text: notes, comments. */
export function TextArea({ label, hint, error, className, id, ...rest }: FieldBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const name = id ?? auto;
  return (
    <div className={cx("pk-field", !!error && "pk-field--error", className)}>
      <label className="pk-label" htmlFor={name}>
        {label}
      </label>
      <textarea id={name} aria-invalid={!!error || undefined} aria-describedby={hint || error ? `${name}-hint` : undefined} {...rest} />
      {(error || hint) && (
        <span className="pk-field__hint" id={`${name}-hint`} role={error ? "alert" : undefined}>
          {error || hint}
        </span>
      )}
    </div>
  );
}

export interface StepperProps {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  /** How far one tap goes. It lands on whole steps: from 3.1 by halves, up is 3.5. */
  step?: number;
  /** Lets people tap the number and type it exactly. */
  editable?: boolean;
  /** With `editable`: the number was wiped. Without this, the last one comes back. */
  onClear?: () => void;
  unit?: string;
  label: string;
}

/** A number you nudge up and down (how many snacks, how many miles). */
export function Stepper({ value, onChange, min = 0, max = 99, step = 1, editable, onClear, unit, label }: StepperProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  /** Rounded to hundredths, so halves and tenths never pick up stray digits. */
  const nudge = (dir: 1 | -1) => {
    const at = value / step;
    const to = dir > 0 ? Math.floor(at + 1 + 1e-6) : Math.ceil(at - 1 - 1e-6);
    setDraft(null);
    onChange(clamp(Math.round(to * step * 100) / 100));
  };
  return (
    <div className="pk-stepper" role="group" aria-label={label}>
      <IconButton label={step === 1 ? "One less" : `${step} less`} disabled={value <= min} onClick={() => nudge(-1)}>
        <Pix name="minus" />
      </IconButton>
      {editable ? (
        <label className="pk-stepper__edit">
          <input
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            aria-label={unit ? `${label}, ${unit}` : label}
            value={draft ?? String(value)}
            size={4}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const text = e.target.value.replace(",", ".");
              if (!/^\d*\.?\d*$/.test(text)) return;
              setDraft(text);
              const v = parseFloat(text);
              if (!isNaN(v)) onChange(clamp(v));
            }}
            onBlur={() => {
              if (draft !== null && isNaN(parseFloat(draft))) onClear?.();
              setDraft(null);
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          />
          {unit && <small>{unit}</small>}
        </label>
      ) : (
        <output aria-live="polite">
          {value}
          {unit && <small>{unit}</small>}
        </output>
      )}
      <IconButton label={step === 1 ? "One more" : `${step} more`} disabled={value >= max} onClick={() => nudge(1)}>
        <Pix name="plus" />
      </IconButton>
    </div>
  );
}

/**
 * A 1–10 scale. `cumulative` fills up to the pick (mood, energy), one pip after another; `single` lights only the pick (effort).
 * Two rows of five on a phone, so every number is a full-size target; one row where there's room.
 */
export function RatingPips({ value, onChange, count = 10, tone, mode = "cumulative", label }: { value: number | null; onChange: (v: number | null) => void; count?: number; tone?: string; mode?: "cumulative" | "single"; label: string }) {
  // Where the filling starts: pips that were already lit don't wait.
  const [from, setFrom] = useState(value ?? 0);
  return (
    <div className="pk-pips" role="group" aria-label={label} style={{ "--_tone": tone, "--_count": count } as CSSProperties}>
      <div>
        {Array.from({ length: count }, (_, i) => {
          const n = i + 1;
          const on = value !== null && (mode === "single" ? n === value : n <= value);
          return (
            <button
              key={n}
              type="button"
              className={on ? "is-on" : undefined}
              aria-pressed={n === value}
              aria-label={`${n} of ${count}`}
              style={{ "--_i": on && mode === "cumulative" ? Math.max(0, n - from - 1) : 0 } as CSSProperties}
              onClick={() => {
                setFrom(value ?? 0);
                onChange(n === value ? null : n);
              }}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export type StampState = "done" | "todo" | "miss";

/** Stamps a workout as done. Without `onToggle` it only shows the state. */
export function CheckStamp({ state, color, onToggle, label }: { state: StampState; color?: string; onToggle?: () => void; label: string }) {
  const cls = cx("pk-stamp", `pk-stamp--${state}`);
  const style = { "--_c": color } as CSSProperties;
  const mark = <Pix name="check" />;
  return onToggle ? (
    <button
      type="button"
      className={cls}
      style={style}
      aria-pressed={state === "done"}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      {mark}
    </button>
  ) : (
    <span className={cls} style={style} role="img" aria-label={label}>
      {mark}
    </span>
  );
}

/** The big stamp on a finished workout, a little crooked. `fresh`: it was just finished, so the stamp comes down. */
export function DoneStamp({ children = "Done", color, fresh, onLanded }: { children?: ReactNode; color?: string; fresh?: boolean; /** Once it has come down. Never called with reduced motion. */ onLanded?: () => void }) {
  return (
    <span className={cx("pk-donestamp", fresh && "is-fresh")} style={{ "--_c": color } as CSSProperties} onAnimationEnd={onLanded}>
      <Pix name="check" />
      {children}
    </span>
  );
}
