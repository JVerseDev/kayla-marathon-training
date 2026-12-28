import "../../playground.css";
import { useState, type ReactNode } from "react";
import { PET_CROP, PixelItem, PixelSprite, type AnimId, type SpeciesId, type StageId } from "../../design-system";
import { Button, Chip, IconButton, Pix, Sheet } from "../../design-system/pocket";
import { SPECIES, decorById, foodById } from "../../data/petCatalog";
import { TRAITS, TRICKS, type TraitId } from "../../data/petGoals";
import { FRIENDS } from "../../data/petFriends";
import { TOYS } from "../../data/petToys";
import { GAMES } from "../../data/petGames";
import type { Twist } from "../../lib/games/core";
import type { SoundId } from "../../data/petSounds";
import { STAGES } from "../../lib/pet";
import { DOW } from "../../lib/dates";
import type { TestMood } from "../../lib/petTest";
import { LIVELY } from "../../lib/petLife";
import type { WeatherKind } from "../../lib/weather";
import { replayTour } from "../../state/firstOpen";
import { usePet } from "../../state/pet";
import { replayWelcome } from "../../state/welcome";
import { play, setSound, useSoundOn, wake } from "../../state/sound";
import { comeHome, newYear, addCoins, addMiles, addRibbons, bringFind, dropRibbons, emptyBook, emptyCloset, askFor, setLevel, setQuests, setStickers, setTrait, fillBasket, fillBook, freshDay, hatchedElsewhere, hearFromPartner, canServe, inviteFriend, serve, leaveGifts, leftForGood, nextVisit, ownEverything, ownRoom, partNow, playMove, playToy, rareMoment, restartRoad, openGate, ownYard, petIs, setFlowers, setPart, setPet, setTogether, setWeather, startOver, toNextStop, setArcade, setBirthday, sundayDuet, noTrophies, wonBefore, usePlayground, type Part } from "../../state/playground";

