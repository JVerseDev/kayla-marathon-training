import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "../../cx";
import { PixelItem } from "../../pixel/PixelSprite";
import { Pix } from "../icons";
import { CountUp } from "./Data";

/* Game pieces: the pet, the shop, friends and rewards. Always inside a loud part of the screen. */

/** The way into the Corner Shop, over the room: its name, and under it what there is to spend. `waiting` as in `Wallet`. */
export function ShopButton({ coins, waiting, onOpen }: { coins: number; waiting?: boolean; onOpen?: () => void }) {
  return (
    <button type="button" className="pk-shopbtn" onClick={onOpen} aria-label={`Shop. You have ${coins.toLocaleString()} ${coins === 1 ? "coin" : "coins"}.${waiting ? " Something is waiting for you." : ""}`}>
      {waiting && <i className="pk-wallet__dot" />}
      <b>
        <Pix name="shop" />
        Shop
      </b>
      <span>
        <PixelItem id="coin" scale={1} />
        {coins.toLocaleString()}
      </span>
    </button>
  );
}

/**
 * Coins and ribbons. A button: in the shop it says where they come from (`opens`). The way into the shop is `ShopButton`.
 * `bump` makes a number hop when it just changed. `waiting`: something earned is ready to be collected.
 */
export function Wallet({ coins, ribbons, onOpen, bump, opens = "the shop", waiting, count }: { coins: number; ribbons?: number; onOpen?: () => void; bump?: "coins" | "ribbons"; opens?: string; waiting?: boolean; /** Numbers count to their new value after spending or earning. */ count?: boolean }) {
  // What it showed before, so it can count from there.
  const was = useRef({ coins, ribbons });
  const from = was.current;
  useEffect(() => {
    was.current = { coins, ribbons };
  }, [coins, ribbons]);
  return (
    <button type="button" className="pk-wallet" onClick={onOpen} aria-label={`${coins} coins${ribbons !== undefined ? `, ${ribbons} ${ribbons === 1 ? "ribbon" : "ribbons"}` : ""}.${waiting ? " Something is waiting for you." : ""} Open ${opens}`}>
      {waiting && <i className="pk-wallet__dot" />}
      <span>
        <PixelItem id="coin" scale={1} />
        <b key={bump === "coins" ? coins : "c"} className={bump === "coins" ? "is-bump" : undefined}>
          {count ? <CountUp key={coins} value={coins} from={from.coins} format={(n) => Math.round(n).toLocaleString()} /> : coins.toLocaleString()}
        </b>
      </span>
      {ribbons !== undefined && (
        <span>
          <Pix name="ribbon" />
          <b key={bump === "ribbons" ? ribbons : "r"} className={bump === "ribbons" ? "is-bump" : undefined}>
            {count ? <CountUp key={ribbons} value={ribbons} from={from.ribbons} format={(n) => String(Math.round(n))} /> : ribbons}
          </b>
        </span>
      )}
    </button>
  );
}

export type PriceState = "ok" | "short" | "owned" | "free";

/** What something costs. `short` = you can't afford it yet; it still shows the price, never hides it. */
export function PriceTag({ price, currency = "coin", state = "ok" }: { price?: number; currency?: "coin" | "ribbon"; state?: PriceState }) {
  if (state === "owned") return <span className="pk-price pk-price--owned">Yours</span>;
  if (state === "free") return <span className="pk-price pk-price--free">Free</span>;
  return (
    <span className={cx("pk-price", currency === "ribbon" && "pk-price--ribbon", state === "short" && "pk-price--short")}>
      {currency === "coin" ? <PixelItem id="coin" scale={1} /> : <Pix name="ribbon" />}
      {price?.toLocaleString()}
      {state === "short" && <span className="pk-sr">, not enough yet</span>}
    </span>
  );
}

export interface ItemTileProps {
  name: string;
  /** The picture: a `PixelItem` or `PixelSprite`. */
  art: ReactNode;
  price?: number;
  currency?: "coin" | "ribbon";
  /** `locked` shows a silhouette and `hint` says how to unlock it. `on` = worn or placed right now. `wait` = yours, but of no use right now: `note` says why. */
  state?: "shop" | "short" | "owned" | "on" | "locked" | "wait";
  /** Being tried on or tried out in the room, not yet chosen: the tile says so. */
  trying?: boolean;
  /** In place of the price, for things that aren't bought here: "3 left", "Free today". */
  note?: ReactNode;
  hint?: string;
  isNew?: boolean;
  /** A word on the corner in place of "NEW": "−25%". */
  tag?: string;
  /** It was bought a moment ago: it hops, and its "Yours" is stamped on. */
  just?: boolean;
  selected?: boolean;
  onPick?: () => void;
}

