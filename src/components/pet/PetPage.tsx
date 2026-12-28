import { useState, type ReactNode } from "react";
import { CATEGORY, PET_CROP, PixelItem, PixelSprite, PixelStrip, poseStill, type PetLook } from "../../design-system";
import { Button, Callout, Field, IconButton, Label, Meter, Panel, Pix, ProgressTrack, Receipt, StageTrack, TrickRow } from "../../design-system/pocket";
import { LEVEL_XP, TRAITS, TRICKS, type TraitId } from "../../data/petGoals";
import { fmtMi, fmtShort, parseISO } from "../../lib/dates";
import { DEMO } from "../../lib/mode";
import { STAGES, STEP_GOAL, goalMet, isNamed, myDay, petState, type Activity, type PersonPoints, type PetRow, type PetState, type World } from "../../lib/pet";
import { levelProgress } from "../../lib/petGoals";
import { PLAN } from "../../lib/plan";
import { canPick, myId, petDo, renamePet } from "../../state/pet";
import { StepsEntry } from "../Steps";
import { Lately } from "./Lately";
import { factsOf, lookOf } from "./look";

/* The pet's page: everything about it that isn't the room. Opens from its name; on a wide window it sits beside the room. */

export interface PetPageProps {
  world: World;
  state: PetState;
  look: PetLook;
  /** Pets from before, newest first. */
  past: PetRow[];
  now: number;
  today: string;
  /** "How points work". */
  onPoints: () => void;
  /** Reminders, Apple Health, the invite code: the pet's settings. */
  onSettings: () => void;
  /** Everything you two did with it, on a page of its own. */
  onHistory: () => void;
  /** While it's an egg: how it hatches. */
  onGuide?: () => void;
  /** Apple Health: `true` runs the Shortcut, `false` offers to set it up, `undefined` hides it. */
  health?: boolean;
  onHealth?: () => void;
  /** Its voice, when it gets a new name. */
  onRenamed?: () => void;
  /** What it's like, once it has grown up. */
  trait?: TraitId;
  onTrick: (id: string) => void;
  /** Why it won't do any right now. */
  trickNote?: string;
  /** The name already stands above the page (the sheet's title). */
  titled?: boolean;
}

