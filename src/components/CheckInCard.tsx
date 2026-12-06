import { Card, Icon, RatingScale, SaveStatus } from "../design-system";
import { checkinKey, setCheckIn, useCheckins } from "../state/log";
import { retryAll, useSaveStatus } from "../state/sync";

/** Daily mood & energy, 1–10. Keyed by the ISO date passed in. */
export function CheckInCard({ date, isToday }: { date: string; isToday: boolean }) {
  const all = useCheckins();
  const c = all[date] || {};
  const save = useSaveStatus(checkinKey(date));
  return (
    <Card size="lg">
      <h3 style={{ fontSize: "var(--fs-xl)" }}>{isToday ? "How are you feeling today?" : "How were you feeling?"}</h3>
      <RatingScale label="Mood" icon={<Icon.Smile />} tone="var(--mood)" value={c.mood} onChange={(v) => setCheckIn(date, { mood: v })} />
      <RatingScale label="Energy" icon={<Icon.Bolt />} tone="var(--energy)" value={c.energy} onChange={(v) => setCheckIn(date, { energy: v })} />
      <SaveStatus state={save.state} savedAt={save.savedAt} onRetry={retryAll} />
    </Card>
  );
}
