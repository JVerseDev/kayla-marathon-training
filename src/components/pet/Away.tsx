import { useEffect, useState } from "react";
import { PixelItem, PixelSprite, PixelStrip, PET_CROP, guestStill } from "../../design-system";
import { Button, Meter, Postcard, type RoomPieces } from "../../design-system/pocket";
import { type Food } from "../../data/petCatalog";
import { friendById } from "../../data/petFriends";
import { HOME_AT, isNamed, myDay, type PetState, type World } from "../../lib/pet";
import { seeded } from "../../lib/seeded";
import { myId, petDo } from "../../state/pet";
import { markPetSeen } from "../../state/seenPet";
import { play } from "../../state/sound";
import { FoodTray } from "./FoodTray";
import { HomeStage } from "./Home";
import { lookOf } from "./look";

/** This phone has seen the pet gone: when it's back, it walks in once here too. */
export const tripKey = (petId: string) => "trip:" + petId;
/** Kept with that mark: who it stayed with, so the same friend brings it to the door. */
const AWAY = "away";
export const wasAway = (mark?: string) => !!mark?.startsWith(AWAY);
/** The friend it stays with: somebody you've met, the same one on both phones. */
export const hostOf = (state: PetState, petId: string) => {
  const { met } = state.guests;
  return met.length ? met[Math.floor(seeded(`host:${petId}:${state.awayAt}`) * met.length)] : undefined;
};
/** Two friends walk it home: its host, and another one you know. */
export function escortOf(mark: string | undefined, met: string[]): string[] {
  const host = mark?.slice(AWAY.length + 1);
  if (!host || !met.includes(host)) return [];
  const others = met.filter((id) => id !== host);
  return [host, ...(others.length ? [others[Math.floor(seeded("escort:" + mark) * others.length)]] : [])];
}

/**
 * The pet went to stay with a friend: it got too hungry. Its room waits, with a postcard where it stood. Nothing gets
 * worse while it's away; food and hugs bring it home (`HOME_AT` in lib/pet.ts).
 */
export function Away({ world, state, today, pieces, onShop }: { world: World; state: PetState; today: string; pieces: RoomPieces; onShop: () => void }) {
  const pet = world.pet;
  const me = myId()!;
  const can = myDay(world, me, today);
  const look = lookOf(pet, state);
  const name = isNamed(pet) ? pet.name : "Your pet";
  const [food, setFood] = useState(false);
  const [sent, setSent] = useState("");
  const host = hostOf(state, pet.id);
  const friend = friendById(host ?? "");
  useEffect(() => markPetSeen(tripKey(pet.id), host ? `${AWAY}:${host}` : AWAY), [pet.id, host]);

  const leave = (f: Food) => {
    setFood(false);
    petDo("feed", f.id);
    play("eat", { who: look });
    setSent(`${f.name} is waiting in the bowl.`);
  };
  const hug = () => {
    petDo("pet");
    play("voice", { who: look });
    setSent("Hug sent!");
  };
  const tummy = Math.min(100, (state.tummy / HOME_AT) * 100);
  const heart = Math.min(100, (state.heart / HOME_AT) * 100);
  const two = world.home.members.length > 1;

  return (
    <>
      <HomeStage view="whole" pieces={pieces} who={look} top={<span className="home-chip">{name} is away</span>}>
        {() => null}
      </HomeStage>
      <div className="home-away" role="status">
        <Postcard
          from={`From ${name}`}
          view={
            <span className="home-away__two">
              <PixelSprite look={{ ...look, mud: false }} scale={2} crop={PET_CROP} />
              {friend && <PixelStrip strip={guestStill(friend.id)} scale={2} style={{ transform: "scaleX(-1)" }} />}
            </span>
          }
        >
          I got so hungry that I went to stay with {friend ? friend.short : "a friend"}. Leave me some food and a hug, and I'll come running home!
        </Postcard>
      </div>
      <div className="home-deck">
        <div className="home-deck__bars">
          <Meter icon={<PixelItem id="tummy" scale={1} />} label="Food" value={tummy} color="var(--px-orange)" />
          <Meter icon={<PixelItem id="heart" scale={1} />} label="Hugs" value={heart} color="var(--px-pink)" />
        </div>
        <p className="home-note">{sent || `Home again when both bars are full: about ${two ? "a day of care from the two of you" : "two days of care"}. Nothing gets worse while it's away.`}</p>
        <div className="home-pads">
          <Button variant="primary" block icon={<PixelItem id="kibble" scale={1} />} onClick={() => setFood(true)}>
            Leave food
          </Button>
          <Button block disabled={can.pets <= 0} icon={<PixelItem id="heart" scale={1} />} onClick={hug}>
            {can.pets > 0 ? "Send a hug" : "More hugs tomorrow"}
          </Button>
        </div>
      </div>
      <FoodTray open={food} onClose={() => setFood(false)} title={`Leave food for ${name}`} state={state} species={pet.species} kibble={can.kibble} onFeed={leave} onShop={onShop} />
    </>
  );
}
