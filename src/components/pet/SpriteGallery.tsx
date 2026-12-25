import { PixelItem, PixelSprite, type AnimId, type StageId } from "../../design-system";
import { ITEM_ART } from "../../design-system/pixel/items";
import { ACCESSORIES, SPECIES } from "../../data/petCatalog";
import type { WeatherKind } from "../../lib/weather";
import { PetRoom } from "./PetStage";

const EGG_MOVES: AnimId[] = ["idle", "wiggle", "hop", "tap", "hatching"];
const MOVES: Array<[StageId, AnimId[]]> = [
  ["baby", ["idle", "walk", "yawn", "hiccup", "tumble", "curious", "look", "sleep", "twitch"]],
  ["junior", ["idle", "walk", "pounce", "ball", "chase", "curious", "signature", "run", "sleep"]],
  ["adult", ["idle", "walk", "window", "stretch", "scratch", "shake", "signature", "laze", "tailwag", "sleep"]],
  ["champion", ["idle", "walk", "warmup", "sidebend", "proud", "victory", "signature", "jump", "sleep"]],
  ["adult", ["happy", "cuddle", "spin", "eat", "bath", "glance", "sad", "sigh", "hungry", "tummy", "weak"]],
];

const WEATHER: WeatherKind[] = ["clear", "partly", "cloudy", "fog", "rain", "storm", "snow"];

/** Development only (`/demo/?sprites`): every room, pet, movement, accessory and item on one page. */
export function SpriteGallery() {
  return (
    <main className="wrap pet-gallery">
      <section>
        <h2>Rooms</h2>
        <div>
          {[false, true].flatMap((night) =>
            WEATHER.map((weather) => (
              <figure key={weather + night}>
                <div className="pet-stage" style={{ width: 160, height: 120 }}>
                  <PetRoom w={80} scale={2} look={{ night, weather }} passer={1} />
                </div>
                <figcaption>
                  {weather} {night ? "night" : "day"}
                </figcaption>
              </figure>
            )),
          )}
        </div>
      </section>
      {SPECIES.map((s, n) => (
        <section key={s.id}>
          <h2>{s.name}</h2>
          <div>
            {EGG_MOVES.map((a) => (
              <PixelSprite key={a} look={{ species: s.id, stage: "egg" }} anim={a} scale={2} />
            ))}
          </div>
          {MOVES.map(([stage, anims], i) => (
            <div key={i}>
              {anims.map((a) => (
                <figure key={a}>
                  <PixelSprite look={{ species: s.id, stage, mud: a === "bath" }} anim={a} scale={2} />
                  <figcaption>
                    {stage} {a}
                  </figcaption>
                </figure>
              ))}
            </div>
          ))}
          <div>
            <PixelSprite look={{ species: s.id, stage: "adult", radiant: true }} scale={3} />
            {ACCESSORIES.map((x, i) => (
              <PixelSprite key={x.id} look={{ species: s.id, stage: (i + n) % 3 === 0 ? "baby" : (i + n) % 3 === 1 ? "junior" : "adult", wear: { [x.slot]: x.id } }} scale={2} />
            ))}
          </div>
        </section>
      ))}
      <section>
        <h2>Items</h2>
        <div>
          {Object.keys(ITEM_ART).map((id) => (
            <PixelItem key={id} id={id} scale={3} label={id} />
          ))}
        </div>
      </section>
    </main>
  );
}
