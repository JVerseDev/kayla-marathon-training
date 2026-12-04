import { useEffect, useState } from "react";
import { iso, strip } from "../lib/dates";

/** Today's date, refreshed when the tab regains focus on a new day and at midnight. */
export function useToday(): Date {
  const [today, setToday] = useState(() => strip(new Date()));
  useEffect(() => {
    const check = () => {
      const now = strip(new Date());
      setToday((t) => (iso(t) === iso(now) ? t : now));
    };
    const msToMidnight = strip(new Date(Date.now() + 864e5)).getTime() - Date.now() + 1000;
    const timer = setTimeout(check, msToMidnight);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [today]);
  return today;
}
