import { useEffect, useRef, useState } from "react";
import { Button, Callout, Card, Icon, PixelItem, ProgressBar, Sheet, Spinner, cx, lengthOf, type AnimId } from "../design-system";
import { useApp } from "../components/AppContext";
import { AdoptPet, WaitForPet } from "../components/pet/AdoptPet";
import { AlbumCard, GrowthCard, LatelyCard, TeamCard, factsOf, lookOf } from "../components/pet/PetCards";
import { EvolveScene, FarewellScene, HatchScene } from "../components/pet/PetScenes";
import { EggGuide } from "../components/pet/EggGuide";
import { NamePet } from "../components/pet/NamePet";
import { ClosetSheet, FeedSheet, RenameForm, ShopSheet } from "../components/pet/PetSheets";
import { PetStage, type Reaction } from "../components/pet/PetStage";
import { HealthCard, HealthSheet, InviteCard, JoinCard, RemindersCard, SyncSteps, useStepKey } from "../components/pet/PetConnect";
import { PlayGame } from "../components/pet/PlayGame";
import { PointsButton, PointsSheet } from "../components/pet/PetPoints";
import { speciesInfo, type Food } from "../data/petCatalog";
import { gameById } from "../data/petGames";
import { OWN, type PetSound } from "../data/petSounds";
import { BATHED, CLEAN, FAVORITE, FED, FULL, LINES, NAMED, PETTED_OUT } from "../data/petLines";
import { STAGES, chestCoins, giftCoins, isNamed, localHour, myDay, seeded, type PetState, type World } from "../lib/pet";
import type { Life } from "../lib/petLife";
import { bestOf, gameAfter, gameOn, played } from "../lib/petPlays";
import { DEMO } from "../lib/mode";
import { PLAN } from "../lib/plan";
import { canPick, currentPet, loadPet, myId, petDo, usePet } from "../state/pet";
import { gameClosed, movePlayed, usePlayground } from "../state/playground";
import { useHatchCalls } from "../state/hatchCall";
import { knowsEgg, markEggKnown, markPetSeen, usePetSeen } from "../state/seenPet";
import { play, useSounds } from "../state/sound";
import { isIdle } from "../state/sync";
import { replayWelcome } from "../state/welcome";

type Open = "feed" | "shop" | "outfits" | "closet" | "settings" | "health" | "play" | "points" | "guide" | null;
const CUDDLES: AnimId[] = ["happy", "cuddle", "spin"];
const pick = (list: string[], seed: string | number) => list[Math.floor(seeded(String(seed)) * list.length)];

/** The Pet tab: the shared pet, its care, shop, closet and history. */
export function PetView() {
  const view = usePet();
  const { data, world, state, now, today } = view;
  const seen = usePetSeen();
  useSounds();

  // Keep up with the other person while this tab is open.
  useEffect(() => {
    if (DEMO) return;
    const t = window.setInterval(() => document.visibilityState === "visible" && isIdle() && loadPet(), 60000);
    return () => window.clearInterval(t);
  }, []);

  if (data.status === "loading")
    return (
      <section className="view pet-loading">
        <Spinner size={36} label="Finding your pet" />
      </section>
    );
  // The pet tables (migration 0004) aren't in Supabase yet.
  if (data.status === "off")
    return (
      <section className="view">
        <Callout icon={<Icon.Info />}>
          <b>The pet is almost here!</b> Babe still has one last thing to switch on. Everything else in the app works as usual.
        </Callout>
      </section>
    );
  if (data.status === "error")
    return (
      <section className="view">
        <Callout tone="error" icon={<Icon.Info />}>
          {data.error}
        </Callout>
        <Button variant="soft" onClick={() => loadPet()}>
          Try again
        </Button>
      </section>
    );
  if (!world || !state)
    return (
      <section className="view">
        {canPick() ? <AdoptPet again={false} /> : <WaitForPet joined={!!data.home} />}
      </section>
    );

  const gone = !!world.pet.departedAt;
  if (gone) {
    const facts = factsOf(world, world.pet, state);
    return (
      <section className="view">
        {seen[world.pet.id] !== "bye" && <FarewellScene pet={world.pet} look={lookOf(world.pet, state)} facts={facts} onDone={() => markPetSeen(world.pet.id, "bye")} />}
        {canPick() ? <AdoptPet again /> : <WaitForPet joined />}
        <AlbumCard world={world} past={data.pets} now={now} today={today} />
      </section>
    );
  }
  return <Living key={world.pet.id} world={world} state={state} now={now} today={today} seenStage={seen[world.pet.id]} />;
}

