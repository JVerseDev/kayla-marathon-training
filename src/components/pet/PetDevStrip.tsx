import { DAYS, dayIndexOf } from "../../lib/plan";
import { addDays, iso, parseISO } from "../../lib/dates";
import { clock, myId, setSteps, skipHours, usePet } from "../../state/pet";
import { petStore } from "../../state/petStore";
import { setEntry } from "../../state/log";

/** Development only: time travel and instant good weeks, using the real rules. Never shipped. */
export function PetDevStrip() {
  const { state, today } = usePet();
  const goodWeeks = (weeks: number) => {
    const d = petStore.get();
    const me = myId()!;
    const from = addDays(parseISO(d.home!.startedOn), -7 * weeks);
    const start = iso(from);
    const activity = [...d.activity];
    const logged: string[] = [];
    for (let i = 0; i < 7 * weeks; i++) {
      const date = iso(addDays(from, i));
      const day = DAYS[dayIndexOf(addDays(from, i))];
      if (day) logged.push(date);
      else activity.push({ userId: me, date, plan: "session", cat: i % 7 === 5 ? "long" : "easy", result: "bloom", miles: 5, steps: 11000, doneAt: new Date(addDays(from, i).getTime() + 18 * 36e5).toISOString() });
    }
    const shift = weeks * 7 * 864e5;
    petStore.set({
      ...d,
      home: { ...d.home!, startedOn: start, members: d.home!.members.map((m) => ({ ...m, joinedOn: start })) },
      pets: d.pets.map((p, i) => (i ? p : { ...p, adoptedOn: iso(addDays(parseISO(p.adoptedOn), -7 * weeks)), adoptedAt: new Date(new Date(p.adoptedAt).getTime() - shift).toISOString() })),
      activity,
    });
    logged.forEach((date) => setEntry(DAYS[dayIndexOf(parseISO(date))], { done: true }));
  };
  return (
    <div className="pet-dev">
      <b>dev</b>
      <button onClick={() => goodWeeks(1)}>+1 good week</button>
      <button onClick={() => goodWeeks(6)}>+6 weeks</button>
      <button onClick={() => skipHours(6)}>+6h</button>
      <button onClick={() => skipHours(24)}>+24h</button>
      <button onClick={() => setSteps(today, 10250)}>10k steps</button>
      <button
        onClick={() => {
          const day = DAYS[dayIndexOf(parseISO(today))];
          if (day) setEntry(day, { done: true });
        }}
      >
        log workout
      </button>
      <span>
        {clock().toLocaleString([], { weekday: "short", hour: "numeric" })} · xp {state?.xp} · {state?.mood} · leaves {state?.leavesAt ? new Date(state.leavesAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric" }) : "never"}
      </span>
    </div>
  );
}
