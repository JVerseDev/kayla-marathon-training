import { useEffect, useRef, useState } from "react";
import { Button, Card, Chip, Flower, Icon, RatingScale, SaveStatus, TextArea, TextField } from "../design-system";
import { SPECIES, bloomState, weekBouquet } from "../lib/garden";
import { useApp } from "./AppContext";
import { PetNote } from "./pet/PetNote";
import type { PlanDay } from "../data/types";
import { entry, logKey, setEntry, toggleDone, useLog } from "../state/log";
import { retryAll, useSaveStatus } from "../state/sync";
import { fmtMi } from "../lib/dates";
import { PLAN } from "../lib/plan";
import { DEMO } from "../lib/mode";

/** Mark complete + actual miles, HR, RPE and notes. Saves to Supabase on change (optimistic, with status). */
export function LogCard({ day }: { day: PlanDay }) {
  const log = useLog();
  const { todayIdx } = useApp();
  const e = entry(log, day);
  const bloom = bloomState(log, day, todayIdx);
  const bouquet = weekBouquet(log, day.week, todayIdx);
  const run = day.miles > 0;
  const save = useSaveStatus(logKey(day.date));
  const [notes, setNotes] = useState(e.notes ?? "");
  const timer = useRef<number | undefined>(undefined);
  const pendingNotes = useRef<{ day: PlanDay; v: string } | null>(null);

  const flushNotes = () => {
    window.clearTimeout(timer.current);
    const p = pendingNotes.current;
    pendingNotes.current = null;
    if (p) setEntry(p.day, { notes: p.v || undefined });
  };

  useEffect(() => {
    setNotes(entry(log, day).notes ?? "");
    // Switching days (or closing the sheet) mid-typing: save what was typed.
    return flushNotes;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.i]);

  return (
    <Card size="lg">
      <h3 style={{ fontSize: "var(--fs-xl)" }}>Log it</h3>
      <Button
        variant={e.done ? "soft" : "primary"}
        size="lg"
        block
        aria-pressed={!!e.done}
        icon={e.done ? <Icon.Check /> : null}
        onClick={() => toggleDone(day)}
      >
        {e.done ? "Completed!" : day.cat === "rest" ? "Mark rest day done" : "Mark complete"}
      </Button>
      {day.cat !== "rest" && (
        <div className="chips">
          <Chip selected={!!e.bonus} onClick={() => setEntry(day, { bonus: e.bonus ? undefined : true, done: true })}>
            ✨ Went above &amp; beyond
          </Chip>
        </div>
      )}
      {e.done && (
        <a className="garden-note" href="#garden">
          <Flower species={SPECIES[day.cat]} state={bloom} size={40} fresh key={bloom} />
          <span>
            <b>
              {bouquet !== "none"
                ? `Your week's ${bouquet === "gold" ? "golden " : ""}bouquet is ready 💐`
                : bloom === "rainbow"
                  ? "A rainbow flower bloomed!"
                  : bloom === "sprout"
                    ? "A sprout popped up"
                    : bloom === "clover"
                      ? "A clover for resting well"
                      : "A flower bloomed"}
            </b>
            <small>{bouquet !== "none" ? "Open your garden to see it come together →" : "See it in your garden →"}</small>
          </span>
        </a>
      )}
      {e.done && <PetNote />}
      {run && (
        <div className="fields-2">
          <TextField
            label="Actual miles"
            type="number"
            inputMode="decimal"
            step={0.1}
            min={0}
            placeholder={fmtMi(day.miles)}
            defaultValue={e.miles ?? ""}
            key={"mi" + day.i}
            onChange={(ev) => {
              const v = parseFloat(ev.target.value);
              setEntry(day, { miles: isNaN(v) ? undefined : Math.max(0, v) });
            }}
          />
          <TextField
            label="Avg HR (bpm)"
            type="number"
            inputMode="numeric"
            min={40}
            max={220}
            placeholder="—"
            defaultValue={e.hr ?? ""}
            key={"hr" + day.i}
            onChange={(ev) => {
              const v = parseInt(ev.target.value, 10);
              setEntry(day, { hr: isNaN(v) ? undefined : v });
            }}
          />
        </div>
      )}
      {day.cat !== "rest" && (
        <RatingScale label="Effort (RPE)" mode="single" tone="var(--fg)" value={e.rpe} onChange={(v) => setEntry(day, { rpe: v })} />
      )}
      <TextArea
        label="Notes & reflections"
        placeholder={day.cat === "rest" ? PLAN.restNotes : "How did it feel? Splits, fueling, soreness…"}
        value={notes}
        onChange={(ev) => {
          const v = ev.target.value;
          setNotes(v);
          window.clearTimeout(timer.current);
          pendingNotes.current = { day, v };
          timer.current = window.setTimeout(flushNotes, 400);
        }}
      />
      <SaveStatus state={save.state} savedAt={save.savedAt ?? e.updatedAt} idleText={DEMO ? "Saves automatically in this browser" : "Saves automatically to your account"} onRetry={retryAll} />
    </Card>
  );
}
