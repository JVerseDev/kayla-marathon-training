import { useEffect } from "react";
import type { Shell } from "../design-system/pocket/components/Foundations";
import { setProfile, useProfile, type Theme } from "./log";
import { cacheShell, paintShell } from "./look";
import { useMedia } from "./useMedia";

/**
 * How the app looks for this person: light or night (`profiles.theme`, `null` = follow the phone) and the shell color
 * (`profiles.shell`, `null` = teal). Reads and changes only; `useTheme` is what puts it on the page.
 */
export function useLook() {
  const { theme: mode, shell: saved } = useProfile();
  const systemDark = useMedia("(prefers-color-scheme: dark)");
  const theme: Theme = mode ?? (systemDark ? "dark" : "light");
  return {
    theme,
    /** What was chosen: `null` follows the phone. */
    mode,
    setMode: (m: Theme | null) => setProfile({ theme: m }),
    shell: saved ?? ("teal" as Shell),
    setShell: (s: Shell) => setProfile({ shell: s }),
  };
}

/**
 * Puts the look on the page: `data-theme`, `data-pk-shell`, and the color of the browser's own bar (the strip around the clock on a phone).
 * `bar` says what that strip continues: the app's header (`shell`), or a plain page (`page`).
 * When two callers are on screen (Boot around App) they must ask for the same.
 */
export function useTheme(bar: "page" | "shell" = "shell") {
  const look = useLook();
  const { theme, shell } = look;
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    paintShell(shell);
    cacheShell(shell);
    const color = getComputedStyle(root).getPropertyValue(bar === "shell" ? "--pk-shell" : "--pk-screen").trim();
    if (color) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  }, [theme, shell, bar]);
  return look;
}
