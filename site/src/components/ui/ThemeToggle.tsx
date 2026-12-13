"use client";

import { useStored, writeStored } from "@/lib/stored";
import { IconButton } from "./Button";
import { Monitor, Moon, Sun } from "./icons";

type Theme = "system" | "light" | "dark";
const ORDER: Theme[] = ["system", "light", "dark"];

export function applyTheme(theme: Theme) {
  writeStored("theme", theme);
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const saved = useStored("theme", "system");
  const theme: Theme = saved === "light" || saved === "dark" ? saved : "system";
  return [theme, applyTheme];
}

export function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length] ?? "system";
  return (
    <IconButton label={`Theme: ${theme}. Switch to ${next}`} onClick={() => setTheme(next)}>
      {theme === "dark" ? <Moon /> : theme === "light" ? <Sun /> : <Monitor />}
    </IconButton>
  );
}
