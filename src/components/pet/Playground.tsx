import { useState, type ReactNode } from "react";
import { Button, Chip, Icon, IconButton, PET_CROP, PixelItem, PixelSprite, Sheet, type AnimId, type SpeciesId, type StageId } from "../../design-system";
import { SPECIES } from "../../data/petCatalog";
import { GAMES } from "../../data/petGames";
import type { SoundId } from "../../data/petSounds";
import { STAGES } from "../../lib/pet";
import { DOW } from "../../lib/dates";
import type { TestMood } from "../../lib/petTest";
import { LIVELY } from "../../lib/petLife";
import type { WeatherKind } from "../../lib/weather";
import { usePet } from "../../state/pet";
import { play, setSound, useSoundOn, wake } from "../../state/sound";
import { addCoins, emptyCloset, freshDay, hatchedElsewhere, hearFromPartner, ownEverything, partNow, playMove, setPart, setPet, setTogether, setWeather, startOver, tryGame, usePlayground, type Part } from "../../state/playground";

const MOODS: Array<[TestMood, string]> = [
  ["happy", "Happy"],
  ["ok", "Okay"],
  ["hungry", "Hungry"],
  ["sad", "Sad"],
  ["weak", "Weak"],
  ["leaving", "Packed bag"],
  ["gone", "Says goodbye"],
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
  ["Taking care", [["Eating", "eat"], ["Favorite food", "yum"], ["Bath", "bath"], ["Gift or chest", "gift"], ["Buying", "buy"], ["Put on", "wear"], ["Take off", "takeOff"], ["Pet sitter", "bell"]]],
  ["Big moments", [["Tap the egg", "knock"], ["Tap from inside", "tap"], ["Egg comes home", "home"], ["Hatching", "hatching"], ["Growing", "growing"], ["Ta-da!", "tune"], ["Gets its name", "named"], ["Goodbye", "bye"]]],
  ["Mini-games", [["Treat 1", "treat", 0], ["Treat 3", "treat", 2], ["Treat 5", "treat", 4], ["On a roll", "roll"], ["Oops", "oops"], ["Round over", "end"], ["New best", "best"], ["Hop", "hop"], ["Pancake", "plop"], ["Perfect drop", "perfect", 1], ["Wind", "wind"], ["Throw", "throw"], ["Catch", "catch", 1], ["Bullseye", "perfect", 4], ["Trail step", "step", 3], ["Map solved", "solved"], ["Dance: hop", "move", 0], ["Dance: spin", "move", 1], ["Dance: bow", "move", 2], ["Dance: shake", "move", 3]]],
];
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

  return (
    <>
      <aside className="pg" data-open={open || undefined} aria-label="Playground controls">
        <header>
          <b>Playground</b>
          <Button size="sm" variant="soft" onClick={() => setAll(true)}>
            See them all
          </Button>
          <IconButton label={open ? "Hide the controls" : "Show the controls"} aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon.Chevron />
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
                <Button size="sm" variant="soft" onClick={() => change({ ready: true })}>
                  {egg ? "Make it ready to hatch" : "Make it ready to grow"}
                </Button>
              )}
              <Button
                size="sm"
                variant="soft"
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
            <Group title="Coins" note={state ? `You have ${state.coins.toLocaleString()}. Tap the coins in the room to open the shop.` : undefined}>
              {[100, 1000, 10000].map((n) => (
                <Chip key={n} onClick={() => addCoins(n)}>
                  <PixelItem id="coin" scale={1} /> +{n.toLocaleString()}
                </Chip>
              ))}
              <Chip onClick={ownEverything}>Own every outfit</Chip>
              <Chip onClick={emptyCloset}>Empty the closet</Chip>
            </Group>
            {!egg && (
              <Group title="Mood" note={partNow() === "night" ? "It's asleep, so some moods only show in the daytime." : undefined}>
                {MOODS.map(([id, label]) => (
                  <Chip key={id} selected={mood === id} onClick={() => change({ mood: id })}>
                    {label}
                  </Chip>
                ))}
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
              <Group title="Mini-games" note="A different one each day. Here you can play any of them, no ticket needed.">
                {GAMES.map((g) => (
                  <Chip
                    key={g.id}
                    onClick={() => {
                      location.hash = "#pet";
                      tryGame(g.id);
                    }}
                  >
                    <PixelItem id={g.icon} scale={1} /> {DOW[g.day]}: {g.name}
                  </Chip>
                ))}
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
      <Sheet open={all} onClose={() => setAll(false)} eyebrow="Every animal, every stage" label="Every animal at every stage">
        <p className="muted">Tap one to raise it.</p>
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
