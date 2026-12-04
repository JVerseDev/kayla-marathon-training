import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const KEY = "sfm27.theme";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const t = localStorage.getItem(KEY);
      if (t === "light" || t === "dark") return t;
    } catch {
      /* storage blocked */
    }
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0f2226" : "#f5f5f4");
  }, [theme]);
  const toggle = () => {
    const nx: Theme = theme === "dark" ? "light" : "dark";
    setTheme(nx);
    try {
      localStorage.setItem(KEY, nx);
    } catch {
      /* storage blocked */
    }
  };
  return { theme, toggle };
}
