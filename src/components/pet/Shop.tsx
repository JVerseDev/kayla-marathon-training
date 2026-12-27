import { useEffect, useMemo, useRef, useState } from "react";
import { PixelItem, PixelStrip, tileStrip, type AnimId, type PetLook, type Slot } from "../../design-system";
import { BuyBar, Button, Chip, IconButton, ItemTile, Pix, ShelfTabs, ShopCounter, Wallet } from "../../design-system/pocket";
import { accessoryById, decorById } from "../../data/petCatalog";
import { TOYS } from "../../data/petToys";
import { KEEPER_LINES, type KeeperTopic } from "../../data/shopLines";
import { isNamed, seeded, type PetState, type World } from "../../lib/pet";
import { SHELVES, goodOf, missingFor, shelf, type Good, type ShelfId } from "../../lib/shop";
import { buyThing, petDo, tradeFor } from "../../state/pet";
import { play } from "../../state/sound";
import { GoodArt, PieceArt } from "./GoodArt";
import { layTheme, placeFor } from "./Decorate";
import { lookOf } from "./look";
import { WalletSheet } from "./WalletSheet";

const ICON: Record<ShelfId, React.ReactNode> = {
  today: <PixelItem id="gift" scale={1} />,
  pantry: <PixelItem id="kibble" scale={1} />,
  toys: <PixelItem id="ball" scale={1} />,
  wardrobe: <PixelItem id="hanger" scale={1} />,
  home: <PixelStrip strip={tileStrip("sh-plant")} scale={1} />,
  ribbons: <Pix name="ribbon" />,
};

export interface ShopProps {
  world: World;
  state: PetState;
  today: string;
  /** The shelf it opens at. */
  start?: ShelfId;
  onBack: () => void;
  /** Look at a piece of the room where it would go: Decorate opens with it being tried. Left out while there's no room to go to. */
  onSee?: (id: string) => void;
  paused?: boolean;
  /** Something earned can be collected. */
  waiting: boolean;
}

