export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MON_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Parse yyyy-mm-dd as a local date (no timezone shift). */
export function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function strip(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
/** Whole days from b to a. */
export function diffDays(a: Date, b: Date): number {
  return Math.round((strip(a).getTime() - strip(b).getTime()) / 864e5);
}
export function fmtDate(d: Date, long = false): string {
  return `${(long ? DOW_LONG : DOW)[d.getDay()]} · ${MON[d.getMonth()]} ${d.getDate()}`;
}
export function fmtShort(d: Date): string {
  return `${MON[d.getMonth()]} ${d.getDate()}`;
}
export function fmtRange(a: Date, b: Date): string {
  return `${MON[a.getMonth()]} ${a.getDate()} – ${a.getMonth() !== b.getMonth() ? MON[b.getMonth()] + " " : ""}${b.getDate()}`;
}
export function greeting(d: Date): string {
  const h = d.getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
export const fmtMi = (n: number) => (Math.round(n * 10) / 10).toFixed(n % 1 ? 1 : 0);
