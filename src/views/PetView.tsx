import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { PixelItem, PixelStrip, artCrop, lengthOf, petStill, tileStrip, type AnimId, type HomeLayout, type PersonId, type YardLayout } from "../design-system";
import { BuyButton, Button, Callout, GateSign, IconButton, Loader, Meter, Pix, RibbonDrop, SceneSwitch, Sheet, ShopButton, type RoomSize } from "../design-system/pocket";
import { useApp } from "../components/AppContext";
import { AdoptPet, WaitForPet } from "../components/pet/AdoptPet";
import { Arcade } from "../components/pet/Arcade";
import { Away, escortOf, wasAway } from "../components/pet/Away";
import { DecorMarkers, DecorTray, placeFor, asTheyLook, previewOf, type Decorating } from "../components/pet/Decorate";
import { DressTray, dressed, type Dressing } from "../components/pet/Dress";
import { EvolveScene, FarewellScene, HatchScene } from "../components/pet/PetScenes";
import { EggGuide } from "../components/pet/EggGuide";
import { FoodTray } from "../components/pet/FoodTray";
import { MeterRow, PadButton, PetHome, useRoomLook, type Burst, type Meal, type Reaction } from "../components/pet/Home";
import { factsOf, lookOf } from "../components/pet/look";
import { NamePet } from "../components/pet/NamePet";
import { FinishLine } from "../components/pet/FinishLine";
import { NewYear } from "../components/pet/NewYear";
import { Party, PartyThings } from "../components/pet/Party";
import { PEOPLE_ON, Together, WELCOMED } from "../components/pet/People";
import { ReadCard } from "../components/Birthdays";
import { Album, PetPage } from "../components/pet/PetPage";
import { RenameForm } from "../components/pet/PetSheets";
import { HealthCard, HealthSheet, InviteCard, JoinCard, RemindersCard, useStepKey } from "../components/pet/PetConnect";
import { Gathering } from "../components/pet/Gathering";
import { GuestBook, Meet, voiceOf } from "../components/pet/GuestBook";
import { History } from "../components/pet/Lately";
import { sceneFor } from "../components/pet/Guests";
import { PlateTray } from "../components/pet/PlateTray";
import { PointsSheet } from "../components/pet/PetPoints";
import { Road } from "../components/pet/Road";
import { Shop } from "../components/pet/Shop";
import { StickerBook } from "../components/pet/StickerBook";
import { WHY } from "../components/pet/WalletSheet";
import { YARD, decorById, groupOf, sceneOf, speciesInfo, type Food, type Place, type SceneId } from "../data/petCatalog";
import { friendById } from "../data/petFriends";
import type { Birthday } from "../lib/birthday";
import { TRAITS, trickById, type Trick } from "../data/petGoals";
import { OWN, type PetSound } from "../data/petSounds";
import { BATHED, CLEAN, EVERYONE, YARD_OURS, FAVORITE, FED, FULL, HOME_AGAIN, LINES, NAMED, PETTED_OUT, PLATED, TRICK_INSTEAD } from "../data/petLines";
import { STAGES, chestCoins, giftCoins, isNamed, localHour, myDay, seeded, type PetState, type World } from "../lib/pet";
import { nextCount, personOf, runnerOf, theirGround, theirSpotUnder, togetherOn, welcomeSpots, yearToWelcome, type Together as TheirMoment } from "../lib/people";
import { homeDay } from "../lib/homeTime";
import type { Life, MomentId } from "../lib/petLife";
import { basket, inBook, traitOf, tricksAt, type QuestPlace } from "../lib/petGoals";
import { countRibbons, ribbonsOf } from "../lib/ribbons";
import { skyItem, skyKind } from "../lib/rare";
import { goodOf, missingFor, type ShelfId } from "../lib/shop";
import { TOYS } from "../data/petToys";
import { giftItem } from "../lib/visits";
import { nextTurn, petScene, type RaceWeek } from "../lib/yard";
import { DEMO } from "../lib/mode";
import { PLAN } from "../lib/plan";
import { setHomeView, useHomeView } from "../state/homeView";
import { buyThing, canPick, clock, currentPet, loadPet, myId, petDo, usePet } from "../state/pet";
import { movePlayed, usePlayground } from "../state/playground";
import { useHatchCalls } from "../state/hatchCall";
import { firstRibbons, freshRibbons, hasGathered, isIntroduced, knowsEgg, markEggKnown, markFlowers, markGathered, markPetSeen, markRibbons, markCard, markThem, markTricks, newFlowers, newsOf, roadSeen, sawCard, sawFinish, sawNewYear, sawParty, sawThem, tricksShown, tripKey, usePetSeen } from "../state/seenPet";
import { play, useSounds } from "../state/sound";
import { isIdle } from "../state/sync";
import { useMedia } from "../state/useMedia";
import { useWeather } from "../state/useWeather";
import { replayWelcome } from "../state/welcome";

type Open = "feed" | "plate" | "page" | "settings" | "health" | "points" | "guide" | null;
const CUDDLES: AnimId[] = ["happy", "cuddle", "spin"];
/** Its face, for the button to the screen it's on. */
const FACE = artCrop(5, 1, 30, 26);
const pick = (list: string[], seed: string | number) => list[Math.floor(seeded(String(seed)) * list.length)];

/**
 * Home takes all the room between the header and the tabs, so the room is as big as the phone allows and nothing scrolls.
 * Measured, not guessed: the header's height and the tab bar's place differ by phone, and with the address bar in a browser.
 */
