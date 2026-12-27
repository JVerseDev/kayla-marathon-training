import { useState } from "react";
import { Button, Panel, RatingPips, SaveLight } from "../design-system/pocket";
import { checkinKey, setCheckIn, useCheckins } from "../state/log";
import { retryAll, useSaveStatus } from "../state/sync";

/** Daily mood and energy, 1–10. Once both are picked it folds to one line. Mount it with the date as `key`. */
export function CheckInCard({ date, isToday }: { date: string; isToday: boolean }) {
  const c = useCheckins()[date] || {};
  const save = useSaveStatus(checkinKey(date));
  const both = c.mood != null && c.energy != null;
  /** Open to change an answer, or to finish one: it folds after the second pick, not while you're still changing. */
  const [open, setOpen] = useState(!both);
  const pick = (patch: { mood?: number; energy?: number }) => {
    const next = { ...c, ...patch };
    if (!both && next.mood != null && next.energy != null) setOpen(false);
    setCheckIn(date, patch);
  };
  const title = isToday ? "How are you feeling today?" : "How were you feeling?";
  const light = (save.state !== "idle" || open) && <SaveLight state={save.state} onRetry={retryAll} />;
  if (both && !open)
    return (
      <Panel size="sm" aria-label={title}>
        <div className="ci__line">
          <p>
            <i style={{ background: "var(--pk-mood)" }} /> Mood <b>{c.mood}</b>
          </p>
          <p>
            <i style={{ background: "var(--pk-energy)" }} /> Energy <b>{c.energy}</b>
          </p>
          <Button size="sm" variant="quiet" onClick={() => setOpen(true)}>
            Change
          </Button>
        </div>
        {light}
      </Panel>
    );
  return (
    <Panel title={title}>
      <span className="pk-label">Mood</span>
      <RatingPips label="Mood" tone="var(--pk-mood)" value={c.mood ?? null} onChange={(v) => pick({ mood: v ?? undefined })} />
      <span className="pk-label">Energy</span>
      <RatingPips label="Energy" tone="var(--pk-energy)" value={c.energy ?? null} onChange={(v) => pick({ energy: v ?? undefined })} />
      <div className="ci__foot">
        {light}
        {both && (
          <Button size="sm" variant="quiet" onClick={() => setOpen(false)}>
            Close
          </Button>
        )}
      </div>
    </Panel>
  );
}
