import { addDays, iso, parseISO } from "./dates";

/** The clock on the wall at home: the same on both phones, wherever they are. Pure. */

const H = 36e5;
const fmts = new Map<string, Intl.DateTimeFormat>();
const offsets = new Map<string, number>();
/** Minutes to add to UTC for this timezone around this moment. */
function offsetMin(tz: string, t: number): number {
  const key = tz + Math.floor(t / (6 * H));
  let v = offsets.get(key);
  if (v === undefined) {
    let f = fmts.get(tz);
    if (!f) {
      f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
      fmts.set(tz, f);
    }
    const base = Math.floor(t / (6 * H)) * 6 * H;
    const p = Object.fromEntries(f.formatToParts(base).map((x) => [x.type, Number(x.value)]));
    v = Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - base) / 60000);
    offsets.set(key, v);
  }
  return v;
}
export const localHour = (tz: string, t: number) => {
  const l = t + offsetMin(tz, t) * 60000;
  return (((l % 864e5) + 864e5) % 864e5) / H;
};
/** The date at home at that moment. */
export const homeDay = (tz: string, t: number) => new Date(t + offsetMin(tz, t) * 60000).toISOString().slice(0, 10);
/** When it turns `hour` o'clock at home on that date. Epoch ms. */
export function homeAt(tz: string, day: string, hour: number): number {
  const wall = Date.parse(day + "T00:00:00Z") + hour * H;
  const t = wall - offsetMin(tz, wall) * 60000;
  // Once more, in case the clocks changed in between.
  return wall - offsetMin(tz, t) * 60000;
}
export const nextDay = (day: string, n = 1) => iso(addDays(parseISO(day), n));
