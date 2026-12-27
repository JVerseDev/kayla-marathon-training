import type { CSSProperties, ReactNode } from "react";
import { cx } from "../../cx";
import { RewardBurst } from "./Game";

/* The activity feed: what you two finished, and what you said about it. */

export interface FeedEntryProps {
  /** What stands on the left: a stamp in the workout's color, or the pet's face for its own news. */
  mark: ReactNode;
  /** The stamp's color. Without it the mark stands on its own. */
  color?: string;
  title: ReactNode;
  detail?: ReactNode;
  /** Not seen on this phone yet. */
  fresh?: boolean;
  /** Who gave a high-five, in words. */
  fives?: ReactNode;
  /** Counts up when you just gave one: the hands clap, once. */
  clapped?: number;
  /** Comments, and the buttons under them. */
  children?: ReactNode;
}
/** One thing that happened. Entries of one day share a panel, with a dotted line between them. */
export function FeedEntry({ mark, color, title, detail, fresh, fives, clapped = 0, children }: FeedEntryProps) {
  return (
    <li className="pk-entry" data-new={fresh || undefined}>
      <span className={cx("pk-entry__mark", color && "pk-entry__mark--stamp")} style={{ "--_c": color } as CSSProperties} aria-hidden="true">
        {mark}
      </span>
      <div className="pk-entry__body">
        <b>
          {title}
          {fresh && <span className="pk-sr"> (new)</span>}
        </b>
        {detail && <small>{detail}</small>}
        {fives && (
          <span key={clapped} className={cx("pk-entry__fives", !!clapped && "is-clapping")}>
            {fives}
            <RewardBurst take={clapped} item="heart" count={6} />
          </span>
        )}
        {children}
      </div>
    </li>
  );
}

/** What somebody said: yours on the right in your shell's color, theirs on the left. `foot` holds the time, and removing your own. */
export function CommentBubble({ mine, fresh, foot, children }: { mine?: boolean; fresh?: boolean; foot?: ReactNode; children: ReactNode }) {
  return (
    <li className="pk-comment" data-mine={mine || undefined} data-new={fresh || undefined}>
      <p>{children}</p>
      {foot && <span>{foot}</span>}
    </li>
  );
}
