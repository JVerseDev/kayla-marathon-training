import { PixelItem, PixelSprite, type AnimId, type StageId } from "../../design-system";
import { ITEM_ART } from "../../design-system/pixel/items";
import { ACCESSORIES, SPECIES } from "../../data/petCatalog";

const ROOM: RoomSize = { w: 150, h: 170, scale: 2, view: "whole" };
const FULL: RoomPieces = { ...HOME_ROOM, lights: "li-string", wall2: "wa-clock", shelf2: "sh-lava", corner: "co-plant", big2: "co-tent" };
const themed = (id: string): RoomPieces => ({ ...FULL, ...Object.fromEntries(themePieces(id).map((d) => [d.spot, d.id])), big2: "sv-surfboard", shelf2: "sv-jelly", lights: "li-lantern" });
/** A room by itself, for looking at. */
const Room = ({ pieces, night, weather }: { pieces: RoomPieces; night: boolean; weather: WeatherKind }) => (
  <div className="pk-room" style={{ width: ROOM.w * ROOM.scale, height: ROOM.h * ROOM.scale }}>
    <div className="pk-room__world" style={{ width: ROOM.w * ROOM.scale, height: ROOM.h * ROOM.scale }}>
      <RoomArt room={ROOM} pieces={pieces} look={{ night, weather }} light={night ? "night" : "day"} passer={1} />
    </div>
  </div>
);
import type { WeatherKind } from "../../lib/weather";
import { RoomArt, type RoomPieces, type RoomSize } from "../../design-system/pocket";
import { WaitForPet } from "./AdoptPet";
import "../../home.css";
import { OUTFITS, PAIR_ANIMS, PEOPLE, PERSON_ANIMS, PixelStrip, customStrip, guestStrip, isDrawn, pairStrip, personStrip, stickerStill, tileStrip } from "../../design-system";
import { FRIEND_ANIMS } from "../../design-system/pixel/friends";
import { drawCard } from "../../design-system/pixel/road";
import { FLOWER_KINDS } from "../../design-system/pixel/flowers";
import { flowerStrip } from "../../design-system/pixel/render";
import { FRIENDS } from "../../data/petFriends";
import { STICKERS } from "../../data/petGoals";
import { STOPS } from "../../data/petRoad";
import { DECOR, HOME_ROOM, THEMES, themePieces } from "../../data/petCatalog";

const EGG_MOVES: AnimId[] = ["idle", "wiggle", "hop", "tap", "hatching"];
const MOVES: Array<[StageId, AnimId[]]> = [
  ["baby", ["idle", "walk", "yawn", "hiccup", "tumble", "curious", "look", "sleep", "twitch"]],
  ["junior", ["idle", "walk", "pounce", "ball", "chase", "curious", "signature", "run", "sleep"]],
  ["adult", ["idle", "walk", "window", "stretch", "scratch", "shake", "signature", "laze", "tailwag", "sleep"]],
  ["champion", ["idle", "walk", "warmup", "sidebend", "proud", "victory", "signature", "jump", "sleep"]],
  ["junior", ["wave", "twirl", "bow", "dance", "dead", "moonwalk"]],
  ["adult", ["happy", "cuddle", "spin", "eat", "bath", "glance", "sad", "sigh", "hungry", "tummy", "weak"]],
];

const WEATHER: WeatherKind[] = ["clear", "partly", "cloudy", "fog", "rain", "storm", "snow"];

/** Development only (`/demo/?sprites`): every room, pet, movement, accessory and item on one page. */
export function SpriteGallery() {
  return (
    <main className="wrap gallery">
      <section>
        <h2>Rooms</h2>
        <div>
          {[false, true].flatMap((night) =>
            WEATHER.map((weather) => (
              <figure key={weather + night}>
                <Room pieces={FULL} night={night} weather={weather} />
                <figcaption>
                  {weather} {night ? "night" : "day"}
                </figcaption>
              </figure>
            )),
          )}
        </div>
      </section>
      <section>
        <h2>Kayla and Jan</h2>
        <div>
          {PEOPLE.flatMap((who) =>
            OUTFITS.flatMap((outfit) =>
              PERSON_ANIMS.map((a) => (
                <figure key={who + outfit + a}>
                  <PixelStrip strip={personStrip({ who, outfit, bib: outfit === "race" }, a)} scale={2} />
                  <figcaption>
                    {outfit} {a}
                  </figcaption>
                </figure>
              )),
            ),
          )}
          {OUTFITS.flatMap((outfit) => PAIR_ANIMS.map((a) => <PixelStrip key={outfit + a} strip={pairStrip({ jan: { outfit }, kayla: { outfit } }, a)} scale={2} />))}
        </div>
      </section>
      <section>
        <h2>Friends</h2>
        <div>
          {FRIENDS.flatMap((f) =>
            FRIEND_ANIMS.map((a) => (
              <figure key={f.id + a}>
                <PixelStrip strip={guestStrip(f.id, a)} scale={2} />
                <figcaption>
                  {f.short} {a}
                </figcaption>
              </figure>
            )),
          )}
        </div>
      </section>
      <section>
        <h2>Flowers, plain and golden</h2>
        <div>
          {FLOWER_KINDS.flatMap((kind) =>
            [false, true].map((gold) => (
              <figure key={kind + gold}>
                <PixelStrip strip={flowerStrip(kind, gold)} scale={4} />
                <figcaption>
                  {kind} {gold ? "gold" : ""}
                </figcaption>
              </figure>
            )),
          )}
        </div>
      </section>
      <section>
        <h2>Postcards</h2>
        <div>
          {STOPS.map((s) => (
            <figure key={s.id}>
              <PixelStrip strip={customStrip(`card:${s.id}`, 0, () => [drawCard(s.id)])} scale={2} />
              <figcaption>{s.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section>
        <h2>Themes</h2>
        <div>
          {[false, true].flatMap((night) =>
            THEMES.map((t) => (
              <figure key={t.id + night}>
                <Room pieces={themed(t.id)} night={night} weather="clear" />
                <figcaption>
                  {t.name} {night ? "night" : "day"}
                </figcaption>
              </figure>
            )),
          )}
        </div>
      </section>
      <section>
        <h2>Waiting for a pet (the other side)</h2>
        <div>
          {[false, true].map((joined) => (
            <div key={String(joined)} className="pk-screen home-plain" style={{ width: 343, padding: 16 }}>
              <WaitForPet joined={joined} />
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>Room pieces</h2>
        <div>
          {DECOR.filter((d) => isDrawn(d.id)).map((d) => (
            <figure key={d.id}>
              <PixelStrip strip={tileStrip(d.id)} scale={3} />
              <figcaption>
                {d.id} · {d.spot}
              </figcaption>
            </figure>
          ))}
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
            {STICKERS.map((x, i) => (
              <PixelStrip key={x.id} strip={stickerStill(x.id, { species: s.id, stage: (["baby", "junior", "adult", "champion"] as const)[(i + n) % 4] }, 1 + (i % 3))} scale={2} label={x.id} />
            ))}
          </div>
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
