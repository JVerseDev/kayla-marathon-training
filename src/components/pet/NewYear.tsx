import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { PixelSprite, type HomeLayout, type PetLook } from "../../design-system";
import { FIREWORK_MS, Fireworks, SHELLS, gapFor } from "../../design-system/pixel/fireworks";
import { color } from "../../design-system/pixel/render";
import { SPRITE_H, SPRITE_TOP, SPRITE_W } from "../../design-system/pixel/species";
import { Button, IconButton, Pix, type RoomSize } from "../../design-system/pocket";
import { FRIENDS, friendById } from "../../data/petFriends";
import { welcomeLine } from "../../data/peopleLines";
import { COUNT, midnightOf, theirSpot } from "../../lib/people";
import { isNamed, type PetState, type World } from "../../lib/pet";
import { watchSpots } from "../../lib/seats";
import { clock } from "../../state/pet";
import { markNewYear } from "../../state/seenPet";
import { play, prepare } from "../../state/sound";
import { hostOf } from "./Away";
import { inCrowd } from "./Gathering";
import { Guest, useGuests } from "./Guests";
import { HomeStage, OnFloor } from "./Home";
import { Couple, type Act } from "./People";
import { Scene } from "./Scene";

/*
 * Welcome to the new year, once on each phone: the yard at night, three, two, one, then the year in lights over the fence.
 * Kayla and Jan, the pet (or its egg) and friends you've met watch. Tapping the sky sets off another one. Nothing is given,
 * so nobody misses anything. When it's due: `yearToWelcome` in lib/people.ts.
 */

const FEET = SPRITE_TOP + 42;
/** Pictures of the sky it makes up for at once, after a hiccup. */
const CATCH_UP = 40;
/** Friends who come to watch. */
const FRIENDS_THERE = 7;
/** Grass in front of the pet, for the friends: the rest of a tall screen is sky. `floor` in pixel/yard.ts, turned around. */
const GRASS = 116;
/** On a very low screen the back row of friends stays home, so the year has a sky to stand in. */
export const sunk = (h: number) => h < 190 ? 36 : Math.max(0, Math.min(176 - GRASS, Math.round((h * 0.6 - GRASS) / 0.4)));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** What the two of them do after the bang, and for how long. */
const PARTY: Array<[Act, ms: number]> = [["joy", 2600], ["hug", 5200], ["sparkler", 6000], ["lean", 5600], ["sparkler", 6000], ["hands", 4600], ["hug", 4400]];

/** The middle of the year in the sky: below the button in the corner, above everybody's heads. */
const yearAt = (f: Fireworks, gap: number) => Math.round(Math.max(gap * 3.5 + 4, Math.min(f.h * 0.34, gap * 3.5 + 30)));

/** The sky as a canvas in art pixels. The engine is made once; `onReady` hands it out. */
function Sky({ w, h, scale, still, onReady }: { w: number; h: number; scale: number; still?: boolean; onReady: (f: Fireworks) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Fireworks>(undefined);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    // The show goes on when the size changes.
    const first = !engine.current || still;
    const show = first ? new Fireworks(w, h) : engine.current!;
    engine.current = show;
    show.w = w;
    show.h = h;
    const paint = () => {
      g.clearRect(0, 0, w, h);
      show.paint((x, y, size, key) => {
        g.fillStyle = color(key);
        g.fillRect(x, y, size, size);
      });
    };
    if (first) onReady(show);
    if (still) {
      // One picture: everything open, nothing moving.
      for (let i = 0; i < 8; i++) show.step();
      return paint();
    }
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const n = Math.floor((now - last) / FIREWORK_MS);
      if (!n) return;
      // In step with the clock, also on a slow phone. Back from the background it goes on where it was.
      last = n > CATCH_UP ? now : last + n * FIREWORK_MS;
      for (let i = 0; i < Math.min(n, CATCH_UP); i++) show.step();
      paint();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, still]);
  return <canvas ref={ref} className="newyear__sky" width={w} height={h} style={{ width: w * scale, height: h * scale }} aria-hidden="true" />;
}

