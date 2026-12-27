import type { ReactNode } from "react";
import { Pix } from "../icons";

/* Birthdays: the card one of you writes for the other. */

export interface BirthdayCardProps {
  /** `sealed`: shut, only the name on it. `open`: the words. */
  state: "sealed" | "open";
  to: string;
  from?: string;
  text?: string;
  /** Under a sealed card: when it opens. */
  note?: ReactNode;
}
/**
 * A folded card. Sealed it says who it's for and when it opens, never what's in it; only whoever wrote it ever sees it
 * like that. Open it's the words and a name, nothing else.
 */
export function BirthdayCard({ state, to, from, text, note }: BirthdayCardProps) {
  return (
    <article className="pk-bcard" data-state={state} aria-label={state === "open" ? `Card for ${to}` : `Sealed card for ${to}`}>
      {state === "open" ? (
        <>
          <p className="pk-bcard__text">{text}</p>
          {from && <p className="pk-bcard__from">{from}</p>}
        </>
      ) : (
        <>
          <i className="pk-bcard__seal" aria-hidden="true">
            <Pix name="heart" />
          </i>
          <b>For {to}</b>
          {note && <small>{note}</small>}
        </>
      )}
    </article>
  );
}
