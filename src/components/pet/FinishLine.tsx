import { useEffect, useMemo, useState } from "react";
import { PixelSprite, PixelStrip, type HomeLayout, type PetLook } from "../../design-system";
import { ARCH_FEET, ARCH_H, ARCH_W, RIBBON_TEARS, drawArch, drawRibbon } from "../../design-system/pixel/finish";
import { PERSON_FEET, PERSON_H, type PersonId } from "../../design-system/pixel/people";
import { customStrip } from "../../design-system/pixel/render";
import { SPRITE_H, SPRITE_TOP, SPRITE_W } from "../../design-system/pixel/species";
import { Button, IconButton, Pix, type RoomSize } from "../../design-system/pocket";
import { FINISH } from "../../data/peopleLines";
import { FRIENDS } from "../../data/petFriends";
import { otherOf, theirSpot } from "../../lib/people";
import type { PetState, World } from "../../lib/pet";
import { watchSpots } from "../../lib/seats";
import type { RaceWeek } from "../../lib/yard";
import { markFinish } from "../../state/seenPet";
import { play, prepare } from "../../state/sound";
import { hostOf } from "./Away";
import { Confetti, inCrowd } from "./Gathering";
import { Guest, useGuests } from "./Guests";
import { HomeStage, OnFloor } from "./Home";
import { sunk } from "./NewYear";
import { Couple, NAME, OFF, Person } from "./People";
import { Scene } from "./Scene";

/*
 * The finish line, once on each phone: a race was run and logged. The runner comes through the ribbon, gets the medal, and
 * the one who cheered runs over for a hug. The pet (or its egg) and friends you've met watch. Nothing is given here (ribbons
 * and the medal are earned with the race itself), so nobody misses anything. When it's due: `finishedRace` in lib/yard.ts.
 */

const FEET = SPRITE_TOP + 42;
const FRIENDS_THERE = 6;
/** How the ribbon tears, one picture at a time. */
const TEAR = 80;
/** Milliseconds after the ribbon: the jump, then the medal, then the hug. */
const JUMP = 2300;
const MEDAL = 1900;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ribbon = (t: number) => customStrip(`ribbon ${t}`, 0, () => [drawRibbon(t)]);
const tearing = () => customStrip("ribbon tears", TEAR, () => Array.from({ length: RIBBON_TEARS }, (_, t) => drawRibbon(t)));

