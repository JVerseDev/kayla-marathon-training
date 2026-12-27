import { useState } from "react";
import { PET_CROP, PixelSprite, PixelStrip, guestStill } from "../design-system";
import type { Species } from "../design-system/notebook/Flower";
import { BuyButton, Button, Chip, GateSign, RoomStage, SceneSwitch, Segmented, YardArt } from "../design-system/pocket";
import { HOME_MIN } from "../design-system/pixel/home";
import { yardLayoutOf } from "../design-system/pixel/yard";
import type { WeatherKind } from "../lib/weather";
import { Demo, PAL } from "./kit";

const KINDS: Species[] = ["rose", "daisy", "tulip", "buttercup", "sprig", "rose", "star"];
const bed = (n: number) => Array.from({ length: n }, (_, i) => ({ key: `w${i}`, kind: KINDS[i % KINDS.length], gold: i % 6 === 5 }));
const OUT = { ybig1: "yd-hammock", ybig2: "yd-sandbox", ytoy1: "yd-pinwheel", ytoy3: "yd-gnome" };
const SKIES: Array<{ id: WeatherKind; label: string }> = [{ id: "clear", label: "Clear" }, { id: "rain", label: "Rain" }, { id: "fog", label: "Fog" }];

/** The yard (plan 9): the picture, the way there, and the sign at the gate. */
export function YardParts() {
  const [weather, setWeather] = useState<WeatherKind>("clear");
  const [night, setNight] = useState(false);
  const [race, setRace] = useState(false);
  const [flowers, setFlowers] = useState(12);
  const [growing, setGrowing] = useState<string[]>([]);
  const [note, setNote] = useState("Nothing tapped yet.");
  const face = <PixelSprite look={PAL} anim="idle" still scale={1} crop={PET_CROP} />;
  return (
    <>
      <h3 className="dg-h3">The yard</h3>
      <div className="dg-grid" data-pk-volume="loud">
        <Demo
          name="YardArt"
          rule="The second screen of Home, on the same RoomStage and in the same pixels as the room. Out here the weather is over everything, also over the pet. The bed holds one flower for every finished week and never says whose. New flowers grow in one after another, once on each phone. In a race week the gate stands open and a banner names the race."
        >
          <div style={{ display: "flex", height: 380 }}>
            <RoomStage view="whole" min={HOME_MIN} label="The yard" focus={({ w, h }) => yardLayoutOf(w, h).pet}>
              {(room) => {
                const l = yardLayoutOf(room.w, room.h);
                return (
                  <YardArt room={room} pieces={OUT} look={{ night, weather }} light={night ? "night" : "day"} flowers={bed(flowers)} growing={growing} race={race ? "sf" : undefined}>
                    <span style={{ position: "absolute", left: (l.pet.x - 26) * room.scale, top: (l.pet.y - 60) * room.scale }}>
                      <PixelSprite look={PAL} anim="idle" scale={room.scale} />
                    </span>
                  </YardArt>
                );
              }}
            </RoomStage>
          </div>
          <Segmented label="Weather" value={weather} onChange={setWeather} options={SKIES} />
          <div className="dg-row">
            <Chip selected={night} onClick={() => setNight(!night)}>Night</Chip>
            <Chip selected={race} onClick={() => setRace(!race)}>Race week</Chip>
            <Button
              size="sm"
              onClick={() => {
                const n = flowers >= 47 ? 1 : flowers + 3;
                setGrowing(n === 1 ? [] : bed(n).slice(flowers).map((f) => f.key));
                setFlowers(n);
              }}
            >
              Three more weeks
            </Button>
          </div>
        </Demo>
        <Demo
          name="SceneSwitch"
          rule="The way between the room and the yard, on the edge they share. A swipe does the same in the whole-room view, but the button is always there, also in the close-up, where a drag moves the view. While the pet is on the other side it shows the pet's face, so you never have to look for it. A dot means something waits there. A lock still opens: looking is free."
        >
          <div className="dg-row" style={{ gap: 28 }}>
            {([
              ["to the yard", { to: "yard" as const }],
              ["not yours yet", { to: "yard" as const, locked: true }],
              ["pet is there", { to: "yard" as const, face, who: "Biscuit" }],
              ["something waits", { to: "yard" as const, badge: true }],
              ["back inside", { to: "room" as const }],
            ] as const).map(([label, props]) => (
              <span key={label} className="dg-icon">
                <span style={{ position: "relative", display: "block", width: 72, height: 60 }}>
                  <SceneSwitch {...props} onGo={() => setNote(`Goes ${props.to === "yard" ? "out to the yard" : "back to the room"}.`)} />
                </span>
                {label}
              </span>
            ))}
          </div>
          <p className="dg-note">{note}</p>
        </Demo>
        <Demo
          name="GateSign"
          rule="Stands under the yard until it's yours, in place of the meters and the care buttons. You see all of the yard first; the sign says what it is in one breath, what it costs, and how to go back. It's a sign, not a pop-up: it never opens by itself."
        >
          <GateSign title="The yard" buy={<BuyButton price={2400} missing={0} onBuy={() => setNote("Bought.")} onShort={() => {}} />} onLater={() => setNote("Back inside.")}>
            A second place to decorate. Biscuit goes out by itself, and some friends only come here.
          </GateSign>
          <GateSign title="The yard" buy={<BuyButton price={2400} missing={860} onBuy={() => {}} onShort={() => setNote("860 coins to go.")} />} onLater={() => setNote("Back inside.")}>
            Not enough coins yet: the price shakes its head, and nothing turns red.
          </GateSign>
        </Demo>
        <Demo name="Rare guests" rule="Twelve friends who only come to the yard, each when its moment is there: fog, rain, night, a rest day, everyone's goals met, a race week, New Year, a disguise, or a dish that calls them. Two couples arrive, sit and leave as two; tap one and the other answers. They sit where they belong (fence, pond, tree, grass, gate) and never take a place from the others.">
          <div className="dg-row dg-row--end">
            {([["karl", "Karl"], ["duck", "Puddles"], ["owl", "Luna"], ["tortoise", "Sage"], ["otter", "Otis"], ["mayor", "The Mayor"], ["horang", "Horang"], ["kkachi", "Kkachi"], ["hana", "Hana"], ["baek", "Baek"], ["nacho", "Nacho"], ["pooh", "Pooh"]] as const).map(([id, name]) => (
              <span key={id} className="dg-icon">
                <PixelStrip strip={guestStill(id)} scale={2} />
                {name}
              </span>
            ))}
          </div>
        </Demo>
      </div>
    </>
  );
}