function useFill(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const fit = () => {
      const dock = document.querySelector<HTMLElement>(".pk-tabs--dock")?.getBoundingClientRect();
      // The pet's button stands above the bar: nothing may end up behind it.
      const bump = document.querySelector<HTMLElement>(".pk-tabs--dock .pk-tabs__bump");
      const bottom = dock?.height ? Math.min(dock.top, bump ? bump.getBoundingClientRect().top : Infinity) : window.innerHeight;
      const top = el.getBoundingClientRect().top + window.scrollY;
      el.style.setProperty("--home-h", `${Math.max(0, Math.floor(bottom - top - 6))}px`);
      root.style.setProperty("--home-pad", `${Math.ceil(window.innerHeight - bottom + 6)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    const top = document.querySelector(".app-top");
    if (top) ro.observe(top);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
      root.style.removeProperty("--home-pad");
    };
  }, [ref]);
}

/** How much of the room the tray lies over, so the room can slide up from under it. */
function useCovered(ref: RefObject<HTMLElement | null>, open: boolean) {
  const [px, setPx] = useState(0);
  useLayoutEffect(() => {
    const tray = open ? ref.current?.querySelector<HTMLElement>(".home-tray") : null;
    if (!tray) return setPx(0);
    const deck = ref.current!.querySelector<HTMLElement>(".home-deck");
    const fit = () => setPx(Math.max(0, tray.offsetHeight - (deck ? deck.offsetHeight + 17 : 0)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(tray);
    return () => ro.disconnect();
  }, [ref, open]);
  return px;
}

/** Friends on this screen right now. */
const guestsOn = (state: PetState, scene: SceneId) => state.guests.here.filter((v) => sceneFor(v, state.yard.open) === scene);

/** A page of Home that isn't the room: loading, choosing an egg, waiting for one. */
const Plain = ({ children }: { children: ReactNode }) => <section className="home-plain">{children}</section>;

/** The Pet tab: Home. The shared pet in its room, its care, and everything else about it one tap away. */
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
      <Plain>
        <div className="home-plain__wait">
          <Loader size={8} label="Finding your pet" />
        </div>
      </Plain>
    );
  // The pet tables (migration 0004) aren't in Supabase yet.
  if (data.status === "off")
    return (
      <Plain>
        <Callout icon={<Pix name="info" />}>
          <b>The pet is almost here!</b> Babe still has one last thing to switch on. Everything else in the app works as usual.
        </Callout>
      </Plain>
    );
  if (data.status === "error")
    return (
      <Plain>
        <Callout tone="error" icon={<Pix name="info" />}>
          {data.error}
        </Callout>
        <Button onClick={() => loadPet()}>Try again</Button>
      </Plain>
    );
  if (!world || !state) return <Plain>{canPick() ? <AdoptPet again={false} /> : <WaitForPet joined={!!data.home} />}</Plain>;

  // Only a pet from before pets came home again: it left for good.
  if (world.pet.departedAt) {
    const facts = factsOf(world, world.pet, state);
    return (
      <Plain>
        {seen[world.pet.id] !== "bye" && <FarewellScene pet={world.pet} look={lookOf(world.pet, state)} facts={facts} onDone={() => markPetSeen(world.pet.id, "bye")} />}
        {canPick() ? <AdoptPet again /> : <WaitForPet joined />}
        <Album world={world} past={data.pets} now={now} today={today} />
      </Plain>
    );
  }
  return <Living key={world.pet.id} world={world} state={state} now={now} today={today} seenStage={seen[world.pet.id]} trip={seen[tripKey(world.pet.id)]} />;
}

function Living({ world, state, now, today, seenStage, trip }: { world: World; state: PetState; now: number; today: string; seenStage?: string; /** What this phone last saw of it staying with a friend. */ trip?: string }) {
  const me = myId()!;
  const pet = world.pet;
  const look = lookOf(pet, state);
  const who = { species: pet.species, stage: state.stage };
  const can = myDay(world, me, today);
  const egg = state.stage === "egg";
  const away = state.awayAt !== undefined;
  const name = isNamed(pet) ? pet.name : egg ? "The egg" : "Your pet";
  const [open, setOpen] = useState<Open>(null);
  /** The feed can be open on top of this tab: nothing pops up over it. */
  const { sheetOpen } = useApp();
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [scene, setScene] = useState<{ from: PetState["stage"]; to: PetState["stage"]; radiant: boolean } | null>(null);
  const { data, real } = usePet();
  const root = useRef<HTMLElement>(null);
  useFill(root);
  const wide = useMedia("(min-width: 761px)");
  const view = useHomeView();
  /** Arranging the room. */
  const [decor, setDecor] = useState<Decorating | null>(null);
  /** Dressing the pet, in the room. */
  const [dress, setDress] = useState<Dressing | null>(null);
  /** In the Corner Shop, at this shelf first. */
  const [shop, setShop] = useState<ShelfId | null>(null);
  /** On another page of the tab: the Guest Book, the road, the Sticker Book, or the Arcade. */
  const [leaf, setLeaf] = useState<"book" | "road" | "stickers" | "arcade" | "history" | null>(null);
  const elsewhere = !!shop || !!leaf;
  const goShop = (shelf: ShelfId) => {
    setOpen(null);
    setShop(shelf);
  };
  const tray = useCovered(root, !!decor || !!dress);
  // The lights hang at the very top: they come down into view while you choose them.
  const covered = decor?.place === "lights" ? 0 : tray;
  const [fresh, setFresh] = useState<{ place: Place; n: number } | undefined>();
  const [meal, setMeal] = useState<(Meal & { fav: boolean }) | null>(null);
  /** The tummy as it was before a meal that's still on its way to the bowl. */
  const [held, setHeld] = useState<number | null>(null);
  const [burst, setBurst] = useState<Burst | null>(null);
  /**
   * The hatching covers the screen when the egg was ready before you came here, or when the app calls you over
   * (`useHatchCall`). Getting ready while you're here, it only shakes in its room: tapping it, or the button, starts it.
   */
  const [hatchNow, setHatchNow] = useState(state.evolveReady);
  /** A birthday: the party covers the screen the same way, and goes first. Later that day the cake in the room opens it. */
  const watched = usePetSeen();
  const { birthdays } = state;
  const partyDue = birthdays.party.find((b) => !sawParty(watched, b.key));
  const [partyNow, setPartyNow] = useState(!!partyDue);
  /** The one that's playing, until it's over: it counts as seen before its end. */
  const [party, setParty] = useState<{ b: Birthday; replay?: boolean } | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [finish, setFinish] = useState<{ race: RaceWeek; runner: PersonId } | null>(null);
  const calls = useHatchCalls();
  const heard = useRef(calls);
  useEffect(() => {
    if (calls === heard.current) return;
    heard.current = calls;
    setHatchNow(true);
    setPartyNow(true);
  }, [calls]);
  useEffect(() => {
    if (!state.evolveReady) setHatchNow(false);
  }, [state.evolveReady]);
  useEffect(() => {
    if (partyDue && partyNow && !party && !finish && !open && !elsewhere && !sheetOpen) setParty({ b: partyDue });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partyDue?.key, partyNow, party, open, elsewhere, sheetOpen]);
  /** The new year: after a party, before everything else, once on each phone. A page that's open at midnight sees the count. */
  const { tz } = world.home;
  const [, recount] = useState(0);
  const count = nextCount(tz, clock().getTime());
  useEffect(() => {
    const wait = count - clock().getTime();
    if (!PEOPLE_ON || wait > 864e5) return;
    const t = window.setTimeout(() => recount((n) => n + 1), Math.max(0, wait) + 10);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, now]);
  const year = PEOPLE_ON ? yearToWelcome(tz, clock().getTime()) : undefined;
  const yearDue = year !== undefined && !sawNewYear(watched, year);
  const [newYear, setNewYear] = useState<number | null>(null);
  useEffect(() => {
    if (yearDue && !newYear && !party && !(partyDue && partyNow) && !open && !elsewhere && !sheetOpen && !decor && !dress && !scene) setNewYear(year!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearDue, year, newYear, party, partyDue?.key, partyNow, open, elsewhere, sheetOpen, decor, dress, scene]);
  /** A race was run and logged: the finish line, after those two, once on each phone. */
  const person = personOf(PLAN.athlete);
  const { finished } = state.yard;
  const finisher = PEOPLE_ON && finished ? runnerOf(finished, world.home.members, person) : undefined;
  const finishDue = !!finisher && !sawFinish(watched, finished!.date);
  useEffect(() => {
    if (finishDue && !finish && !yearDue && !newYear && !party && !(partyDue && partyNow) && !open && !elsewhere && !sheetOpen && !decor && !dress && !scene) setFinish({ race: finished!, runner: finisher! });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishDue, finish, yearDue, newYear, party, partyDue?.key, partyNow, open, elsewhere, sheetOpen, decor, dress, scene]);
  const welcoming = yearDue || !!newYear || finishDue || !!finish;
  const hatching = egg && state.evolveReady && hatchNow && !welcoming && !party && !(partyDue && partyNow) && !open && !elsewhere && !sheetOpen;
  const steps = useStepKey();

  // A new egg explains itself, a moment after you first see it. One that's ready to hatch goes first.
  const known = knowsEgg(usePetSeen(), pet.id);
  const newEgg = egg && !state.evolveReady && !known && !sheetOpen && !elsewhere && !party && !partyDue && !welcoming;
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
    tricks: tricksAt(state.level).map((t) => t.id),
  };

  /* the yard */
  const { yard } = state;
  const back = wasAway(trip);
  /** Which screen it's on by itself: worked out from the clock, the same on both phones. */
  const outThere = guestsOn(state, "yard");
  const byItself: SceneId = back || away ? "room" : petScene({ home: world.home, mood: state.mood, open: yard.open, toys: Object.entries(state.room).filter(([p, id]) => sceneOf(p as Place) === "yard" && TOYS[id!]).length, friend: outThere.length > 0 }, now);
  /** Called over, it stays until it would think about it again anyway. */
  const [called, setCalled] = useState<{ to: SceneId; until: number } | null>(null);
  const test = usePlayground();
  useEffect(() => {
    if (test?.party) setPartyNow(true);
  }, [test?.party]);
  const wants: SceneId = egg ? "room" : (test?.where ?? (called && now < called.until && !back && !away ? called.to : byItself));
  const [petAt, setPetAt] = useState<SceneId>(wants);
  /** The screen you're looking at. You come in where the pet is. */
  const [at, setAt] = useState<SceneId>(petAt);
  const [enter, setEnter] = useState<"left" | "right" | undefined>();
  const [walksIn, setWalksIn] = useState(false);
  /** What it does as soon as it's here. */
  const errand = useRef<(() => void) | null>(null);
  const settled = useRef(true);
  /** On its way to you: nothing else starts meanwhile. */
  const [coming, setComing] = useState(false);
  const settle = (done: boolean) => {
    settled.current = done;
    setComing(!done);
  };
  const seenHere = usePetSeen();
  const gathers = !!yard.race && !away && state.guests.met.length > 0 && !hasGathered(seenHere, yard.race.date);
  /** Buying the yard was asked for while it's open for race week. */
  const [offer, setOffer] = useState(false);
  const go = (to: SceneId, quiet?: boolean) => {
    if (to === at) return;
    setAt(to);
    setEnter(to === "yard" ? "right" : "left");
    setWalksIn(false);
    setOffer(false);
    setAsk(undefined);
    setSaid(null);
    setFresh(undefined);
    setDecor((d) => d && {});
    settle(true);
    errand.current = null;
    if (!quiet && yard.open) play(to === "yard" && gathers ? "gather" : "gate", { who });
  };
  /** It comes to the screen you're on (or to `to`, where you go along), and then does it. */
  const call = (then: () => void, to: SceneId = at) => {
    setCalled({ to, until: nextTurn(world.home, now) });
    const there = petAt === to;
    if (to !== at) go(to, true);
    if (there && (to !== at || settled.current)) return then();
    errand.current = then;
    if (there) return;
    settle(false);
    setPetAt(to);
    if (to !== at) setWalksIn(true);
  };
  const came = () => {
    settle(true);
    setWalksIn(false);
    const then = errand.current;
    errand.current = null;
    then?.();
  };
  const present = petAt === at;

  // No games while the pet stays with a friend.
  const gone = !!state?.awayAt;
  useEffect(() => {
    if (gone) setLeaf((l) => (l === "arcade" ? null : l));
  }, [gone]);
  // The playground changed something in the Arcade: go there.
  const visit = test?.arcade?.n;
  useEffect(() => {
    if (!visit || egg || gone) return;
    setOpen(null);
    setShop(null);
    setLeaf("arcade");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit]);

  const takes = useRef(Math.floor(Math.random() * 3));
  /** The pet answers: a movement, a line in its bubble and the sound that goes with them. */
  const react = (r: Omit<Reaction, "key">, sound: PetSound) => {
    play(sound, { who });
    // On the other screen it doesn't see any of this.
    if (!present && settled.current) return void window.setTimeout(() => setBurst(null), r.ms);
    setReaction({ key: ++takes.current, ...r });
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

  /* tricks */
  /** Something it should do right now, in the room. */
  const [ask, setAsk] = useState<{ moment: MomentId; n: number } | undefined>();
  const asks = useRef(0);
  const request = (moment: MomentId) => setAsk({ moment, n: ++asks.current });
  /** What it says while it does it. */
  const [said, setSaid] = useState<string | null>(null);
  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid(null), 6000);
    return () => window.clearTimeout(t);
  }, [said, ask?.n]);
  // Out of the room, a trick it was asked for is over.
  useEffect(() => {
    if (elsewhere || gone) setAsk(undefined), setSaid(null);
  }, [elsewhere, gone]);
  const showTrick = (t: Trick, line?: string) => call(() => perform(t, line));
  const perform = (t: Trick, line?: string) => {
    // Standing still in its best moment, for whoever asked for less movement.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return react({ anim: t.anim, still: t.still, ms: 3000, line: line ?? `${t.name}!` }, "voice");
    setReaction(null);
    setSaid(line ?? null);
    request(`trick:${t.id}`);
    play("voice", { who });
  };
  const wish = test?.ask;
  const granted = useRef(wish?.n);
  useEffect(() => {
    if (!wish || wish.n === granted.current) return;
    granted.current = wish.n;
    const trick = wish.moment.startsWith("trick:") && trickById(wish.moment.slice(6));
    if (trick) showTrick(trick);
    else call(() => request(wish.moment));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wish?.n]);
  const tricks = tricksAt(state.level);
  /** Awake, fed, and here. */
  const upFor = !egg && !away && (state.mood === "happy" || state.mood === "ok" || state.mood === "sad");
  const trickNote = upFor || !tricks.length || egg ? undefined : away ? "It will show you when it's back home." : state.mood === "asleep" ? "It's asleep. Ask again in the morning." : "It's too hungry for tricks. A meal first.";

  // The other person already watched it grow: play the scene here too.
  const seenIdx = STAGES.findIndex((s) => s.id === (seenStage ?? "egg"));
  useEffect(() => {
    if (!scene && !party && !welcoming && !sheetOpen && !elsewhere && state.stageIdx > Math.max(0, seenIdx)) setScene({ from: STAGES[state.stageIdx - 1].id, to: state.stage, radiant: state.radiant });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.stageIdx, seenIdx, sheetOpen, elsewhere, party, welcoming]);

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
  const onNamed = (name: string) => call(() => react({ anim: "happy", ms: 2600, fx: "hearts", line: pick(NAMED, now).replace("{name}", name) }, "named"));
  const endScene = () => {
    markPetSeen(pet.id, scene!.to);
    setScene(null);
  };

  /** A tap ends a meal that's still on its way: it's eaten, the bar is full. */
  const skipMeal = () => {
    setMeal(null);
    setHeld(null);
    setReaction(null);
  };
  const onPet = () => {
    if (meal) return skipMeal();
    if (egg && state.evolveReady) return setHatchNow(true);
    if (egg) return react({ anim: "hop", ms: lengthOf(look, "hop"), line: pick(LINES.egg, now + Math.random()) }, "knock");
    // Enough cuddles for today: something it learned, if there is anything.
    if (can.pets <= 0 && upFor && tricks.length) return showTrick(tricks[takes.current++ % tricks.length], pick(TRICK_INSTEAD, takes.current));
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
    if (state.tummy >= 95) return call(() => react({ anim: "look", ms: 1800, line: FULL }, "nope"));
    setHeld(state.tummy);
    petDo("feed", f.id);
    setReaction(null);
    // Its bowl is in the room.
    call(() => setMeal({ key: ++takes.current, food: f.id, step: "drop", fav: f.id === speciesInfo(pet.species).favorite }), "room");
  };
  const onMeal = (next: "walk" | "eat") => {
    if (!meal) return;
    setMeal({ ...meal, step: next });
    if (next !== "eat") return;
    setHeld(null);
    react({ anim: "eat", ms: 2100, fx: meal.fav ? "hearts" : undefined, line: pick(meal.fav ? FAVORITE : FED, Math.random()) }, meal.fav ? "yum" : "eat");
  };
  const onBath = () => {
    if (!state.muddy) return call(() => react({ anim: "look", ms: 1800, line: CLEAN }, "nope"));
    petDo("bath");
    call(() => react({ anim: "bath", ms: 2600, fx: "bubbles", line: pick(BATHED, Math.random()) }, "bath"));
  };
  const onPlay = () => {
    setLeaf("arcade");
  };
  const together = world.home.members.length > 1;
  const onGift = () => {
    const coins = giftCoins(today, me);
    petDo("gift");
    setBurst({ key: ++takes.current, from: "gift", text: `+${coins}` });
    react({ anim: "happy", ms: 1500, line: `Daily gift: +${coins} coins!` }, "gift");
  };
  const onChest = () => {
    const day = state.chests[0];
    const coins = chestCoins(day, world.home.id);
    petDo("chest", day);
    setBurst({ key: ++takes.current, from: "chest", text: `+${coins}` });
    react({ anim: "happy", ms: 1700, line: `${together ? "Team" : "Goal"} chest: +${coins} coins!` }, "gift");
  };
  /** Back from a friend's: it walks in, once on each phone. */
  const arriving = wasAway(trip) && !away && !egg && !party && !welcoming && !open && !elsewhere && !sheetOpen;
  // Friends bring it to the door, and stay for a moment.
  const [escorts, setEscorts] = useState<string[]>([]);
  if (arriving && !escorts.length && escortOf(trip, state.guests.met).length) setEscorts(escortOf(trip, state.guests.met));
  const alone = !arriving && escorts.length > 0;
  useEffect(() => {
    if (!alone) return;
    const t = window.setTimeout(() => setEscorts([]), 9000);
    return () => window.clearTimeout(t);
  }, [alone]);
  /** The pet runs to them, wherever they'd be otherwise; and they stay for as long as you look. */
  const [greeting, setGreeting] = useState<"no" | "hug" | "stay">("no");
  useEffect(() => {
    if (greeting !== "hug") return;
    const t = window.setTimeout(() => setGreeting("stay"), WELCOMED);
    return () => window.clearTimeout(t);
  }, [greeting]);
  const arrived = () => {
    setCalled({ to: "room", until: nextTurn(world.home, now) });
    markPetSeen(tripKey(pet.id), "home");
    react({ anim: "happy", ms: 2600, fx: "hearts", line: HOME_AGAIN }, "home");
    if (PEOPLE_ON) setGreeting("hug");
  };

  // Earned and not collected yet: a dot where it's kept. Stickers and quests are in the Sticker Book, the rest in the wallet.
  const rewards = useMemo(() => basket(world, state, today), [world, state, today]);
  const toStick = rewards.some(inBook);
  const waiting = state.guests.gifts.length > 0 || rewards.some((r) => !inBook(r));
  // Ribbons since you last looked: they drop into the room, once on each phone.
  const seenAll = usePetSeen();
  const allRibbons = useMemo(() => ribbonsOf(world.home, world.activity, today), [world, today]);
  const newRibbons = freshRibbons(seenAll, world.home.id, allRibbons);
  const inRoom = !party && !welcoming && greeting !== "hug" && !cardOpen && !open && !elsewhere && !decor && !dress && !scene && !hatching && !sheetOpen && !away;
  const dropping = inRoom && !arriving && !(egg && !known) && newRibbons.length > 0;
  const takeRibbons = () => {
    markRibbons(world.home.id, allRibbons);
    if (!egg) react({ anim: "happy", ms: 1500, line: "Ribbons! For us!" }, "gift");
    else play("gift", { who });
  };
  const whyRibbons = firstRibbons(seenAll, world.home.id) && newRibbons.length > 1 ? "From your training so far. The shop has a shelf for them." : [...new Set(newRibbons.map((r) => WHY[r.why]))].join(" · ");

  /* Kayla and Jan themselves, on their days */
  const theirDay = homeDay(tz, now);
  const runner = yard.race && runnerOf(yard.race, world.home.members, person);
  const backToday = state.trips.some((t) => t.back !== undefined && homeDay(tz, t.back) === theirDay);
  const home: TheirMoment = { why: "home", day: `home ${theirDay}`, scene: "room", outfit: "photo", year: 0, eve: false };
  const welcome = arriving ? "wait" : greeting === "hug" ? "hug" : undefined;
  const special = togetherOn(theirDay, { race: yard.race && { ...yard.race, runner }, star: birthdays.today.map((b) => personOf(b.name, person)).find(Boolean), home: backToday || greeting === "stay" });
  const them = !PEOPLE_ON ? undefined : welcome ? home : special;
  const themHere = !!them && them.scene === at && !decor && !dress;
  const { look: outside } = useRoomLook();
  const dark = outside.night;
  const [speaker, setSpeaker] = useState<PersonId | undefined>();
  useEffect(() => {
    if (!themHere) setSpeaker(undefined);
    else if (!welcoming && !arriving && !sawThem(watched, them!.day)) markThem(them!.day);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themHere, welcoming, them?.day]);

  /* friends */
  const { guests } = state;
  const newFriends = newsOf(seenAll, state);
  const readMail = roadSeen(seenAll).stops;
  const newMail = state.road.arrivals.some((a) => !readMail.includes(a.stop.id));
  /** Race week: everybody you've met comes to the yard. The first time you see it, they walk in one by one. */
  const crowd = guests.met.filter((id) => !guestsOn(state, "yard").some((v) => v.friend === id));
  const gathering = at === "yard" && gathers;
  useEffect(() => {
    if (gathering && upFor && !elsewhere) call(() => react({ anim: "happy", ms: 2600, line: EVERYONE }, "gather"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gathering]);
  // New flowers grow in while you look, once on each phone.
  const growing = useMemo(() => newFlowers(seenAll, world.home.id, state.flowers.bed), [seenAll, world.home.id, state.flowers.bed]);
  const watching = at === "yard" && yard.open && inRoom && growing.length > 0;
  useEffect(() => {
    if (!watching) return;
    const t = window.setTimeout(() => markFlowers(world.home.id, state.flowers.bed), 3400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watching]);
  /** Fog and rain are written down for the home, for a guest who waits for them. Only the word, never where. */
  const { state: weather } = useWeather();
  const sky = weather.status === "ready" ? skyKind(weather.weather.kind) : undefined;
  const note = sky && guests.slot && guests.sky.includes(sky) ? skyItem(guests.slot, sky) : undefined;
  useEffect(() => {
    if (note) petDo("sky", note);
  }, [note]);
  // It makes up its own mind, but not in the middle of something.
  const occupied = !!reaction || !!meal || !!said || !!decor || !!dress || coming;
  useEffect(() => {
    if (occupied || petAt === wants) return;
    if (wants === at) settle(false);
    setPetAt(wants);
  }, [occupied, petAt, wants]);
  // Home again, or gone to stay with a friend: that happens in the room.
  useEffect(() => {
    if ((away || back) && at !== "room") go("room", true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [away, back]);
  const decorate = () => (at === "yard" && !yard.mine ? setOffer(true) : setDecor({}));
  /** Somebody this phone has never seen is in the room: they introduce themselves, one per visit to this tab. */
  const [meet, setMeet] = useState<string | null>(null);
  const greeted = useRef(false);
  const introduce = (friend: string) => {
    setMeet(friend);
    play("meet", { who });
  };
  const near = guestsOn(state, at);
  const stranger = near.find((v) => !isIntroduced(seenAll, v.friend))?.friend;
  const shy = !!stranger && !gathering && !coming && !greeted.current && inRoom && !arriving && !dropping && !meet && !reaction && !(egg && !known);
  useEffect(() => {
    if (!shy) return;
    const t = window.setTimeout(() => {
      greeted.current = true;
      introduce(stranger!);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [shy, stranger]);
  /** Something it just learned: shown off once on each phone. After a long time away only the latest. */
  const learned = tricks.length > tricksShown(seenAll, pet.id);
  const proud = learned && upFor && present && !gathering && inRoom && !arriving && !dropping && !shy && !meet && !reaction && !meal && !state.evolveReady;
  useEffect(() => {
    if (!proud) return;
    const t = window.setTimeout(() => {
      const latest = tricks[tricks.length - 1];
      markTricks(pet.id, tricks.length);
      showTrick(latest, latest.line);
    }, 1400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proud]);
  const onHello = (friend: string) => {
    if (!isIntroduced(seenAll, friend)) {
      greeted.current = true;
      return introduce(friend);
    }
    voiceOf(friend);
  };
  const onPlate = (f: Food) => {
    setOpen(null);
    petDo("plate", f.id);
    const text = pick(PLATED, Math.random()).replace("{food}", f.name);
    if (egg) play("plate", { who });
    else react({ anim: "tailwag", ms: 2400, line: text }, "plate");
  };
  const onGifts = () => {
    const coins = guests.gifts.reduce((t, v) => t + v.coins, 0);
    const from = [...new Set(guests.gifts.map((v) => friendById(v.friend)!.short))];
    guests.gifts.forEach((v) => petDo("claim", giftItem(v), v.coins));
    setBurst({ key: ++takes.current, from: "friends", text: `+${coins}` });
    react({ anim: egg ? "hop" : "happy", ms: 1700, line: egg ? undefined : from.length < 3 ? `From ${from.join(" and ")}: +${coins} coins!` : `Your friends left ${coins} coins!` }, "gift");
  };

  // What it says when nothing else is going on: changes a few times an hour.
  const mine = world.activity.find((a) => a.userId === me && a.date === today);
  const cheer = world.events.find((e) => e.kind === "cheer" && e.item === me && e.day === today);
  const slot = Math.floor(now / 12e5);
  const urgent = state.mood === "leaving" || state.mood === "weak";
  const topic =
    urgent || state.mood === "asleep" || egg ? state.mood
    : state.evolveReady ? "evolve"
    : state.chests.length ? (together ? "chest" : "chestSolo")
    : state.muddy ? "muddy"
    : state.mood === "hungry" || state.mood === "sad" ? state.mood
    : near.length && slot % 2 === 1 ? (guests.visits.some((v) => v.friend === near[0].friend && v.key !== near[0].key) ? "guest" : "newGuest")
    : slot % 3 === 0 && mine?.plan === "rest" ? "rest"
    : slot % 3 === 1 && (mine?.steps ?? 0) >= 10000 ? "steps"
    : state.mood;
  const cheerer = cheer && slot % 2 === 0 && state.mood !== "asleep" ? world.home.members.find((m) => m.id === cheer.userId)?.name : undefined;
  const trait = useMemo(() => traitOf(world), [world]);
  const line = said ? said : trait && slot % 4 === 3 && (topic === "happy" || topic === "ok") ? pick(TRAITS[trait].lines, slot) : cheerer ? `${cheerer} sent you a high-five!` : pick(LINES[topic], slot + topic).replace("{friend}", friendById(near[0]?.friend ?? "")?.short ?? "");

  const past = data.pets.slice(1);
  const solo = !DEMO && world.home.members.length < 2;
  const birthday = birthdays.today[0];
  /** Bunting for the day, unless you're choosing lights yourself. */
  const pieces = asTheyLook({ ...(birthday && !decor ? { ...state.room, lights: "li-bunting" } : previewOf(state.room, decor)) }, state);
  const myDayToday = birthdays.today.find((b) => b.who === me);
  const partyThings = birthday ?? partyDue;
  const page = (titled?: boolean) => (
    <PetPage
      titled={titled}
      world={world}
      state={state}
      look={look}
      past={past}
      now={now}
      today={today}
      onPoints={() => setOpen("points")}
      onSettings={() => setOpen("settings")}
      onHistory={() => {
        setOpen(null);
        setShop(null);
        setDecor(null);
        setDress(null);
        setLeaf("history");
      }}
      onGuide={egg ? () => setOpen("guide") : undefined}
      health={!DEMO && steps.key !== undefined ? !!steps.key : undefined}
      onHealth={() => setOpen("health")}
      onRenamed={() => play("voice", { who })}
      trait={trait}
      trickNote={trickNote}
      onTrick={(id) => {
        setOpen(null);
        setShop(null);
        setLeaf(null);
        setDecor(null);
        setDress(null);
        showTrick(trickById(id)!);
      }}
    />
  );
  /** Where a quest of the week is done. */
  const goQuest = (place: QuestPlace) => {
    if (place === "log") return void (location.hash = "#today");
    if (place === "cheer") return void (location.hash = "#feed");
    setLeaf(place === "arcade" ? "arcade" : null);
    if (place === "feed" && !away) setOpen("feed");
    if (place === "dress") setDress({});
  };
  const partyOver = (hang?: string) => {
    setParty(null);
    if (hang) putUp(hang);
    else play("voice", { who });
  };
  // With a key, so what's open stays open when the page around it changes: the cake can bring a pet home in the middle of a party.
  const sheets = (
    <Fragment key="sheets">
      {party && <Party key={party.b.key} b={birthdays.all.find((x) => x.key === party.b.key) ?? party.b} replay={party.replay} mine={party.b.who === me} world={world} state={state} real={real ?? state} look={look} pieces={asTheyLook(state.room, state)} onDone={partyOver} />}
      {newYear && (
        <NewYear
          key={newYear}
          year={newYear}
          world={world}
          state={state}
          look={look}
          onDone={() => {
            setNewYear(null);
            if (!away) go("yard", true);
          }}
        />
      )}
      {finish && (
        <FinishLine
          key={finish.race.date}
          race={finish.race}
          runner={finish.runner}
          mine={finish.runner === person}
          world={world}
          state={state}
          look={look}
          onDone={() => {
            setFinish(null);
            if (!away && them?.scene === "yard") go("yard", true);
          }}
        />
      )}
      {cardOpen && myDayToday && <ReadCard b={myDayToday} onClose={() => setCardOpen(false)} />}
      <Sheet open={open === "page" && !wide} onClose={() => setOpen(null)} eyebrow="The pet's page" title={name} volume="loud">
        {page(true)}
      </Sheet>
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
      <Sheet open={open === "settings"} onClose={() => setOpen(null)} title="Pet settings">
        {isNamed(pet) ? (
          canPick() ? (
            <RenameForm key={pet.name} name={pet.name} onSaved={() => play("voice", { who })} />
          ) : (
            <p className="pk-second">{PLAN.partner} picked the name {pet.name}, and can change it.</p>
          )
        ) : canPick() && !egg ? (
          <NamePet
            pet={pet}
            onNamed={(name) => {
              setOpen(null);
              onNamed(name);
            }}
          />
        ) : (
          <p className="pk-second">
            {canPick() ? "You get" : `${PLAN.partner} gets`} to name it{egg ? " when it hatches" : ""}.
          </p>
        )}
        {egg && (
          <Button variant="secondary" block onClick={() => setOpen("guide")}>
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
              variant="quiet"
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
    </Fragment>
  );

  /** To the room, with a piece being tried where it would go. */
  const see = (id: string) => {
    setShop(null);
    setLeaf(null);
    if (id === YARD.id) return go("yard");
    const d = decorById(id);
    if (!d) return go("room", true), setDecor({ theme: id });
    const place = placeFor(state.room, d, at, yard.mine);
    go(sceneOf(place), true);
    setDecor(state.owned.has(id) ? { place } : { place, trying: id });
  };
  /** The same for something that's yours: it goes up right away. */
  const putUp = (id: string) => {
    const place = placeFor(state.room, decorById(id)!, at, yard.mine);
    petDo("place", `${place}:${id}`);
    play("wear", { who });
    see(id);
    setDecor({ place, group: groupOf(id) });
    setFresh((f) => ({ place, n: (f?.n ?? 0) + 1 }));
  };
  if (shop)
    return (
      <section className="home" ref={root} data-wide={wide || undefined}>
        <Shop world={world} state={state} today={today} start={shop} waiting={waiting} paused={sheetOpen || !!open} onBack={() => setShop(null)} onSee={away ? undefined : see} />
        {wide && <aside className="home__side">{page()}</aside>}
        {sheets}
      </section>
    );

  if (leaf)
    return (
      <section className="home" ref={root} data-wide={wide || undefined}>
        {leaf === "book" ? (
          <GuestBook state={state} onBack={() => setLeaf(null)} onSee={away ? undefined : putUp} />
        ) : leaf === "stickers" ? (
          <StickerBook world={world} state={state} pets={data.pets} today={today} who={who} onBack={() => setLeaf(null)} onGo={goQuest} places={egg ? ["log", "cheer"] : away ? ["log", "cheer", "feed", "room"] : ["log", "cheer", "arcade", "feed", "room", "dress"]} />
        ) : leaf === "arcade" ? (
          <Arcade world={world} state={state} today={today} me={me} look={look} name={name} paused={sheetOpen || !!open} onBack={() => setLeaf(null)} />
        ) : leaf === "history" ? (
          <History
            world={world}
            past={past}
            today={today}
            onLeave={() => setLeaf(null)}
            onBack={() => {
              setLeaf(null);
              // On a phone you came from the sheet; on a wide window the page is still there beside it.
              if (!wide) setOpen("page");
            }}
          />
        ) : (
          <Road state={state} look={look} name={isNamed(pet) ? pet.name : "your egg"} two={together} onBack={() => setLeaf(null)} onSee={away ? undefined : putUp} />
        )}
        {wide && <aside className="home__side">{page()}</aside>}
        {sheets}
      </section>
    );

  if (away)
    return (
      <section className="home" ref={root} data-wide={wide || undefined}>
        <div className="home__main">
          <Away world={world} state={state} today={today} pieces={asTheyLook(state.room, state)} onShop={() => goShop("pantry")} />
        </div>
        {wide && <aside className="home__side">{page()}</aside>}
        {sheets}
      </section>
    );

  const top = decor || dress ? null : (
    <>
      <button type="button" className="home-tag" onClick={() => setOpen("page")} aria-label={`${name}, ${STAGES[state.stageIdx].label}, day ${state.age}. Open the pet's page`} aria-haspopup="dialog">
        <b>{name}</b>
        <span>
          {STAGES[state.stageIdx].label} · day {state.age}
        </span>
        <Pix name="next" />
      </button>
      <div className="home-hud__side">
        <ShopButton coins={state.coins} waiting={waiting} onOpen={() => goShop("today")} />
        <div>
          <IconButton label="The road" badge={newMail} onClick={() => setLeaf("road")}>
            <Pix name="map" />
          </IconButton>
          <IconButton label="The Guest Book" badge={newFriends.size > 0} onClick={() => setLeaf("book")}>
            <Pix name="book" />
          </IconButton>
          <IconButton label="The Sticker Book" badge={toStick} onClick={() => setLeaf("stickers")}>
            <Pix name="sticker" />
          </IconButton>
        </div>
      </div>
    </>
  );
  const notice =
    state.evolveReady && !scene && !hatching ? (
      <Button variant="primary" block onClick={egg ? () => setHatchNow(true) : evolve}>
        {egg ? "The egg is moving! Take a look" : `Something's happening to ${name}!`}
      </Button>
    ) : !egg && !scene && !isNamed(pet) && canPick() ? (
      <Button variant="primary" block onClick={() => setOpen("settings")}>
        Give it a name
      </Button>
    ) : urgent ? (
      <Callout tone="error" icon={<PixelItem id="bag" scale={1} />}>
        <b>{state.mood === "leaving" ? `${name} has packed a bag` : `${name} is very hungry`}</b> and goes to stay with a friend {leaveText(state.leavesAt!, now)} without food. Even free kibble helps.
      </Callout>
    ) : null;

  const price = goodOf(YARD.id, state, today, pet.species);
  /** Seen before it's yours: everything but the pet, and what it costs. */
  const locked = at === "yard" && !yard.open;
  const sign = (locked || (at === "yard" && offer && !yard.mine)) && price && (
    <GateSign
      title="The yard"
      buy={
        <BuyButton
          price={price.price}
          missing={missingFor(price, state)}
          onShort={() => play("nope", { who })}
          onBuy={() => {
            buyThing(YARD.id, price.price);
            setOffer(false);
            play("buy", { who });
            if (!egg && upFor) call(() => react({ anim: "happy", ms: 2600, fx: "hearts", line: YARD_OURS }, "gate"));
            else play("gate", { who });
          }}
        />
      }
      later={locked ? "Back inside" : "Not now"}
      onLater={() => (locked ? go("room") : setOffer(false))}
    >
      {egg ? "A pond, a tree and a second place to decorate, for when your egg has hatched." : `A second place to decorate. ${name} goes out by itself, and some friends only come here.`} Every week you finish grows a flower.
    </GateSign>
  );
  const giftsOut = guests.gifts.some((v) => sceneFor(v, yard.open) !== at) || guestsOn(state, at === "yard" ? "room" : "yard").some((v) => !isIntroduced(seenAll, v.friend));
  const door = !dress && (!decor || yard.mine) && (
    <SceneSwitch
      key={at}
      to={at === "yard" ? "room" : "yard"}
      locked={at === "room" && !yard.open}
      focus={!!enter}
      face={!present && <PixelStrip strip={petStill({ ...look, mud: false })} scale={1} crop={FACE} />}
      who={name}
      badge={(!!them && them.scene !== at && !sawThem(watched, them.day)) || (at === "yard" ? giftsOut || can.gift || state.chests.length > 0 : yard.open && (giftsOut || gathers || growing.length > 0))}
      onGo={() => go(at === "yard" ? "room" : "yard")}
    />
  );
  const people = (room: RoomSize, l: HomeLayout) => (
    <Together key={them!.day} room={room} l={l} moment={them!} welcome={welcome} pet={isNamed(pet) ? pet.name : "the little one"} dark={dark} paused={!!open || !!scene || !!party || welcoming || sheetOpen || !!meet} onSpeak={(p) => (setSpeaker(p), p && play(`p-${p}`, { who }))} />
  );
  return (
    <section className="home" ref={root} data-wide={wide || undefined}>
      <div className="home__main">
        <PetHome
          key={at}
          scene={at}
          yard={{ flowers: state.flowers.bed, growing: at === "yard" && yard.open ? growing : [], race: yard.race?.id, open: yard.open }}
          door={door}
          enter={enter}
          onSwipe={decor || dress ? undefined : (dir) => go(dir > 0 ? "yard" : "room")}
          here={present}
          walksIn={walksIn}
          onCame={came}
          behind={
            at === "yard" && yard.race
              ? (room, l) => <Gathering key={`${yard.race!.date} ${test?.gather ?? 0}`} room={room} l={l as YardLayout} friends={crowd} hat={!!birthday} hour={`${today} ${life.hour}`} big={gathering} two={themHere ? { y: theirSpotUnder(l).y, keep: theirGround(them!, l), people: people(room, l) } : undefined} paused={!!open || !!scene || sheetOpen || !!meet} onDone={() => markGathered(yard.race!.date)} />
              : themHere
                ? people
                : undefined
          }
          keep={themHere ? (l) => (welcome ? welcomeSpots(l) : theirGround(them!, l)) : undefined}
          hush={themHere && (!!speaker || (!reaction && !said && !urgent))}
          sayUp={welcome === "hug" ? 16 : 0}
          view={decor || dress ? "whole" : view}
          onView={decor || dress ? undefined : setHomeView}
          pieces={pieces}
          fresh={fresh}
          covered={covered}
          top={top}
          look={dressed(look, dress)}
          state={state}
          life={life}
          name={name}
          line={line}
          stay={urgent || state.evolveReady || !!said}
          reaction={reaction}
          onPet={onPet}
          onReactionEnd={() => {
            setReaction(null);
            // The coins have flown by now. With reduced motion their number stands still, so it has to be taken away.
            setBurst(null);
            if (meal?.step === "eat") setMeal(null);
          }}
          meal={meal}
          onMeal={onMeal}
          arriving={arriving}
          runsIn={arriving && PEOPLE_ON}
          escorts={escorts}
          onArrived={arrived}
          paused={!!open || !!scene || !!party || welcoming || cardOpen || hatching || sheetOpen || !!meet}
          arranging={!!decor || !!dress}
          still={!!dress}
          ask={ask}
          gift={can.gift && at === "room" ? onGift : undefined}
          chest={state.chests.length && at === "room" ? { label: `Open a ${together ? "team" : "goal"} chest (${state.chests.length} waiting)`, open: onChest } : undefined}
          burst={burst}
          onPlate={at === "room" ? () => setOpen("plate") : undefined}
          onHello={(v) => onHello(v.friend)}
          onGifts={onGifts}
        >
          {(room, l) => (
            <>
              {partyThings && !party && !decor && !dress && (
                <PartyThings
                  room={room}
                  floor={l.floor}
                  fresh={!!partyDue}
                  yard={at === "yard"}
                  card={myDayToday?.card && !(partyDue?.key === myDayToday.key) ? (sawCard(watched, myDayToday.key, myDayToday.card.id) ? "read" : "sealed") : undefined}
                  onCake={() => setParty({ b: partyThings, replay: !partyDue })}
                  onCard={() => {
                    markCard(myDayToday!.key, myDayToday!.card!.id);
                    play("peel", { who });
                    setCardOpen(true);
                  }}
                />
              )}
              {decor && <DecorMarkers room={room} l={l} pieces={pieces} picked={decor.place} covered={covered} onPick={(place) => setDecor(decor.place === place ? {} : { place })} />}
            </>
          )}
        </PetHome>
        {dropping && <RibbonDrop count={countRibbons(newRibbons)} why={whyRibbons} onDone={takeRibbons} />}
        <div className="home-deck" inert={decor || dress ? true : undefined}>
          {!sign && notice}
          {sign ? (
            sign
          ) : egg ? (
            <>
              <button type="button" className="home-warmth" onClick={() => setOpen("page")} aria-label={`Warmth: ${state.xp} of ${state.next?.xp ?? state.xp} points. Open the pet's page`}>
                <Meter icon={<PixelItem id="glow" scale={1} />} label="Warmth" value={state.progress * 100} color="var(--px-orange)" />
              </button>
              <div className="home-pads">
                <PadButton icon={<PixelItem id="glow" scale={2} />} label="How it hatches" onClick={() => setOpen("guide")} />
                <PadButton icon={<PixelItem id="flame" scale={2} />} label="Points" onClick={() => setOpen("points")} />
                <PadButton icon={<PixelStrip strip={tileStrip("sh-plant")} scale={2} />} label="Decor" onClick={decorate} />
              </div>
            </>
          ) : (
            <>
              <MeterRow state={state} tummy={held ?? state.tummy} eating={!!meal} onOpen={() => setOpen("page")} />
              <div className="home-pads">
                <PadButton icon={<PixelItem id="kibble" scale={2} />} label="Feed" nudge={state.tummy < 35} onClick={() => (meal ? skipMeal() : setOpen("feed"))} />
                <PadButton icon={<PixelItem id="arcade" scale={2} />} label="Play" count={can.tickets || undefined} onClick={onPlay} />
                <PadButton icon={<PixelItem id="soap" scale={2} />} label="Wash" nudge={state.muddy} onClick={onBath} />
                <PadButton icon={<PixelItem id="hanger" scale={2} />} label="Dress" onClick={() => (call(() => {}), setDress({}))} />
                <PadButton icon={<PixelStrip strip={tileStrip("sh-plant")} scale={2} />} label="Decor" onClick={decorate} />
              </div>
            </>
          )}
        </div>
        {decor && (
          <DecorTray
            state={state}
            today={today}
            scene={at}
            decor={decor}
            onChange={setDecor}
            onPlaced={(place) => setFresh((f) => ({ place, n: (f?.n ?? 0) + 1 }))}
            onDone={() => {
              setDecor(null);
              setFresh(undefined);
            }}
            who={who}
          />
        )}
        {dress && <DressTray state={state} today={today} look={look} dress={dress} onChange={setDress} onWore={() => setReaction({ key: ++takes.current, anim: "proud", ms: lengthOf(look, "proud") })} onDone={() => setDress(null)} who={who} />}
      </div>
      {wide && <aside className="home__side">{page()}</aside>}

      <FoodTray open={open === "feed"} onClose={() => setOpen(null)} title={`Feed ${name}`} state={state} species={pet.species} kibble={can.kibble} onFeed={onFeed} onShop={() => goShop("pantry")} />
      <PlateTray open={open === "plate"} onClose={() => setOpen(null)} state={state} today={today} onPick={onPlate} onShop={() => goShop("pantry")} />
      {meet && <Meet id={meet} onClose={() => setMeet(null)} />}
      {sheets}
      {scene && <EvolveScene from={{ ...look, mud: false, stage: scene.from, radiant: false }} to={{ ...look, mud: false, stage: scene.to, radiant: scene.radiant }} pet={pet} onDone={endScene} />}
      {hatching && <HatchScene pet={currentPet(data)} radiant={state.radiantNext} names={canPick()} onCrack={crack} onLater={() => setHatchNow(false)} onDone={hatched} />}
    </section>
  );
}

function leaveText(at: number, now: number) {
  const h = Math.max(1, Math.round((at - now) / 36e5));
  return h < 24 ? `in about ${h} ${h === 1 ? "hour" : "hours"}` : `in about ${Math.round(h / 24)} ${Math.round(h / 24) === 1 ? "day" : "days"}`;
}
