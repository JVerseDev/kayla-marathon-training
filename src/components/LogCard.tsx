import { useEffect, useRef, useState } from "react";
import { Flower } from "../design-system/notebook";
import { Button, Chip, CountUp, DoneStamp, Field, Fold, Pix, ProgressTrack, RatingPips, SaveLight, Stepper, TextArea, catColor } from "../design-system/pocket";
import type { PlanDay } from "../data/types";
import { fmtMi } from "../lib/dates";
import { SPECIES, bloomState, weekBouquet } from "../lib/garden";
import { DEMO } from "../lib/mode";
import { PLAN, weekStats } from "../lib/plan";
import { entry, logKey, setEntry, toggleDone, useLog } from "../state/log";
import { retryAll, useSaveStatus } from "../state/sync";
import { useApp } from "./AppContext";
import { PetNote } from "./pet/PetNote";

/**
 * Finishing a workout: one button, saved at once. What went with it (miles, effort, notes) unfolds underneath and is always optional.
 * Mount it with the day as `key`. `onCheer`: the moment the pet should be glad, where it's on screen itself; otherwise its line here hops.
 */
export function LogCard({ day, onCheer }: { day: PlanDay; onCheer?: () => void }) {
  const log = useLog();
  const { todayIdx } = useApp();
  const e = entry(log, day);
  const rest = day.cat === "rest";
  const save = useSaveStatus(logKey(day.date));
  const [details, setDetails] = useState(false);
  /** Set when it's finished right here: how many miles the week had before. The stamp, the bar and the pet move only then. */
  const [fresh, setFresh] = useState<number | null>(null);
  const [hops, setHops] = useState(0);
  const cheer = onCheer ?? (() => setHops((n) => n + 1));
  const week = weekStats(log, day.week, todayIdx);

  const finish = () => {
    setFresh(e.done ? null : week.logged);
    toggleDone(day);
  };

  return (
    <div className="log">
      {e.done ? (
        <div className="log__done">
          <DoneStamp fresh={fresh !== null} color={catColor(day.cat).dot} onLanded={day.miles > 0 ? undefined : cheer}>
            {rest ? "Rested" : "Done"}
          </DoneStamp>
          <Button size="sm" variant="quiet" onClick={finish}>
            Undo
          </Button>
        </div>
      ) : (
        <div className="log__todo">
          <Button variant="primary" size="lg" block onClick={finish}>
            {rest ? "Mark rest day done" : "Mark complete"}
          </Button>
          <Button size="sm" variant="quiet" aria-expanded={details} onClick={() => setDetails(!details)}>
            {details ? "Hide details" : rest ? "Add a note" : "Add details"}
          </Button>
        </div>
      )}
      {e.done && day.miles > 0 && (
        <div className="log__week">
          <span>
            Week {day.week}{" "}
            <b>
              <CountUp value={week.logged} from={fresh ?? undefined} format={fmtMi} /> / {fmtMi(week.w.miles)} mi
            </b>
          </span>
          <ProgressTrack value={week.logged / week.w.miles} from={fresh === null ? undefined : fresh / week.w.miles} label={`Miles in week ${day.week}`} onFilled={cheer} />
        </div>
      )}
      {(e.done || details) && <Fields day={day} />}
      {e.done && (
        <div className="log__grew">
          <GardenNote day={day} />
          <PetNote cheer={hops} />
        </div>
      )}
      {(e.done || details || save.state !== "idle") && <SaveLight state={save.state} idleText={DEMO ? "Saves by itself in this browser" : "Saves by itself to your account"} onRetry={retryAll} />}
    </div>
  );
}

/** Everything about how it went. All of it optional: miles left alone count as planned. */
function Fields({ day }: { day: PlanDay }) {
  const e = entry(useLog(), day);
  const run = day.miles > 0;
  /** Heart rate as it's being typed; otherwise what's saved. */
  const [hr, setHr] = useState<string | null>(null);
  const notes = <Notes day={day} />;
  if (day.cat === "rest") return notes;
  return (
    <div className="log__fields">
      {run && (
        <div className="log__miles">
          <span className="pk-label">Miles</span>
          <Stepper label="Miles you ran" unit="mi" step={0.5} max={99} editable value={e.miles ?? day.miles} onChange={(v) => setEntry(day, { miles: v })} onClear={() => setEntry(day, { miles: undefined })} />
        </div>
      )}
      <div className="log__effort">
        <span className="pk-label">Effort</span>
        <RatingPips label="Effort" mode="single" tone="var(--pk-z3)" value={e.rpe ?? null} onChange={(v) => setEntry(day, { rpe: v ?? undefined })} />
      </div>
      <Chip selected={!!e.bonus} onClick={() => setEntry(day, { bonus: e.bonus ? undefined : true, done: true })}>
        <Pix name="star" /> Went above &amp; beyond
      </Chip>
      <Fold variant="plain" title={run ? "Heart rate and notes" : "Notes"} defaultOpen={!!e.hr || !!e.notes}>
        {run && (
          <Field
            label="Average heart rate (bpm)"
            inputMode="numeric"
            enterKeyHint="done"
            placeholder="—"
            value={hr ?? e.hr ?? ""}
            onChange={(ev) => {
              const text = ev.target.value.replace(/\D/g, "").slice(0, 3);
              setHr(text);
              setEntry(day, { hr: text ? parseInt(text, 10) : undefined });
            }}
            onBlur={() => setHr(null)}
          />
        )}
        {notes}
      </Fold>
    </div>
  );
}

/** Saved a moment after you stop typing, and at once when you leave the day. */
function Notes({ day }: { day: PlanDay }) {
  const e = entry(useLog(), day);
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<string | null>(null);
  const flush = () => {
    window.clearTimeout(timer.current);
    if (pending.current !== null) setEntry(day, { notes: pending.current || undefined });
    pending.current = null;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => flush, []);
  return (
    <TextArea
      label="Notes"
      placeholder={day.cat === "rest" ? PLAN.restNotes : "How did it feel? Splits, fueling, soreness…"}
      value={draft ?? e.notes ?? ""}
      onChange={(ev) => {
        const v = ev.target.value;
        setDraft(v);
        pending.current = v;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, 400);
      }}
      onBlur={() => {
        flush();
        setDraft(null);
      }}
    />
  );
}

/** What this day grew, with a way there. */
function GardenNote({ day }: { day: PlanDay }) {
  const log = useLog();
  const { todayIdx } = useApp();
  const bloom = bloomState(log, day, todayIdx);
  const bouquet = weekBouquet(log, day.week, todayIdx);
  return (
    <a className="log__note" href="#garden">
      <span className="grown">
        <Flower species={SPECIES[day.cat]} state={bloom} size={36} fresh key={bloom} />
      </span>
      <span>
        <b>
          {bouquet !== "none"
            ? `Your week's ${bouquet === "gold" ? "golden " : ""}bouquet is ready`
            : bloom === "rainbow"
              ? "A rainbow flower bloomed!"
              : bloom === "sprout"
                ? "A sprout popped up"
                : bloom === "clover"
                  ? "A clover for resting well"
                  : "A flower bloomed"}
        </b>
        <small>{bouquet !== "none" ? "Open your garden to see it come together" : "See it in your garden"}</small>
      </span>
      <Pix name="next" />
    </a>
  );
}
