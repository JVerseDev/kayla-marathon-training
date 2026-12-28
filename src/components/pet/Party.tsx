import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { PixelSprite, PixelStrip, cx, decorStrip, partyPhotoId, type AnimId, type PetLook } from "../../design-system";
import { SPRITE_H, SPRITE_TOP, SPRITE_W } from "../../design-system/pixel/species";
import { BirthdayCard, Button, IconButton, Pix, type RoomPieces, type RoomSize } from "../../design-system/pocket";
import { CAKE } from "../../data/petCatalog";
import { FRIENDS, friendById } from "../../data/petFriends";
import { BIRTHDAY_COINS, giftKey, giftOf, partyGuests, photoId, type Birthday } from "../../lib/birthday";
import { isNamed, type PetState, type World } from "../../lib/pet";
import { personOf } from "../../lib/people";
import { PLAN } from "../../lib/plan";
import { partySpots } from "../../lib/seats";
import { petDo } from "../../state/pet";
import { markCard, markParty } from "../../state/seenPet";
import { play, prepare } from "../../state/sound";
import { Confetti, inCrowd } from "./Gathering";
import { Guest, useGuests } from "./Guests";
import { HomeStage, OnFloor } from "./Home";
import { PEOPLE_ON, PartyPair } from "./People";
import { Scene } from "./Scene";
import { hostOf } from "./Away";

/*
 * A birthday party, once on each phone: the lights are off, the pet brings a cake, the candles go out, everybody is there,
 * then the card and the gift. Whose day it is blows out the candles; the other phone watches. It plays over the room with a
 * room of its own (the big furniture is pushed aside), so it's the same for an egg, a sleeping pet and one staying with a friend.
 */

const NEIGHBORS = FRIENDS.filter((f) => f.group === "neighbor").map((f) => f.id);
const FEET = SPRITE_TOP + 42;
const MID = SPRITE_W / 2;
/** Milliseconds: the walk to the middle, how long you watch somebody else make a wish, and between two guests. */
const WALK = 60 * 36;
const WISH = 3200;
const NEXT = 300;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** From the puff to the dark. */
const PUFF = 520;
type Step = "enter" | "wish" | "blow" | "party" | "card" | "gift";

