import { describe, expect, it } from "vitest";
import {
  THEME_KEY,
  checklistStorageKey,
  clearChecked,
  nextTheme,
  readChecked,
  readTheme,
  toggleChecked,
  writeChecked,
  writeTheme,
  type StorageLike,
} from "./storage";

function memoryStorage(initial: Readonly<Record<string, string>> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function throwingStorage(): StorageLike {
  const fail = (): never => {
    throw new Error("storage blocked");
  };
  return { getItem: fail, setItem: fail, removeItem: fail };
}

describe("theme storage", () => {
  it("defaults to dark and validates persisted values", () => {
    expect(readTheme(null)).toBe("dark");
    expect(readTheme(memoryStorage())).toBe("dark");
    expect(readTheme(memoryStorage({ [THEME_KEY]: "light" }))).toBe("light");
    expect(readTheme(memoryStorage({ [THEME_KEY]: "sepia" }))).toBe("dark");
    expect(readTheme(throwingStorage())).toBe("dark");
  });

  it("toggles between dark and light and persists safely", () => {
    const store = memoryStorage();
    const toggled = nextTheme(readTheme(store));
    expect(toggled).toBe("light");
    writeTheme(store, toggled);
    expect(readTheme(store)).toBe("light");
    expect(nextTheme("light")).toBe("dark");
    expect(() => {
      writeTheme(throwingStorage(), "light");
    }).not.toThrow();
  });

  it("uses the system theme until there is a valid saved preference", () => {
    expect(readTheme(null, "light")).toBe("light");
    expect(readTheme(memoryStorage({ [THEME_KEY]: "sepia" }), "light")).toBe("light");
    expect(readTheme(memoryStorage({ [THEME_KEY]: "dark" }), "light")).toBe("dark");
  });
});

describe("checklist storage per commit", () => {
  it("isolates saved progress across commits and repositories", () => {
    const store = memoryStorage();
    const commitA = checklistStorageKey("sample_repo", "aaa11111");
    const commitB = checklistStorageKey("sample_repo", "bbb22222");
    const otherRepo = checklistStorageKey("notes_repo", "aaa11111");

    const updated = toggleChecked(readChecked(store, commitA), "ev1");
    writeChecked(store, commitA, updated);

    expect([...readChecked(store, commitA)]).toEqual(["ev1"]);
    expect([...readChecked(store, commitB)]).toEqual([]);
    expect([...readChecked(store, otherRepo)]).toEqual([]);
  });

  it("toggles items off, clears progress, and recovers from corrupted JSON", () => {
    const store = memoryStorage({ broken: "{not-json", nonArray: '"hello"', mixed: '["a", 42]' });
    expect([...readChecked(store, "broken")]).toEqual([]);
    expect([...readChecked(store, "nonArray")]).toEqual([]);
    expect([...readChecked(store, "mixed")]).toEqual(["a"]);

    const key = checklistStorageKey("sample_repo", "c1");
    const added = toggleChecked(new Set(), "ev1");
    const removed = toggleChecked(added, "ev1");
    expect([...removed]).toEqual([]);

    writeChecked(store, key, added);
    clearChecked(store, key);
    expect([...readChecked(store, key)]).toEqual([]);
    expect(() => {
      writeChecked(throwingStorage(), key, added);
      clearChecked(throwingStorage(), key);
    }).not.toThrow();
  });
});
