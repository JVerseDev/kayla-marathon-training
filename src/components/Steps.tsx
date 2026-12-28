import { useState } from "react";
import { PixelItem } from "../design-system";
import { Button, Field, GoalStrip, ProgressTrack, Readout, Sheet } from "../design-system/pocket";
import { DEMO } from "../lib/mode";
import { POINTS, STEP_GOAL, STEP_HALF } from "../lib/pet";
import { myId, setSteps, usePet } from "../state/pet";
import { RUN_SHORTCUT } from "../state/steps";
import { HealthSheet, sinceText, useStepKey } from "./pet/PetConnect";

const n0 = (n: number) => n.toLocaleString();

/** Bring steps in: from Apple Health, or typed in. Mount it with the date as `key`. */
export function StepsEntry({ date, steps, health, onHealth }: { date: string; steps: number; /** `true` runs the Shortcut, `false` offers to set it up, `undefined` hides it. */ health?: boolean; onHealth?: () => void }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState("");
  if (!open)
    return (
      <div className="steps__row">
        {health !== undefined && (
          <Button size="sm" icon={<PixelItem id="shoe" scale={1} />} onClick={() => (health ? (window.location.href = RUN_SHORTCUT) : onHealth?.())}>
            {health ? "Sync steps" : "Connect Apple Health"}
          </Button>
        )}
        <Button
          size="sm"
          variant="quiet"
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
      className="steps__form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!isNaN(n)) setSteps(date, n);
        setOpen(false);
      }}
    >
      <Field label="Steps today" inputMode="numeric" value={v} autoFocus placeholder="From the Health app" onChange={(e) => setV(e.target.value)} />
      <Button type="submit" variant="primary" disabled={isNaN(n)}>
        Save
      </Button>
    </form>
  );
}

/** Your own steps today, on the Today page. Always today's, whichever day is shown below. Tap it to sync or type them in. */
export function StepsToday() {
  const { data, today } = usePet();
  const [open, setOpen] = useState<"steps" | "health" | null>(null);
  // Steps belong to the home you share, so there's nothing to show before you have one.
  if (data.status !== "ready" && data.status !== "loading") return null;
  const steps = data.activity.find((a) => a.userId === myId() && a.date === today)?.steps ?? 0;
  return (
    <>
      <GoalStrip icon={<PixelItem id="shoe" scale={2} />} value={steps} goal={STEP_GOAL} unit="steps" loading={data.status === "loading"} onOpen={() => setOpen("steps")} />
      <Sheet open={open === "steps"} onClose={() => setOpen(null)} eyebrow="Today" title={steps >= STEP_GOAL ? "Step goal met!" : "Your steps"}>
        <Details key={today} date={today} steps={steps} onHealth={() => setOpen("health")} />
      </Sheet>
      {!DEMO && open === "health" && <Health onClose={() => setOpen("steps")} />}
    </>
  );
}

function Details({ date, steps, onHealth }: { date: string; steps: number; onHealth: () => void }) {
  const { key } = useStepKey();
  const left = STEP_GOAL - steps;
  return (
    <>
      <Readout value={n0(steps)} unit={`of ${n0(STEP_GOAL)} steps`} />
      <ProgressTrack value={steps / STEP_GOAL} label="Your steps" color={left <= 0 ? "var(--pk-good)" : undefined} />
      <p className="pk-second">
        {steps > 0 && left > 0 && <b>{n0(left)} to go. </b>}
        {n0(STEP_GOAL)} meet your goal for the day, the same as a workout, and give the pet {POINTS.steps} points. {n0(STEP_HALF)} give {POINTS.halfSteps}. On a rest day you don't need any.
      </p>
      {key?.lastUsedAt && <p className="pk-second">Last synced {sinceText(key.lastUsedAt)}.</p>}
      <StepsEntry date={date} steps={steps} health={!DEMO && key !== undefined ? !!key : undefined} onHealth={onHealth} />
    </>
  );
}

/** Setting up Apple Health, from here too. */
function Health({ onClose }: { onClose: () => void }) {
  const { key, refresh } = useStepKey();
  return <HealthSheet open onClose={onClose} info={key} onChanged={refresh} />;
}
