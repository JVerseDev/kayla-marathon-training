import { useState, type CSSProperties } from "react";
import { PERSON_FEET, PERSON_H, PERSON_MID, PixelSprite, PixelStrip, decorStrip, personStrip, type PetLook, type PersonId } from "../design-system";
import { SPRITE_H, SPRITE_TOP, anchorsOf } from "../design-system/pixel/species";
import { BayScene, Loader } from "../design-system/pocket";
import { diffDays, greeting } from "../lib/dates";
import { localHour, type PetState, type World } from "../lib/pet";
import { restingAnim, type Life } from "../lib/petLife";
import { PLAN, RACE_DATE } from "../lib/plan";
import { clock, myId, usePet } from "../state/pet";
import { useWeather } from "../state/useWeather";
import { useApp } from "./AppContext";
import { runnerOf, personOf } from "../lib/people";
import { PEOPLE_ON } from "./pet/People";
import { lookOf } from "./pet/look";
import { useHop } from "./pet/useHop";
import { usePetLife } from "./pet/usePetLife";

/** Hello, the days to race day and the weather, over the bay. Your pet is out there too: tap it to go to it. */
export function TodayScene({ cheer }: { /** Goes up when a workout was just finished. */ cheer: number }) {
  const { today, sheetOpen } = useApp();
  const { state: wx, retry } = useWeather();
  const pet = usePet();
  const w = wx.status === "ready" ? wx.weather : null;
  const hour = clock().getHours();
  const night = w ? w.night : hour < 6 || hour >= 19;
  const days = Math.max(0, diffDays(RACE_DATE, today));
  const { world, state } = pet;
  const here = world && state && !world.pet.departedAt && !state.departedAt && state.awayAt === undefined;
  const party = state?.birthdays.today.length ? state.birthdays.today : undefined;
  /** Race day: whoever runs it is out there too, loosening up before and with a medal after. */
  const race = state?.yard.race;
  const runner = PEOPLE_ON && race?.date === pet.today ? runnerOf(race, world!.home.members, personOf(PLAN.athlete)) : undefined;
  return (
    <BayScene
      night={night}
      weather={w?.kind ?? "partly"}
      paused={sheetOpen}
      actor={
        here || party || runner
          ? (scale) => (
              <span className="bday-bay">
                {party && <PixelStrip strip={decorStrip("balloons")} scale={scale} />}
                {here && <Out world={world} state={state} now={pet.now} today={pet.today} scale={scale} still={sheetOpen} cheer={cheer} />}
                {runner && <Runner who={runner} done={!!race!.done} scale={scale} still={sheetOpen} />}
              </span>
            )
          : undefined
      }
    >
      <h1>
        {party?.some((b) => b.who === myId()) ? "Happy birthday" : greeting(clock())}, {PLAN.athlete}
        {party?.some((b) => b.who === myId()) && "!"}
      </h1>
      <p>
        <b>{days}</b> {days === 1 ? "day" : "days"} to race day
      </p>
      <p aria-live="polite">
        {w ? (
          <>
            <b>{w.tempF}°</b> {w.label} · {w.place}
          </>
        ) : wx.status === "loading" ? (
          <>
            <Loader size={4} /> Checking the weather…
          </>
        ) : (
          <>
            Weather unavailable{" "}
            <button type="button" onClick={retry}>
              Retry
            </button>
          </>
        )}
      </p>
    </BayScene>
  );
}

/** Only as wide as they are, so the pet has its place beside them. */
const RUNNER = { x: PERSON_MID - 16, y: PERSON_FEET - 64, w: 32, h: 66 };
function Runner({ who, done, scale, still }: { who: PersonId; done: boolean; scale: number; still: boolean }) {
  return (
    <span className="bay-runner" style={{ marginBottom: (RUNNER.y + RUNNER.h - PERSON_H + 2) * scale }}>
      <PixelStrip strip={personStrip({ who, outfit: "race", bib: true, medal: done }, done ? "wave" : "stretch")} crop={RUNNER} scale={scale} still={still} />
    </span>
  );
}

/** The pet, out on the headland. It lives its own life here too, only quieter than at home. */
function Out({ world, state, now, today, scale, still, cheer }: { world: World; state: PetState; now: number; today: string; scale: number; still: boolean; cheer: number }) {
  const look: PetLook = lookOf(world.pet, state);
  const life: Life = {
    stage: state.stage,
    species: world.pet.species,
    mood: state.mood,
    hour: localHour(world.home.tz, now),
    glow: state.glow,
    progress: state.progress,
    ready: state.evolveReady,
    waiting: false,
    trained: world.activity.some((a) => a.date === today && a.result && a.plan !== "rest"),
    resting: false,
    muddy: state.muddy,
    quiet: true,
  };
  const hop = useHop(cheer, look, state);
  const [range] = useState<[number, number]>([-12, 4]);
  const act = usePetLife(!still && !hop, life, look, range);
  const rest = restingAnim(life);
  const egg = state.stage === "egg";
  const head = look.stage === "egg" ? 20 : anchorsOf(look.species, look.stage === "champion" ? "adult" : look.stage).headTop;
  return (
    <a
      href="#pet"
      aria-label={egg ? "Go to your egg" : `Go to ${world.pet.name}`}
      style={{ transform: `translateX(${act.x * scale}px)`, transition: act.dist ? `transform ${act.ms}ms steps(${act.dist})` : "none" } as CSSProperties}
    >
      <PixelSprite look={look} anim={hop ? "happy" : (act.anim ?? rest)} take={hop ? -cheer : act.take} scale={scale} style={act.left && act.dist ? { transform: "scaleX(-1)" } : undefined} />
      {rest === "sleep" && (
        <span className="pk-bay__zzz" style={{ top: `${((head + SPRITE_TOP) / SPRITE_H) * 100}%` }} aria-hidden="true">
          <i>z</i>
          <i>z</i>
          <i>Z</i>
        </span>
      )}
    </a>
  );
}