/** One thing in the shop, closet or pantry. */
export function ItemTile({ name, art, price, currency, state = "shop", hint, isNew, selected, trying, note, tag, just, onPick }: ItemTileProps) {
  const locked = state === "locked";
  const still = locked || state === "wait";
  return (
    <button type="button" className={cx("pk-item", `pk-item--${state}`, (selected || trying) && "pk-item--selected", trying && "pk-item--trying", just && "pk-item--just")} onClick={still ? undefined : onPick} aria-disabled={still || undefined} aria-pressed={selected || trying || undefined}>
      {(isNew || tag || trying || state === "on") && <span className={cx("pk-item__tag", tag && !trying && state !== "on" && "pk-item__tag--sale")}>{trying ? "TRY" : state === "on" ? "ON" : (tag ?? "NEW")}</span>}
      <span className="pk-item__art">{art}</span>
      <span className="pk-item__name">{locked ? "???" : name}</span>
      {locked ? (
        <span className="pk-price pk-price--free" style={{ background: "none" }}>
          <Pix name="lock" /> {hint}
        </span>
      ) : note ? (
        <span className="pk-price pk-price--free">{note}</span>
      ) : state === "owned" || state === "on" ? (
        <PriceTag state="owned" />
      ) : (
        <PriceTag price={price} currency={currency} state={price === 0 ? "free" : state === "short" ? "short" : "ok"} />
      )}
    </button>
  );
}

/** What the pet or a friend says. Short: one or two lines. */
export function SpeechBubble({ children, tail = "left" }: { children: ReactNode; tail?: "left" | "right" }) {
  return <div className={cx("pk-say pk-stepped", tail === "right" && "pk-say--right")}>{children}</div>;
}

export interface StickerProps {
  name: string;
  /** The finished sticker, rim and all, or only the small thing on it while its place is still empty. */
  art: ReactNode;
  /**
   * `empty`: its place, with what to do. `secret`: a place and nothing else. `loose`: earned, lying on the page until
   * somebody sticks it on. `on`: stuck on.
   */
  state?: "on" | "loose" | "empty" | "secret";
  /** What to do, or how far along. */
  note?: ReactNode;
  /** Somebody else stuck it on since you last looked. */
  isNew?: boolean;
  /** Which way it sits, in degrees. */
  tilt?: number;
  /** It was just stuck on: a new number plays the landing once. `reward` flies off it. */
  landing?: number;
  reward?: ReactNode;
  onOpen?: () => void;
}
/** One place in the Sticker Book. */
export function Sticker({ name, art, state = "on", note, isNew, tilt = -4, landing, reward, onOpen }: StickerProps) {
  const body = (
    <>
      <span className="pk-sticker__spot">
        {state === "secret" ? <i>?</i> : <span key={landing} className={cx("pk-sticker__art", !!landing && "is-landing")}>{art}</span>}
        {isNew && state === "on" && <i className="pk-item__tag">NEW</i>}
        {!!landing && <RewardBurst take={landing} text={reward} />}
      </span>
      <b>{state === "secret" ? "???" : name}</b>
      {state === "loose" ? <em>Stick it on</em> : note && <small>{note}</small>}
    </>
  );
  const look = { className: `pk-sticker pk-sticker--${state}`, style: { "--_tilt": `${tilt}deg` } as CSSProperties };
  if (state === "secret" || !onOpen) return <span {...look}>{body}</span>;
  return (
    <button type="button" {...look} onClick={onOpen}>
      {body}
    </button>
  );
}

/** One page of the Sticker Book: three to six stickers, each a little crooked in its own way. */
export function StickerPage({ title, stickers, onOpen }: { title: string; stickers: Array<Omit<StickerProps, "tilt" | "onOpen"> & { id: string }>; onOpen: (id: string) => void }) {
  return (
    <section className="pk-stickers" aria-label={title}>
      {stickers.map(({ id, ...s }, i) => (
        <Sticker key={id} {...s} tilt={[-5, 4, -3, 5, -4, 3][i % 6]} onOpen={() => onOpen(id)} />
      ))}
    </section>
  );
}

