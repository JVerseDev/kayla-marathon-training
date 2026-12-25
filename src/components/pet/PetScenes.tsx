import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, PixelItem, PixelSprite, PixelStrip, customStrip, type PetLook, type StageId } from "../../design-system";
import { drawEgg } from "../../design-system/pixel/compose";
import { Painter } from "../../design-system/pixel/painter";
import { SPRITE_H, SPRITE_TOP, SPRITE_W } from "../../design-system/pixel/species";
import { fmtMi } from "../../lib/dates";
import { STAGES, seeded, type PetRow } from "../../lib/pet";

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
export function EvolveScene({ from, to, name, onDone }: { from: PetLook; to: PetLook; name: string; onDone: () => void }) {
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
  const hatch = from.stage === "egg";
  const egg = useMemo(
    () =>
      hatch &&
      customStrip(`hatch:${from.species}`, 300, () =>
        [0, 1, 1, 2, 2, 3].map((crack, i) => {
          const p = new Painter(SPRITE_W, SPRITE_H);
          p.oy = SPRITE_TOP;
          drawEgg(p, from.species, i % 2 ? 1 : -1, crack);
          return p;
        }),
      ),
    [hatch, from.species],
  );
  const done = step === "reveal";
  return (
    <Scene label={hatch ? `${name} is hatching` : `${name} is growing`} canClose={done} onClose={onDone} tone="night">
      <div className="pet-scene__art" data-step={step}>
        {done ? (
          <>
            <Confetti />
            <PixelSprite look={to} anim="happy" scale={6} className="pet-scene__new" />
          </>
        ) : (
          <span className={showNew ? "pet-scene__shape" : step === "build" ? undefined : "pet-scene__shape"}>
            {egg && !showNew ? <PixelStrip strip={egg} scale={6} /> : <PixelSprite look={showNew ? to : from} scale={6} still={showNew} />}
          </span>
        )}
      </div>
      <div className="pet-scene__text" aria-live="polite">
        {done ? (
          <>
            <h2>{hatch ? `${name} hatched!` : to.stage === "champion" ? `${name} is a champion!` : `${name} is ${to.stage === "adult" ? "all grown up" : `a ${label.toLowerCase()} now`}!`}</h2>
            <p>{STAGE_LINE[to.stage]}</p>
            {to.radiant && <p className="pet-scene__radiant">✨ Radiant coat, for training so consistently</p>}
            <Button variant="primary" size="lg" onClick={onDone}>
              {hatch ? `Hi, ${name}!` : "Amazing!"}
            </Button>
          </>
        ) : (
          <h2>{hatch ? "The egg is cracking…" : `${name} feels tingly…`}</h2>
        )}
      </div>
      {step === "flash" && <div className="pet-scene__flash" />}
    </Scene>
  );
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
    return () => window.clearTimeout(t);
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
