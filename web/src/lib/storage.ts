export type Theme = "dark" | "light";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const THEME_KEY = "onboard:theme";

export function safeStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" && "localStorage" in window ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readTheme(storage: StorageLike | null, fallback: Theme = "dark"): Theme {
  try {
    const value = storage?.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : fallback;
  } catch {
    return fallback;
  }
}

export function nextTheme(current: Theme): Theme {
  return current === "dark" ? "light" : "dark";
}

export function writeTheme(storage: StorageLike | null, theme: Theme): void {
  try {
    storage?.setItem(THEME_KEY, theme);
  } catch {
    return;
  }
}

export function checklistStorageKey(repository: string, commit: string): string {
  return `onboard:checklist:${repository}@${commit}`;
}

export function readChecked(storage: StorageLike | null, key: string): ReadonlySet<string> {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string") : []);
  } catch {
    return new Set();
  }
}

export function writeChecked(
  storage: StorageLike | null,
  key: string,
  checked: ReadonlySet<string>,
): void {
  try {
    storage?.setItem(key, JSON.stringify([...checked]));
  } catch {
    return;
  }
}

export function clearChecked(storage: StorageLike | null, key: string): void {
  try {
    storage?.removeItem(key);
  } catch {
    return;
  }
}

export function toggleChecked(checked: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(checked);
  if (!next.delete(id)) next.add(id);
  return next;
}
