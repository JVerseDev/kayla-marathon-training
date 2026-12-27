import { SHELLS, type Shell } from "../design-system/pocket/components/Foundations";
import { DEMO } from "../lib/mode";

/**
 * The shell color as this device last knew it (`sfm27.shell.v1`), so the right color shows before the account has loaded,
 * and so a pick survives while `profiles.shell` (migration 0008) isn't there yet. The demo keeps its pick with the rest of its save.
 */
const KEY = "sfm27.shell.v1";

export const isShell = (v: unknown): v is Shell => typeof v === "string" && (SHELLS as readonly string[]).includes(v);

export function cachedShell(): Shell | null {
  if (DEMO) return null;
  try {
    const v = localStorage.getItem(KEY);
    return isShell(v) ? v : null;
  } catch {
    return null;
  }
}
export function cacheShell(shell: Shell) {
  if (DEMO) return;
  try {
    localStorage.setItem(KEY, shell);
  } catch {
    /* storage blocked: the account still has it */
  }
}

/** Puts the shell color on the page. Called once before the first paint, then by `useTheme`. */
export function paintShell(shell: Shell | null) {
  document.documentElement.dataset.pkShell = shell ?? "teal";
}
