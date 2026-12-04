import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Icon } from "../icons";

export type CheckState = "done" | "todo" | "miss";

/** Round check in a category color. Pass `onToggle` to make it interactive. */
export function CheckCircle({ state, color, onToggle, label }: { state: CheckState; color?: string; onToggle?: () => void; label: string }) {
  const style = { ["--c" as string]: color };
  if (!onToggle)
    return (
      <span className="ds-check" data-state={state} style={style} role="img" aria-label={label}>
        <Icon.Check />
      </span>
    );
  return (
    <button
      type="button"
      className="ds-check"
      data-state={state}
      style={style}
      aria-pressed={state === "done"}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      <Icon.Check />
    </button>
  );
}

export interface RatingScaleProps {
  label: string;
  icon?: ReactNode;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  max?: number;
  /** Fill color for selected dots (token reference). */
  tone?: string;
  /** `cumulative` fills every dot up to the value (mood/energy); `single` highlights one (RPE). */
  mode?: "cumulative" | "single";
}

/** 1–N dot scale. Tapping the current value clears it. */
export function RatingScale({ label, icon, value, onChange, max = 10, tone = "var(--accent)", mode = "cumulative" }: RatingScaleProps) {
  const id = useId();
  return (
    <div className="ds-rating" style={{ ["--tone" as string]: tone }}>
      <div className="ds-rating__head">
        <span className="ds-rating__label" id={id}>
          {icon}
          {label}
        </span>
        <span className="ds-rating__val">{value ? `${value}/${max}` : `–/${max}`}</span>
      </div>
      <div className="ds-rating__dots" role="group" aria-labelledby={id}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            aria-label={`${n} of ${max}`}
            data-on={value != null && (mode === "cumulative" ? n <= value : n === value)}
            onClick={() => onChange(value === n ? undefined : n)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TextField({ label, ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="ds-field">
      <label className="ds-field__label" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="ds-field__input" {...rest} />
    </div>
  );
}

export function TextArea({ label, ...rest }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className="ds-field">
      <label className="ds-field__label" htmlFor={id}>
        {label}
      </label>
      <textarea id={id} className="ds-field__input" {...rest} />
    </div>
  );
}