export function PetPage({ world, state, look, past, now, today, onPoints, onSettings, onHistory, onGuide, health, onHealth, onRenamed, trait, onTrick, trickNote, titled }: PetPageProps) {
  const pet = world.pet;
  const egg = state.stage === "egg";
  const together = world.home.members.length > 1;
  return (
    <div className="petpage">
      <header className="petpage__head">
        <PixelSprite look={look} scale={2} crop={PET_CROP} still />
        <div>
          {!titled && <h2>{isNamed(pet) ? pet.name : egg ? "The egg" : "Your pet"}</h2>}
          <p>
            {STAGES[state.stageIdx].label} · day {state.age}
          </p>
          {state.streak.current > 1 && (
            <p className="petpage__streak">
              <PixelItem id="flame" scale={1} /> {state.streak.current} days of care in a row
              {state.streak.best > state.streak.current ? ` · best ${state.streak.best}` : ""}
            </p>
          )}
        </div>
      </header>
      {isNamed(pet) ? (
        canPick() && <Rename key={pet.name} name={pet.name} onSaved={onRenamed} />
      ) : (
        <p className="petpage__note">
          {canPick() ? "You get" : `${PLAN.partner} gets`} to name it{egg ? " when it hatches" : ""}.{" "}
          {canPick() && !egg && (
            <Button variant="quiet" size="sm" onClick={onSettings}>
              Give it a name
            </Button>
          )}
        </p>
      )}

      <Panel
        title={
          <span className="petpage__title">
            Growing up
            <IconButton variant="plain" label="How points work" aria-haspopup="dialog" onClick={onPoints}>
              <Pix name="info" />
            </IconButton>
          </span>
        }
      >
        <StageTrack
          current={state.stageIdx}
          stages={STAGES.map((s, i) => ({ id: s.id, label: s.label, art: <PixelSprite look={{ species: look.species, stage: s.id, radiant: i === state.stageIdx && look.radiant }} scale={1} crop={PET_CROP} still /> }))}
        />
        {egg && <Meter icon={<PixelItem id="glow" scale={1} />} label="Warmth" value={state.progress * 100} color="var(--px-orange)" />}
        <p className="petpage__note">
          {state.evolveReady
            ? egg
              ? "Warm enough: it's ready to hatch!"
              : "Ready to grow!"
            : state.next
              ? egg
                ? `${state.xp} of ${state.next.xp} points${together ? ", from both of you" : ""}. Workouts, steps and rest days warm it up. It can't get hungry yet, so there's no rush.`
                : `${Math.max(0, state.next.xp - state.xp).toLocaleString()} points to ${state.next.label.toLowerCase()}.`
              : "A fully grown champion."}
        </p>
        {onGuide && (
          <Button block onClick={onGuide}>
            How to hatch the egg
          </Button>
        )}
      </Panel>

      <Today world={world} state={state} today={today} health={health} onHealth={onHealth} />

      {!egg && (
        <Panel title="How it's doing">
          <Meter icon={<PixelItem id="tummy" scale={1} />} label="Tummy" value={state.tummy} color="var(--px-orange)" low={state.tummy < 20} />
          <Meter icon={<PixelItem id="heart" scale={1} />} label="Heart" value={state.heart} color="var(--px-pink)" />
          <Meter icon={<PixelItem id="glow" scale={1} />} label="Glow" value={state.glow} color="var(--px-yellow)" />
          <p className="petpage__note">Food fills the tummy, cuddles and games the heart. Glow is how steady your last seven days were; rest days count.</p>
          {state.sitterUntil && (
            <p className="petpage__note">
              <PixelItem id="sitter" scale={1} /> The pet sitter is here until {new Date(state.sitterUntil).toLocaleDateString([], { weekday: "long" })}.
            </p>
          )}
        </Panel>
      )}

      {!egg && (
        <Panel title={`Level ${state.level}`}>
          <div className="petpage__level">
            <Meter size="sm" label={`On the way to level ${state.level + 1}`} value={levelProgress(state.xp) * 100} color="var(--pk-shell)" />
            <p className="petpage__note">{(LEVEL_XP - (state.xp % LEVEL_XP)).toLocaleString()} points to level {state.level + 1}. Every level pays a few coins, and some teach it a trick.</p>
          </div>
          <h3 className="pk-label">Tricks</h3>
          <TrickRow
            disabled={!!trickNote}
            onPick={onTrick}
            tricks={TRICKS.map((t) => ({ id: t.id, name: t.name, later: t.level > state.level ? `Level ${t.level}` : undefined, art: <PixelStrip strip={poseStill({ ...look, mud: false }, t.anim, t.still)} scale={1} crop={PET_CROP} /> }))}
          />
          {trickNote && <p className="petpage__note">{trickNote}</p>}
        </Panel>
      )}
      {trait && (
        <Panel title="Personality">
          <p className="petpage__trait">{TRAITS[trait].name}</p>
          <p className="petpage__note">{TRAITS[trait].blurb} It stays this way for good.</p>
        </Panel>
      )}

      <Lately world={world} past={past} now={now} onAll={onHistory} />
      <Album world={world} past={past} now={now} today={today} />

      {!DEMO && !together && (
        <Callout icon={<Pix name="person" />}>
          <b>Raising it together?</b> The invite code is in the pet's settings.
        </Callout>
      )}
      <Button block onClick={onSettings}>
        Pet settings
      </Button>
    </div>
  );
}

function Rename({ name, onSaved }: { name: string; onSaved?: () => void }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(name);
  const changed = !!v.trim() && v.trim() !== name;
  if (!open)
    return (
      <div>
        <Button variant="quiet" size="sm" onClick={() => setOpen(true)}>
          Rename
        </Button>
      </div>
    );
  return (
    <form
      className="petpage__form"
      onSubmit={(e) => {
        e.preventDefault();
        if (changed) {
          renamePet(v);
          onSaved?.();
        }
        setOpen(false);
      }}
    >
      <Field label="Pet's name" value={v} maxLength={16} autoFocus onChange={(e) => setV(e.target.value)} />
      <Button type="submit" variant="primary">
        {changed ? "Save" : "Done"}
      </Button>
    </form>
  );
}

/* ---------- today ---------- */

