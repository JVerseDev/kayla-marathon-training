import { useState } from "react";
import { PixelItem, PixelStrip, decorStrip } from "../design-system";
import { BuyBar, Button, ItemTile, RibbonDrop, ShelfTabs, ShopCounter, Wallet } from "../design-system/pocket";
import { Demo, PAL } from "./kit";

/** The Corner Shop's parts (plan 5): the counter, the shelves, buying, and ribbons arriving. */
export function ShopParts() {
  const [shelf, setShelf] = useState("wardrobe");
  const [hat, setHat] = useState(true);
  const [sold, setSold] = useState(0);
  const [bought, setBought] = useState(0);
  const [drop, setDrop] = useState(0);
  const [coins, setCoins] = useState(340);
  return (
    <>
      <h3 className="dg-h3">The Corner Shop</h3>
      <div className="dg-grid" data-pk-volume="loud">
        <Demo
          name="ShopCounter"
          rule="A place with a keeper, never a list with a title. An outfit you pick is tried on by your pet; anything else stands on the counter, and hops off to you once it's bought. The keeper greets you once a visit, in one or two short lines, and never pushes."
        >
          <ShopCounter
            says={sold ? "Good choice. Yours now." : hat ? "That one? With that nose? Yes." : "Everyone wants the ball."}
            move={sold ? { anim: "happy", n: sold } : undefined}
            visitor={{ ...PAL, wear: hat ? { head: "beret" } : {} }}
            visitorMove={sold ? { anim: "happy", n: sold } : undefined}
            thing={hat ? undefined : <PixelStrip strip={decorStrip("ty-ball")} scale={2} still />}
            thingKey={`ball ${sold}`}
            gone={!hat && sold > 0}
          />
          <div className="dg-row">
            <Button size="sm" onClick={() => (setHat(true), setSold(0))}>
              Try a hat
            </Button>
            <Button size="sm" onClick={() => (setHat(false), setSold(0))}>
              Pick a ball
            </Button>
            <Button size="sm" variant="coin" onClick={() => setSold(sold + 1)}>
              Buy
            </Button>
          </div>
        </Demo>
        <Demo name="ShelfTabs" rule="Six shelves in one row that slides sideways. The one you're at stays in view. For places in a loud screen; pages use Segmented or the tab bar.">
          <ShelfTabs
            label="Shelves"
            value={shelf}
            onChange={setShelf}
            options={[
              { id: "today", label: "Today", icon: <PixelItem id="gift" scale={1} /> },
              { id: "pantry", label: "Pantry", icon: <PixelItem id="kibble" scale={1} /> },
              { id: "toys", label: "Toys", icon: <PixelItem id="ball" scale={1} /> },
              { id: "wardrobe", label: "Wardrobe", icon: <PixelItem id="hanger" scale={1} /> },
            ]}
          />
        </Demo>
        <Demo
          name="BuyBar and BuyButton"
          rule="What you picked, always right above the tab bar, and only the shelf behind it scrolls. The price is the button: gold for coins, red for ribbons. On sale, the old price is crossed out. Too expensive: the price stays and the bar says how much is missing; a tap makes it shake its head twice, never red."
        >
          <BuyBar hint="Tap something to see it up close." />
          <BuyBar name="Race visor" about="Head · Race day" price={60} onBuy={() => {}} />
          <BuyBar name="Cabin" about="Wallpaper, floor, rug and something big" price={600} full={800} missing={260} onBuy={() => {}} extra={<Button>Try it</Button>} />
          <BuyBar name="Winged headband" about="Head" price={5} currency="ribbon" onBuy={() => {}} />
          <BuyBar name="Beret" about="Head" owned extra={<Button>Wear it</Button>} />
        </Demo>
        <Demo name="Wallet that opens" rule="In the room it opens the shop; in the shop it opens the wallet. The dot means something earned is waiting to be collected. When the number changes, it counts to the new one.">
          <div className="dg-row">
            <Wallet coins={coins} ribbons={4} count waiting opens="the wallet" onOpen={() => setCoins(coins >= 60 ? coins - 60 : 340)} />
            <span className="dg-note">Tap it: 60 coins go out.</span>
          </div>
        </Demo>
        <Demo name="ItemTile, on sale and just bought" rule="A tag on the corner says one thing: a discount, or how many you have. A thing you just bought hops off its shelf and is set down again as yours, once.">
          <div className="dg-grid dg-grid--tiles">
            <ItemTile name="Cupcake" art={<PixelItem id="cupcake" scale={3} />} price={22} tag="−25%" />
            <ItemTile name="Banana" art={<PixelItem id="banana" scale={3} />} price={8} tag="×3" />
            <ItemTile key={bought} name="Ball" art={<PixelItem id="ball" scale={3} />} price={40} state={bought ? "owned" : "shop"} just={bought > 0} onPick={() => setBought(bought + 1)} />
          </div>
        </Demo>
        <Demo name="RibbonDrop" rule="Ribbons earned since you last looked drop into the room, once on each phone: one ribbon for all of them, how many, and what for. Never who earned more. A tap takes them.">
          <div style={{ position: "relative", height: 220 }}>{drop > 0 && <RibbonDrop key={drop} count={3} why="A full week and two long runs" onDone={() => setDrop(0)} />}</div>
          <Button size="sm" onClick={() => setDrop(drop + 1)}>
            Drop three ribbons
          </Button>
        </Demo>
      </div>
    </>
  );
}