const MOODS: Array<[TestMood, string]> = [
  ["happy", "Happy"],
  ["ok", "Okay"],
  ["hungry", "Hungry"],
  ["sad", "Sad"],
  ["weak", "Weak"],
  ["leaving", "Packed bag"],
  ["away", "With a friend"],
];
const PARTS: Array<[Part, string]> = [
  ["morning", "Morning"],
  ["afternoon", "Afternoon"],
  ["evening", "Before bed"],
  ["night", "Asleep"],
];
const WEATHER: Array<[WeatherKind, string]> = [
  ["clear", "Clear"],
  ["partly", "Some clouds"],
  ["cloudy", "Cloudy"],
  ["fog", "Fog"],
  ["rain", "Rain"],
  ["storm", "Storm"],
  ["snow", "Snow"],
];
const MOVE_NAME: Partial<Record<AnimId, string>> = {
  signature: "Its own move",
  warmup: "Warm-up jog",
  sidebend: "Side bend",
  victory: "Victory hop",
  tailwag: "Tail wag",
  laze: "Rest day",
  ball: "Bat a ball",
  chase: "Chase butterfly",
  window: "Watch window",
  look: "Look around",
  curious: "Head tilt",
  tap: "Tap from inside",
  happy: "Bounce",
  proud: "Stand proud",
};
/** Every sound there is (data/petSounds.ts): what it's for, and how high up for the ones that climb. */
const SOUNDS: Array<[title: string, list: Array<[label: string, id: SoundId, step?: number]>]> = [
  ["Its voice", [["Says hello", "voice"], ["Enough cuddles", "hush"], ["No, thanks", "nope"], ["Yawn", "yawn"], ["Stretch", "stretch"], ["Hiccup", "hiccup"], ["Sigh", "sigh"], ["Tummy", "tummy"]]],
  ["Taking care", [["Eating", "eat"], ["Favorite food", "yum"], ["Bath", "bath"], ["Gift or chest", "gift"], ["Buying", "buy"], ["Put on", "wear"], ["Take off", "takeOff"], ["Pet sitter", "bell"], ["Fill the plate", "plate"], ["Meet someone", "meet"], ["Through the gate", "gate"], ["Everybody comes", "gather"], ["Birthday party", "party"], ["Firework", "firework"], ["Midnight", "newyear"], ["Through the ribbon", "finish"], ["Stick on a sticker", "peel"], ["Finish a quest", "quest"]]],
  ["Friends say hello", FRIENDS.filter((f) => f.group !== "neighbor").map((f): [string, SoundId] => [f.short, `f-${f.id}` as SoundId])],
  ["You two say hello", [["Kayla", "p-kayla"], ["Jan", "p-jan"]]],
  ["Big moments", [["Tap the egg", "knock"], ["Tap from inside", "tap"], ["Egg comes home", "home"], ["Hatching", "hatching"], ["Growing", "growing"], ["Ta-da!", "tune"], ["Gets its name", "named"], ["Goodbye", "bye"]]],
  ["Mini-games", [["Treat 1", "treat", 0], ["Treat 3", "treat", 2], ["Treat 5", "treat", 4], ["On a roll", "roll"], ["Oops", "oops"], ["Round over", "end"], ["New best", "best"], ["Hop", "hop"], ["Pancake", "plop"], ["Perfect drop", "perfect", 1], ["Wind", "wind"], ["Throw", "throw"], ["Catch", "catch", 1], ["Bullseye", "perfect", 4], ["Trail step", "step", 3], ["Map solved", "solved"], ["Dance: hop", "move", 0], ["Dance: spin", "move", 1], ["Dance: bow", "move", 2], ["Dance: shake", "move", 3], ["Ready", "count", 0], ["Go!", "count", 2], ["Star 1", "star", 1], ["Star 3", "star", 3], ["New light", "light"]]],
];
const TWISTS: Array<[Twist, string]> = [["plain", "Plain week"], ["wind", "Wind"], ["gold", "Golden snacks"], ["night", "Night"]];
const named = (a: AnimId) => MOVE_NAME[a] ?? a[0].toUpperCase() + a.slice(1);
const movesOf = (stage: StageId): AnimId[] =>
  stage === "egg"
    ? ["wiggle", "hop", "tap"]
    : [...LIVELY[stage].map(([m]) => m).filter((m): m is AnimId => m !== "go" && m !== "zoom" && m !== "dream"), "happy", "cuddle", "spin", "tailwag", "laze"];

