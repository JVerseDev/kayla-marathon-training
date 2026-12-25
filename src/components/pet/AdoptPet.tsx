import { useEffect, useRef, useState } from "react";
import { Button, Callout, Card, Icon, PixelSprite, SectionHeader, TextField, cx } from "../../design-system";
import { SPECIES, speciesInfo } from "../../data/petCatalog";
import type { SpeciesId } from "../../design-system";
import { DEMO } from "../../lib/mode";
import { PLAN } from "../../lib/plan";
import { adopt } from "../../state/pet";
import { JoinCard } from "./PetConnect";

/** Fits every young animal, ears, horns and hops included. */
const PICK_CROP = { x: 1, y: 9, w: 38, h: 40 };

/** All eight, side by side. */
export const PetLineup = () => (
  <div className="pet-lineup" role="img" aria-label="Golden retriever, pig, panda, highland cow, capybara, alpaca, red panda and bunny">
    {SPECIES.map((s) => (
      <PixelSprite key={s.id} look={{ species: s.id, stage: "junior" }} scale={2} crop={PICK_CROP} />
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
          : `Once it's picked and named, an invite code shows up on ${PLAN.partner}'s Pet tab. Type it in here and you'll raise it together.`}
      </p>
      {!joined && <JoinCard />}
    </>
  );
}

/** Pick an egg, name it, take it home. Kayla's side only (see `canPick`). */
export function AdoptPet({ again }: { again: boolean }) {
  const [species, setSpecies] = useState<SpeciesId | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const info = species && speciesInfo(species);
  const nameRef = useRef<HTMLDivElement>(null);
  // The name card sits below eight pets: bring it into view when one is picked.
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (species) nameRef.current?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [species]);

  const go = async () => {
    if (!species || !name.trim()) return;
    setBusy(true);
    setError("");
    try {
      await adopt(species, name);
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
      <p className="t-secondary pet-lede">
        {DEMO ? "Your workouts and steps help it grow." : "You'll raise it together: both of your workouts and steps help it grow."} It hatches in a day or two.
      </p>
      <div className="pet-pick">
        {SPECIES.map((s) => (
          <button type="button" key={s.id} className={cx("pet-tile pet-tile--pick", species === s.id && "pet-tile--on")} aria-pressed={species === s.id} onClick={() => setSpecies(s.id)}>
            <PixelSprite look={{ species: s.id, stage: "junior" }} anim={species === s.id ? "happy" : "idle"} still={species !== s.id} scale={3} crop={PICK_CROP} />
            <b>{s.name}</b>
            <small>{s.blurb}</small>
          </button>
        ))}
      </div>
      {info && (
        <Card size="lg">
          <div className="pet-name" ref={nameRef}>
            <PixelSprite look={{ species: info.id, stage: "egg" }} scale={3} crop={{ x: 8, y: 22, w: 24, h: 28 }} />
            <div>
              <TextField label={`Name your ${info.name.toLowerCase()}`} value={name} maxLength={16} placeholder={info.names[0]} onChange={(e) => setName(e.target.value)} />
              <div className="chips">
                {info.names.map((n) => (
                  <button type="button" className="ds-chip" key={n} onClick={() => setName(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {error && (
            <Callout tone="error" icon={<Icon.Info />}>
              {error}
            </Callout>
          )}
          <Button variant="primary" size="lg" block loading={busy} disabled={!name.trim()} onClick={go}>
            {name.trim() ? `Adopt ${name.trim()}` : "Adopt"}
          </Button>
        </Card>
      )}
    </>
  );
}
