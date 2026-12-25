import { useState, type ReactNode } from "react";
import { Button, Card, Icon, PET_CROP, PixelItem, PixelSprite, ProgressBar, TextField, type PetLook } from "../../design-system";
import { accessoryById, foodById } from "../../data/petCatalog";
import { gameById } from "../../data/petGames";
import { STAGES, STEP_GOAL, goalMet, myDay, petState, type Activity, type PetEvent, type PetRow, type PetState, type World } from "../../lib/pet";
import { fmtMi, fmtShort, iso, parseISO } from "../../lib/dates";
import { played } from "../../lib/petPlays";
import { CATEGORY } from "../../design-system";
import { DEMO } from "../../lib/mode";
import { myId, petDo, setSteps } from "../../state/pet";

/* ---------- today's team ---------- */

function workoutText(a: Activity | undefined): string {
  if (!a || a.plan === "none") return a?.result ? "Workout done" : "No workout planned";
  if (a.plan === "rest") return a.result ? "Rest day, honored" : "Rest day";
  const label = a.cat ? CATEGORY[a.cat].label : "Workout";
  return a.result ? `${label} done${a.miles ? ` · ${fmtMi(a.miles)} mi` : ""}` : `${label} to do`;
}

export function TeamCard({ world, today, onSync, footer }: { world: World; today: string; onSync?: ReactNode; footer?: ReactNode }) {
  const me = myId();
  const can = myDay(world, me!, today);
  const members = [...world.home.members].sort((a, b) => Number(b.id === me) - Number(a.id === me));
  const met = members.filter((m) => goalMet(world.activity.find((a) => a.userId === m.id && a.date === today))).length;
  return (
    <Card size="lg">
      <div className="upnext-head">
        <div>
          <span className="t-eyebrow">{members.length > 1 ? "Today's team" : "Today"}</span>
          <h2 className="h-card">{met === members.length ? "Goal met!" : members.length > 1 ? `${met} of ${members.length} goals met` : "Goal: workout or 10,000 steps"}</h2>
        </div>
        {met === members.length && <PixelItem id="chestopen" scale={2} />}
      </div>
      {members.map((m) => {
        const a = world.activity.find((x) => x.userId === m.id && x.date === today);
        const steps = a?.steps ?? 0;
        return (
          <div className="pet-member" key={m.id}>
            <span className="pet-member__check" data-on={goalMet(a) || undefined}>
              <Icon.Check />
            </span>
            <div>
              <b>
                {m.id === me && !DEMO ? "You" : m.name}
                <small>{workoutText(a)}</small>
              </b>
              <ProgressBar value={steps / STEP_GOAL} label={`${m.name}'s steps`} color={steps >= STEP_GOAL ? "var(--px-green)" : undefined} />
              <small className="t-muted">
                {steps.toLocaleString()} of {STEP_GOAL.toLocaleString()} steps
              </small>
            </div>
            {m.id !== me && (
              <Button size="sm" variant="soft" disabled={!can.cheer} onClick={() => petDo("cheer", m.id)}>
                {can.cheer ? "High-five" : "Sent!"}
              </Button>
            )}
          </div>
        );
      })}
      <StepsForm key={today} date={today} steps={world.activity.find((a) => a.userId === me && a.date === today)?.steps ?? 0} sync={onSync} />
      {footer}
    </Card>
  );
}

function StepsForm({ date, steps, sync }: { date: string; steps: number; sync?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState("");
  if (!open)
    return (
      <div className="chips">
        {sync}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setV(steps ? String(steps) : "");
            setOpen(true);
          }}
        >
          {steps ? "Edit steps" : "Add steps"}
        </Button>
      </div>
    );
  const n = parseInt(v.replace(/\D/g, ""), 10);
  return (
    <form
      className="pet-inline"
      onSubmit={(e) => {
        e.preventDefault();
        if (!isNaN(n)) setSteps(date, n);
        setOpen(false);
      }}
    >
      <TextField label="Steps today" inputMode="numeric" value={v} autoFocus placeholder="From the Health app" onChange={(e) => setV(e.target.value)} />
      <Button type="submit" variant="soft" disabled={isNaN(n)}>
        Save
      </Button>
    </form>
  );
}

/* ---------- lately ---------- */

function ago(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 2) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
const ICON: Partial<Record<PetEvent["kind"], string>> = { pet: "heart", bath: "soap", play: "ball", gift: "gift", chest: "chest", cheer: "hand", sitter: "sitter", evolve: "glow", equip: "hanger" };