function workoutText(a: Activity | undefined): string {
  if (!a || a.plan === "none") return a?.result ? "Workout done" : "No workout planned";
  if (a.plan === "rest") return a.result ? "Rest day, honored" : "Rest day";
  const label = a.cat ? CATEGORY[a.cat].label : "Workout";
  return a.result ? `${label} done${a.miles ? ` · ${fmtMi(a.miles)} mi` : ""}` : `${label} to do`;
}
function whatFor(p: PersonPoints, a: Activity | undefined): string {
  const parts = [p.workout && `${a?.cat ? CATEGORY[a.cat].label : "Workout"} ${p.workout}`, p.rest && `Rest day ${p.rest}`, p.steps && `Steps ${p.steps}`].filter(Boolean);
  if (parts.length) return parts.join(" · ");
  return a?.plan === "rest" ? "Rest day, counts toward the goal" : "Nothing yet today";
}

/** Who did what today, and what it added. One shared total: it adds up, it never ranks. Always you first. */
function Today({ world, state, today, health, onHealth }: Pick<PetPageProps, "world" | "state" | "today" | "health" | "onHealth">) {
  const me = myId();
  const can = myDay(world, me!, today);
  const mineFirst = <T extends { id: string }>(list: T[]) => [...list].sort((a, b) => Number(b.id === me) - Number(a.id === me));
  const members = mineFirst(world.home.members);
  const met = members.filter((m) => goalMet(world.activity.find((a) => a.userId === m.id && a.date === today))).length;
  const nameOf = (id: string) => (id === me && !DEMO ? "You" : (world.home.members.find((m) => m.id === id)?.name ?? "Someone"));
  const { people, together, steady, date } = state.points;
  const lines: Array<{ what: ReactNode; points: ReactNode }> = mineFirst(people).map((p) => ({
    what: (
      <>
        <b>{nameOf(p.id)}</b> · {whatFor(p, world.activity.find((a) => a.userId === p.id && a.date === date))}
      </>
    ),
    points: p.xp,
  }));
  if (together > 0) lines.push({ what: people.length > 1 ? "You both met your goal" : "Goal met", points: together });
  if (steady > 0) lines.push({ what: "Steady week", points: steady });
  const sum = people.reduce((s, p) => s + p.xp, together + steady);
  return (
    <Panel title={met === members.length ? "Today: goal met!" : members.length > 1 ? `Today: ${met} of ${members.length} goals met` : "Today"}>
      {members.map((m) => {
        const a = world.activity.find((x) => x.userId === m.id && x.date === today);
        const steps = a?.steps ?? 0;
        return (
          <div className="petpage__member" key={m.id}>
            <span className="petpage__check" data-on={goalMet(a) || undefined}>
              <Pix name="check" label={goalMet(a) ? "Goal met" : undefined} />
            </span>
            <div>
              <b>{nameOf(m.id)}</b>
              <small>{workoutText(a)}</small>
              <ProgressTrack value={steps / STEP_GOAL} label={m.name === "You" ? "Your steps" : `${m.name}\'s steps`} color={steps >= STEP_GOAL ? "var(--pk-good)" : undefined} />
              <small>
                {steps.toLocaleString()} of {STEP_GOAL.toLocaleString()} steps
              </small>
            </div>
            {m.id !== me && (
              <Button size="sm" disabled={!can.cheer} onClick={() => petDo("cheer", m.id)}>
                {can.cheer ? "High-five" : "Sent!"}
              </Button>
            )}
          </div>
        );
      })}
      <StepsEntry key={today} date={today} steps={world.activity.find((a) => a.userId === me && a.date === today)?.steps ?? 0} health={health} onHealth={onHealth} />
      <Label>Points today</Label>
      <Receipt lines={lines} total={{ what: state.stage === "egg" ? "Added to the egg today" : "Added today", points: sum }} />
    </Panel>
  );
}

/* ---------- album ---------- */

/** Pets from before. Also shown by itself under a new egg. */
export function Album({ world, past, now, today }: { world: World; past: PetRow[]; now: number; today: string }) {
  if (!past.length) return null;
  return (
    <Panel title="Album">
      <ul className="petpage__album">
        {past.map((p) => {
          const s = petState({ ...world, pet: p }, now, today);
          const f = factsOf(world, p, s);
          return (
            <li key={p.id}>
              <PixelSprite look={{ ...lookOf(p, s), mud: false }} scale={2} still crop={PET_CROP} />
              <b>{p.name}</b>
              <small>
                {f.stage} · {f.days} {f.days === 1 ? "day" : "days"} · {fmtMi(f.miles)} mi
              </small>
              <small>From {fmtShort(parseISO(p.adoptedOn))}</small>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
