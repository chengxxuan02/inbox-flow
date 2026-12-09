import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "inboxflow-theme";

/** Light or dark mode, remembered on this device. Starts light on the server and settles after loading. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    const initial: Theme =
      saved === "dark" || saved === "light" ? saved : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  const toggle = () => {
    const next: Theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    window.localStorage.setItem(KEY, next);
    setTheme(next);
  };

  return { theme, toggle };
}
