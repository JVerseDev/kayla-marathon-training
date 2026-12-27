import { useEffect, useMemo, useState } from "react";
import { PET_CROP, EGG_CROP, PixelItem, PixelSprite, PixelStrip, customStrip, guestStill, tileStrip, type PetLook } from "../../design-system";
import { Button, IconButton, Pix, Postcard, RoadMap, Sheet, type RoadPlace } from "../../design-system/pocket";
import { drawCard } from "../../design-system/pixel/road";
import { decorById } from "../../data/petCatalog";
import { friendById } from "../../data/petFriends";
import { EVERYDAY_FINDS, STOPS, stopById } from "../../data/petRoad";
import { FAR_STEPS, FIND_STEPS } from "../../lib/finds";
import type { PetState } from "../../lib/pet";
import { markRoad, roadSeen, usePetSeen } from "../../state/seenPet";
import { play } from "../../state/sound";
import { useLeave } from "./GuestBook";

const miles = (n: number) => (n < 10 ? n.toFixed(1).replace(".0", "") : Math.round(n).toLocaleString());
/** Miles as a place on the map. Home again counts as all the way around, whatever the miles say. */
function placeOf(at: number, home: boolean): RoadPlace {
  const leg = home ? STOPS.length : STOPS.findIndex((s) => s.at > at + 1e-6);
  if (leg < 0 || leg >= STOPS.length) return { leg: STOPS.length, part: 0 };
  const from = STOPS[leg - 1]?.at ?? 0;
  return { leg, part: (at - from) / (STOPS[leg].at - from) };
}

/** The Road to SF: a page of the Pet tab. Everyone's miles together walk the pet around California. */
export function Road({ state, look, name, two, onBack, onSee }: { state: PetState; look: PetLook; name: string; two: boolean; onBack: () => void; /** Shows something in the room. */ onSee?: (id: string) => void }) {
  const { road, owned } = state;
  const seen = roadSeen(usePetSeen());
  // Where it was the last time this phone looked, before that is written over.
  const [was] = useState(seen.miles);
  const [open, setOpen] = useState<string | null>(null);
  const [finds, setFinds] = useState(false);
  useLeave(onBack);
  useEffect(() => markRoad({ miles: Math.round(road.miles * 10) / 10 }), [road.miles]);
  const reached = new Set(road.arrivals.map((a) => a.stop.id));
  const stops = STOPS.map((s) => ({
    id: s.id,
    name: s.name.replace(" Bridge", ""),
    miles: s.at,
    reached: reached.has(s.id),
    isNew: reached.has(s.id) && !seen.stops.includes(s.id),
    art: s.souvenir && <PixelStrip strip={tileStrip(s.souvenir)} scale={1} />,
  }));
  const all = useMemo(() => [...EVERYDAY_FINDS, ...STOPS.map((s) => s.find)], []);
  const found = all.filter((id) => owned.has(id));
  const egg = look.stage === "egg";
  const crop = egg ? EGG_CROP : PET_CROP;
  return (
    <div className="home__main leaf">
      <div className="shop__top">
        <IconButton label="Back to the room" onClick={onBack}>
          <Pix name="prev" />
        </IconButton>
        <h1>The road</h1>
        <span className="home-chip">{miles(road.miles)} mi</span>
      </div>
      <RoadMap
        stops={stops}
        at={placeOf(road.miles, road.home)}
        from={was < road.miles ? placeOf(was, false) : undefined}
        onOpen={(id) => {
          setOpen(id);
          markRoad({ stop: id });
        }}
      >
        {(walking, left) => (
          <span className="road-pet">
            <PixelSprite look={{ ...look, mud: false }} anim={walking ? (egg ? "hop" : "walk") : egg ? "wiggle" : "idle"} scale={1} crop={crop} style={left ? { transform: "scaleX(-1)" } : undefined} />
          </span>
        )}
      </RoadMap>
      <div className="road-foot">
        <p>
          {road.home ? (
            <>
              <b>All the way around</b>
              <small>{miles(road.miles)} miles{two ? " together" : ""}, and home again.</small>
            </>
          ) : (
            <>
              <b>{road.next!.name}</b>
              <small>
                {miles(Math.max(0.1, road.toNext))} miles to go{two ? ", together" : ""}
              </small>
            </>
          )}
        </p>
        <Button icon={<PixelStrip strip={tileStrip("fd-pebble")} scale={1} />} onClick={() => setFinds(true)}>
          Finds {found.length}/{all.length}
        </Button>
      </div>
      <Stop id={open} state={state} name={name} onClose={() => setOpen(null)} onSee={onSee} />
      <Sheet open={finds} onClose={() => setFinds(false)} eyebrow="From your walks" title="Finds" volume="loud">
        <p className="home-note">
          A day with {FIND_STEPS.toLocaleString()} steps brings something small home the next morning. {FAR_STEPS.toLocaleString()} steps bring something from the stretch of road you're on. They go on the shelf: Decor, then Shelf.
        </p>
        <ul className="road-finds">
          {all.map((id) => (
            <li key={id} data-known={owned.has(id) || undefined}>
              <span>{owned.has(id) ? <PixelStrip strip={tileStrip(id)} scale={2} /> : "?"}</span>
              <small>{owned.has(id) ? decorById(id)!.name : ""}</small>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}

function Stop({ id, state, name, onClose, onSee }: { id: string | null; state: PetState; name: string; onClose: () => void; onSee?: (id: string) => void }) {
  const [last, setLast] = useState(id);
  if (id && id !== last) setLast(id);
  const stop = stopById(last ?? "");
  if (!stop) return null;
  const { guests, owned, room } = state;
  const friend = stop.friend ? friendById(stop.friend) : undefined;
  const met = !!friend && guests.met.includes(friend.id);
  const placed = Object.values(room);
  const got = owned.has(stop.find);
  const row = (thing: string, what: string) => (
    <li>
      <span>
        <PixelStrip strip={tileStrip(thing)} scale={2} />
      </span>
      <p>
        <b>{decorById(thing)!.name}</b>
        <small>{placed.includes(thing) ? "It's in your room." : what}</small>
      </p>
      {onSee && !placed.includes(thing) && <Button onClick={() => onSee(thing)}>Put it up</Button>}
    </li>
  );
  return (
    <Sheet open={!!id} onClose={onClose} eyebrow={`After ${stop.at.toLocaleString()} miles`} title={stop.name} volume="loud">
      <div className="road-stop">
        <Postcard
          key={`${stop.id} ${!!id}`}
          from={`Love, ${name}`}
          title={stop.name}
          front={<PixelStrip strip={customStrip(`card:${stop.id}`, 0, () => [drawCard(stop.id)])} scale={2} />}
          stamp={<PixelItem id="paw" scale={1} />}
          onTurn={() => play("wear", { who: { species: "golden", stage: "adult" } })}
        >
          {stop.note}
        </Postcard>
        <ul className="road-stop__list">
          {stop.souvenir && row(stop.souvenir, "The souvenir you brought home.")}
          {friend && (
            <li data-unknown={!met || undefined}>
              <span className="road-stop__face">
                <PixelStrip strip={guestStill(friend.id)} scale={1} />
              </span>
              <p>
                <b>{met ? friend.name : "Someone lives here"}</b>
                <small>{met ? "It lives here, and knows the way to your plate." : friend.hint}</small>
              </p>
            </li>
          )}
          {got && row(stop.find, "Found on the way here.")}
        </ul>
      </div>
    </Sheet>
  );
}
