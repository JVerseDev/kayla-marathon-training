import { Fragment, type ReactNode } from "react";
import { cx } from "../../cx";
import { PixelItem, PixelStrip } from "../../pixel/PixelSprite";
import { decorStrip } from "../../pixel/render";
import { Pix } from "../icons";

/* Visiting friends: the plate that brings them, their Guest Book, and meeting someone new. */

/**
 * The plate on the floor of the room. Empty, it shows a plus; filled, the food stands on it until the next morning.
 * Changing `food` drops the new one in. Its size comes from the room (`scale`), never smaller than a touch target.
 */
export function GuestPlate({ food, scale, onPick, label, disabled }: { food?: string; scale: number; onPick: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" className={cx("pk-plate", !food && "pk-plate--empty")} onClick={onPick} disabled={disabled} aria-label={label}>
      <PixelStrip strip={decorStrip("plate")} scale={scale} />
      {food ? (
        <span key={food} className="pk-plate__food" style={{ bottom: 4 * scale }}>
          <PixelItem id={food} scale={scale} />
        </span>
      ) : (
        <i className="pk-plate__plus" style={{ bottom: 5 * scale }}>
          <Pix name="plus" />
        </i>
      )}
    </button>
  );
}

export interface BookFriend {
  id: string;
  name: string;
  /** The friend's picture. Not met yet, it's shown as a shape only. */
  art: ReactNode;
  /** Not met yet: one hint about it. */
  hint: string;
  met: boolean;
  visits: number;
  /** In the room right now. */
  here?: boolean;
  /** Something about it you haven't looked at yet. */
  isNew?: boolean;
}
/**
 * One page of the Guest Book: up to four friends. Everyone has a place from the start, so you see how many there are to
 * meet. A friend you've met opens its card; a shape only gives its hint.
 */
export function BookPage({ title, friends, onOpen }: { title: string; friends: BookFriend[]; onOpen: (id: string) => void }) {
  return (
    <section className="pk-book" aria-label={title}>
      <div className="pk-book__grid">
        {friends.map((f) =>
          f.met ? (
            <button key={f.id} type="button" className="pk-book__friend" onClick={() => onOpen(f.id)} aria-label={`${f.name}, ${f.visits === 1 ? "1 visit" : `${f.visits} visits`}${f.isNew ? ", new" : ""}`}>
              {f.isNew && <i className="pk-item__tag">NEW</i>}
              <span className="pk-book__art">{f.art}</span>
              <b>{f.name}</b>
              <small>{f.here ? "Here right now" : f.visits === 1 ? "1 visit" : `${f.visits} visits`}</small>
            </button>
          ) : (
            <div key={f.id} className="pk-book__friend pk-book__friend--unknown">
              <span className="pk-book__art" aria-hidden="true">
                {f.art}
              </span>
              <b>???</b>
              <small>{f.hint}</small>
            </div>
          ),
        )}
      </div>
    </section>
  );
}

/**
 * Meeting someone for the first time, once on each phone: a shape fills with color from the feet up, then the name is
 * typed. The button is there from the start, so nobody has to wait for it.
 */
export function NewFriend({ name, what, art, line, action }: { name: string; what: string; art: ReactNode; /** Two lines when two came together. */ line: string | string[]; action: ReactNode }) {
  const lines = [line].flat();
  const words = name.split(" ");
  let at = 0;
  return (
    <div className="pk-newfriend">
      <span className="pk-label">{lines.length > 1 ? "Two new friends came by" : "Someone new came by"}</span>
      <div className="pk-newfriend__art">
        <span className="pk-newfriend__shape" aria-hidden="true">
          {art}
        </span>
        <span className="pk-newfriend__color">{art}</span>
      </div>
      <h2 aria-label={name}>
        {words.map((word, w) => (
          <Fragment key={w}>
            {w > 0 && " "}
            <b aria-hidden="true">
              {[...word].map((c, i) => (
                <span key={i} style={{ animationDelay: `calc(var(--pk-t-reveal) + ${at++} * var(--pk-t-type))` }}>
                  {c}
                </span>
              ))}
            </b>
          </Fragment>
        ))}
      </h2>
      <p className="pk-newfriend__what">{what}</p>
      {lines.map((text) => (
        <p key={text} className="pk-newfriend__line">
          “{text}”
        </p>
      ))}
      <div className="pk-newfriend__action">{action}</div>
    </div>
  );
}
