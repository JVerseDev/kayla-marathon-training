import { useEffect, useRef, useState } from "react";
import { Button, Callout, Card, Icon, PixelSprite, SectionHeader, TextField, cx } from "../../design-system";
import { SPECIES, speciesInfo } from "../../data/petCatalog";
import type { SpeciesId } from "../../design-system";
import { DEMO } from "../../lib/mode";
import { adopt } from "../../state/pet";
import { JoinCard } from "./PetConnect";

/** Pick an egg, name it, take it home. Also where the second person joins with a code. */
export function AdoptPet({ canJoin, again }: { canJoin: boolean; again: boolean }) {
  const [species, setSpecies] = useState<SpeciesId | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const info = species && speciesInfo(species);
  const nameRef = useRef<HTMLDivElement>(null);
  // The name card sits below seven pets: bring it into view when one is picked.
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
            <PixelSprite look={{ species: s.id, stage: "junior" }} anim={species === s.id ? "happy" : "idle"} still={species !== s.id} scale={3} crop={{ x: 2, y: 11, w: 36, h: 39 }} />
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
      {canJoin && !DEMO && <JoinCard />}
    </>
  );
}
