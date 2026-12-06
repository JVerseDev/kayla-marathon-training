import { useEffect, useSyncExternalStore } from "react";
import { setProfile, useProfile, type Theme } from "./log";

const mq = typeof window !== "undefined" ? matchMedia("(prefers-color-scheme: dark)") : null;
const useSystemDark = () =>
  useSyncExternalStore(
    (f) => {
      mq?.addEventListener("change", f);
      return () => mq?.removeEventListener("change", f);
    },
    () => !!mq?.matches,
  );

/** Theme from the profile row (`profiles.theme`); falls back to the system setting until one is chosen or loaded. */
export function useTheme() {
  const { theme: saved } = useProfile();
  const systemDark = useSystemDark();
  const theme: Theme = saved ?? (systemDark ? "dark" : "light");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#1c1d20" : "#f5f5f4");
  }, [theme]);
  const toggle = () => setProfile({ theme: theme === "dark" ? "light" : "dark" });
  return { theme, toggle };
}
