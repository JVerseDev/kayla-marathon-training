import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "../../cx";
import { PixelItem, PixelSprite, PixelStrip } from "../../pixel/PixelSprite";
import type { PetLook } from "../../pixel/compose";
import { lengthOf, type AnimId } from "../../pixel/motion";
import { customStrip } from "../../pixel/render";
import { COUNTER_H, COUNTER_Y, SHOP_FEET, SHOP_H, drawCounter, drawShop } from "../../pixel/shop";
import { SPRITE_H, SPRITE_TOP, SPRITE_W } from "../../pixel/species";
import { Pix } from "../icons";
import { Button } from "./Controls";
import { PriceTag, SpeechBubble } from "./Game";

/* The Corner Shop's own parts. Loud, like everything in the game. */

const FEET = SPRITE_TOP + 42;
/** Who runs the shop: an alpaca in a straw hat, with the shop's apron on, so nobody takes it for your own pet. */
export const KEEPER: PetLook = { species: "alpaca", stage: "adult", wear: { head: "straw", body: "apron" } };

export interface ShopCounterProps {
  /** What the keeper says: one or two short lines. */
  says: ReactNode;
  /** A new number plays a movement once: a hello, a thank-you. */
  move?: { anim: AnimId; n: number };
  /** Your pet, in front of the counter, wearing what it tries on. */
  visitor?: PetLook;
  visitorMove?: { anim: AnimId; n: number };
  /** The thing you picked, on the counter. `gone`: it was just bought, and hops off to you. */
  thing?: ReactNode;
  thingKey?: string;
  gone?: boolean;
  paused?: boolean;
}