export function Party({ b, mine, world, state, real, look, pieces, replay, onDone }: { b: Birthday; /** It's your day. */ mine: boolean; world: World; state: PetState; /** How the pet is really doing, for what's written down. */ real: PetState; look: PetLook; pieces: RoomPieces; /** Seen before: nothing is given again. */ replay?: boolean; onDone: (hang?: string) => void }) {
  const [step, setStep] = useState<Step>(() => (calm() ? "wish" : "enter"));
  const egg = state.stage === "egg";
  // As it was when the party began: with a full tummy from the cake it may live at home again before it's over.
  const [away] = useState(() => state.awayAt !== undefined);
  const name = isNamed(world.pet) ? world.pet.name : egg ? "Your egg" : "Your pet";
  const [host] = useState(() => (away ? hostOf(state, world.pet.id) : undefined));
  const guests = useMemo(() => partyGuests(b, state.guests.met, NEIGHBORS, host), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [n, setN] = useState(0);
  const lit = step === "enter" || step === "wish" || step === "blow";
  const star = PEOPLE_ON ? personOf(b.name, personOf(PLAN.athlete)) : undefined;
  const stays = useGuests((lit ? [] : guests.slice(0, n)).map(inCrowd), true);
  const card = mine ? b.card : undefined;
  const writer = card && world.home.members.find((m) => m.id === card.by)?.name;
  const who = { species: look.species, stage: look.stage };
  const sounds = useRef<() => void>(undefined);
  useEffect(() => {
    prepare(["party"], who);
    return () => sounds.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blow = () => {
    sounds.current = play("party", { who });
    if (star && !calm()) setStep("blow");
    else dark();
  };
  const dark = () => {
    setN(calm() ? guests.length : 0);
    setStep("party");
    // Everybody gets cake, first of all whoever brought it.
    if (!replay && real.stage !== "egg") petDo("feed", CAKE.id);
  };
  useEffect(() => {
    if (step === "enter") {
      const t = window.setTimeout(() => setStep("wish"), WALK);
      return () => window.clearTimeout(t);
    }
    if (step === "blow") {
      const t = window.setTimeout(dark, PUFF);
      return () => window.clearTimeout(t);
    }
    if (step === "wish" && !mine) {
      const t = window.setTimeout(blow, WISH);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  useEffect(() => {
    if (lit || n >= guests.length) return;
    const t = window.setTimeout(() => setN(n + 1), n ? NEXT : 900);
    return () => window.clearTimeout(t);
  }, [lit, n, guests.length]);

  const as = { species: world.pet.species, stage: real.stage, radiant: real.radiant };
  const toGift = () => {
    // From here on it counts as seen: whoever leaves now has their gift.
    markParty(b.key);
    if (!replay && !state.claimed.has(giftKey(giftOf(b, as)))) petDo("claim", giftOf(b, as), BIRTHDAY_COINS);
    play("gift", { who });
    setStep("gift");
  };
  const next = () => {
    if (step === "enter") return setStep("wish");
    if (step === "wish") return blow();
    if (step === "blow") return;
    if (step === "party" && card) {
      markCard(b.key, card.id);
      play("peel", { who });
      return setStep("card");
    }
    if (step !== "gift") return toGift();
    onDone();
  };
  const skip = () => (step === "gift" ? onDone() : (card && markCard(b.key, card.id), toGift()));

  const bare = Object.fromEntries(Object.entries(pieces).filter(([p]) => !/^(corner|big|toy)/.test(p))) as RoomPieces;
  const hatted: PetLook = { ...look, mud: false, wear: { ...look.wear, head: "party" } };
  const anim: AnimId = step === "enter" ? (egg ? "hop" : "walk") : lit ? (egg ? "wiggle" : "tailwag") : egg ? "hop" : "happy";
  const late = b.in < 0;
  const photo = state.photos.find((p) => p.id === photoId(b));
  const shown = partyPhotoId(photoId(b), photo?.look ?? { species: look.species, stage: look.stage, radiant: look.radiant });

  return (
    <Scene className="party" label={`${b.name}'s birthday party`} canClose onClose={skip}>
      <div className="party__room" data-step={step}>
        <HomeStage view="whole" pieces={lit ? bare : { ...bare, lights: "li-bunting" }} light={lit ? "night" : "day"} plain>
          {(room, l) => {
            const s = room.scale;
            const spots = partySpots(l, guests.length, PEOPLE_ON);
            const seats = stays.stays.map((g) => ({ g, seat: spots[guests.indexOf(g.v.friend)] })).filter((q) => q.seat).sort((p, q) => p.seat.y - q.seat.y);
            const folk = (front: boolean) => seats.filter(({ seat }) => seat.y > l.pet.y + 8 === front).map(({ g, seat }) => <Guest key={g.v.key} room={room} s={g} seat={seat} on front={front} play={stays} hat onHello={() => stays.hello(g.v.key)} />);
            return (
              <>
                {!lit && [18, room.w - 18].map((x) => (
                  <OnFloor key={x} room={room} x={x} y={l.floor + 6} w={30} h={50} className="party__balloons">
                    <PixelStrip strip={decorStrip("balloons")} scale={s} />
                  </OnFloor>
                ))}
                {PEOPLE_ON && <PartyPair room={room} l={l} star={star} step={step === "enter" ? "wait" : step === "wish" || step === "blow" ? step : "party"} />}
                {folk(false)}
                <div className={cx("home-pet", step === "enter" && "is-arriving")} style={{ left: 0, top: 0, width: 0, height: 0, "--_from": `${-(room.w / 2 + 40) * s}px`, "--_n": 60 } as CSSProperties}>
                  <span className="home-thing" style={{ left: (l.pet.x - 19 - MID) * s, top: (l.pet.y + 4 - FEET) * s, width: SPRITE_W * s, height: SPRITE_H * s }}>
                    <PixelSprite look={hatted} anim={anim} take={step === "enter" ? 0 : 1} scale={s} />
                  </span>
                  <Cake room={room} x={l.pet.x + 18} y={l.pet.y + 14} lit={lit} />
                </div>
                {folk(true)}
                {!lit && !calm() && <Confetti room={room} />}
              </>
            );
          }}
        </HomeStage>
        {step !== "gift" && step !== "card" && <button type="button" className="home-skip" tabIndex={-1} aria-hidden="true" onClick={next} />}
        <IconButton label={step === "gift" ? "Close" : "Skip to the gift"} className="party__skip" onClick={skip}>
          <Pix name="close" />
        </IconButton>
        {step === "card" && card && (
          <div className="party__over">
            <BirthdayCard state="open" to={b.name} from={writer} text={card.text} />
          </div>
        )}
        {step === "gift" && (
          <div className="party__over">
            <figure className="party__photo">
              <PixelStrip strip={decorStrip(shown)} scale={7} />
              <figcaption>{photo?.name ?? `Birthday ${b.year}`}</figcaption>
            </figure>
          </div>
        )}
      </div>
      <div className="party__words" aria-live="polite">
        {step === "enter" ? (
          <h2>Who turned off the lights?</h2>
        ) : lit ? (
          <>
            <h2>{mine ? `Make a wish, ${b.name === "You" ? "birthday star" : b.name}!` : `${b.name} makes a wish…`}</h2>
            <p>{away && host ? `${friendById(host)!.short} brought ${name} over, just for this.` : egg ? "Even your egg came with a cake." : `${name} carried the cake all by itself.`}</p>
            {mine && (
              <Button variant="primary" size="lg" block disabled={step === "blow"} onClick={blow}>
                Blow out the candles
              </Button>
            )}
          </>
        ) : step === "party" ? (
          <>
            <h2>{b.name === "You" ? "Happy birthday to you!" : `Happy birthday, ${b.name}!`}</h2>
            <p>{late ? "A little late, but still. Everybody came." : "Everybody came."}</p>
            <Button variant="primary" size="lg" block onClick={next}>
              {card ? "There's a card!" : "And a gift!"}
            </Button>
          </>
        ) : step === "card" ? (
          <>
            <h2>A card{writer ? ` from ${writer}` : ""}</h2>
            <Button variant="primary" size="lg" block onClick={next}>
              And a gift!
            </Button>
          </>
        ) : (
          <>
            <h2>A photo to keep</h2>
            <p>
              For your wall, from {late ? "this party" : "today"}.{replay ? "" : ` And ${BIRTHDAY_COINS} coins for ${world.home.members.length > 1 ? "you both" : "you"}.`}
            </p>
            <div className="party__two">
              <Button size="lg" onClick={() => onDone()}>
                {away ? "Lovely!" : "Keep it"}
              </Button>
              {!away && (
                <Button variant="primary" size="lg" onClick={() => onDone(photoId(b))}>
                  Hang it up
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </Scene>
  );
}

function Cake({ room, x, y, lit }: { room: RoomSize; x: number; y: number; lit: boolean }) {
  return (
    <OnFloor room={room} x={x} y={y} w={30} h={34}>
      {lit && <i className="party__glow" aria-hidden="true" />}
      <PixelStrip strip={decorStrip(lit ? "cake" : "cake-out")} scale={room.scale} />
    </OnFloor>
  );
}

/** What stands in the room all day: balloons, the cake (tap it for the party) and a card that came. */
export function PartyThings({ room, floor, fresh, card, onCake, onCard, off, yard }: { room: RoomSize; floor: number; /** This phone hasn't seen the party yet: the candles still burn. */ fresh: boolean; card?: "sealed" | "read"; onCake: () => void; onCard: () => void; off?: boolean; /** Outside there are only balloons: the cake stays in. */ yard?: boolean }) {
  const balloons = (
    <OnFloor room={room} x={16} y={floor + 24} w={30} h={50}>
      <PixelStrip strip={decorStrip("balloons")} scale={room.scale} />
    </OnFloor>
  );
  if (yard) return balloons;
  return (
    <>
      {balloons}
      <OnFloor room={room} x={room.w - 18} y={floor + 40} w={30} h={34} className="party__cake">
        <button type="button" className="home-goodie" disabled={off} onClick={onCake} aria-label={fresh ? "Blow out the candles" : "Watch the party again"}>
          <PixelStrip strip={decorStrip(fresh ? "cake" : "cake-cut")} scale={room.scale} style={fresh ? undefined : { animation: "none" }} />
        </button>
      </OnFloor>
      {card && (
        <OnFloor room={room} x={room.w - 44} y={floor + 24} w={18} h={16} className="party__cake">
          <button type="button" className="home-goodie" disabled={off} onClick={onCard} aria-label="Read your birthday card">
            <PixelStrip strip={decorStrip(card === "read" ? "card-open" : "card")} scale={room.scale} style={card === "read" ? { animation: "none" } : undefined} />
          </button>
        </OnFloor>
      )}
    </>
  );
}
