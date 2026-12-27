import { useEffect, useRef } from "react";
import type { PetLook, Slot } from "../../design-system";
import { BuyButton, Button, ItemTile, ShelfTabs } from "../../design-system/pocket";
import { ACCESSORIES, SLOTS, SLOT_LABEL, accessoryById } from "../../data/petCatalog";
import type { Who } from "../../data/petSounds";
import type { PetState } from "../../lib/pet";
import { canSell, forSale, goodOf, missingFor } from "../../lib/shop";
import { buyThing, petDo, tradeFor } from "../../state/pet";
import { play } from "../../state/sound";
import { OutfitArt } from "./GoodArt";

/** Dressing the pet: the kind that's picked, and an outfit being tried on before it's yours. */
export interface Dressing {
  slot?: Slot;
  trying?: string;
}
/** The pet with what's being tried on. Nothing is saved. */
export const dressed = (look: PetLook, d: Dressing | null): PetLook => (d?.trying ? { ...look, wear: { ...look.wear, [accessoryById(d.trying)!.slot]: d.trying } } : look);

/**
 * The closet as a tray in the room: the pet stays in view and wears what you tap. Yours first, then what the shop
 * sells (tried on first, the price always shown), then what can only be earned.
 */
export function DressTray({ state, today, look, dress, onChange, onWore, onDone, who }: { state: PetState; today: string; look: PetLook; dress: Dressing; onChange: (d: Dressing) => void; onWore: () => void; onDone: () => void; who: Who }) {
  const { slot, trying } = dress;
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    row.current?.scrollTo({ left: 0 });
  }, [slot]);
  const good = trying ? goodOf(trying, state, today, look.species) : undefined;
  const item = trying ? accessoryById(trying) : undefined;
  const sold = !!trying && forSale(trying, today);
  const missing = good ? missingFor(good, state) : 0;
  const rank = (id: string) => (state.owned.has(id) ? 0 : forSale(id, today) ? 1 : 2);
  const priceOf = (id: string) => goodOf(id, state, today, look.species)?.price ?? 0;
  const list = ACCESSORIES.filter((a) => (!slot || a.slot === slot) && canSell(a.id)).sort((a, b) => rank(a.id) - rank(b.id) || Number(!!a.earn) - Number(!!b.earn) || priceOf(a.id) - priceOf(b.id));

  const wear = (id: string, on: boolean) => {
    petDo("equip", `${accessoryById(id)!.slot}:${on ? id : ""}`);
    play(on ? "wear" : "takeOff", { who });
    if (on) onWore();
  };
  const buy = () => {
    if (!good) return;
    if (good.currency === "ribbon") tradeFor(good.id);
    else buyThing(good.id, good.price);
    petDo("equip", `${item!.slot}:${good.id}`);
    play("buy", { who });
    onChange({ slot });
    onWore();
  };
  const title = !item ? "Tap to try it on" : sold && missing ? `${missing.toLocaleString()} more ${good!.currency === "coin" ? "coins" : missing === 1 ? "ribbon" : "ribbons"}` : sold ? item.name : item.earn;

  return (
    <section className="home-tray pk-screen" data-pk-volume="loud" aria-label="Dress the pet">
      <header className="home-tray__head">
        <div>
          <span className="pk-label">{item ? (sold && !missing ? SLOT_LABEL[item.slot] : item.name) : "Dress"}</span>
          <h2 aria-live="polite">{title}</h2>
        </div>
        {good && sold && <BuyButton size="sm" price={good.price} currency={good.currency} full={good.full} missing={missing} onBuy={buy} onShort={() => play("nope", { who })} />}
        <Button size="sm" onClick={onDone}>
          Done
        </Button>
      </header>
      <div className="home-tray__row" ref={row}>
        {list.map((a) => {
          const mine = state.owned.has(a.id);
          const on = state.wear[a.slot] === a.id;
          const g = mine ? undefined : goodOf(a.id, state, today, look.species);
          const sells = !mine && forSale(a.id, today);
          return (
            <ItemTile
              key={a.id}
              name={a.name}
              art={<OutfitArt id={a.id} look={look} scale={1} />}
              price={g?.price}
              currency={g?.currency}
              state={on ? "on" : mine ? "owned" : sells && missingFor(g!, state) ? "short" : "shop"}
              tag={sells && g!.full ? "−25%" : undefined}
              note={mine ? (on ? "Take off" : undefined) : sells ? undefined : "Earn it"}
              trying={trying === a.id}
              onPick={() => {
                if (mine) {
                  onChange({ slot });
                  wear(a.id, !on);
                } else {
                  onChange({ slot, trying: trying === a.id ? undefined : a.id });
                  if (trying !== a.id) play("wear", { who });
                }
              }}
            />
          );
        })}
      </div>
      <ShelfTabs label="Kinds of outfits" value={slot ?? "all"} onChange={(s) => onChange({ slot: s === "all" ? undefined : (s as Slot) })} options={[{ id: "all", label: "All" }, ...SLOTS.map((s) => ({ id: s as string, label: SLOT_LABEL[s] }))]} />
    </section>
  );
}
