import { useState, type FormEvent } from "react";
import { EGG_CROP, PixelSprite, artCrop, cx, type SpeciesId } from "../../design-system";
import { Button, Callout, Field, Panel, Pix } from "../../design-system/pocket";
import { SPECIES, speciesInfo } from "../../data/petCatalog";
import { DEMO } from "../../lib/mode";
import { PLAN } from "../../lib/plan";
import { adopt, joinHome } from "../../state/pet";
import { play } from "../../state/sound";
import { SoundSwitch } from "./Home";

/** Fits every young animal, ears and horns included; the picker leaves room for jumps too. */
const LINEUP_CROP = artCrop(1, 3, 38, 40);
const PICK_CROP = artCrop(0, -3, 40, 46);
/** So they don't all blink at once. */
const outOfStep = (i: number) => ({ animationDelay: `${-i * 1370}ms` });
const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");

/** All eight, side by side. */
export const PetLineup = () => (
  <div className="pet-lineup" role="img" aria-label="Golden retriever, pig, panda, highland cow, capybara, alpaca, red panda and bunny">
    {SPECIES.map((s, i) => (
      <PixelSprite key={s.id} look={{ species: s.id, stage: "junior" }} scale={2} crop={LINEUP_CROP} style={outOfStep(i)} />
    ))}
  </div>
);

const Intro = ({ eyebrow, title, children }: { eyebrow: string; title: string; children: string }) => (
  <header className="home-intro">
    <span className="pk-label">{eyebrow}</span>
    <h1>{title}</h1>
    <p>{children}</p>
  </header>
);

/** The code from the other phone: the two of you raise the one pet. */
function Join() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await joinHome(code);
      window.scrollTo(0, 0);
    } catch (x) {
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title="Have an invite code?">
      <form className="home-join" onSubmit={submit}>
        <Field label="Invite code" hint={`From ${PLAN.partner}'s Pet tab`} value={code} maxLength={6} autoCapitalize="characters" autoCorrect="off" autoComplete="off" onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <Button type="submit" variant="primary" loading={busy} disabled={code.trim().length < 6}>
          Join
        </Button>
      </form>
      {error && (
        <Callout tone="error" icon={<Pix name="info" />}>
          {error}
        </Callout>
      )}
    </Panel>
  );
}

/** Jan's side of adopting: Kayla chooses every pet. `joined`: already share a home, so the new egg turns up by itself. */
export function WaitForPet({ joined }: { joined: boolean }) {
  return (
    <>
      <Intro eyebrow={joined ? "A fresh start" : "New family member"} title={`${PLAN.partner} chooses the pet`}>
        {joined ? "The new egg shows up here as soon as it's picked." : `Once it's picked, an invite code shows up on ${PLAN.partner}'s Pet tab. Type it in here and you'll raise it together.`}
      </Intro>
      <Panel variant="inset">
        <PetLineup />
      </Panel>
      {!joined && <Join />}
    </>
  );
}

/**
 * Pick an egg and take it home; it gets its name when it hatches. Kayla's side only (see `canPick`).
 * The button waits at the bottom of the screen, by the thumb, from the moment one is picked.
 */
export function AdoptPet({ again }: { again: boolean }) {
  const [species, setSpecies] = useState<SpeciesId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const info = species && speciesInfo(species);

  /** Every animal says something when it's picked. */
  const choose = (id: SpeciesId) => {
    setSpecies(id);
    setError("");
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
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="home-intro-row">
        <Intro eyebrow={again ? "A fresh start" : "New family member"} title={again ? "Pick a new egg" : "Who's coming home?"}>
          {`${DEMO ? "Your workouts and steps help it grow." : "You'll raise it together: both of your workouts and steps help it grow."} It hatches after a few days of training.`}
        </Intro>
        <SoundSwitch who={{ species: species ?? "golden", stage: "junior" }} />
      </div>
      <div className="home-pick" data-pk-volume="loud">
        {SPECIES.map((s, i) => (
          <button type="button" key={s.id} className={cx("home-pick__tile", species === s.id && "is-on")} aria-pressed={species === s.id} onClick={() => choose(s.id)}>
            <PixelSprite look={{ species: s.id, stage: "junior" }} anim={species === s.id ? "signature" : "idle"} scale={2} crop={PICK_CROP} style={species === s.id ? undefined : outOfStep(i)} />
            <b>{s.name}</b>
            <small>{s.blurb}</small>
          </button>
        ))}
      </div>
      {info && (
        <div className="home-take" data-pk-volume="loud">
          <PixelSprite look={{ species: info.id, stage: "egg" }} scale={2} crop={EGG_CROP} />
          <p role="status">
            <b>{info.name} egg</b>
            <small>{error || "You name it later."}</small>
          </p>
          <Button variant="primary" loading={busy} onClick={go}>
            {error ? "Try again" : "Take it home"}
          </Button>
        </div>
      )}
    </>
  );
}
