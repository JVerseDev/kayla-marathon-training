import { useEffect, useRef, useState } from "react";
import { Button, Callout, Card, EGG_CROP, Icon, PixelSprite, SectionHeader, artCrop, cx } from "../../design-system";
import { SPECIES, speciesInfo } from "../../data/petCatalog";
import type { SpeciesId } from "../../design-system";
import { DEMO } from "../../lib/mode";
import { PLAN } from "../../lib/plan";
import { adopt } from "../../state/pet";
import { play } from "../../state/sound";
import { JoinCard } from "./PetConnect";
import { SoundButton } from "./SoundButton";

/** Fits every young animal, ears and horns included; the picker leaves room for jumps too. */
const LINEUP_CROP = artCrop(1, 3, 38, 40);
const PICK_CROP = artCrop(0, -3, 40, 46);
/** So they don't all blink at once. */
const outOfStep = (i: number) => ({ animationDelay: `${-i * 1370}ms` });

/** All eight, side by side. */
export const PetLineup = () => (
  <div className="pet-lineup" role="img" aria-label="Golden retriever, pig, panda, highland cow, capybara, alpaca, red panda and bunny">
    {SPECIES.map((s, i) => (
      <PixelSprite key={s.id} look={{ species: s.id, stage: "junior" }} scale={2} crop={LINEUP_CROP} style={outOfStep(i)} />
    ))}
  </div>
);

/** Jan's side of adopting: Kayla chooses every pet. `joined`: already share a home, so the new egg turns up by itself. */
export function WaitForPet({ joined }: { joined: boolean }) {
  return (
    <>
      <SectionHeader eyebrow={joined ? "A fresh start" : "New family member"} title={`${PLAN.partner} chooses the pet`} />
      <PetLineup />
      <p className="t-secondary pet-lede">
        {joined
          ? "The new egg shows up here as soon as it's picked."
          : `Once it's picked, an invite code shows up on ${PLAN.partner}'s Pet tab. Type it in here and you'll raise it together.`}
      </p>
      {!joined && <JoinCard />}
    </>
  );
}

/** Pick an egg and take it home; it gets its name when it hatches. Kayla's side only (see `canPick`). */
export function AdoptPet({ again }: { again: boolean }) {
  const [species, setSpecies] = useState<SpeciesId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const info = species && speciesInfo(species);
  const eggRef = useRef<HTMLDivElement>(null);
  // The egg sits below eight pets: bring it into view when one is picked.
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (species) eggRef.current?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [species]);

  /** Every animal says something when it's picked. */
  const choose = (id: SpeciesId) => {
    setSpecies(id);
    play("voice", { who: { species: id, stage: "junior" } });
  };
  const go = async () => {
    if (!species) return;
    setBusy(true);
    setError("");
    try {
      await adopt(species);
      play("home", { who: { species, stage: "egg" } });
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SectionHeader eyebrow={again ? "A fresh start" : "New family member"} title={again ? "Pick a new egg" : "Who's coming home?"} />
      <div className="pet-lede-row">
        <p className="t-secondary pet-lede">
          {DEMO ? "Your workouts and steps help it grow." : "You'll raise it together: both of your workouts and steps help it grow."} It hatches after a few days of training.
        </p>
        <SoundButton who={{ species: species ?? "golden", stage: "junior" }} />
      </div>
      <div className="pet-pick">
        {SPECIES.map((s, i) => (
          <button type="button" key={s.id} className={cx("pet-tile pet-tile--pick", species === s.id && "pet-tile--on")} aria-pressed={species === s.id} onClick={() => choose(s.id)}>
            <PixelSprite look={{ species: s.id, stage: "junior" }} anim={species === s.id ? "signature" : "idle"} scale={3} crop={PICK_CROP} style={species === s.id ? undefined : outOfStep(i)} />
            <b>{s.name}</b>
            <small>{s.blurb}</small>
          </button>
        ))}
      </div>
      {info && (
        <Card size="lg">
          <div className="pet-egg" ref={eggRef}>
            <PixelSprite look={{ species: info.id, stage: "egg" }} scale={3} crop={EGG_CROP} />
            <div>
              <h2 className="h-card">{info.name} egg</h2>
              <p className="t-secondary">You get to name it when it hatches.</p>
            </div>
          </div>
          {error && (
            <Callout tone="error" icon={<Icon.Info />}>
              {error}
            </Callout>
          )}
          <Button variant="primary" size="lg" block loading={busy} onClick={go}>
            Take this egg home
          </Button>
        </Card>
      )}
    </>
  );
}
