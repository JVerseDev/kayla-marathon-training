import type { HTMLAttributes } from "react";
import { cx } from "./cx";

/**
 * A grid-notebook page: cream paper, light gray squares, lavender bound spine
 * on the left and a soft folded corner. Children sit on the paper.
 * `--cell` (default 44px) sets the grid square size so content can align to it.
 */
export function NotebookPage({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("ds-notebook", className)} {...rest} />;
}

/** Handwritten text in the notebook pen font. */
export function Hand({ as: Tag = "span", className, ...rest }: HTMLAttributes<HTMLElement> & { as?: "span" | "h2" | "h3" | "p" }) {
  return <Tag className={cx("ds-hand", className)} {...rest} />;
}
