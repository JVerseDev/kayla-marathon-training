import { FREE_LONG } from "../data/petRibbons";
import type { LogEntry } from "../state/log";
import type { Activity } from "./pet";

/**
 * Workouts logged on a day the plan doesn't cover (after the race). They're saved like any other day, by date; the plan
 * has no words for them, so the miles say what kind of run it was.
 */
export function freeWorkout(e: LogEntry | undefined): Pick<Activity, "plan" | "cat" | "result" | "miles"> {
  if (!e?.done) return { plan: "none", miles: 0 };
  const miles = e.miles ?? 0;
  return { plan: "none", cat: miles >= FREE_LONG ? "long" : "easy", result: e.bonus ? "rainbow" : "bloom", miles };
}
