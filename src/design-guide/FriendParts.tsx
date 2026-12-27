import { useState } from "react";
import { PET_CROP, PixelSprite, PixelStrip, customStrip, guestStill, guestStrip, tileStrip } from "../design-system";
import { drawCard } from "../design-system/pixel/road";
import { BookPage, Button, GuestPlate, NewFriend, Postcard, RoadMap, type RoadPlace } from "../design-system/pocket";
import { STOPS } from "../data/petRoad";
import { Demo, PAL } from "./kit";

const Face = ({ id, scale = 2 }: { id: string; scale?: number }) => (
  <span style={{ display: "block", lineHeight: 0 }}>
    <PixelStrip strip={guestStill(id)} scale={scale} />
  </span>
);
const FOODS = [undefined, "kibble", "melon", "sardines"];
/** As far as this many stops, and part of the way to the next. */
export const roadStops = (reached: number, unread: string[] = []) =>
  STOPS.map((s, i) => ({ id: s.id, name: s.name.replace(" Bridge", ""), miles: s.at, reached: i < reached, isNew: i < reached && unread.includes(s.id), art: s.souvenir && <PixelStrip strip={tileStrip(s.souvenir)} scale={1} /> }));
export const Walker = ({ walking, left }: { walking: boolean; left: boolean }) => (
  <span style={{ position: "absolute", bottom: -6, translate: "-50% 0", lineHeight: 0 }}>
    <PixelSprite look={PAL} anim={walking ? "walk" : "idle"} scale={1} crop={PET_CROP} style={left ? { transform: "scaleX(-1)" } : undefined} />
  </span>
);

/** Friends and the road (plan 6): the plate, the Guest Book, meeting someone, the map and its postcards. */
export function FriendParts() {
  const [food, setFood] = useState(1);
  const [meet, setMeet] = useState(0);
  const [note, setNote] = useState("Nobody opened yet.");
  const [trip, setTrip] = useState<{ n: number; from?: RoadPlace }>({ n: 0 });
  const [card, setCard] = useState(0);
  const stop = STOPS[card % STOPS.length];
  return (
    <>
      <h3 className="dg-h3">Friends and the road</h3>
      <div className="dg-grid" data-pk-volume="loud">
        <Demo
          name="GuestPlate"
          rule="The one thing in the room that brings friends. Empty, it shows a plus and asks for nothing: an empty plate is a quiet day, never a loss. Filled, the food stays until the next morning. It sits in the room's own pixels, and its touch target is never under 44px."
        >
          <div className="dg-row dg-row--end" style={{ gap: 32 }}>
            <GuestPlate scale={3} food={FOODS[food]} label="Change the food" onPick={() => setFood((food + 1) % FOODS.length)} />
            <GuestPlate scale={2} label="An empty plate" onPick={() => {}} />
            <GuestPlate scale={2} food="corn" label="While you arrange the room" disabled onPick={() => {}} />
          </div>
          <p className="dg-note">Tap the first one to change the food. The last one can't be tapped: the room is being arranged.</p>
        </Demo>
        <Demo
          name="BookPage"
          rule="One page of the Guest Book, four friends at most. Everyone has a place from the start: a shape and one hint until you've met, never a lock or a number to reach. A friend you know opens its card. NEW means there's something you haven't looked at."
        >
          <BookPage
            title="Neighbors"
            onOpen={(id) => setNote(`Opens ${id}'s card.`)}
            friends={[
              { id: "scout", name: "Scout", art: <Face id="scout" />, hint: "", met: true, visits: 4, here: true },
              { id: "raccoon", name: "Bandit", art: <Face id="raccoon" />, hint: "", met: true, visits: 5, isNew: true },
              { id: "quail", name: "Pip", art: <Face id="quail" />, hint: "", met: true, visits: 1 },
              { id: "bear", name: "Maple", art: <Face id="bear" />, hint: "Follows picnics around a very clear lake.", met: false, visits: 0 },
            ]}
          />
          <p className="dg-note">{note}</p>
        </Demo>
        <Demo
          name="NewFriend"
          rule="Meeting someone, once on each phone, in a dialog. The shape fills with color from the feet up, then the name is typed. The button is there from the start, so nobody has to wait. One friend at a time, or two who came together, each with a line; never over another pop-up."
        >
          <NewFriend
            key={meet}
            name={["Maple", "Tubs", "Horang and Kkachi"][meet % 3]}
            what={["The bear cub", "The capybara", "The tiger king and the magpie chef"][meet % 3]}
            art={meet % 3 === 2 ? <span style={{ display: "flex" }}>{["horang", "kkachi"].map((id) => <Face key={id} id={id} />)}</span> : <Face id={["bear", "tubs"][meet % 3]} scale={3} />}
            line={["Is that snack… spoken for?", "Is the pool heated? It's fine either way.", ["Taste first. Argue later.", "One more bowl. That is an order."]][meet % 3]}
            action={
              <Button block onClick={() => setMeet(meet + 1)}>
                Meet the next one
              </Button>
            }
          />
        </Demo>
        <Demo
          name="Postcard, both sides"
          rule="From a stop on the road. The picture first, then it turns to the note by itself, and from then on with every tap. Notes are the pet's own words, two short sentences at most. Without a picture it's one short card, for when the pet is away."
        >
          <Postcard key={card} from="Love, Biscuit" title={stop.name} front={<PixelStrip strip={customStrip(`card:${stop.id}`, 0, () => [drawCard(stop.id)])} scale={2} />}>
            {stop.note}
          </Postcard>
          <div className="dg-row">
            <Button size="sm" onClick={() => setCard(card + 1)}>
              Next stop
            </Button>
          </div>
        </Demo>
        <Demo
          name="RoadMap"
          rule="A tall map that opens where the pet is and scrolls by itself, inside the page. The pet walks what's new since you last looked, three seconds at most, and the map follows until you touch it. A stop you've reached is a button with its souvenir; one ahead only says its name and how far it is. It says miles you ran together, never who ran more."
        >
          <div className="dg-road">
            <RoadMap key={trip.n} stops={roadStops(trip.n ? 6 : 4, ["mendocino"])} at={trip.n ? { leg: 6, part: 0.4 } : { leg: 4, part: 0.5 }} from={trip.from} onOpen={() => {}}>
              {(walking, left) => <Walker walking={walking} left={left} />}
            </RoadMap>
          </div>
          <div className="dg-row">
            <Button size="sm" onClick={() => setTrip({ n: trip.n + 1, from: { leg: 4, part: 0.5 } })}>
              Walk 200 miles
            </Button>
          </div>
        </Demo>
        <Demo name="Friends in the room" rule="Drawn in the room's own pixels, facing right. Each has four loops: standing, walking, playing and resting, and a wave when you tap it. Neighbors use the eight pets' bodies with something of their own on; road friends have their own.">
          <div className="dg-row dg-row--end">
            {(["stand", "walk", "play", "rest", "wave"] as const).map((a) => (
              <span key={a} className="dg-icon">
                <PixelStrip strip={guestStrip("bear", a)} scale={2} />
                {a}
              </span>
            ))}
          </div>
        </Demo>
      </div>
    </>
  );
}
