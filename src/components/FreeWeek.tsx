import { useState } from "react";
import { Flower } from "../design-system/notebook";
import { Button, Chip, DoneStamp, Panel, Pix, SaveLight, Stepper, WeekStrip } from "../design-system/pocket";
import { FREE_LONG, FREE_WEEK } from "../data/petRibbons";
import { DOW, addDays, fmtDate, iso, parseISO } from "../lib/dates";
import { SPECIES } from "../lib/garden";
import { DEMO } from "../lib/mode";
import { mondayOf } from "../lib/petRoad";
import { entry, logKey, setEntry, useLog } from "../state/log";
import { usePet } from "../state/pet";
import { retryAll, useSaveStatus } from "../state/sync";
import { useApp } from "./AppContext";
import { PetNote } from "./pet/PetNote";

/** What a workout starts at, until you say how far it was. */
const MILES = 3;

/**
 * After the plan is over there's no workout to finish, but training goes on: log what you did, on any day of this week.
 * It's saved like every other day, and still feeds the pet and earns ribbons (lib/freeDays.ts).
 */
export function FreeWeek() {
  const { today } = useApp();
  const log = useLog();
  const { world } = usePet();
  const now = iso(today);
  const monday = parseISO(mondayOf(now));
  const [date, setDate] = useState(now);
  const e = entry(log, { date });
  const save = useSaveStatus(logKey(date));
  const [fresh, setFresh] = useState(false);
  const [hops, setHops] = useState(0);
  const days = Array.from({ length: 7 }, (_, i) => iso(addDays(monday, i)));
  const count = days.filter((d) => log[d]?.done).length;

  return (
    <Panel className="free">
      <div className="today__head">
        <h2 className="pk-panel__title">Your week</h2>
        {world && (
          <span className="free__ribbon">
            <Pix name="ribbon" />
            {count >= FREE_WEEK ? "This week's ribbon is yours" : `${count} of ${FREE_WEEK} workouts for a ribbon`}
          </span>
        )}
      </div>
      <WeekStrip
        label="This week"
        current={date}
        onPick={(d) => {
          if (String(d) > now) return;
          setFresh(false);
          setDate(String(d));
        }}
        days={days.map((d) => {
          const at = parseISO(d);
          const x = log[d];
          return {
            id: d,
            weekday: DOW[at.getDay()],
            date: at.getDate(),
            isToday: d === now,
            label: `${fmtDate(at, true)}${x?.done ? ": workout logged" : d > now ? ": still to come" : ""}`,
            mark: x?.done && (
              <span className="grown">
                <Flower species={SPECIES[(x.miles ?? 0) >= FREE_LONG ? "long" : "easy"]} state={x.bonus ? "rainbow" : "bloom"} size={22} />
              </span>
            ),
          };
        })}
      />
      {e.done ? (
        <>
          <div className="log__done">
            <DoneStamp fresh={fresh} onLanded={() => setHops((n) => n + 1)} />
            <Button size="sm" variant="quiet" onClick={() => setEntry({ date }, { done: false })}>
              Undo
            </Button>
          </div>
          <div className="log__miles">
            <span className="pk-label">Miles</span>
            <Stepper label="Miles you ran" unit="mi" step={0.5} max={99} editable value={e.miles ?? 0} onChange={(v) => setEntry({ date }, { miles: v })} />
          </div>
          <Chip selected={!!e.bonus} onClick={() => setEntry({ date }, { bonus: e.bonus ? undefined : true })}>
            <Pix name="star" /> Went above &amp; beyond
          </Chip>
          <PetNote cheer={hops} />
        </>
      ) : (
        <Button
          variant="primary"
          size="lg"
          block
          onClick={() => {
            setFresh(true);
            setEntry({ date }, { done: true, miles: e.miles ?? MILES });
          }}
        >
          Log a workout
        </Button>
      )}
      <p className="pk-muted">Not a run? Set the miles to 0. It counts all the same.</p>
      {(e.done || save.state !== "idle") && <SaveLight state={save.state} idleText={DEMO ? "Saves by itself in this browser" : "Saves by itself to your account"} onRetry={retryAll} />}
    </Panel>
  );
}
