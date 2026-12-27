/** One of Pocket's timings in milliseconds, for the few moments where the app has to keep the same beat as the picture (a sound, the next step). */
export function timing(name: `--pk-t-${string}`): number {
  const [, ms = "0", , speed = "1"] = getComputedStyle(document.documentElement).getPropertyValue(name).match(/([\d.]+)ms\s*(\/\s*([\d.]+))?/) ?? [];
  return Number(ms) / Number(speed);
}
