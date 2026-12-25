import { useState } from "react";
import { Button, Chip, Icon, PET_CROP, PixelItem, PixelSprite, Sheet, TextField, artCrop, cx, type PetLook } from "../../design-system";
import { ACCESSORIES, FOODS, KIBBLE, SITTER, SLOT_LABEL, foodById, speciesInfo, type Accessory, type Food } from "../../data/petCatalog";
import { ACCESSORY_ART } from "../../design-system/pixel/accessories";
import { ITEM_ART } from "../../design-system/pixel/items";
import { dailySpecials, type PetState } from "../../lib/pet";
import { petDo, renamePet } from "../../state/pet";
import { play } from "../../state/sound";

const Coins = ({ n }: { n: number }) => (
  <span className="pet-coins">
    <PixelItem id="coin" scale={1} /> {n}
  </span>
);

/* ---------- food tray ---------- */

export function FeedSheet({ open, onClose, state, look, kibble, onFeed, onShop }: { open: boolean; onClose: () => void; state: PetState; look: PetLook; kibble: boolean; onFeed: (f: Food) => void; onShop: () => void }) {
  const fav = speciesInfo(look.species).favorite;
  const pantry = Object.entries(state.pantry).filter(([, n]) => n > 0);
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Snack time" label="Feed your pet">
      <div className="pet-grid">
        <button type="button" className="pet-tile" disabled={!kibble} onClick={() => onFeed(KIBBLE)}>
          <PixelItem id="kibble" scale={3} />
          <b>Kibble</b>
          <small>{kibble ? "Free, once a day" : "Back tomorrow"}</small>
        </button>
        {pantry.map(([id, n]) => {
          const f = foodById(id)!;
          return (
            <button type="button" className={cx("pet-tile", id === fav && "pet-tile--fav")} key={id} onClick={() => onFeed(f)}>
              <PixelItem id={id} scale={3} />
              <b>{f.name}</b>
              <small>
                {n} left{id === fav ? " · favorite" : ""}
              </small>
            </button>
          );
        })}
      </div>
      {!pantry.length && <p className="t-secondary">The pantry is empty. Workouts and steps earn coins for snacks.</p>}
      <Button variant="soft" block onClick={onShop}>
        Get more food
      </Button>
    </Sheet>
  );
}

/* ---------- shop ---------- */

type ShopTab = "food" | "outfits" | "care";

