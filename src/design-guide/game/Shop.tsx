import { useState, type ReactNode } from "react";
import { PET_CROP, PixelItem, PixelSprite, PixelStrip } from "../../design-system";
import { ACCESSORIES, DECOR, FOODS, THEMES } from "../../data/petCatalog";
import { play } from "../../state/sound";
import { Button, Chip, DataTable, ItemTile, Panel, Pix, PriceTag, SpeechBubble, Wallet } from "../../design-system/pocket";
import { PAL, Section, WHO } from "../kit";
import { TOYS } from "./data";
import { swatchStrip, toySize, toyStrip } from "./sketches";

/* The Corner Shop, and the two currencies. */

interface Good {
  id: string;
  name: string;
  art: ReactNode;
  price: number;
  currency?: "ribbon";
  hint?: string;
}
const food = (id: string): Good => {
  const f = FOODS.find((x) => x.id === id)!;
  return { id, name: f.name, price: f.price, art: <PixelItem id={id} scale={2} /> };
};
const wear = (id: string): Good => {
  const a = ACCESSORIES.find((x) => x.id === id)!;
  return { id, name: a.name, price: a.price!, art: <PixelSprite look={{ ...PAL, wear: { [a.slot]: id } }} still scale={1} crop={PET_CROP} style={{ zoom: 1.4 }} /> };
};
const toy = (id: string): Good => {
  const t = TOYS.find((x) => x.id === id)!;
  return { id, name: t.name, price: t.price, currency: t.currency, art: <PixelStrip strip={toyStrip(id)} scale={toySize(id).w > 32 ? 1 : 2} /> };
};
const surface = (id: string, name?: string, price?: number): Good => {
  const d = DECOR.find((x) => x.id === id) ?? THEMES.find((x) => x.id === id);
  return { id, name: name ?? d!.name, price: price ?? d!.price!, art: <PixelStrip strip={swatchStrip(id)} scale={2} /> };
};

const SHELVES: Array<{ id: string; name: string; line: string; changes: string; goods: Good[] }> = [
  { id: "pantry", name: "Pantry", line: "Friends can smell this from three streets away.", changes: "The pet's food and guest food. Regional foods arrive with stops on the road.", goods: [...["apple", "banana", "biscuit", "corn", "bamboo", "smoothie", "cupcake"].map(food), { ...food("pancakes"), name: "Sourdough", hint: "Redwoods" }] },
  { id: "toys", name: "Toys and furniture", line: "The box is just a box. Everyone wants the box.", changes: "What goes on the room's spots. New things arrive with stops on the road.", goods: TOYS.filter((t) => !t.currency).map((t) => toy(t.id)) },
  { id: "wear", name: "Wardrobe", line: "That color? With that nose? Yes.", changes: "All 45 outfits, by kind or by set.", goods: ["yuzu", "visor", "bowtie", "glasses", "beanie", "party", "sunnies", "headphones"].map(wear) },
  { id: "home", name: "Home", line: "The yard has a tree. I'm only saying.", changes: "Wallpaper, floors, rugs, lights, whole-room themes, and the yard.", goods: [surface("wp-stripe"), surface("wp-dots"), surface("wp-stars"), surface("fl-checker"), surface("th-cabin", "Cabin theme"), surface("th-space", "Space theme"), surface("yard", "The yard", 2400)] },
  { id: "ribbon", name: "Ribbon shelf", line: "These you can't buy with coins. You ran for these.", changes: "Rare things: four at first, one more each month from January to June. Paid with ribbons only.", goods: [toy("umbrella"), toy("lantern"), { id: "gold", name: "Gold shell", price: 12, currency: "ribbon", art: <span className="gp-shell" /> }, { id: "picnic", name: "Picnic set", price: 8, currency: "ribbon", art: <PixelItem id="pancakes" scale={2} /> }] },
];