/** Plays `move` once, then goes back to standing. */
function useOnce(look: PetLook | undefined, move?: { anim: AnimId; n: number }): { anim: AnimId; take: number } {
  const [now, setNow] = useState(move);
  const key = look && `${look.species} ${look.stage}`;
  useEffect(() => {
    if (!move || !look) return;
    setNow(move);
    const t = window.setTimeout(() => setNow(undefined), lengthOf(look, move.anim));
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [move?.n, key]);
  return { anim: now?.anim ?? "idle", take: now?.n ?? 0 };
}

/** The shop front: the keeper behind the counter, your pet before it. As wide as its place; every art pixel stays square. */
export function ShopCounter({ says, move, visitor, visitorMove, thing, thingKey, gone, paused }: ShopCounterProps) {
  const box = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(343);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const s = 2;
  const w = Math.ceil(width / s);
  const counter = Math.min(w - 46, 130);
  const keeper = useOnce(KEEPER, move);
  const guest = useOnce(visitor, visitorMove);
  const at = (x: number, feet: number): CSSProperties => ({ left: (x - SPRITE_W / 2) * s, top: (feet - FEET) * s, width: SPRITE_W * s, height: SPRITE_H * s });
  return (
    <section ref={box} className="pk-shop" data-paused={paused || undefined} style={{ "--_h": `${SHOP_H * s}px` } as CSSProperties}>
      <div className="pk-shop__scene">
        <PixelStrip strip={customStrip(`shop ${w}`, 0, () => [drawShop(w)])} scale={s} still />
        <span className="pk-shop__who" style={at(27, SHOP_FEET.keeper)}>
          <PixelSprite look={KEEPER} anim={keeper.anim} take={keeper.take} scale={s} label="The shopkeeper, an alpaca in a straw hat" />
        </span>
        <PixelStrip className="pk-shop__counter" strip={customStrip(`counter ${counter}`, 0, () => [drawCounter(counter)])} scale={s} still style={{ top: (COUNTER_Y - 1) * s, height: (COUNTER_H + 1) * s }} />
        {thing && (
          <span key={thingKey} className={cx("pk-shop__thing", gone && "is-gone")} style={{ left: (counter - 26) * s, bottom: (COUNTER_H - 3) * s }} aria-hidden="true">
            {thing}
          </span>
        )}
        {visitor && (
          <span className="pk-shop__who" style={at(w - 23, SHOP_FEET.visitor)}>
            <PixelSprite look={visitor} anim={guest.anim} take={guest.take} scale={s} />
          </span>
        )}
        <div className="pk-shop__says" role="status" key={String(says)}>
          <SpeechBubble>{says}</SpeechBubble>
        </div>
      </div>
    </section>
  );
}

/** The shop's shelves as tabs that slide sideways. The one you're at stays in view. */
export function ShelfTabs<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (id: T) => void; options: Array<{ id: T; label: string; icon?: ReactNode; dot?: boolean }> }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [value]);
  return (
    <div className="pk-shelves" role="group" aria-label={label} ref={row}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.icon}
          {o.label}
          {o.dot && <i aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

export interface BuyButtonProps {
  price: number;
  currency?: "coin" | "ribbon";
  /** What it costs on another day. */
  full?: number;
  /** How many coins or ribbons are missing. The price stays, and it shakes its head twice when you tap it. */
  missing?: number;
  onBuy: () => void;
  /** Tapped without having enough. */
  onShort?: () => void;
  size?: "sm" | "md";
}
/** The price is the button. Can't be afforded yet: it stays, turns pale, and shakes its head. */
export function BuyButton({ price, currency = "coin", full, missing = 0, onBuy, onShort, size = "md" }: BuyButtonProps) {
  const [no, setNo] = useState(0);
  useEffect(() => setNo(0), [price, currency]);
  return (
    <span key={no} className={cx("pk-buy", no > 0 && "pk-shakes")}>
      <Button
        variant="coin"
        size={size}
        aria-disabled={missing > 0 || undefined}
        className={cx(currency === "ribbon" && "pk-btn--ribbon", missing > 0 && "is-short")}
        icon={currency === "coin" ? <PixelItem id="coin" scale={1} /> : <Pix name="ribbon" />}
        aria-label={`Buy for ${price} ${currency === "coin" ? "coins" : "ribbons"}${missing > 0 ? `. ${missing} missing` : ""}`}
        onClick={() => {
          if (missing <= 0) return onBuy();
          setNo((n) => n + 1);
          onShort?.();
        }}
      >
        {full && <s>{full.toLocaleString()}</s>}
        {price.toLocaleString()}
      </Button>
    </span>
  );
}

export interface BuyBarProps extends Partial<Omit<BuyButtonProps, "size">> {
  /** Nothing picked yet: the bar says what to do. */
  hint?: ReactNode;
  name?: string;
  about?: ReactNode;
  /** A second thing to do with it: see it in the room, put it on. */
  extra?: ReactNode;
  /** It's yours already: `extra` is all there is to do. */
  owned?: boolean;
}

/** What you picked and what it costs, always by your thumb. */
export function BuyBar({ hint, name, about, extra, owned, price, onBuy, missing = 0, currency = "coin", ...rest }: BuyBarProps) {
  if (!name) return <div className="pk-buybar pk-buybar--empty">{hint}</div>;
  return (
    <div className="pk-buybar">
      <div className="pk-buybar__what" aria-live="polite">
        <b>{name}</b>
        <small>{missing > 0 && !owned ? `${missing.toLocaleString()} to go` : about}</small>
      </div>
      {extra}
      {owned ? <PriceTag state="owned" /> : onBuy && price !== undefined && <BuyButton key={name} price={price} currency={currency} missing={missing} onBuy={onBuy} {...rest} />}
    </div>
  );
}

/**
 * Ribbons that were earned since you last looked drop into the room, once on each phone. A tap takes them right away.
 * Put it inside a `position: relative` box.
 */
export function RibbonDrop({ count, why, onDone }: { count: number; why: ReactNode; onDone: () => void }) {
  return (
    <button type="button" className="pk-ribbons" onClick={onDone} aria-label={`${count} new ${count === 1 ? "ribbon" : "ribbons"}. Take ${count === 1 ? "it" : "them"}`}>
      <span className="pk-ribbons__fall">
        <Pix name="ribbon" scale={4} />
      </span>
      <span className="pk-ribbons__card">
        <b>
          +{count} {count === 1 ? "ribbon" : "ribbons"}
        </b>
        <small>{why}</small>
      </span>
    </button>
  );
}