function sentence(e: PetEvent, w: World, me: string | null, n: number): string | null {
  const who = e.userId === me ? "You" : (w.home.members.find((m) => m.id === e.userId)?.name ?? "Someone");
  const pet = w.pet.name;
  switch (e.kind) {
    case "feed":
      return `${who} gave ${pet} ${foodById(e.item ?? "")?.name.toLowerCase() ?? "a snack"}`;
    case "pet":
      return `${who} cuddled ${pet}${n > 1 ? ` ×${n}` : ""}`;
    case "bath":
      return `${who} gave ${pet} a bath`;
    case "play":
      return `${who} ${gameById(played(e)?.game ?? "dash")!.did}${e.amount ? ` and won ${e.amount} coins` : ""}`;
    case "buy":
      return foodById(e.item ?? "") ? null : `${who} bought the ${accessoryById(e.item ?? "")?.name.toLowerCase()}`;
    case "chest":
      return `${who} opened a ${w.home.members.length > 1 ? "team" : "goal"} chest`;
    case "cheer":
      return `${who} sent ${e.item === me ? "you" : (w.home.members.find((m) => m.id === e.item)?.name ?? "a teammate")} a high-five`;
    case "sitter":
      return `${who} booked the pet sitter`;
    case "evolve":
      return e.item?.startsWith("baby") ? `${pet} hatched!` : `${pet} became ${e.item?.startsWith("adult") ? "an" : "a"} ${e.item?.split(":")[0]}!`;
    default:
      return null;
  }
}

export function LatelyCard({ world, now }: { world: World; now: number }) {
  const me = myId();
  const rows: Array<{ e: PetEvent; n: number }> = [];
  [...world.events]
    .filter((e) => e.petId === world.pet.id)
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .forEach((e) => {
      const last = rows[rows.length - 1];
      if (last && last.e.kind === e.kind && last.e.userId === e.userId && last.e.day === e.day && e.kind === "pet") last.n++;
      else if (rows.length < 30 && sentence(e, world, me, 1)) rows.push({ e, n: 1 });
    });
  if (!rows.length) return null;
  return (
    <Card size="lg">
      <h2 className="h-card">Lately</h2>
      <ul className="pet-feed">
        {rows.slice(0, 7).map(({ e, n }) => (
          <li key={e.id}>
            <PixelItem id={e.kind === "feed" ? (e.item ?? "kibble") : e.kind === "buy" ? "shop" : (ICON[e.kind] ?? "heart")} scale={1} />
            <span>{sentence(e, world, me, n)}</span>
            <small className="t-muted">{ago(now - new Date(e.at).getTime())}</small>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- growth & album ---------- */

export function GrowthCard({ state, look }: { state: PetState; look: PetLook }) {
  return (
    <Card size="lg">
      <div className="upnext-head">
        <div>
          <span className="t-eyebrow">Growing up</span>
          <h2 className="h-card">{state.evolveReady ? "Ready to grow!" : state.next ? `${Math.max(0, state.next.xp - state.xp).toLocaleString()} growth to ${state.next.label.toLowerCase()}` : "Fully grown champion"}</h2>
        </div>
      </div>
      <ol className="pet-path">
        {STAGES.map((s, i) => (
          <li key={s.id} data-on={i <= state.stageIdx || undefined} data-now={i === state.stageIdx || undefined}>
            <PixelSprite look={{ species: look.species, stage: s.id, radiant: i === state.stageIdx && look.radiant }} scale={1} still={i > state.stageIdx} crop={PET_CROP} label={i <= state.stageIdx ? s.label : `${s.label}, not reached yet`} />
            <span>{s.label}</span>
          </li>
        ))}
      </ol>
      <ul className="pet-how">
        <li>
          <PixelItem id="shoe" scale={1} /> Workouts and 10,000-step days make it grow.
        </li>
        <li>
          <PixelItem id="glow" scale={1} /> A steady week raises Glow, which adds up to 25% more growth. Rest days count.
        </li>
      </ul>
    </Card>
  );
}

export function lookOf(pet: PetRow, s: PetState): PetLook {
  return { species: pet.species, stage: s.stage, wear: s.wear, radiant: s.radiant, mud: s.muddy };
}
export function factsOf(world: World, pet: PetRow, s: PetState) {
  const until = pet.departedAt ? iso(new Date(pet.departedAt)) : "9999";
  const a = world.activity.filter((x) => x.date >= pet.adoptedOn && x.date <= until);
  return { days: s.age, miles: a.reduce((t, x) => t + x.miles, 0), steps: a.reduce((t, x) => t + x.steps, 0), stage: STAGES[s.stageIdx].label, together: world.home.members.length > 1 };
}

export function AlbumCard({ world, past, now, today }: { world: World; past: PetRow[]; now: number; today: string }) {
  if (!past.length) return null;
  return (
    <Card size="lg">
      <h2 className="h-card">Album</h2>
      <ul className="pet-album">
        {past.map((p) => {
          const w = { ...world, pet: p };
          const s = petState(w, now, today);
          const f = factsOf(world, p, s);
          return (
            <li key={p.id}>
              <PixelSprite look={{ ...lookOf(p, s), mud: false }} scale={2} still crop={PET_CROP} />
              <b>{p.name}</b>
              <small className="t-secondary">
                {f.stage} · {f.days} {f.days === 1 ? "day" : "days"} · {fmtMi(f.miles)} mi
              </small>
              <small className="t-muted">From {fmtShort(parseISO(p.adoptedOn))}</small>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
