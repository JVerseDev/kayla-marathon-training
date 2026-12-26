import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, HATCH, PixelItem, PixelSprite, PixelStrip, brokenShell, customStrip, hatchAt, hatchFrames, lengthOf, type AnimId, type PetLook, type StageId } from "../../design-system";
import { fmtMi } from "../../lib/dates";
import { speciesInfo } from "../../data/petCatalog";
import { STAGES, isNamed, seeded, type PetRow } from "../../lib/pet";
import { PLAN } from "../../lib/plan";
import { play, prepare } from "../../state/sound";
import { NamePet } from "./NamePet";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Full-screen scene: locks scrolling, holds focus, Escape closes it once `canClose`. */
function Scene({ label, canClose, onClose, children, tone }: { label: string; canClose: boolean; onClose: () => void; children: ReactNode; tone: "night" | "dawn" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      if (last && document.contains(last)) last.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && canClose && onClose();
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [canClose, onClose]);
  return createPortal(
    <div className={`pet-scene pet-scene--${tone}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>
      {children}
    </div>,
    document.body,
  );
}

/** Screens lower than this get a smaller pet. pet.css knows it too. */
const SHORT = 720;
/** Smaller on short phones, so the name and its button fit under it. */
const useSceneScale = () => useState(() => (window.innerHeight < SHORT ? 4 : 6))[0];
const STAGE_LINE: Record<StageId, string> = {
  egg: "",
  baby: "Hello, world! Feed it a little every day and give it plenty of cuddles.",
  junior: "Bigger paws, bigger dreams. Your workouts did this.",
  adult: "Ready for the long runs, and the long naps after.",
  champion: "A true champion. Every mile, every rest day, every step got you here.",
};

/**
 * Evolution: the old shape flickers into the new one, a flash, then the reveal.
 * 0 ms wobble · 1200 flicker, getting faster · 3300 flash · 3500 reveal + confetti.
 */
export function EvolveScene({ from, to, pet, onDone }: { from: PetLook; to: PetLook; pet: PetRow; onDone: () => void }) {
  const { name } = pet;
  const scale = useSceneScale();
  const [step, setStep] = useState<"build" | "flash" | "reveal">(() => (reduced() ? "reveal" : "build"));
  const [showNew, setShowNew] = useState(false);
  useEffect(() => {
    if (step !== "build") return;
    const ts: number[] = [];
    let t = 1200;
    let on = false;
    for (let gap = 340; t < 3300; gap = Math.max(60, gap * 0.82)) {
      const v = (on = !on);
      ts.push(window.setTimeout(() => setShowNew(v), t));
      t += gap;
    }
    ts.push(window.setTimeout(() => setStep("flash"), 3300), window.setTimeout(() => setStep("reveal"), 3550));
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const label = STAGES.find((s) => s.id === to.stage)!.label;
  const done = step === "reveal";
  // Two sounds: one while it changes (its last notes are the flash), one for the new pet.
  const sounds = useRef<Array<() => void>>([]);
  useEffect(() => {
    if (step !== "flash") sounds.current.push(play(step === "reveal" ? "tune" : "growing", { who: to }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  useEffect(() => () => sounds.current.forEach((stop) => stop()), []);
  return (
    <Scene label={`${name} is growing`} canClose={done} onClose={onDone} tone="night">
      <div className="pet-scene__art" data-step={step}>
        {done ? (
          <>
            <Confetti />
            <span className="pet-scene__new">
              <Debut look={to} scale={scale} />
            </span>
          </>
        ) : (
          <span className={showNew ? "pet-scene__shape" : step === "build" ? undefined : "pet-scene__shape"}>
            <PixelSprite look={showNew ? to : from} scale={scale} still={showNew} />
          </span>
        )}
      </div>
      <div className="pet-scene__text" aria-live="polite">
        {done ? (
          <>
            <h2>{to.stage === "champion" ? `${name} is a champion!` : `${name} is ${to.stage === "adult" ? "all grown up" : `a ${label.toLowerCase()} now`}!`}</h2>
            <p>{STAGE_LINE[to.stage]}</p>
            {to.radiant && <p className="pet-scene__radiant">✨ Radiant coat, for training so consistently</p>}
            <Button variant="primary" size="lg" onClick={onDone}>
              Amazing!
            </Button>
          </>
        ) : (
          <h2>{`${name} feels tingly…`}</h2>
        )}
      </div>
      {step === "flash" && <div className="pet-scene__flash" />}
    </Scene>
  );
}

/** What's said while the shell breaks, from which picture on (see `HATCH`). */
const HATCH_LINES: Array<[from: number, line: string]> = [
  [0, "The egg is cracking…"],
  [HATCH.lid + 2, "Who's in there?"],
  [HATCH.shut, "Oh! A bit shy…"],
  [HATCH.pop, "Peekaboo!"],
];

/**
 * Hatching. The egg waits for a tap (without one, phones stay silent), then breaks open and the little one climbs out
 * (`hatchFrames`). It ends with its name: whoever chose the pet gives it one (`onDone` hears which), the other person sees
 * who will. Each phone plays it once, however long after the other one. `onCrack`: it has begun.
 */
export function HatchScene({ pet, radiant, names, onCrack, onLater, onDone }: { pet: PetRow; radiant: boolean; names: boolean; onCrack: () => void; onLater: () => void; onDone: (named?: string) => void }) {
  const { species, name } = pet;
  const scale = useSceneScale();
  const [step, setStep] = useState<"wait" | "open" | "out">("wait");
  const [line, setLine] = useState(0);
  const baby: PetLook = { species, stage: "baby", radiant };
  // Drawn before the tap, so it answers right away.
  const [strip, shell] = useMemo(
    () => [customStrip(`hatch:${species}:${radiant}`, HATCH.ms, () => hatchFrames(species, radiant)), customStrip(`shell:${species}`, 0, () => [brokenShell(species)])],
    [species, radiant],
  );
  const sounds = useRef<Array<() => void>>([]);
  const say = (id: "hatching" | "tune") => sounds.current.push(play(id, { who: { species, stage: "baby" } }));
  useEffect(() => {
    prepare(["hatching", "tune"], { species, stage: "baby" });
    return () => sounds.current.forEach((stop) => stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const tap = () => {
    if (step !== "wait") return;
    onCrack();
    const calm = reduced();
    say(calm ? "tune" : "hatching");
    setStep(calm ? "out" : "open");
  };
  useEffect(() => {
    if (step !== "open") return;
    const ts = HATCH_LINES.map(([from], i) => window.setTimeout(() => setLine(i), hatchAt(from) * 1000));
    ts.push(
      window.setTimeout(() => {
        setStep("out");
        say("tune");
      }, hatchAt(HATCH.end) * 1000),
    );
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  const out = step === "out";
  return (
    <Scene label="The egg is hatching" canClose={step !== "open"} onClose={() => (out ? onDone() : onLater())} tone="night">
      <div className="pet-scene__art">
        {(out || line === HATCH_LINES.length - 1) && <Confetti />}
        {step === "wait" ? (
          <button type="button" className="pet-scene__egg" onClick={tap} aria-label="Tap the egg to help it hatch">
            <PixelSprite look={{ species, stage: "egg" }} anim="hatching" scale={scale} />
          </button>
        ) : step === "open" ? (
          <PixelStrip strip={strip} scale={scale} />
        ) : (
          <>
            <PixelStrip strip={shell} scale={scale} className="pet-scene__shell" />
            <Debut look={baby} scale={scale} />
          </>
        )}
      </div>
      <div className="pet-scene__text" aria-live="polite">
        {step === "wait" ? (
          <>
            <h2>It's time!</h2>
            <p>Someone wants to come out. Tap the egg to help.</p>
            <Button variant="ghost" onClick={onLater}>
              Not now
            </Button>
          </>
        ) : step === "open" ? (
          <h2>{HATCH_LINES[line][1]}</h2>
        ) : (
          <>
            <h2>{isNamed(pet) ? `${name} hatched!` : "It hatched!"}</h2>
            <p>{names || isNamed(pet) ? STAGE_LINE.baby : `A baby ${speciesInfo(species).name.toLowerCase()}! ${PLAN.partner} gets to name it.`}</p>
            {radiant && <p className="pet-scene__radiant">✨ Radiant coat, for training so consistently</p>}
            {names ? (
              <NamePet pet={pet} onNamed={onDone} />
            ) : (
              <Button variant="primary" size="lg" onClick={() => onDone()}>
                {isNamed(pet) ? `Hi, ${name}!` : "Hi, little one!"}
              </Button>
            )}
          </>
        )}
      </div>
    </Scene>
  );
}

/** The new stage shows what it can do: two happy bounces, its own move, then it settles down. */
const SHOW: Record<StageId, AnimId> = { egg: "hop", baby: "tumble", junior: "pounce", adult: "signature", champion: "victory" };
function Debut({ look, scale }: { look: PetLook; scale: number }) {
  const [i, setI] = useState(0);
  const acts: AnimId[] = ["happy", "happy", SHOW[look.stage], "idle"];
  const anim = acts[i];
  useEffect(() => {
    if (anim === "idle" || reduced()) return;
    const t = window.setTimeout(() => setI(i + 1), lengthOf(look, anim));
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  return <PixelSprite look={look} anim={anim} take={i} scale={scale} />;
}

function Confetti() {
  return (
    <span className="pet-confetti" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => (
        <i key={i} data-c={i % 5} style={{ left: `${seeded("x" + i) * 100}%`, animationDelay: `${seeded("d" + i) * 1400}ms`, animationDuration: `${1500 + seeded("s" + i) * 1200}ms` }} />
      ))}
    </span>
  );
}

export interface FarewellFacts {
  days: number;
  miles: number;
  steps: number;
  stage: string;
  together: boolean;
}

/** The goodbye: the pet walks off with its bag, then its letter. */
export function FarewellScene({ pet, look, facts, onDone }: { pet: PetRow; look: PetLook; facts: FarewellFacts; onDone: () => void }) {
  const [letter, setLetter] = useState(reduced);
  useEffect(() => {
    const t = window.setTimeout(() => setLetter(true), 4200);
    const stop = play("bye", { who: look });
    return () => {
      window.clearTimeout(t);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Scene label={`${pet.name} has left`} canClose={letter} onClose={onDone} tone="dawn">
      {!letter ? (
        <>
          <div className="pet-farewell">
            <span className="pet-farewell__walk">
              <PixelSprite look={{ ...look, mud: false }} anim="run" scale={4} />
              <PixelItem id="bag" scale={3} />
            </span>
          </div>
          <div className="pet-scene__text">
            <h2>{pet.name} is heading off…</h2>
          </div>
        </>
      ) : (
        <article className="pet-letter">
          <PixelItem id="letter" scale={3} />
          <h2>{facts.together ? "Dear you two," : "Dear friend,"}</h2>
          <p>
            I've gone to live on a farm by the coast. They have snacks, soft hills and a very slow running club. Thank you for {facts.days} {facts.days === 1 ? "day" : "days"} together
            {facts.miles > 0 ? `, ${fmtMi(facts.miles)} miles` : ""}
            {facts.steps > 0 ? ` and ${facts.steps.toLocaleString()} steps` : ""}.
          </p>
          <p>I'm happy here. There's an egg that could use a home, if you're ready.</p>
          <p className="pet-letter__sign">Love, {pet.name}</p>
          <Button variant="primary" size="lg" block onClick={onDone}>
            Goodbye, {pet.name}
          </Button>
        </article>
      )}
    </Scene>
  );
}
