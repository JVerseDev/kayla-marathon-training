import type { ReactNode } from "react";
import { CATEGORY, PixelItem } from "../../design-system";
import { IconButton, Panel, Pix, Sheet } from "../../design-system/pocket";
import { DEMO } from "../../lib/mode";
import { POINTS, STAGES, STEP_GOAL, STEP_HALF, type Activity, type PersonPoints, type PetState, type World } from "../../lib/pet";
import { myId } from "../../state/pet";

/** Opens the explanation (`PointsSheet`). Sits wherever points are shown. */
export function PointsButton({ onClick }: { onClick: () => void }) {
  return (
    <IconButton variant="plain" label="How points work" aria-haspopup="dialog" onClick={onClick}>
      <Pix name="info" />
    </IconButton>
  );
}

/* ---------- today ---------- */

function whatFor(p: PersonPoints, a: Activity | undefined): string {
  const parts = [
    p.workout && `${a?.cat ? CATEGORY[a.cat].label : "Workout"} ${p.workout}`,
    p.rest && `Rest day ${p.rest}`,
    p.steps && `Steps ${p.steps}`,
  ].filter(Boolean);
  if (parts.length) return parts.join(" · ");
  return a?.plan === "rest" ? "Rest day, counts toward the goal" : "Nothing yet today";
}

interface Line {
  who: string;
  what: string;
  points: number;
}
/**
 * One shared total: who added what, then what doing it together and being steady added. It adds up, it never ranks: no
 * order by points, no shares, nothing about who did more.
 */
export function PointsList({ lines, together, steady = 0, sum }: { lines: Line[]; together: number; steady?: number; sum: string }) {
  return (
    <ul>
      {lines.map((l) => (
        <li key={l.who}>
          <span>
            <b>{l.who}</b>
            <small>{l.what}</small>
          </span>
          <b>{l.points}</b>
        </li>
      ))}
      {together > 0 && (
        <li>
          <span>{lines.length > 1 ? "You both met your goal" : "Goal met"}</span>
          <b>{together}</b>
        </li>
      )}
      {steady > 0 && (
        <li>
          <span>Steady week</span>
          <b>{steady}</b>
        </li>
      )}
      <li className="pet-points__sum">
        <span>{sum}</span>
        <b>{lines.reduce((s, l) => s + l.points, together + steady)}</b>
      </li>
    </ul>
  );
}

export function PointsToday({ world, state, onInfo }: { world: World; state: PetState; onInfo: () => void }) {
  const me = myId();
  const { people, together, steady, date } = state.points;
  const name = (id: string) => (id === me && !DEMO ? "You" : world.home.members.find((m) => m.id === id)!.name);
  const lines = [...people]
    .sort((a, b) => Number(b.id === me) - Number(a.id === me))
    .map((p) => ({ who: name(p.id), what: whatFor(p, world.activity.find((a) => a.userId === p.id && a.date === date)), points: p.xp }));
  return (
    <section className="pet-points" aria-label="Points today">
      <div className="pet-points__head">
        <span className="pk-label">Points today</span>
        <PointsButton onClick={onInfo} />
      </div>
      <PointsList lines={lines} together={together} steady={steady} sum={state.stage === "egg" ? "Added to the egg today" : "Added today"} />
    </section>
  );
}

/** A made-up day, to show how two people fill one total. Without `other`, a day on your own. */
export function PointsExample({ other }: { other?: string }) {
  const full = POINTS.workout + POINTS.full;
  const lines = [{ who: "You", what: `Workout ${full} · Steps ${POINTS.steps}`, points: full + POINTS.steps }];
  if (other) lines.push({ who: other, what: `Workout ${full}`, points: full });
  return (
    <div className="pet-points pet-points--example">
      <PointsList lines={lines} together={POINTS.together} sum={other ? "Added to your egg, together" : "Added to the egg"} />
    </div>
  );
}

/* ---------- how it works ---------- */

function Row({ icon, title, text, value }: { icon: string; title: string; text?: ReactNode; value?: string }) {
  return (
    <li>
      <PixelItem id={icon} scale={1} />
      <span>
        <b>{title}</b>
        {text && <small>{text}</small>}
      </span>
      {value && <b>{value}</b>}
    </li>
  );
}
const workout = (base: number) => ({ value: String(base + POINTS.full), text: `${base} if you cut it short, ${base + POINTS.extra} if you go above & beyond` });

/** Every number here comes from the rules themselves (`POINTS`, `STAGES`), so it can't go out of date. */
export function PointsSheet({ open, onClose, together }: { open: boolean; onClose: () => void; together: boolean }) {
  return (
    <Sheet open={open} onClose={onClose} title="How points work">
      <p className="pk-second">
        {together ? "What the two of you do goes into one total, for the same pet." : "Everything you do goes into one total for your pet."} Points make it hatch and grow up.
      </p>
      <Panel className="pet-legend">
        <h3 className="pk-panel__title">{together ? "Each of you can add" : "What adds points"}</h3>
        <ul>
          <Row icon="flame" title="Workout" {...workout(POINTS.workout)} />
          <Row icon="flame" title="Long run" {...workout(POINTS.long)} />
          <Row icon="flame" title="Race" {...workout(POINTS.race)} />
          <Row icon="shoe" title={`${STEP_GOAL.toLocaleString()} steps`} value={String(POINTS.steps)} text={`${STEP_HALF.toLocaleString()} steps give ${POINTS.halfSteps}`} />
          <Row icon="glow" title="Rest day" value={String(POINTS.rest)} text="When you check it off on Today" />
        </ul>
      </Panel>
      <Panel className="pet-legend">
        <h3 className="pk-panel__title">Extra on top</h3>
        <ul>
          <Row icon="chest" title={together ? "You both meet your goal" : "You meet your goal"} value={String(POINTS.together)} text={`A workout, ${STEP_GOAL.toLocaleString()} steps or a planned rest day. A rest day counts by itself.`} />
          <Row icon="glow" title="Steady week" value={`up to ${POINTS.steady * 100}%`} text="The steadier your last seven days, the more everything counts" />
        </ul>
      </Panel>
      <Panel className="pet-legend">
        <h3 className="pk-panel__title">What the words mean</h3>
        <ul>
          <Row icon="glow" title="Warmth" text={`How close the egg is to hatching. It starts at ${POINTS.start} and hatches at ${STAGES[1].xp}.`} />
          <Row icon="glow" title="Glow" text="How steady your last seven days were. Rest days count." />
          <Row icon="coin" title="Coins" text="For the shop only. Food, cuddles, baths and games keep your pet happy, but they don't add points." />
        </ul>
      </Panel>
      <Panel className="pet-legend">
        <h3 className="pk-panel__title">Points for each stage</h3>
        <ul>
          {STAGES.slice(1).map((s) => (
            <li key={s.id}>
              <span>
                <b>{s.label}</b>
              </span>
              <b>{s.xp.toLocaleString()}</b>
            </li>
          ))}
        </ul>
      </Panel>
      <p className="pk-second">A missed day never takes points away.</p>
    </Sheet>
  );
}
