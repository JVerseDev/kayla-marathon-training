import { useState } from "react";
import { PET_CROP, PixelItem, PixelSprite } from "../../design-system";
import { Callout, DataTable, Panel, Pix, Segmented, SpeechBubble, Wallet } from "../../design-system/pocket";
import { PAL, Section } from "../kit";
import "./game.css";
import { Arcade } from "./Arcade";
import { Away, Friends } from "./Friends";
import { Home } from "./Home";
import { Build, Road, Season } from "./Journey";
import { Money, Shop } from "./Shop";

/** GAME.md, shown instead of told. The words and numbers live there; this page draws them. Nothing here is in the app. */

const LOOP: Array<[string, string, string]> = [
  ["shoe", "Train", "Run, rest, walk. Your plan, not extra."],
  ["heart", "It grows", "The pet gets bigger and the road moves on."],
  ["ticket", "Things unlock", "New friends, new goods in the shop."],
  ["ball", "Put things out", "Toys on the spots, food on the plate."],
  ["bell", "Come back", "See who came and what they left."],
  ["coin", "Save up", "For the next thing. Then go train."],
];

const INPUTS = {
  run: { label: "Workout", title: "You finish a planned workout", why: "The hard thing pays for the rare things.", gives: [["heart", "The pet grows"], ["shoe", "The road moves by your miles"], ["ribbon", "A long run or a finished week earns a ribbon"]] },
  steps: { label: "Steps", title: "You walk through your day", why: "Steps are daily and easy, so they pay in small daily surprises.", gives: [["ticket", "Tickets for the Arcade"], ["shoe", "One more road mile at 10,000"], ["gift", "The pet brings home a find: a pebble, a leaf, a bottle cap"]] },
  rest: { label: "Rest", title: "You rest on a rest day", why: "Rest should feel like a reward, not a gap.", gives: [["heart", "The pet grows, the same as for a run"], ["paw", "Shy friends dare to visit"], ["glow", "It counts toward the week's ribbon"]] },
  care: { label: "Care", title: "You feed, cuddle and wash", why: "It keeps your own pet at the center.", gives: [["tummy", "The pet's meters fill"], ["paw", "Friends stay longer with a happy pet"], ["coin", "A few coins"]] },
} as const;

function Overview() {
  const [input, setInput] = useState<keyof typeof INPUTS>("run");
  const now = INPUTS[input];
  return (
    <Section id="g-loop" title="The game, in one picture">
      <div className="dg-hero">
        <div>
          <span className="pk-label">The game plan · plans 1 to 6 are built</span>
          <h1>Your training keeps a small home busy.</h1>
          <p>One pet, the egg Kayla chose, raised by both of you. Around it: a room to fill, friends who come for what you put out, a shop, an arcade, and a road that moves when you do.</p>
        </div>
        <Panel volume="loud" className="dg-hero__pet">
          <SpeechBubble>Someone's at the window!</SpeechBubble>
          <PixelSprite look={PAL} anim="curious" scale={3} crop={PET_CROP} label="Your pet, looking up" />
          <Wallet coins={128} ribbons={3} />
        </Panel>
      </div>

      <h3 className="dg-h3">The loop</h3>
      <ol className="gp-loop" data-pk-volume="loud">
        {LOOP.map(([icon, name, text]) => (
          <li key={name}>
            <span>
              <PixelItem id={icon} scale={2} />
            </span>
            <b>{name}</b>
            <small>{text}</small>
          </li>
        ))}
      </ol>
      <p className="dg-note">About a minute at a time, two or three times a day. Nothing happens to you for staying away, except that nobody new drops by.</p>

      <h3 className="dg-h3">What each thing you do powers</h3>
      <Segmented label="What you do" value={input} onChange={setInput} options={(Object.keys(INPUTS) as Array<keyof typeof INPUTS>).map((id) => ({ id, label: INPUTS[id].label }))} />
      <Panel volume="loud" title={now.title}>
        <div className="gp-gives" key={input}>
          {now.gives.map(([icon, text], i) => (
            <div key={text} className="pk-pop" style={{ animationDelay: `calc(${i * 90}ms / var(--pk-speed))` }}>
              {icon === "ribbon" ? <Pix name="ribbon" scale={2} /> : <PixelItem id={icon} scale={2} />}
              <span>{text}</span>
            </div>
          ))}
        </div>
        <p className="dg-note">{now.why}</p>
      </Panel>

      <h3 className="dg-h3">Why change it: what was wrong before</h3>
      <DataTable
        header={["Finding", "What it means"]}
        rows={[
          ["Half the game has no screen", "34 room pieces, 6 themes, 13 road stops, 10 friends, stickers and quests all have rules, and you can't see any of them"],
          ["The shop runs dry", "Only 18 of 45 outfits are drawn, so there's nothing left to buy by week 6 to 10"],
          ["Coins pile up", "2,960 to 3,905 coins lie unclaimed by the end of a season"],
          ["Games stop being games", "A practiced player gets 8.5 to 10 of 10 coins, every time"],
        ]}
      />
      <Callout icon={<Pix name="info" />}>What stays: one pet, chosen by Kayla. Rest counts like running. Steps never take anything away. The two of you are never compared.</Callout>
    </Section>
  );
}

export const GAME_SECTIONS: Array<[string, string]> = [
  ["g-loop", "The loop"],
  ["g-home", "Home"],
  ["g-friends", "Friends"],
  ["g-away", "Away and back"],
  ["g-shop", "Shop"],
  ["g-money", "Coins and ribbons"],
  ["g-arcade", "Arcade"],
  ["g-road", "Road"],
  ["g-season", "Season"],
  ["g-build", "Build order"],
];

export function GamePlan() {
  return (
    <>
      <Overview />
      <Home />
      <Friends />
      <Away />
      <Shop />
      <Money />
      <Arcade />
      <Road />
      <Season />
      <Build />
    </>
  );
}