export function ShopSheet({ open, onClose, state, look, today, tab: initial = "food" }: { open: boolean; onClose: () => void; state: PetState; look: PetLook; today: string; tab?: ShopTab }) {
  const [tab, setTab] = useState<ShopTab>(initial);
  const [pick, setPick] = useState<Accessory | null>(null);
  const [said, setSaid] = useState("");
  const specials = dailySpecials(today);
  const fav = speciesInfo(look.species).favorite;
  const buy = (id: string, price: number, name: string) => {
    if (state.coins < price) return;
    petDo("buy", id, price);
    play("buy", { who: look });
    setSaid(`Got it: ${name}`);
  };
  const model: PetLook = look.stage === "egg" ? { species: look.species, stage: "junior" } : look;
  // Nothing goes on the shelf before it has been drawn.
  const forSale = ACCESSORIES.filter((a) => a.price && ACCESSORY_ART[a.id]);
  const price = (a: Accessory) => specials[a.id] ?? a.price!;
  // Specials first, then cheapest.
  const outfits = [...forSale].sort((a, b) => Number(!!specials[b.id]) - Number(!!specials[a.id]) || a.price! - b.price!);

  return (
    <Sheet open={open} onClose={onClose} eyebrow="Pet shop" label="Pet shop" actions={<Coins n={state.coins} />}>
      <div className="chips">
        {(["food", "outfits", "care"] as const).map((t) => (
          <Chip key={t} selected={tab === t} onClick={() => setTab(t)}>
            {t === "food" ? "Food" : t === "outfits" ? "Outfits" : "Care"}
          </Chip>
        ))}
        <span className="pet-said" role="status">
          {said}
        </span>
      </div>

      {tab === "food" && (
        <div className="pet-grid">
          {FOODS.filter((f) => ITEM_ART[f.id]).sort((a, b) => Number(b.id === fav) - Number(a.id === fav)).map((f) => (
            <button type="button" className={cx("pet-tile", f.id === fav && "pet-tile--fav")} key={f.id} disabled={state.coins < f.price} onClick={() => buy(f.id, f.price, f.name)}>
              <PixelItem id={f.id} scale={3} />
              <b>{f.name}</b>
              <small>{f.id === fav ? "Favorite!" : `Fills ${f.tummy}%`}</small>
              <Coins n={f.price} />
              {!!state.pantry[f.id] && <em className="pet-tile__count">×{state.pantry[f.id]}</em>}
            </button>
          ))}
        </div>
      )}

      {tab === "outfits" && (
        <>
          {pick && (
            <div className="pet-tryon">
              <PixelSprite look={{ ...model, mud: false, wear: { ...model.wear, [pick.slot]: pick.id } }} anim="happy" scale={3} crop={PET_CROP} />
              <div>
                <b>{pick.name}</b>
                <small className="t-muted">{SLOT_LABEL[pick.slot]}</small>
                {state.owned.has(pick.id) ? (
                  <Button
                    size="sm"
                    variant="soft"
                    onClick={() => {
                      if (look.wear?.[pick.slot] !== pick.id) play("wear", { who: look });
                      petDo("equip", `${pick.slot}:${pick.id}`);
                    }}
                  >
                    {look.wear?.[pick.slot] === pick.id ? "Wearing it" : "Put it on"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={state.coins < price(pick)}
                    onClick={() => {
                      buy(pick.id, price(pick), pick.name);
                      petDo("equip", `${pick.slot}:${pick.id}`);
                    }}
                  >
                    {state.coins < price(pick) ? `${price(pick) - state.coins} coins to go` : `Buy for ${price(pick)}`}
                  </Button>
                )}
              </div>
            </div>
          )}
          <div className="pet-grid">
            {outfits.map((a) => (
              <button type="button" className={cx("pet-tile", pick?.id === a.id && "pet-tile--on")} key={a.id} aria-pressed={pick?.id === a.id} onClick={() => setPick(a)}>
                <PixelSprite look={{ species: model.species, stage: model.stage, radiant: model.radiant, wear: { [a.slot]: a.id } }} scale={2} still crop={TILE_CROP} />
                <b>{a.name}</b>
                {state.owned.has(a.id) ? <small>Yours</small> : <Coins n={price(a)} />}
                {specials[a.id] && !state.owned.has(a.id) && <em className="pet-tile__count">Today −25%</em>}
              </button>
            ))}
          </div>
        </>
      )}

      {tab === "care" && (
        <div className="pet-row">
          <PixelItem id="sitter" scale={3} />
          <div>
            <b>{SITTER.name}</b>
            <small className="t-secondary">
              {state.sitterUntil ? `Looking after everything until ${new Date(state.sitterUntil).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}.` : "Going away or feeling ill? For 7 days nobody gets hungry."}
            </small>
          </div>
          <Button
            size="sm"
            variant="primary"
            disabled={!!state.sitterUntil || state.coins < SITTER.price || look.stage === "egg"}
            onClick={() => {
              petDo("sitter");
              play("bell", { who: look });
            }}
          >
            <Coins n={SITTER.price} />
          </Button>
        </div>
      )}
    </Sheet>
  );
}

/** Whole pet with room for a tall hat, minus the empty edges. */
const TILE_CROP = artCrop(0, -1, 40, 45);

/* ---------- closet ---------- */

export function ClosetSheet({ open, onClose, state, look, onShop }: { open: boolean; onClose: () => void; state: PetState; look: PetLook; onShop: () => void }) {
  const mine = ACCESSORIES.filter((a) => state.owned.has(a.id));
  const toEarn = ACCESSORIES.filter((a) => a.earn && !state.owned.has(a.id));
  const wearing = (a: Accessory) => look.wear?.[a.slot] === a.id;
  const wear = (a: Accessory) => {
    play(wearing(a) ? "takeOff" : "wear", { who: look });
    petDo("equip", `${a.slot}:${wearing(a) ? "" : a.id}`);
  };
  const model = { species: look.species, stage: look.stage === "egg" ? ("junior" as const) : look.stage, radiant: look.radiant };
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Closet" label="Closet">
      <div className="pet-closet__model">
        <PixelSprite look={{ ...look, mud: false }} anim="idle" scale={4} crop={PET_CROP} />
      </div>
      {mine.length ? (
        <div className="pet-grid">
          {mine.map((a) => (
            <button type="button" className={cx("pet-tile", wearing(a) && "pet-tile--on")} key={a.id} aria-pressed={wearing(a)} onClick={() => wear(a)}>
              <PixelSprite look={{ ...model, wear: { [a.slot]: a.id } }} scale={2} still crop={TILE_CROP} />
              <b>{a.name}</b>
              <small>{wearing(a) ? "Tap to take off" : SLOT_LABEL[a.slot]}</small>
            </button>
          ))}
        </div>
      ) : (
        <p className="t-secondary">Nothing here yet. Buy an outfit in the shop, or earn one below.</p>
      )}
      <Button variant="soft" block onClick={onShop}>
        Shop outfits
      </Button>
      {!!toEarn.length && (
        <>
          <span className="t-eyebrow">Can't be bought, only earned</span>
          <ul className="pet-earn">
            {toEarn.map((a) => (
              <li key={a.id}>
                <PixelSprite look={{ ...model, wear: { [a.slot]: a.id } }} scale={1} still crop={PET_CROP} className="pet-earn__art" />
                <span>
                  <b>{a.name}</b>
                  <small className="t-secondary">{a.earn}</small>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}

/* ---------- settings ---------- */

export function RenameForm({ name, onSaved }: { name: string; onSaved: () => void }) {
  const [v, setV] = useState(name);
  const changed = v.trim() && v.trim() !== name;
  return (
    <form
      className="pet-inline"
      onSubmit={(e) => {
        e.preventDefault();
        if (!changed) return;
        renamePet(v);
        onSaved();
      }}
    >
      <TextField label="Pet's name" value={v} maxLength={16} onChange={(e) => setV(e.target.value)} />
      <Button type="submit" variant="soft" disabled={!changed} icon={changed ? null : <Icon.Check />}>
        {changed ? "Save" : "Saved"}
      </Button>
    </form>
  );
}
