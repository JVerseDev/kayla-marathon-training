import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";
import { Spinner } from "./Status";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "soft" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  block?: boolean;
  icon?: ReactNode;
  /** Shows a spinner in place of the icon and disables the button while an action runs. */
  loading?: boolean;
}

/** Pill button. One `primary` per card at most. */
export function Button({ variant = "secondary", size = "md", block, icon, loading, className, children, type = "button", disabled, ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx("ds-btn", `ds-btn--${variant}`, size !== "md" && `ds-btn--${size}`, block && "ds-btn--block", loading && "ds-btn--loading", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={size === "sm" ? 14 : 18} /> : icon}
      {children}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name — required since there is no visible text. */
  label: string;
  plain?: boolean;
  /** Small dot: something new is behind it. */
  badge?: boolean;
}

/** Round 40px icon-only button (prev/next, close, theme). */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, plain, badge, className, children, type = "button", ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} aria-label={badge ? `${label}, something new` : label} title={label} className={cx("ds-icon-btn", plain && "ds-icon-btn--plain", className)} {...rest}>
      {children}
      {badge && <i className="ds-icon-btn__dot" aria-hidden="true" />}
    </button>
  );
});
