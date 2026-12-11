import { useCallback, useEffect, useState } from "react";
import { loadIndex, loadRepository, type Loaded } from "./data";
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

export function parseRoute(hash: string): Route {
  const [path = "", query = ""] = hash.replace(/^#\/?/, "").split("?");
  const [repo, tab] = path.split("/");
  return {
    repo: repo ? decodeURIComponent(repo) : null,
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

export function useTheme(): readonly [string, () => void] {
  const [theme, setTheme] = useState(() => localStorage.getItem("onboard:theme") ?? "dark");
  useEffect(() => {
    document.documentElement.dataset["theme"] = theme;
    localStorage.setItem("onboard:theme", theme);
  }, [theme]);
  return [
    theme,
    () => {
      setTheme((t) => (t === "dark" ? "light" : "dark"));
    },
  ];
}

export function useChecked(key: string): readonly [ReadonlySet<string>, (id: string) => void] {
  const storageKey = `onboard:checklist:${key}`;
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    setChecked(new Set(Array.isArray(stored) ? stored.filter((s) => typeof s === "string") : []));
  }, [storageKey]);
  const toggle = (id: string) => {
    const next = new Set(checked);
    if (!next.delete(id)) next.add(id);
    setChecked(next);
    localStorage.setItem(storageKey, JSON.stringify([...next]));
  };
  return [checked, toggle];
}
