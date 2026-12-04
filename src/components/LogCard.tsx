import { useEffect, useRef, useState } from "react";
import { Button, Card, Chip, Flower, Icon, RatingScale, TextArea, TextField } from "../design-system";
import { SPECIES, bloomState, weekBouquet } from "../lib/garden";
import { useApp } from "./AppContext";
import type { PlanDay } from "../data/types";
import { entry, setEntry, toggleDone, useLog } from "../state/log";
import { fmtMi } from "../lib/dates";

/** Mark complete + actual miles, HR, RPE and notes. Saves on change. */
export function LogCard({ day }: { day: PlanDay }) {
  const log = useLog();
  const { todayIdx } = useApp();
  const e = entry(log, day);
  const bloom = bloomState(log, day, todayIdx);
  const bouquet = weekBouquet(log, day.week, todayIdx);
  const run = day.miles > 0;
  const [saved, setSaved] = useState<string>("");
  const [notes, setNotes] = useState(e.notes ?? "");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setNotes(entry(log, day).notes ?? "");
    setSaved("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.i]);

  const ok = (r: boolean) => setSaved(r ? "Saved" : "Couldn't save: browser storage is blocked, so this lasts until you close the page.");
  const savedLabel =
    saved ||
    (e.updatedAt
      ? "Saved " + new Date(e.updatedAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
      : "Saves automatically on this device");

  return (
    <Card size="lg">
      <h3 style={{ fontSize: "var(--fs-xl)" }}>Log it</h3>
      <Button
        variant={e.done ? "soft" : "primary"}
        size="lg"
        block
        aria-pressed={!!e.done}
        icon={e.done ? <Icon.Check /> : null}
        onClick={() => ok(toggleDone(day))}
      >
        {e.done ? "Completed!" : day.cat === "rest" ? "Mark rest day done" : "Mark complete"}
      </Button>
      {day.cat !== "rest" && (
        <div className="chips">
          <Chip selected={!!e.bonus} onClick={() => ok(setEntry(day, { bonus: e.bonus ? undefined : true, done: true }))}>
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
              ok(setEntry(day, { miles: isNaN(v) ? undefined : Math.max(0, v) }));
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
              ok(setEntry(day, { hr: isNaN(v) ? undefined : v }));
            }}
          />
        </div>
      )}
      {day.cat !== "rest" && (
        <RatingScale label="Effort (RPE)" mode="single" tone="var(--fg)" value={e.rpe} onChange={(v) => ok(setEntry(day, { rpe: v }))} />
      )}
      <TextArea
        label="Notes & reflections"
        placeholder={day.cat === "rest" ? "Sleep, soreness, study load…" : "How did it feel? Splits, fueling, soreness…"}
        value={notes}
        onChange={(ev) => {
          const v = ev.target.value;
          setNotes(v);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => ok(setEntry(day, { notes: v || undefined })), 400);
        }}
      />
      <span className="t-muted" style={{ fontSize: "var(--fs-sm)" }} aria-live="polite">
        {savedLabel}
      </span>
    </Card>
  );
}