export function Shop() {
  const [shelf, setShelf] = useState(SHELVES[1]);
  const [pick, setPick] = useState<string | null>("box");
  const [mine, setMine] = useState<string[]>(["ball"]);
  const [purse, setPurse] = useState({ coin: 340, ribbon: 5 });
  const [bump, setBump] = useState<"coins" | "ribbons">();
  const good = shelf.goods.find((g) => g.id === pick && !g.hint);
  const short = good && purse[good.currency ?? "coin"] < good.price;
  const owned = good && mine.includes(good.id);
  const buy = () => {
    if (!good) return;
    const c = good.currency ?? "coin";
    setPurse({ ...purse, [c]: purse[c] - good.price });
    setBump(c === "coin" ? "coins" : "ribbons");
    if (shelf.id !== "pantry") setMine([...mine, good.id]);
    play("buy", { who: WHO });
  };
  return (
    <Section id="g-shop" title="The Corner Shop" lede="A place with a keeper, not a list. Pick a shelf, pick something, buy it.">
      <div className="gp-shop" data-pk-volume="loud">
        <div className="gp-shop__sign">
          <span>The Corner Shop</span>
          <Wallet coins={purse.coin} ribbons={purse.ribbon} bump={bump} />
        </div>
        <div className="gp-shop__awning" aria-hidden="true" />
        <div className="gp-shop__counter">
          <PixelSprite look={{ species: "alpaca", stage: "adult", wear: { head: "straw" } }} anim="idle" scale={2} crop={PET_CROP} label="The shopkeeper, an alpaca in a straw hat" />
          <span key={shelf.id} className="pk-pop">
            <SpeechBubble>{shelf.line}</SpeechBubble>
          </span>
        </div>
        <div className="gp-shop__shelves">
          <div className="dg-row">
            {SHELVES.map((s) => (
              <Chip key={s.id} selected={s.id === shelf.id} onClick={() => (setShelf(s), setPick(s.goods[0].id))}>
                {s.name}
              </Chip>
            ))}
          </div>
          <p className="dg-note">{shelf.changes}</p>
          <div className="dg-grid gp-goods">
            {shelf.goods.map((g) => (
              <ItemTile
                key={g.id}
                name={g.name}
                art={g.art}
                price={g.price}
                currency={g.currency}
                hint={g.hint}
                state={g.hint ? "locked" : mine.includes(g.id) ? "owned" : purse[g.currency ?? "coin"] < g.price ? "short" : "shop"}
                selected={g.id === pick}
                onPick={() => setPick(g.id)}
              />
            ))}
          </div>
          <div className="gp-shop__buy">
            {good ? (
              <>
                <b>{good.name}</b>
                <PriceTag price={good.price} currency={good.currency} state={owned ? "owned" : short ? "short" : "ok"} />
                <Button variant="coin" disabled={short || owned} onClick={buy}>
                  {owned ? "Yours" : short ? "Not enough yet" : "Buy"}
                </Button>
              </>
            ) : (
              <span>Pick something.</span>
            )}
          </div>
        </div>
      </div>
      <p className="dg-note">
        This is the sketch. The real shop is built: open the Pet tab and tap your coins; its parts are under <a href="#game">Game pieces</a>. Prices here are the real ones, the yard's too. The same pantry feeds your pet and the plate for friends.
      </p>
    </Section>
  );
}

const BUDGET = [
  { what: "Every finished week", each: "1 ribbon each, rest days included. After a plan ends: three workouts a week", n: 47 },
  { what: "Every long run", each: "1 ribbon", n: 47 },
  { what: "Every race", each: "5 ribbons", n: 10 },
];
export function Money() {
  return (
    <Section id="g-money" title="Coins and ribbons" lede="Two currencies, so the hard thing pays for the rare things.">
      <div className="dg-grid dg-grid--2" data-pk-volume="loud">
        <Panel title="Coins">
          <PixelItem id="coin" scale={3} />
          <p className="gp-p">Pocket money. From care, games, gifts, quests and visiting friends.</p>
          <p className="gp-p">Buys food, guest food, toys, furniture, outfits, themes and the yard.</p>
        </Panel>
        <Panel title="Ribbons">
          <Pix name="ribbon" scale={3} />
          <p className="gp-p">A medal you can spend. From training only: never from games, steps or care.</p>
          <p className="gp-p">Buys the monthly ribbon shelf: what rare friends ask for, special outfits, shell colors.</p>
        </Panel>
      </div>
      <h3 className="dg-h3">A full season is about 100 ribbons</h3>
      <div className="dg-col">
        {BUDGET.map((b) => (
          <div key={b.what} className="gp-ribbons">
            <div>
              <b>{b.what}</b>
              <small>{b.each}</small>
            </div>
            <span role="img" aria-label={`${b.n} ribbons`}>
              {Array.from({ length: b.n }, (_, i) => (
                <Pix key={i} name="ribbon" />
              ))}
            </span>
            <b>{b.n}</b>
          </div>
        ))}
      </div>
      <p className="dg-note">For both of you together, if every session gets done. The shelf holds 75 ribbons' worth, at 3 to 12 each. In the season test a patchy pair gets six of its ten things.</p>
      <h3 className="dg-h3">What the numbers must do</h3>
      <DataTable
        header={["Target", "In the season test today"]}
        rows={[
          ["Something new within reach every 2 to 3 days", "“Always something within reach” passes"],
          ["One big goal always 2 to 3 weeks away", "Not measured yet"],
          ["A typical pair still has things to buy on race day", "14 things left"],
          ["A patchy pair owns at least half of all things (60% since friends bring coins)", "Passes"],
          ["Fewer than 500 coins lying unclaimed at the end", "Passes: the wallet collects them"],
        ]}
      />
    </Section>
  );
}