export function NewYear({ year, world, state, look, onDone }: { year: number; world: World; state: PetState; look: PetLook; onDone: () => void }) {
  const [still] = useState(calm);
  const [step, setStep] = useState<"count" | "year">(still ? "year" : "count");
  const [left, setLeft] = useState(3);
  const [act, setAct] = useState(0);
  const egg = state.stage === "egg";
  const [host] = useState(() => (state.awayAt !== undefined ? hostOf(state, world.pet.id) : undefined));
  const name = isNamed(world.pet) ? world.pet.name : "your pet";
  const { met } = state.guests;
  // Whoever takes care of the pet right now brings it along, so they come first.
  const friends = useMemo(() => [...(host ? [host] : []), ...FRIENDS.map((f) => f.id).filter((id) => met.includes(id) && id !== host)].slice(0, FRIENDS_THERE), []); // eslint-disable-line react-hooks/exhaustive-deps
  const guests = useGuests(friends.map(inCrowd), true);
  const who = { species: look.species, stage: look.stage };
  const show = useRef<Fireworks>(undefined);
  const timers = useRef<number[]>([]);
  const later = (ms: number, then: () => void) => void timers.current.push(window.setTimeout(then, ms));
  /** Until when the year is in the sky, and where it ends. */
  const free = useRef(0);
  const below = useRef(0);
  const pop = () => play("firework", { who, game: true });

  /** The year goes up: a rocket for each digit, then shells left and right of it. */
  const light = (stay = 62) => {
    const f = show.current;
    if (!f) return;
    const text = String(year);
    const gap = gapFor(text, f.w, f.h);
    const y = yearAt(f, gap);
    free.current = Date.now() + stay * FIREWORK_MS + 1200;
    below.current = y + gap * 4 + 14;
    [...text].forEach((_, i) =>
      later(i * 230, () => {
        const x = f.w / 2 + (i - (text.length - 1) / 2) * gap * 6.2;
        f.rocket(x, y, () => {
          f.write(text, f.w / 2, y, gap, stay - i * 3, i);
          pop();
        });
      }),
    );
  };
  const random = () => {
    const f = show.current;
    if (!f || document.hidden) return;
    const kind = SHELLS[Math.floor(Math.random() * SHELLS.length)];
    const x = f.w * (0.12 + Math.random() * 0.76);
    // While the year is up there, they stay under it.
    const top = Date.now() < free.current ? Math.min(f.h * 0.66, below.current) : f.h * 0.14;
    const y = top + Math.random() * Math.max(6, f.h * 0.68 - top);
    f.rocket(x, y, () => {
      f.burst(x, y, kind);
      pop();
    });
  };
  const ready = useCallback((f: Fireworks) => {
    show.current = f;
    if (!still) return;
    const text = String(year);
    const gap = gapFor(text, f.w, f.h);
    f.write(text, f.w / 2, yearAt(f, gap), gap, 99);
    f.burst(f.w * 0.16, f.h * 0.7, "round");
    f.burst(f.w * 0.84, f.h * 0.66, "heart");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    prepare(["count", "newyear", "firework"], who);
    if (still) return markNewYear(year);
    // Before midnight the count ends right on it; opened later, it counts all the same.
    const wait = midnightOf(world.home.tz, year) - clock().getTime();
    const end = wait > 0 && wait <= COUNT ? wait : COUNT;
    for (const n of [3, 2, 1]) {
      const at = end - n * 1000;
      if (at < -500) continue;
      later(Math.max(0, at) + 60, () => {
        setLeft(n);
        const f = show.current;
        if (f) f.write(String(n), f.w / 2, Math.round(f.h * 0.45), Math.max(3, Math.min(8, Math.floor(f.h / 9))), 7);
        play("count", { who, game: true });
      });
    }
    later(end, () => {
      setStep("year");
      markNewYear(year);
      play("newyear", { who, game: true });
      light();
    });
    const list = timers.current;
    return () => {
      list.forEach(clearTimeout);
      list.length = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The big ones first, close together; then one now and then, and the year once more every so often.
  useEffect(() => {
    if (step !== "year" || still) return;
    let n = 0;
    let t = 0;
    const next = () => {
      n++;
      if (n % 14 === 0) light(44);
      else random();
      t = window.setTimeout(next, n < 9 ? 380 : 1500 + Math.random() * 900);
    };
    t = window.setTimeout(next, 2000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  useEffect(() => {
    if (step !== "year" || still) return;
    const t = window.setTimeout(() => setAct(act + 1), PARTY[act % PARTY.length][1]);
    return () => window.clearTimeout(t);
  }, [step, act, still]);

  const done = () => {
    markNewYear(year);
    onDone();
  };
  const tap = (e: PointerEvent<HTMLButtonElement>, s: number) => {
    const f = show.current;
    if (!f || still) return;
    const box = e.currentTarget.getBoundingClientRect();
    // The room may be drawn smaller than it is (the demo phone), so by share, not by pixel.
    const x = ((e.clientX - box.left) / box.width) * (box.width / s);
    const y = ((e.clientY - box.top) / box.height) * (box.height / s);
    f.launch(Math.max(4, Math.min(f.w - 4, x)), Math.max(5, y));
    later(420, pop);
  };
  const pet = (room: RoomSize, l: HomeLayout) => {
    const s = room.scale;
    const glad = step === "year" && act < 2;
    return (
      <OnFloor room={room} x={l.pet.x} y={l.pet.y + SPRITE_H - FEET} w={SPRITE_W} h={SPRITE_H}>
        <span className="home-pet__shadow" style={{ width: (egg ? 18 : 24) * s, height: 3 * s, bottom: (SPRITE_H - FEET - 2) * s }} />
        <PixelSprite look={{ ...look, mud: false, wear: egg ? look.wear : { ...look.wear, head: "party" } }} anim={still ? "idle" : egg ? (glad ? "hop" : "wiggle") : glad ? "happy" : step === "count" ? "tailwag" : "idle"} scale={s} />
      </OnFloor>
    );
  };

  return (
    <Scene className="party newyear" label={`Welcome, ${year}!`} canClose onClose={done}>
      <div className="party__room">
        <HomeStage view="whole" scene="yard" pieces={{}} light="night" sky="clear" plain sunk={sunk} yard={{ flowers: state.flowers.bed, open: true }}>
          {(room, l, below = 0) => {
            const s = room.scale;
            // Down to the fence, behind everybody's heads.
            const high = l.floor - 12;
            const spot = theirSpot(l);
            const spots = watchSpots(l, friends.length).filter((q) => q.y <= l.h - below - 2);
            const seats = guests.stays.map((g) => ({ g, seat: spots[friends.indexOf(g.v.friend)] })).filter((q) => q.seat).sort((p, q) => p.seat.y - q.seat.y);
            const folk = (front: boolean) => seats.filter(({ seat }) => seat.y > l.pet.y + 8 === front).map(({ g, seat }) => <Guest key={g.v.key} room={room} s={g} seat={seat} on front={front} play={guests} hat onHello={() => guests.hello(g.v.key)} />);
            return (
              <>
                <Sky w={room.w} h={high} scale={s} still={still} onReady={ready} />
                <button type="button" className="newyear__tap" aria-label="Set off a firework" style={{ height: high * s }} onPointerDown={(e) => tap(e, s)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && random()} />
                <Couple room={room} x={spot.x} y={spot.y} act={still ? "hug" : step === "count" ? "hands" : PARTY[act % PARTY.length][0]} outfit="winter" />
                {folk(false)}
                {pet(room, l)}
                {folk(true)}
              </>
            );
          }}
        </HomeStage>
        <IconButton label="Close" className="party__skip" onClick={done}>
          <Pix name="close" />
        </IconButton>
      </div>
      <div className="party__words" aria-live="polite">
        {step === "count" ? (
          <>
            <h2>{left}…</h2>
            <p>{host ? `${friendById(host)!.short} brought ${name} over to watch.` : egg ? "Even the egg is wide awake." : `Look up, ${name}!`}</p>
          </>
        ) : (
          <>
            <h2>Happy New Year!</h2>
            <p>{welcomeLine(year)}</p>
            {!still && <p className="newyear__hint">Tap the sky for another one.</p>}
            <Button variant="primary" size="lg" block onClick={done}>
              Hello, {year}!
            </Button>
          </>
        )}
      </div>
    </Scene>
  );
}