/** One of the week's team quests: what to do, how far along, what it pays. `onOpen`: where you do it. */
export function QuestCard({ icon, title, step, of, reward, action, onOpen }: { icon: ReactNode; title: string; step: number; of: number; reward: ReactNode; action?: ReactNode; onOpen?: () => void }) {
  const done = step >= of;
  const body = (
    <>
      <span className="pk-quest__icon">{icon}</span>
      <span className="pk-quest__body">
        <b>{title}</b>
        <span className="pk-quest__pips" role="img" aria-label={`${Math.min(step, of)} of ${of}`}>
          {Array.from({ length: of }, (_, i) => (
            <i key={i} className={i < step ? "is-on" : undefined} />
          ))}
        </span>
      </span>
      {done && action ? action : reward}
    </>
  );
  if (done || !onOpen) return <div className={cx("pk-quest", done && "pk-quest--done")}>{body}</div>;
  return (
    <button type="button" className="pk-quest" onClick={onOpen}>
      {body}
    </button>
  );
}

export interface TrickTile {
  id: string;
  name: string;
  /** The pet in the middle of it. */
  art: ReactNode;
  /** Not learned yet: when it will be. */
  later?: string;
}
/** What the pet has learned. Tap one and it does it. The ones to come are shapes with the level they come at. */
export function TrickRow({ tricks, onPick, disabled }: { tricks: TrickTile[]; onPick: (id: string) => void; /** Not now: it's asleep, or too hungry. Say why next to it. */ disabled?: boolean }) {
  return (
    <ul className="pk-tricks">
      {tricks.map((t) => (
        <li key={t.id}>
          {t.later ? (
            <span className="pk-trick pk-trick--later">
              <span className="pk-trick__art" aria-hidden="true">
                {t.art}
              </span>
              <span>
                <span className="pk-sr">A trick for later: </span>
                {t.later}
              </span>
            </span>
          ) : (
            <button type="button" className="pk-trick" disabled={disabled} onClick={() => onPick(t.id)}>
              <span className="pk-trick__art">{t.art}</span>
              <span>{t.name}</span>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Points today: who added what. Same type and color for everyone, no bars, no order by points. */
export function Receipt({ lines, total }: { lines: Array<{ what: ReactNode; points: ReactNode }>; total?: { what: ReactNode; points: ReactNode } }) {
  return (
    <div className="pk-receipt">
      {lines.map((l, i) => (
        <div key={i}>
          <span>{l.what}</span>
          <b>{l.points}</b>
        </div>
      ))}
      {total && (
        <div className="is-total">
          <span>{total.what}</span>
          <b>{total.points}</b>
        </div>
      )}
    </div>
  );
}

/** Play tickets left today. */
export function TicketStub({ count }: { count: number }) {
  return (
    <span className={cx("pk-ticket", count === 0 && "pk-ticket--none")}>
      <PixelItem id="ticket" scale={1} />
      <b>{count}</b>
      {count === 1 ? "ticket" : "tickets"}
    </span>
  );
}

/** The pet's stages. Ones not reached yet show as silhouettes, so their looks stay a surprise. */
export function StageTrack({ stages, current }: { stages: Array<{ id: string; label: string; art: ReactNode }>; current: number }) {
  return (
    <div className="pk-stages">
      {stages.map((s, i) => (
        <div key={s.id} className={cx("pk-stages__step", i < current ? "is-done" : i === current ? "is-now" : "is-later")} aria-current={i === current ? "step" : undefined}>
          <span className="pk-stages__dot">{s.art}</span>
          {i > current ? "???" : s.label}
        </div>
      ))}
    </div>
  );
}

/** A friend in the Guest Book. Unknown until met; likes show up one by one as you learn them. */
export function VisitorCard({ name, face, note, likes, visits, unknown, color }: { name: string; face: ReactNode; note?: string; likes?: Array<ReactNode | null>; visits?: number; unknown?: boolean; color?: string }) {
  return (
    <div className={cx("pk-visitor", unknown && "pk-visitor--unknown")} style={{ "--_c": color } as CSSProperties}>
      <span className="pk-visitor__face">{face}</span>
      <div className="pk-visitor__body">
        <b>{unknown ? "???" : name}</b>
        {note && <small>{note}</small>}
        {likes && (
          <div className="pk-visitor__likes" aria-label="Likes">
            {likes.map((l, i) => (
              <span key={i}>{l ?? "?"}</span>
            ))}
            {visits !== undefined && !unknown && <small style={{ marginLeft: 6 }}>{visits === 1 ? "1 visit" : `${visits} visits`}</small>}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * A place in the room where something can go. Shown only while arranging. `blink`: every place shows itself until one is
 * picked. `size="fit"` takes its size from `style` (the place's own box in the room), never smaller than a touch target.
 */
export function SpotMarker({ size = "small", picked, blink, onPick, label, style, children }: { size?: "small" | "large" | "wall" | "fit"; picked?: boolean; blink?: boolean; onPick?: () => void; label: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <button type="button" className={cx("pk-spot", `pk-spot--${size}`, picked && "pk-spot--picked", blink && !picked && "pk-spot--blink", !!children && "pk-spot--filled")} aria-label={label} aria-pressed={picked} onClick={onPick} style={style}>
      {children ?? <Pix name="plus" />}
    </button>
  );
}

/**
 * One of the buttons under the room: a picture, one word, and a count where there's something to count (tickets left).
 * `nudge`: the pet needs this one. `selected`: its tray is open.
 */
export function PadButton({ icon, label, count, nudge, selected, disabled, onClick }: { icon: ReactNode; label: string; count?: ReactNode; nudge?: boolean; selected?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={cx("pk-pad", nudge && "pk-pad--nudge", selected && "pk-pad--on")} aria-pressed={selected} disabled={disabled} onClick={onClick}>
      <span className="pk-pad__icon">{icon}</span>
      <span className="pk-pad__label">{label}</span>
      {count !== undefined && count !== null && <em className="pk-pad__count">{count}</em>}
      {nudge && (
        <i className="pk-pad__dot">
          <span className="pk-sr">, needs you</span>
        </i>
      )}
    </button>
  );
}

/** How long the picture shows before the card turns to its note by itself, in ms. */
const LOOK_FIRST = 1300;
/**
 * Mail from the pet. With `front` it has two sides: the picture first, then it turns to the note on its back by itself, and
 * from then on with every tap. Without `front` it's one short card with a small picture on top.
 */
export function Postcard({ from, children, view, stamp, front, title, onTurn }: { from: string; children: ReactNode; view?: ReactNode; stamp?: ReactNode; front?: ReactNode; title?: string; onTurn?: () => void }) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    if (!front || flipped) return;
    const t = window.setTimeout(() => setFlipped(true), LOOK_FIRST);
    return () => window.clearTimeout(t);
    // Only the first time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const mark = <span className="pk-postcard__stamp">{stamp ?? <PixelItem id="heart" scale={1} />}</span>;
  if (front)
    return (
      <button type="button" className={cx("pk-mail", flipped && "is-flipped")} onClick={() => (setFlipped(!flipped), onTurn?.())} aria-label={`Postcard from ${title}. ${flipped ? "Turn to the picture" : "Turn to the note"}`}>
        <span className="pk-mail__side pk-mail__side--front" aria-hidden={flipped}>
          {front}
          <b>{title}</b>
        </span>
        <span className="pk-mail__side pk-mail__side--back" aria-hidden={!flipped}>
          <span className="pk-mail__note">{children}</span>
          <span className="pk-mail__to">
            {mark}
            <small>{from}</small>
          </span>
        </span>
      </button>
    );
  return (
    <div className="pk-postcard">
      <div className="pk-postcard__view">
        {view}
        {mark}
      </div>
      <div className="pk-postcard__text">
        {children}
        <small>{from}</small>
      </div>
    </div>
  );
}

/**
 * Things fly out of a spot: coins from a chest, hearts from a cuddle. Put it inside a `position: relative` box,
 * and give it a new `take` each time. `text` floats up above it ("+12").
 */
export function RewardBurst({ take, item = "coin", count = 8, text }: { take: number; item?: string; count?: number; text?: ReactNode }) {
  if (!take) return null;
  return (
    <Fragment key={take}>
      <span className="pk-burst" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => {
          // An even fan upward, a little uneven so it doesn't look drawn with a compass.
          const a = Math.PI * (0.12 + (0.76 * (i + 0.5)) / count);
          const r = 46 + ((i * 37) % 30);
          return (
            <span key={i} style={{ "--_x": `${Math.round(-Math.cos(a) * r)}px`, "--_y": `${Math.round(-Math.sin(a) * r)}px`, "--_d": `${i * 28}ms` } as CSSProperties}>
              <PixelItem id={item} scale={1} />
            </span>
          );
        })}
      </span>
      {text && (
        <span className="pk-floater" role="status">
          {text}
        </span>
      )}
    </Fragment>
  );
}
