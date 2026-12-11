import { useCallback, useEffect, useState } from "react";
import { loadIndex, loadRepository, type Loaded } from "./data";
import {
  clearChecked,
  nextTheme,
  readChecked,
  readTheme,
  safeStorage,
  toggleChecked,
  writeChecked,
  writeTheme,
  type Theme,
} from "./storage";
import type { Index, RepositoryData } from "./types";

export const TABS = ["ask", "checklist", "brief", "evidence", "evaluation"] as const;
export type Tab = (typeof TABS)[number];

export interface Route {
  readonly repo: string | null;
  readonly tab: Tab;
  readonly question: string;
}

export function isTab(value: string | undefined): value is Tab {
  return TABS.some((t) => t === value);
}

export function adjacentTab(current: Tab, key: string): Tab | null {
  const index = TABS.indexOf(current);
  if (key === "ArrowRight" || key === "ArrowDown") return TABS[(index + 1) % TABS.length] ?? null;
  if (key === "ArrowLeft" || key === "ArrowUp")
    return TABS[(index - 1 + TABS.length) % TABS.length] ?? null;
  if (key === "Home") return TABS[0];
  if (key === "End") return TABS[TABS.length - 1] ?? null;
  return null;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseRoute(hash: string): Route {
  const [path = "", query = ""] = hash.replace(/^#\/?/, "").split("?");
  const [repo, tab] = path.split("/");
  return {
    repo: repo ? safeDecode(repo) : null,
    tab: isTab(tab) ? tab : "ask",
    question: new URLSearchParams(query).get("q") ?? "",
  };
}

export function formatRoute(route: Route & { readonly repo: string }): string {
  const base = `#/${encodeURIComponent(route.repo)}/${route.tab}`;
  return route.question ? `${base}?q=${encodeURIComponent(route.question)}` : base;
}

export function useRoute(): readonly [Route, (next: Route & { readonly repo: string }) => void] {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const sync = () => {
      setRoute(parseRoute(window.location.hash));
    };
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  const navigate = useCallback((next: Route & { readonly repo: string }) => {
    window.location.hash = formatRoute(next);
  }, []);
  return [route, navigate];
}

export function useLoaded<T>(load: () => Promise<T>): readonly [Loaded<T>, () => void] {
  const [state, setState] = useState<Loaded<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    load().then(
      (value) => {
        if (current) setState({ status: "ready", value });
      },
      (error: unknown) => {
        if (current)
          setState({ status: "error", message: error instanceof Error ? error.message : "failed" });
      },
    );
    return () => {
      current = false;
    };
  }, [load, attempt]);
  return [
    state,
    () => {
      setAttempt((n) => n + 1);
    },
  ];
}

export const useIndex = () => useLoaded<Index>(loadIndex);

export function useRepository(name: string) {
  const load = useCallback(() => loadRepository(name), [name]);
  return useLoaded<RepositoryData>(load);
}

export function useTheme(): readonly [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() =>
    readTheme(
      safeStorage(),
      typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark",
    ),
  );
  useEffect(() => {
    document.documentElement.dataset["theme"] = theme;
  }, [theme]);
  const toggle = useCallback(() => {
    const next = nextTheme(theme);
    setTheme(next);
    writeTheme(safeStorage(), next);
  }, [theme]);
  return [theme, toggle];
}

export function useChecked(
  key: string,
): readonly [ReadonlySet<string>, (id: string) => void, () => void] {
  const storageKey = `onboard:checklist:${key}`;
  const [checked, setChecked] = useState<ReadonlySet<string>>(() =>
    readChecked(safeStorage(), storageKey),
  );
  useEffect(() => {
    setChecked(readChecked(safeStorage(), storageKey));
  }, [storageKey]);
  const toggle = useCallback(
    (id: string) => {
      setChecked((prev) => {
        const next = toggleChecked(prev, id);
        writeChecked(safeStorage(), storageKey, next);
        return next;
      });
    },
    [storageKey],
  );
  const reset = useCallback(() => {
    setChecked(new Set());
    clearChecked(safeStorage(), storageKey);
  }, [storageKey]);
  return [checked, toggle, reset];
}