export function FinishLine({ race, runner, mine, world, state, look, onDone }: { race: RaceWeek; runner: PersonId; /** You ran it. */ mine: boolean; world: World; state: PetState; look: PetLook; onDone: () => void }) {
  const [still] = useState(calm);
  const [step, setStep] = useState<"run" | "through" | "medal" | "over" | "hug">(still ? "hug" : "run");
  const [torn, setTorn] = useState(still);
  const [act, setAct] = useState(0);
  const other = otherOf(runner);
  const egg = state.stage === "egg";
  const [host] = useState(() => (state.awayAt !== undefined ? hostOf(state, world.pet.id) : undefined));
  const { met } = state.guests;
  const friends = useMemo(() => [...(host ? [host] : []), ...FRIENDS.map((f) => f.id).filter((id) => met.includes(id) && id !== host)].slice(0, FRIENDS_THERE), []); // eslint-disable-line react-hooks/exhaustive-deps
  const guests = useGuests(friends.map(inCrowd), true);
  const who = { species: look.species, stage: look.stage };
  const fill = (s: string) => s.replace("{runner}", NAME[runner]).replace("{other}", NAME[other]);

  const through = () => {
    setStep("through");
    markFinish(race.date);
    play("finish", { who });
  };
  useEffect(() => {
    prepare(["finish"], who);
    if (still) markFinish(race.date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const go = (ms: number, then: () => void) => {
      const t = window.setTimeout(then, ms);
      return () => window.clearTimeout(t);
    };
    // Runs and walks end by themselves; these two are for a page that was in the background meanwhile.
    if (step === "run") return go(6000, through);
    if (step === "over") return go(5000, () => setStep("hug"));
    if (step === "through") return go(JUMP, () => setStep("medal"));
    if (step === "medal") return go(MEDAL, () => setStep("over"));
    if (!still) return go(5200, () => setAct(act + 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, act]);
  useEffect(() => {
    if (step !== "through") return;
    const t = window.setTimeout(() => setTorn(true), TEAR * RIBBON_TEARS - 20);
    return () => window.clearTimeout(t);
  }, [step]);

  const done = () => {
    markFinish(race.date);
    onDone();
  };
  /** A tap goes on to the hug. */
  const skip = () => {
    if (step === "run") return through();
    setTorn(true);
    setStep("hug");
  };

  const art = (room: RoomSize, l: HomeLayout, front: boolean) => {
    const at = theirSpot(l);
    return (
      <OnFloor room={room} x={at.x} y={at.y + (front ? 1 : -3) + ARCH_H - ARCH_FEET} w={ARCH_W} h={ARCH_H} className="finish__arch">
        <PixelStrip strip={front ? (step === "run" ? ribbon(0) : torn ? ribbon(RIBBON_TEARS - 1) : tearing()) : customStrip(`arch ${race.id}`, 0, () => [drawArch(race.id)])} scale={room.scale} />
      </OnFloor>
    );
  };
  /** Each has a side: Jan comes from the left, Kayla from the right, and so does whoever cheers. */
  const side = (p: PersonId) => (p === "jan" ? -1 : 1);
  const pair = (room: RoomSize, l: HomeLayout) => {
    const s = room.scale;
    const at = theirSpot(l);
    const wears = { [runner]: { outfit: "race" as const, bib: true, medal: true } };
    if (step === "hug") return <Couple room={room} x={at.x} y={at.y} act={(["hug", "cheer", "lean", "hands"] as const)[act % 4]} wears={wears} />;
    const wing = Math.min(at.x - 15, 58);
    // On the grass in front of the pond and the tree.
    const near = 17;
    return (
      <div className="home-people" style={{ left: at.x * s, top: (at.y - PERSON_FEET) * s, height: PERSON_H * s }}>
        <Person
          key={step === "over" ? "over" : "cheers"}
          s={s}
          down={step === "over" ? 0 : near}
          x={step === "over" ? OFF[other] : side(other) * wing}
          look={{ who: other }}
          anim={step === "over" ? "run" : step === "run" ? "sign" : step === "through" ? "cheer" : "clap"}
          left={step === "over" && side(other) > 0}
          from={step === "over" ? { d: side(other) * (wing - Math.abs(OFF[other])), down: near, done: () => setStep("hug") } : undefined}
        />
        <Person
          key={step === "run" ? "runs" : "here"}
          s={s}
          x={OFF[runner]}
          look={{ who: runner, outfit: "race", bib: true, medal: step === "medal" || step === "over" }}
          anim={step === "run" ? "run" : step === "through" ? "joy" : "wave"}
          left={step === "run" && side(runner) > 0}
          from={step === "run" ? { d: side(runner) * (at.x + 24), done: through } : undefined}
        />
      </div>
    );
  };

  return (
    <Scene className="party finish" label={`${NAME[runner]} finished the race`} canClose onClose={done}>
      <div className="party__room">
        <HomeStage view="whole" scene="yard" pieces={{}} light="day" sky="clear" plain sunk={sunk} yard={{ flowers: state.flowers.bed, open: true }}>
          {(room, l, below = 0) => {
            const s = room.scale;
            const spots = watchSpots(l, friends.length).filter((q) => q.y <= l.h - below - 2);
            const seats = guests.stays.map((g) => ({ g, seat: spots[friends.indexOf(g.v.friend)] })).filter((q) => q.seat).sort((p, q) => p.seat.y - q.seat.y);
            const folk = (front: boolean) => seats.filter(({ seat }) => seat.y > l.pet.y + 8 === front).map(({ g, seat }) => <Guest key={g.v.key} room={room} s={g} seat={seat} on front={front} play={guests} hat={false} onHello={() => guests.hello(g.v.key)} />);
            const glad = step !== "run" && act < 1;
            return (
              <>
                {art(room, l, false)}
                {pair(room, l)}
                {art(room, l, true)}
                {folk(false)}
                <OnFloor room={room} x={l.pet.x} y={l.pet.y + SPRITE_H - FEET} w={SPRITE_W} h={SPRITE_H}>
                  <span className="home-pet__shadow" style={{ width: (egg ? 18 : 24) * s, height: 3 * s, bottom: (SPRITE_H - FEET - 2) * s }} />
                  <PixelSprite look={{ ...look, mud: false }} anim={still ? "idle" : egg ? (glad ? "hop" : "wiggle") : glad ? "happy" : step === "run" ? "tailwag" : "idle"} scale={s} />
                </OnFloor>
                {folk(true)}
                {!still && step !== "run" && <Confetti room={room} />}
              </>
            );
          }}
        </HomeStage>
        {step !== "hug" && <button type="button" className="home-skip" tabIndex={-1} aria-hidden="true" onClick={skip} />}
        <IconButton label="Close" className="party__skip" onClick={done}>
          <Pix name="close" />
        </IconButton>
      </div>
      <div className="party__words" aria-live="polite">
        {step === "run" ? (
          <h2>{fill(FINISH.coming)}</h2>
        ) : step === "through" ? (
          <h2>{FINISH.through}</h2>
        ) : step === "medal" || step === "over" ? (
          <h2>{fill(FINISH.medal)}</h2>
        ) : (
          <>
            <h2>{fill((mine ? FINISH.you : FINISH.end)[race.id])}</h2>
            <p>{mine ? fill(FINISH.cheered) : "You cheered the whole way."}</p>
            <Button variant="primary" size="lg" block onClick={done}>
              Hooray!
            </Button>
          </>
        )}
      </div>
    </Scene>
  );
}
