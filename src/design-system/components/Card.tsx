import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** `raised` (default, white + shadow), `flat` (white, no shadow), `tint` (nested panel). */
  variant?: "raised" | "flat" | "tint";
  size?: "sm" | "md" | "lg";
  as?: "div" | "section" | "article";
}

/** The base container. Everything on a page sits on a Card. */
export function Card({ variant = "raised", size = "md", as: Tag = "div", className, ...rest }: CardProps) {
  return (
    <Tag
      className={cx("ds-card", variant !== "raised" && `ds-card--${variant}`, size !== "md" && `ds-card--${size}`, className)}
      {...rest}
    />
  );
}