function Group({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return (
    <section className="pg-group">
      <h3>{title}</h3>
      <div>{children}</div>
      {note && <p>{note}</p>}
    </section>
  );
}

/** A small moving picture you can pick. */
function Pick({ species, stage, label, on, onClick, scale = 1 }: { species: SpeciesId; stage: StageId; label: string; on?: boolean; onClick: () => void; scale?: number }) {
  return (
    <button type="button" className="pg-pick" aria-pressed={!!on} onClick={onClick}>
      <PixelSprite look={{ species, stage }} scale={scale} crop={PET_CROP} />
      <span>{label}</span>
    </button>
  );
}

/** The playground's controls: beside the app on a wide screen, a panel at the bottom on a phone. */
export default function Playground() {
  const { world, state } = usePet();
  const test = usePlayground();
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  const sound = useSoundOn();
  const gone = !world || !state || !!world.pet.departedAt;
  const species = world?.pet.species ?? "golden";
  const stage = gone ? "junior" : state.stage;
  const egg = stage === "egg";
  const mood = state?.mood;
  const big = matchMedia("(min-width: 761px)").matches;
  const change = (c: Parameters<typeof setPet>[0]) => {
    location.hash = "#pet";
    setPet(c);
  };

  /** Shows the Pet tab, then does it. */
  const onPet = (act: () => void) => () => {
    location.hash = "#pet";
    act();
  };

  return (
    <>
      <aside className="pg pk-scope" data-open={open || undefined} aria-label="Playground controls">
        <header>
          <b>Playground</b>
          <Button size="sm" variant="secondary" onClick={() => setAll(true)}>
            See them all
          </Button>
          <IconButton label={open ? "Hide the controls" : "Show the controls"} aria-expanded={open} onClick={() => setOpen(!open)}>
            <Pix name="next" />
          </IconButton>
        </header>
        {open && (
          <div className="pg__body">
            <Group title="Animal">
              <div className="pg-picks" data-cols="4">
                {SPECIES.map((s) => (
                  <Pick key={s.id} species={s.id} stage={egg ? "junior" : stage} label={s.name} on={!gone && s.id === species} onClick={() => change({ species: s.id })} />
                ))}
              </div>
            </Group>
            <Group title="Stage">
              <div className="pg-picks" data-cols="5">
                {STAGES.map((s) => (
                  <Pick key={s.id} species={species} stage={s.id} label={s.label} on={!gone && s.id === stage} onClick={() => change({ stage: s.id, ready: false })} />
                ))}
              </div>
              {stage !== "champion" && (
                <Button size="sm" variant="secondary" onClick={() => change({ ready: true })}>
                  {egg ? "Make it ready to hatch" : "Make it ready to grow"}
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  location.hash = "#pet";
                  hatchedElsewhere();
                }}
              >
                Already hatched on the other phone
              </Button>
            </Group>
            {!gone && (
              <Group title="Who's raising it" note="The second one is pretend, and did a long run today.">
                {[false, true].map((two) => (
                  <Chip
                    key={String(two)}
                    selected={world.home.members.length > 1 === two}
                    onClick={() => {
                      location.hash = "#pet";
                      setTogether(two);
                    }}
                  >
                    {two ? "Two of you" : "Just you"}
                  </Chip>
                ))}
              </Group>
            )}
            <Group title="Coins" note={state ? `You have ${state.coins.toLocaleString()}. Tap Shop in the room to spend them.` : undefined}>
              {[100, 1000, 10000].map((n) => (
                <Chip key={n} onClick={() => addCoins(n)}>
                  <PixelItem id="coin" scale={1} /> +{n.toLocaleString()}
                </Chip>
              ))}
              {[5, 25].map((n) => (
                <Chip key={"r" + n} onClick={() => addRibbons(n)}>
                  +{n} ribbons
                </Chip>
              ))}
            </Group>
            <Group title="The Corner Shop" note="Ribbons your training earned drop into the room once. Rewards wait in the wallet, in the shop; stickers and quests in the Sticker Book.">
              <Chip onClick={ownEverything}>Own every outfit</Chip>
              <Chip onClick={ownRoom}>Own every room piece and toy</Chip>
              <Chip onClick={emptyCloset}>Own nothing</Chip>
              <Chip
                onClick={() => {
                  location.hash = "#pet";
                  dropRibbons();
                }}
              >
                Drop the ribbons again
              </Chip>
              <Chip onClick={fillBasket}>Uncollect every reward</Chip>
            </Group>
            {!egg && (
              <Group title="Mood" note={partNow() === "night" ? "It's asleep, so some moods only show in the daytime." : undefined}>
                {MOODS.map(([id, label]) => (
                  <Chip key={id} selected={mood === id} onClick={() => change({ mood: id })}>
                    {label}
                  </Chip>
                ))}
                {mood === "away" && <Chip onClick={() => change({ mood: "happy" })}>Comes home</Chip>}
                <Chip onClick={leftForGood}>Left for good (old rule)</Chip>
                <Chip selected={!gone && state.muddy} onClick={() => change({ muddy: gone || !state.muddy })}>
                  Muddy
                </Chip>
                <Chip selected={!gone && state.radiant} onClick={() => change({ radiant: gone || !state.radiant })}>
                  Radiant coat
                </Chip>
              </Group>
            )}
            <Group title="Time of day">
              {PARTS.map(([id, label]) => (
                <Chip key={id} selected={partNow() === id} onClick={() => setPart(id)}>
                  {label}
                </Chip>
              ))}
            </Group>
            <Group title="Weather outside">
              {WEATHER.map(([id, label]) => (
                <Chip key={id} selected={test?.weather === id} onClick={() => setWeather(id)}>
                  {label}
                </Chip>
              ))}
            </Group>
            {!gone && (
              <Group title="Play a movement">
                {movesOf(stage).map((m) => (
                  <Chip
                    key={m}
                    onClick={() => {
                      location.hash = "#pet";
                      playMove(m);
                    }}
                  >
                    {named(m)}
                  </Chip>
                ))}
              </Group>
            )}
            {!gone && !egg && (
              <Group title="Tricks" note="The pet only does them when it's awake and well. After a new level it shows off its newest one.">
                {TRICKS.map((t) => (
                  <Chip key={t.id} onClick={onPet(() => askFor(`trick:${t.id}`))}>
                    {t.name}
                  </Chip>
                ))}
                {[1, ...TRICKS.map((t) => t.level), 45].map((n) => (
                  <Chip key={n} selected={world.boost?.level === n} onClick={onPet(() => setLevel(world.boost?.level === n ? undefined : n))}>
                    Level {n}
                  </Chip>
                ))}
              </Group>
            )}
            {!gone && !egg && (
              <Group title="Personality" note="Set by how it was raised. It says something of its own a few times a day.">
                {(Object.keys(TRAITS) as TraitId[]).map((id) => (
                  <Chip key={id} selected={world.boost?.trait === id} onClick={onPet(() => setTrait(world.boost?.trait === id ? undefined : id))}>
                    {TRAITS[id].name}
                  </Chip>
                ))}
              </Group>
            )}
            {!gone && (
              <Group title="The Sticker Book" note="Open it with the smiling sticker in the room.">
                <Chip onClick={onPet(() => setStickers("empty"))}>No stickers yet</Chip>
                <Chip onClick={onPet(() => setStickers("loose"))}>All of them loose</Chip>
                {!egg && <Chip onClick={onPet(() => setStickers("new"))}>Stuck on by the other phone</Chip>}
                {!egg && <Chip onClick={onPet(() => setStickers("full"))}>A full book, all gold</Chip>}
                <Chip onClick={onPet(() => setStickers("own"))}>Back to its own</Chip>
                <Chip selected={world.boost?.quests === "half"} onClick={onPet(() => setQuests("half"))}>
                  Quests halfway
                </Chip>
                <Chip selected={world.boost?.quests === "done"} onClick={onPet(() => setQuests("done"))}>
                  Quests done
                </Chip>
                <Chip onClick={onPet(() => setQuests())}>Quests as they are</Chip>
              </Group>
            )}
            {!gone && !egg && (
              <Group title="Play with a toy" note="It lands in the room if it isn't there yet. The pet only goes when it's awake and well.">
                {Object.keys(TOYS).map((id) => (
                  <Chip
                    key={id}
                    onClick={() => {
                      location.hash = "#pet";
                      playToy(id);
                    }}
                  >
                    {decorById(id)!.name}
                  </Chip>
                ))}
              </Group>
            )}
            {!gone && (
              <Group title="Friends" note="Each comes for its own food, and maybe to play with something it likes. Tap one here to invite it, tap again and it leaves.">
                <Chip onClick={onPet(nextVisit)}>Go to the next visit</Chip>
                <Chip onClick={onPet(leaveGifts)}>Leave three gifts</Chip>
                <Chip onClick={onPet(fillBook)}>Everyone has been here</Chip>
                <Chip onClick={onPet(emptyBook)}>Nobody has been here</Chip>
                {FRIENDS.map((f) => (
                  <Chip key={f.id} selected={state.guests.here.some((v) => v.friend === f.id)} onClick={onPet(() => inviteFriend(f.id))}>
                    {f.name}
                  </Chip>
                ))}
              </Group>
            )}
            {!gone && (
              <Group title="Put out its food" note="By the real rules: the food goes on the plate, and the clock moves to just before its friend walks in. Only foods that work right now are here.">
                {FRIENDS.filter((f) => f.group !== "rare" && canServe(f.id)).map((f) => (
                  <Chip key={f.id} onClick={onPet(() => serve(f.id))}>
                    {foodById(f.food!)!.name}
                  </Chip>
                ))}
              </Group>
            )}
            {!gone && (
              <Group title="The yard" note="Beside the room: swipe left, or tap the button on its right edge. Rare guests are at the end of the friends above; they only come out here.">
                <Chip selected={state.yard.mine} onClick={onPet(() => ownYard(!state.yard.mine))}>
                  The yard is yours
                </Chip>
                {([["napa", "Napa's race week"], ["sf", "San Francisco's race week"]] as const).map(([id, label]) => (
                  <Chip key={id} selected={world.boost?.gate === id} onClick={onPet(() => openGate(world.boost?.gate === id ? undefined : id))}>
                    {label}
                  </Chip>
                ))}
                {([["newyear", "It's New Year, soup is out"], ["friday", "Friday evening, corn is out"], ["disguise", "An evening in disguise"], ["honey", "Honey on the plate"]] as const).map(([id, label]) => (
                  <Chip key={id} onClick={onPet(() => rareMoment(id))}>
                    {label}
                  </Chip>
                ))}
                {!egg && (
                  <>
                    <Chip selected={test?.where === "yard"} onClick={onPet(() => petIs(test?.where === "yard" ? undefined : "yard"))}>
                      The pet is outside
                    </Chip>
                    <Chip selected={test?.where === "room"} onClick={onPet(() => petIs(test?.where === "room" ? undefined : "room"))}>
                      The pet is inside
                    </Chip>
                  </>
                )}
                {[0, 1, 20, 47].map((n) => (
                  <Chip key={n} selected={(world.boost?.flowers ?? 0) === n} onClick={onPet(() => setFlowers(n))}>
                    {n ? `${n} finished ${n === 1 ? "week" : "weeks"}` : "Only your own weeks"}
                  </Chip>
                ))}
              </Group>
            )}
            {!gone && (
              <Group title="Kayla and Jan" note="You two show up at special moments only: when the egg hatches, for New Year, on birthdays (their buttons are below), around races and when the pet comes home. Tap either of you.">
                {([["count", "Ten seconds to midnight"], ["again", "Welcome the year again"], ["eve", "New Year's Eve, afternoon"], ["night", "New Year's Eve, after dark"], ["day", "New Year's Day"]] as const).map(([id, label]) => (
                  <Chip key={id} onClick={onPet(() => newYear(id))}>
                    {label}
                  </Chip>
                ))}
                {([["napa", "Jan's race"], ["sf", "Kayla's race"]] as const).flatMap(([id, whose]) =>
                  ([[undefined, "in three days"], ["today", "is today"], ["done", "is run: finish line"]] as const).map(([day, label]) => (
                    <Chip key={id + label} selected={world.boost?.gate === id && world.boost?.raceDay === day} onClick={onPet(() => openGate(id, day))}>
                      {whose} {label}
                    </Chip>
                  )),
                )}
                <Chip onClick={onPet(() => openGate())}>No race</Chip>
                {!egg && <Chip onClick={onPet(comeHome)}>The pet comes home to you</Chip>}
              </Group>
            )}
            {!gone && (
              <Group title="Birthdays" note="With yours, the pretend second person wrote the card. The party plays when you're on the Pet tab.">
                <Chip onClick={onPet(() => setBirthday("me", 0, true))}>Yours today, with a card</Chip>
                <Chip onClick={onPet(() => setBirthday("me", 0))}>Yours today, no card</Chip>
                <Chip onClick={onPet(() => setBirthday("other", 0))}>Theirs today</Chip>
                <Chip onClick={() => (setBirthday("other", 2), (location.hash = "#today"))}>Theirs in two days</Chip>
                <Chip onClick={() => (setBirthday("me", 2, true), (location.hash = "#today"))}>Yours in two days, card sealed</Chip>
                <Chip onClick={onPet(() => setBirthday("me", -1, true))}>Yours was yesterday</Chip>
                <Chip onClick={onPet(() => setBirthday("me", -6))}>Missed: the gift waits</Chip>
                <Chip onClick={onPet(() => setBirthday())}>No birthday</Chip>
              </Group>
            )}
            {!gone && (
              <Group title="The road" note={`${Math.round(state.road.miles).toLocaleString()} miles so far. Open the map in the room.`}>
                <Chip onClick={onPet(() => addMiles(10))}>+10 miles</Chip>
                <Chip onClick={onPet(toNextStop)}>To the next stop</Chip>
                <Chip onClick={onPet(() => addMiles(1200))}>All the way around</Chip>
                <Chip onClick={onPet(restartRoad)}>Back to the start</Chip>
                <Chip onClick={onPet(bringFind)}>Bring home a find</Chip>
              </Group>
            )}
            {!gone && !egg && (
              <Group title="The Arcade" note="Tap a machine to make it today's: then it pays, and needs no ticket.">
                {GAMES.map((g) => (
                  <Chip key={g.id} selected={test?.arcade?.today === g.id} onClick={onPet(() => setArcade({ today: test?.arcade?.today === g.id ? undefined : g.id }))}>
                    <PixelItem id={g.icon} scale={1} /> {DOW[g.day]}: {g.name}
                  </Chip>
                ))}
                {[1, 2, 3, 4, 5].map((n) => (
                  <Chip key={n} selected={test?.arcade?.light === n} onClick={onPet(() => setArcade({ light: test?.arcade?.light === n ? undefined : n }))}>
                    {n} {n === 1 ? "light" : "lights"}
                  </Chip>
                ))}
                {TWISTS.map(([id, label]) => (
                  <Chip key={id} selected={test?.arcade?.twist === id} onClick={onPet(() => setArcade({ twist: test?.arcade?.twist === id ? undefined : id }))}>
                    {label}
                  </Chip>
                ))}
                <Chip onClick={onPet(() => (sundayDuet(), setArcade({})))}>Sunday, the bar nearly full</Chip>
                <Chip onClick={onPet(() => (sundayDuet(true), setArcade({})))}>Sunday, only you have played</Chip>
                <Chip onClick={() => wonBefore(3)}>Bronze trophies</Chip>
                <Chip onClick={() => wonBefore(11)}>Silver trophies</Chip>
                <Chip onClick={() => wonBefore(31)}>Gold trophies</Chip>
                <Chip onClick={noTrophies}>No rounds, no trophies</Chip>
              </Group>
            )}
            <Group title="Sounds" note={`For the animal and stage you picked${sound ? "" : ". The sound is off now; tapping one turns it on"}.`}>
              {SOUNDS.map(([title, list]) => (
                <div key={title} className="pg-sounds">
                  <b>{title}</b>
                  {list.map(([label, id, step]) => (
                    <Chip
                      key={label}
                      onClick={() => {
                        if (sound) wake();
                        else setSound(true);
                        play(id, { who: { species, stage }, step });
                      }}
                    >
                      {label}
                    </Chip>
                  ))}
                </div>
              ))}
            </Group>
            <Group title="The other person" note="Then open the bell at the top.">
              <Chip onClick={hearFromPartner}>Finishes a workout, high-fives and comments</Chip>
            </Group>
            <Group title="First open" note="Each opens over the page you're on.">
              <Chip onClick={replayWelcome}>The welcome guide</Chip>
              <Chip onClick={replayTour}>The tour of the new look</Chip>
            </Group>
            <Group title="The day">
              <Chip onClick={freshDay}>New gift, chest and game tickets</Chip>
              <Chip
                onClick={() => {
                  location.hash = "#pet";
                  startOver();
                  setOpen(false); // it would cover the eggs
                }}
              >
                Start over from choosing an egg
              </Chip>
            </Group>
          </div>
        )}
      </aside>
      <Sheet open={all} onClose={() => setAll(false)} eyebrow="Every animal, every stage" title="See them all">
        <p>Tap one to raise it.</p>
        {SPECIES.map((s) => (
          <section key={s.id} className="pg-row">
            <h3>{s.name}</h3>
            <div className="pg-picks" data-cols="5">
              {STAGES.map((x) => (
                <Pick
                  key={x.id}
                  species={s.id}
                  stage={x.id}
                  scale={big ? 2 : 1}
                  label={x.label}
                  on={!gone && s.id === species && x.id === stage}
                  onClick={() => {
                    setAll(false);
                    change({ species: s.id, stage: x.id });
                  }}
                />
              ))}
            </div>
          </section>
        ))}
      </Sheet>
    </>
  );
}
