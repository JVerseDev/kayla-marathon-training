import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../../cx";

export type Volume = "calm" | "loud";
export const SHELLS = ["teal", "berry", "butter", "sky", "grape", "gold"] as const;
export type Shell = (typeof SHELLS)[number];
export const SHELL_NAMES: Record<Shell, string> = { teal: "Teal", berry: "Berry", butter: "Butter", sky: "Sky", grape: "Grape", gold: "Gold" };
/** The shells anyone can pick. Gold is earned in the game. */
export const FREE_SHELLS: Shell[] = ["teal", "berry", "butter", "sky", "grape"];

/**
 * The page surface. Sets font, ink and background, and optionally how loud this part of the app is.
 * `bare` leaves the background alone: for Pocket parts that sit around a page that hasn't moved to Pocket yet.
 */
export function Screen({ volume, shell, bare, className, ...rest }: HTMLAttributes<HTMLDivElement> & { volume?: Volume; shell?: Shell; bare?: boolean }) {
  return <div className={cx(bare ? "pk-scope" : "pk-screen", className)} data-pk-volume={volume} data-pk-shell={shell} {...rest} />;
}

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** `raised` (default) has a frame; `inset` is a well inside a panel; `tint` carries the shell color. */
  variant?: "raised" | "inset" | "tint";
  size?: "sm" | "md" | "lg";
  /** Stepped pixel corners. Loud game panels only. */
  stepped?: boolean;
  title?: ReactNode;
  volume?: Volume;
  as?: "section" | "div" | "article";
}

/** Every block of content. Calm panels lie flat; loud ones get a dark frame and a lip. */
export function Panel({ variant = "raised", size = "md", stepped, title, volume, as: Tag = "section", className, children, ...rest }: PanelProps) {
  return (
    <Tag className={cx("pk-panel", variant !== "raised" && `pk-panel--${variant}`, size !== "md" && `pk-panel--${size}`, stepped && "pk-stepped", className)} data-pk-volume={volume} {...rest}>
      {title && <h3 className="pk-panel__title">{title}</h3>}
      {children}
    </Tag>
  );
}

export interface ShellBarProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** The nameplate: the app's or the page's name. */
  title?: ReactNode;
  /** A small picture before the name. */
  mark?: ReactNode;
  /** Makes the nameplate a link, for the app's header. */
  href?: string;
  /** Its name for screen readers, when the link needs more than the title. */
  hrefLabel?: string;
  /** The app's header: stays at the top of the screen and reaches up under the notch. */
  sticky?: boolean;
  /** A second row, for a switch between the pages of one tab. */
  below?: ReactNode;
}

/** The handheld's own surface: the header, or a strip over the room. */
export function ShellBar({ title, mark, href, hrefLabel, sticky, below, children, className, ...rest }: ShellBarProps) {
  const name = (title || mark) && (
    <>
      {mark}
      {title && <span>{title}</span>}
    </>
  );
  return (
    <header className={cx("pk-shellbar", sticky && "pk-shellbar--sticky", className)} {...rest}>
      {name &&
        (href ? (
          <a className="pk-shellbar__title" href={href} aria-label={hrefLabel}>
            {name}
          </a>
        ) : (
          <span className="pk-shellbar__title">{name}</span>
        ))}
      {children}
      {below && <div className="pk-shellbar__below">{below}</div>}
    </header>
  );
}

/** A dotted pixel rule. */
export const Divider = () => <hr className="pk-rule" />;

/** Small uppercase label over a value or section. */
export function Label({ as: Tag = "span", className, ...rest }: HTMLAttributes<HTMLElement> & { as?: "span" | "div" | "h4" }) {
  return <Tag className={cx("pk-label", className)} {...rest} />;
}

/** One big number, like today's miles. */
export function Readout({ value, unit, className, style }: { value: ReactNode; unit?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span className={cx("pk-readout", className)} style={style}>
      {value}
      {unit && <small>{unit}</small>}
    </span>
  );
}