function Living({ world, state, now, today, seenStage }: { world: World; state: PetState; now: number; today: string; seenStage?: string }) {
  const me = myId()!;
  const pet = world.pet;
  const look = lookOf(pet, state);
  const who = { species: pet.species, stage: state.stage };
  const can = myDay(world, me, today);
  const egg = state.stage === "egg";
  const [open, setOpen] = useState<Open>(null);
  /** The feed can be open on top of this tab: nothing pops up over it. */
  const { sheetOpen } = useApp();
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [scene, setScene] = useState<{ from: PetState["stage"]; to: PetState["stage"]; radiant: boolean } | null>(null);
  const { data, real } = usePet();
  /**
   * The hatching covers the screen when the egg was ready before you came here, or when the app calls you over
   * (`useHatchCall`). Getting ready while you're here, it only shakes in its room: tapping it, or the button, starts it.
   */
  const [hatchNow, setHatchNow] = useState(state.evolveReady);
  const calls = useHatchCalls();
  const heard = useRef(calls);
  useEffect(() => {
    if (calls === heard.current) return;
    heard.current = calls;
    setHatchNow(true);
  }, [calls]);
  useEffect(() => {
    if (!state.evolveReady) setHatchNow(false);
  }, [state.evolveReady]);
  const hatching = egg && state.evolveReady && hatchNow && !open && !sheetOpen;
  const steps = useStepKey();

  // A new egg explains itself, a moment after you first see it. One that's ready to hatch goes first.
  const known = knowsEgg(usePetSeen(), pet.id);
  const newEgg = egg && !state.evolveReady && !known && !sheetOpen;
  useEffect(() => {
    if (!newEgg) return;
    const t = window.setTimeout(() => setOpen((o) => o ?? "guide"), 700);
    return () => window.clearTimeout(t);
  }, [newEgg]);

  const life: Life = {
    stage: state.stage,
    species: pet.species,
    mood: state.mood,
    hour: localHour(world.home.tz, now),
    glow: state.glow,
    progress: state.progress,
    ready: state.evolveReady,
    waiting: can.gift || state.chests.length > 0,
    trained: world.activity.some((a) => a.date === today && a.result && a.plan !== "rest"),
    resting: world.activity.some((a) => a.userId === me && a.date === today && a.plan === "rest"),
    muddy: state.muddy,
  };

  const test = usePlayground();
  // Today's game, or one the playground wants to try.
  const tryOut = egg ? undefined : gameById(test?.game ?? "");
  const game = tryOut ?? gameOn(today);

  const takes = useRef(Math.floor(Math.random() * 3));
  /** The pet answers: a movement, a line in its bubble and the sound that goes with them. */
  const react = (r: Omit<Reaction, "key">, sound: PetSound) => {
    setReaction({ key: ++takes.current, ...r });
    play(sound, { who });
  };

  const asked = test?.play;
  useEffect(() => {
    if (!asked) return;
    setReaction({ key: ++takes.current, anim: asked, ms: lengthOf(look, asked) });
    const sound = OWN[asked] ?? (CUDDLES.includes(asked) ? "voice" : undefined);
    if (sound) play(sound, { who });
    movePlayed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);

  // The other person already watched it grow: play the scene here too.
  const seenIdx = STAGES.findIndex((s) => s.id === (seenStage ?? "egg"));
  useEffect(() => {
    if (!scene && !sheetOpen && state.stageIdx > Math.max(0, seenIdx)) setScene({ from: STAGES[state.stageIdx - 1].id, to: state.stage, radiant: state.radiant });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.stageIdx, seenIdx, sheetOpen]);

  const evolve = () => {
    const to = STAGES[state.stageIdx + 1].id;
    setScene({ from: state.stage, to, radiant: state.radiantNext });
    petDo("evolve", state.radiantNext ? `${to}:radiant` : to);
  };
  /** Only the first of you really hatches it. For the other one it already happened, and the scene plays all the same. */
  const crack = () => real?.stage === "egg" && petDo("evolve", state.radiantNext ? "baby:radiant" : "baby");
  const hatched = (named?: string) => {
    markPetSeen(pet.id, "baby");
    if (named) onNamed(named);
  };
  const onNamed = (name: string) => react({ anim: "happy", ms: 2600, fx: "hearts", line: pick(NAMED, now).replace("{name}", name) }, "named");
  const endScene = () => {
    markPetSeen(pet.id, scene!.to);
    setScene(null);
  };

  const onPet = () => {
    if (egg && state.evolveReady) return setHatchNow(true);
    if (egg) return react({ anim: "hop", ms: lengthOf(look, "hop"), line: pick(LINES.egg, now + Math.random()) }, "knock");
    // A bounce, a cuddle or a twirl, taking turns.
    const anim = CUDDLES[takes.current % CUDDLES.length];
    const ms = lengthOf(look, anim) * (anim === "happy" ? 2 : 1);
    if (can.pets > 0) {
      petDo("pet");
      react({ anim, ms, fx: "hearts", line: speciesInfo(pet.species).sound }, "voice");
    } else react({ anim, ms, line: PETTED_OUT }, "hush");
  };
  const onFeed = (f: Food) => {
    setOpen(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (state.tummy >= 95) return react({ anim: "look", ms: 1800, line: FULL }, "nope");
    const fav = f.id === speciesInfo(pet.species).favorite;
    petDo("feed", f.id);
    react({ anim: "eat", ms: 2100, food: f.id, fx: fav ? "hearts" : undefined, line: pick(fav ? FAVORITE : FED, Math.random()) }, fav ? "yum" : "eat");
  };
  const onBath = () => {
    if (!state.muddy) return react({ anim: "look", ms: 1800, line: CLEAN }, "nope");
    petDo("bath");
    react({ anim: "bath", ms: 2600, fx: "bubbles", line: pick(BATHED, Math.random()) }, "bath");
  };
  const onPlay = () => {
    if (can.tickets) return setOpen("play");
    react({ anim: "look", ms: 2600, line: can.stepsToTicket ? `No tickets left! ${can.stepsToTicket.toLocaleString()} more steps for another.` : `That was a lot of games! Tomorrow: ${gameAfter(today).name}.` }, "nope");
  };
  const onGift = () => {
    petDo("gift");
    react({ anim: "happy", ms: 1500, fx: "coins", line: `Daily gift: +${giftCoins(today, me)} coins!` }, "gift");
  };
  const onChest = () => {
    const day = state.chests[0];
    petDo("chest", day);
    react({ anim: "happy", ms: 1700, fx: "coins", line: `${together ? "Team" : "Goal"} chest: +${chestCoins(day, world.home.id)} coins!` }, "gift");
  };

  const together = world.home.members.length > 1;
  // What it says when nothing else is going on: changes a few times an hour.
  const mine = world.activity.find((a) => a.userId === me && a.date === today);
  const cheer = world.events.find((e) => e.kind === "cheer" && e.item === me && e.day === today);
  const slot = Math.floor(now / 12e5);
  const topic =
    state.mood === "leaving" || state.mood === "weak" || state.mood === "asleep" || egg ? state.mood
    : state.evolveReady ? "evolve"
    : state.chests.length ? (together ? "chest" : "chestSolo")
    : state.muddy ? "muddy"
    : state.mood === "hungry" || state.mood === "sad" ? state.mood
    : slot % 3 === 0 && mine?.plan === "rest" ? "rest"
    : slot % 3 === 1 && (mine?.steps ?? 0) >= 10000 ? "steps"
    : state.mood;
  const cheerer = cheer && slot % 2 === 0 && state.mood !== "asleep" ? world.home.members.find((m) => m.id === cheer.userId)?.name : undefined;
  const line = reaction?.line ?? (cheerer ? `${cheerer} sent you a high-five!` : pick(LINES[topic], slot + topic));

  const past = data.pets.slice(1);
  const solo = !DEMO && world.home.members.length < 2;

  return (
    <section className="view pet-view">
      <div className="pet-main">
        <PetStage
          look={look}
          state={state}
          life={life}
          paused={!!open || !!scene || hatching}
          name={pet.name}
          line={line}
          reaction={reaction}
          onPet={onPet}
          onReactionEnd={() => setReaction(null)}
          hud={
            <>
              <button type="button" className="pet-tag" onClick={() => setOpen("settings")} aria-label={`${pet.name}, ${STAGES[state.stageIdx].label}. Pet settings`}>
                <b>{pet.name}</b>
                <span>
                  {STAGES[state.stageIdx].label} · day {state.age}
                </span>
              </button>
              {state.streak.current > 1 && (
                <span className="pet-tag" title={`Best: ${state.streak.best} days`}>
                  <PixelItem id="flame" scale={1} label="Care streak" /> <b className="pet-num">{state.streak.current}</b>
                </span>
              )}
              <button type="button" className="pet-tag" onClick={() => setOpen("shop")} aria-label={`${state.coins} coins. Open the shop`}>
                <PixelItem id="coin" scale={1} /> <b className="pet-num">{state.coins}</b>
              </button>
            </>
          }
          shelf={
            (can.gift || state.chests.length > 0) && !reaction ? (
              <>
                {can.gift && (
                  <button type="button" className="pet-goodie" onClick={onGift} aria-label="Open your daily gift">
                    <PixelItem id="gift" scale={3} />
                  </button>
                )}
                {state.chests.length > 0 && (
                  <button type="button" className="pet-goodie" onClick={onChest} aria-label={`Open a ${together ? "team" : "goal"} chest (${state.chests.length} waiting)`}>
                    <PixelItem id="chest" scale={3} />
                  </button>
                )}
              </>
            ) : null
          }
        />

        {state.evolveReady && !scene && !hatching && (
          <Button variant="primary" size="lg" block className="pet-evolve" onClick={egg ? () => setHatchNow(true) : evolve}>
            {egg ? "The egg is moving! Take a look" : `Something's happening to ${pet.name}!`}
          </Button>
        )}
        {/* Left the hatching without giving it a name, or missed it. */}
        {!egg && !scene && !isNamed(pet) && canPick() && (
          <Card size="lg">
            <h2 className="h-card">What's its name?</h2>
            <NamePet pet={pet} onNamed={onNamed} />
          </Card>
        )}
        {(state.mood === "weak" || state.mood === "leaving") && (
          <Callout tone="error" icon={<PixelItem id="bag" scale={2} />}>
            <b>
              {state.mood === "leaving" ? `${pet.name} has packed a bag` : `${pet.name} is very hungry`}
            </b>{" "}
            and will leave {leaveText(state.leavesAt!, now)} without food. Anything from the pantry helps, even free kibble.
          </Callout>
        )}

        <Card size="lg" className="pet-care">
          {egg ? (
            <>
              <div className="pet-warmth">
                <Meter icon="glow" label="Warmth" value={state.progress * 100} color="var(--px-orange)" />
                <PointsButton onClick={() => setOpen("points")} />
              </div>
              <p>
                {state.evolveReady ? (
                  <b>Warm enough! Tap the egg to help it hatch.</b>
                ) : (
                  <>
                    Warmth is how close the egg is to hatching.{" "}
                    <b>
                      {state.xp} of {state.next!.xp} points
                    </b>{" "}
                    so far{together ? ", from both of you" : ""}.
                  </>
                )}
              </p>
              {!state.evolveReady && <p className="t-secondary">Workouts, steps and rest days warm it up. It can't get hungry yet, so there's no rush.</p>}
            </>
          ) : (
            <>
              <Meter icon="tummy" label="Tummy" value={state.tummy} color={state.tummy < 20 ? "var(--miss)" : "var(--px-orange)"} />
              <Meter icon="heart" label="Heart" value={state.heart} color="var(--px-pink)" />
              <Meter icon="glow" label="Glow" value={state.glow} color="var(--px-yellow)" />
              <div className="pet-actions">
                <Action icon="kibble" label="Feed" onClick={() => setOpen("feed")} nudge={state.tummy < 35} />
                <Action icon={game.icon} label="Play" onClick={onPlay} note={can.tickets ? String(can.tickets) : undefined} />
                <Action icon="soap" label="Bath" onClick={onBath} nudge={state.muddy} />
                <Action icon="shop" label="Shop" onClick={() => setOpen("shop")} />
                <Action icon="hanger" label="Closet" onClick={() => setOpen("closet")} />
              </div>
            </>
          )}
          {state.sitterUntil && (
            <p className="t-secondary pet-sitter">
              <PixelItem id="sitter" scale={1} /> The pet sitter is here until {new Date(state.sitterUntil).toLocaleDateString([], { weekday: "long" })}.
            </p>
          )}
        </Card>
      </div>

      <div className="pet-side">
        {solo && <InviteCard code={world.home.code} name={pet.name} />}
        <TeamCard world={world} state={state} today={today} onInfo={() => setOpen("points")} onSync={!DEMO && steps.key !== undefined && <SyncSteps connected={!!steps.key} onConnect={() => setOpen("health")} />} />
        <GrowthCard state={state} look={look} onInfo={egg ? undefined : () => setOpen("points")} />
        <LatelyCard world={world} now={now} />
        <AlbumCard world={world} past={past} now={now} today={today} />
      </div>

      <FeedSheet open={open === "feed"} onClose={() => setOpen(null)} state={state} look={look} kibble={can.kibble} onFeed={onFeed} onShop={() => setOpen("shop")} />
      <ShopSheet key={open === "outfits" ? "o" : "f"} open={open === "shop" || open === "outfits"} tab={open === "outfits" ? "outfits" : "food"} onClose={() => setOpen(null)} state={state} look={look} today={today} />
      {open === "guide" && (
        <EggGuide
          world={world}
          onClose={() => {
            markEggKnown(pet.id);
            setOpen(null);
          }}
        />
      )}
      <PointsSheet open={open === "points"} onClose={() => setOpen(null)} together={together} />
      <ClosetSheet open={open === "closet"} onClose={() => setOpen(null)} state={state} look={look} onShop={() => setOpen("outfits")} />
      <Sheet open={open === "settings"} onClose={() => setOpen(null)} eyebrow="Pet settings" label="Pet settings">
        {isNamed(pet) ? (
          <RenameForm key={pet.name} name={pet.name} onSaved={() => play("voice", { who })} />
        ) : canPick() && !egg ? (
          <NamePet
            pet={pet}
            onNamed={(name) => {
              setOpen(null);
              onNamed(name);
            }}
          />
        ) : (
          <p className="t-secondary">
            {canPick() ? "You get" : `${PLAN.partner} gets`} to name it{egg ? " when it hatches" : ""}.
          </p>
        )}
        {egg && (
          <Button variant="soft" block onClick={() => setOpen("guide")}>
            How to hatch the egg
          </Button>
        )}
        {!DEMO && (
          <>
            <RemindersCard />
            <HealthCard info={steps.key} onOpen={() => setOpen("health")} onChanged={steps.refresh} />
            {solo && (
              <>
                <InviteCard code={world.home.code} name={pet.name} />
                {!canPick() && <JoinCard leaving={pet.name} />}
              </>
            )}
            <Button
              variant="ghost"
              block
              onClick={() => {
                setOpen(null);
                replayWelcome();
              }}
            >
              Replay the welcome guide
            </Button>
          </>
        )}
      </Sheet>
      {!DEMO && <HealthSheet open={open === "health"} onClose={() => setOpen(null)} info={steps.key} onChanged={steps.refresh} />}
      {(open === "play" || tryOut) && (
        <PlayGame
          game={game}
          day={today}
          look={look}
          name={pet.name}
          plays={world.events.filter((e) => e.userId === me && e.day === today && played(e)?.game === game.id).length}
          best={bestOf(world.events, game.id, me)}
          tickets={tryOut ? undefined : can.tickets}
          paid={can.paidGames}
          onFinish={(treats, coins) => petDo("play", `${game.id}:${treats}`, coins)}
          onClose={() => (tryOut ? gameClosed() : setOpen(null))}
        />
      )}
      {scene && <EvolveScene from={{ ...look, mud: false, stage: scene.from, radiant: false }} to={{ ...look, mud: false, stage: scene.to, radiant: scene.radiant }} pet={pet} onDone={endScene} />}
      {hatching && <HatchScene pet={currentPet(data)} radiant={state.radiantNext} names={canPick()} onCrack={crack} onLater={() => setHatchNow(false)} onDone={hatched} />}
    </section>
  );
}

function leaveText(at: number, now: number) {
  const h = Math.max(1, Math.round((at - now) / 36e5));
  return h < 24 ? `in about ${h} ${h === 1 ? "hour" : "hours"}` : `in about ${Math.round(h / 24)} ${Math.round(h / 24) === 1 ? "day" : "days"}`;
}

function Meter({ icon, label, value, color }: { icon: string; label: string; value: number; color: string }) {
  return (
    <div className="pet-meter">
      <PixelItem id={icon} scale={1} />
      <span>{label}</span>
      <ProgressBar value={value / 100} color={color} label={label} />
      <b>{Math.round(value)}</b>
    </div>
  );
}

function Action({ icon, label, onClick, nudge, note }: { icon: string; label: string; onClick: () => void; nudge?: boolean; note?: string }) {
  return (
    <button type="button" className={cx("pet-action", nudge && "pet-action--nudge")} onClick={onClick}>
      <PixelItem id={icon} scale={2} />
      <span>{label}</span>
      {note && <em>{note}</em>}
    </button>
  );
}