/** The Corner Shop. Fills the Pet tab like Home does: only the shelf scrolls, and what you picked stays by your thumb. */
export function Shop({ world, state, today, start = "today", onBack, onSee, paused, waiting }: ShopProps) {
  const look = lookOf(world.pet, state);
  const who = { species: look.species, stage: look.stage };
  const egg = state.stage === "egg";
  const away = state.awayAt !== undefined;
  const [at, setAt] = useState<ShelfId>(start);
  /** One kind on this shelf, or everything. In the wardrobe also "by set". */
  const [only, setOnly] = useState<string | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [just, setJust] = useState<{ id: string; n: number } | null>(null);
  const [purse, setPurse] = useState(false);
  const n = useRef(1);
  const line = (topic: KeeperTopic) => {
    const list = KEEPER_LINES[topic];
    return list[Math.floor(seeded(`${topic} ${today} ${n.current}`) * list.length)];
  };
  const [says, setSays] = useState(() => line(egg ? "egg" : look.species === "alpaca" ? "kin" : "hello"));
  const [move, setMove] = useState<{ anim: AnimId; n: number }>({ anim: "happy", n: 1 });
  const [guest, setGuest] = useState<{ anim: AnimId; n: number } | undefined>();
  const talk = (topic: KeeperTopic, anim?: AnimId) => {
    n.current++;
    setSays(line(topic));
    if (anim) setMove({ anim, n: n.current });
  };

  // Tapping the Pet tab from in here goes back to the room, like leaving a shop.
  const back = useRef(onBack);
  back.current = onBack;
  useEffect(() => {
    const go = (e: MouseEvent) => (e.target as Element).closest?.('a[href="#pet"]') && back.current();
    document.addEventListener("click", go);
    return () => document.removeEventListener("click", go);
  }, []);

  const sections = useMemo(
    () => shelf(at, state, today, look.species, at === "wardrobe" && only === "sets" ? "set" : "kind").filter((s) => !(egg && s.id === "care")),
    [at, only, state, today, look.species, egg],
  );
  const filters = at === "wardrobe" || at === "home" || at === "toys";
  const shown = filters && only && only !== "sets" ? sections.filter((s) => s.id === only) : sections;
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: 0 });
    // On a short phone the whole shop scrolls (home.css): the new shelf starts right under the tabs.
    const shop = list.current?.parentElement;
    const tabs = shop?.querySelector<HTMLElement>(".pk-shelves");
    if (shop && tabs && shop.scrollTop > 0) shop.scrollTo({ top: list.current!.offsetTop - tabs.offsetHeight - shop.offsetTop });
  }, [at, only]);

  const good = id ? goodOf(id, state, today, look.species) : undefined;
  const outfit = good?.kind === "outfit" ? accessoryById(good.id) : undefined;
  const missing = good ? missingFor(good, state) : 0;
  const booked = good?.kind === "sitter" && state.sitterUntil;

  const pick = (g: Good) => {
    setJust(null);
    if (g.id === id) return setId(null);
    setId(g.id);
    talk(g.owned ? "owned" : g.currency === "ribbon" ? (g.kind === "shell" ? "shell" : "ribbon") : g.kind === "piece" && TOYS[g.id] ? "toy" : g.kind);
    if (g.kind === "outfit" && !away) {
      play("wear", { who });
      setGuest({ anim: "proud", n: n.current });
    }
  };
  const buy = () => {
    if (!good) return;
    if (good.kind === "sitter") petDo("sitter");
    else if (good.currency === "ribbon") tradeFor(good.id);
    else buyThing(good.id, good.price);
    if (outfit) petDo("equip", `${outfit.slot}:${outfit.id}`);
    play(good.kind === "sitter" ? "bell" : "buy", { who });
    talk("bought", "happy");
    setJust({ id: good.id, n: n.current });
    setGuest({ anim: "happy", n: n.current });
  };
  const short = () => {
    play("nope", { who });
    talk("short", "look");
  };

  /** What there is to do with it besides buying. */
  const extra = () => {
    if (!good) return;
    if (outfit && good.owned) {
      const on = state.wear[outfit.slot] === outfit.id;
      const wear = () => {
        play(on ? "takeOff" : "wear", { who });
        petDo("equip", `${outfit.slot}:${on ? "" : outfit.id}`);
      };
      return <Button onClick={wear}>{on ? "Take off" : "Wear it"}</Button>;
    }
    if (!onSee) return;
    if (good.kind === "theme" && good.owned)
      return (
        <Button
          onClick={() => {
            layTheme(good.id);
            play("wear", { who });
            onBack();
          }}
        >
          Use it
        </Button>
      );
    if (good.kind === "piece" && good.owned) {
      const here = Object.values(state.room).includes(good.id);
      return (
        <Button
          onClick={() => {
            if (!here) {
              petDo("place", `${placeFor(state.room, decorById(good.id)!, "room", state.yard.mine)}:${good.id}`);
              play("wear", { who });
            }
            onSee(good.id);
          }}
        >
          {here ? "See it" : "Place it"}
        </Button>
      );
    }
    if (good.kind === "yard") return <Button onClick={() => onSee(good.id)}>{good.owned ? "Go out" : "See it"}</Button>;
    if (good.kind === "piece" || good.kind === "theme")
      return (
        <Button aria-label={`See the ${good.name.toLowerCase()} in the room`} onClick={() => onSee(good.id)}>
          Try it
        </Button>
      );
  };

  const wear = { ...look.wear, ...(outfit && !good?.owned ? { [outfit.slot as Slot]: outfit.id } : {}) };
  // An egg can't wear anything yet: what you pick shows on the junior it will be.
  const visitor: PetLook | undefined = away ? undefined : egg && outfit ? { species: look.species, stage: "junior", wear: { [outfit.slot]: outfit.id } } : { ...look, mud: false, wear };
  const onCounter = good && !outfit ? good : undefined;

  const tile = (g: Good) => {
    const off = missingFor(g, state) > 0 && !g.owned;
    return (
      <ItemTile
        key={g.id}
        name={g.name}
        art={<GoodArt good={g} look={look} />}
        price={g.price}
        currency={g.currency}
        state={g.kind === "outfit" && g.owned && Object.values(state.wear).includes(g.id) ? "on" : g.owned ? "owned" : off ? "short" : "shop"}
        tag={g.full && !g.owned ? "−25%" : g.kind === "food" && state.pantry[g.id] ? `×${state.pantry[g.id]}` : undefined}
        note={g.kind === "sitter" && state.sitterUntil ? "Booked" : undefined}
        selected={g.id === id}
        just={just?.id === g.id && g.owned}
        onPick={() => pick(g)}
      />
    );
  };

  return (
    <div className="home__main shop pk-screen" data-pk-volume="loud">
      <header className="shop__top">
        <IconButton label={isNamed(world.pet) ? `Back to ${world.pet.name}` : "Back to the room"} onClick={onBack}>
          <Pix name="prev" />
        </IconButton>
        <h1>The Corner Shop</h1>
        <Wallet coins={state.coins} ribbons={state.ribbons} count waiting={waiting} opens="the wallet" onOpen={() => setPurse(true)} />
      </header>
      <ShopCounter
        says={says}
        move={move}
        visitor={visitor}
        visitorMove={guest}
        thing={onCounter && (onCounter.kind === "piece" ? <PieceArt id={onCounter.id} /> : <GoodArt good={onCounter} look={look} />)}
        thingKey={onCounter && `${onCounter.id} ${just?.id === onCounter.id ? just.n : ""}`}
        gone={!!onCounter && just?.id === onCounter.id}
        paused={paused || purse}
      />
      <ShelfTabs
        label="Shelves"
        value={at}
        onChange={(s) => {
          setAt(s);
          setOnly(null);
          setId(null);
          setJust(null);
        }}
        options={SHELVES.map((s) => ({ id: s.id, label: s.name, icon: ICON[s.id] }))}
      />
      <div className="shop__shelf" ref={list} tabIndex={-1}>
        {filters && (
          <div className="shop__kinds">
            <Chip selected={!only} onClick={() => setOnly(null)}>
              All
            </Chip>
            {at === "wardrobe" && (
              <Chip selected={only === "sets"} onClick={() => setOnly("sets")}>
                Sets
              </Chip>
            )}
            {(only === "sets" ? shelf(at, state, today, look.species) : sections).map((s) => (
              <Chip key={s.id} selected={only === s.id} onClick={() => setOnly(s.id)}>
                {s.title}
              </Chip>
            ))}
          </div>
        )}
        {shown.map((s) => (
          <section key={s.id} className="shop__part">
            <h2>
              {s.title}
              {s.note && <small>{s.note}</small>}
            </h2>
            <div className="shop__grid">{s.goods.map(tile)}</div>
          </section>
        ))}
        {at === "ribbons" && <p className="home-note">Ribbons come from training only. Tap your wallet to see what earns them.</p>}
      </div>
      <BuyBar
        hint={egg ? "Tap something. It keeps until the egg hatches." : "Tap something to see it up close."}
        name={good?.name}
        about={booked ? `Until ${new Date(state.sitterUntil!).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}` : good?.about}
        price={good?.price}
        currency={good?.currency}
        full={good?.full}
        missing={missing}
        owned={good?.owned}
        onBuy={booked ? undefined : buy}
        onShort={short}
        extra={extra()}
      />
      <WalletSheet open={purse} onClose={() => setPurse(false)} world={world} state={state} today={today} who={who} />
    </div>
  );
}
