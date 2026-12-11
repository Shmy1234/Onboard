import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseIndex, parseRepository } from "./data";
import { filterEvidence } from "./evidence";

const readJson = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}.json`, import.meta.url), "utf-8"));

describe("data parsers", () => {
  it("accepts exported index and repository payloads", () => {
    const index = parseIndex(readJson("index"));
    expect(index.repositories.length).toBeGreaterThanOrEqual(2);
    const repo = parseRepository(readJson("sample_repo"));
    expect(repo.brief.evidence.length).toBeGreaterThan(0);
  });

  it("rejects malformed index and repository payloads", () => {
    expect(() => parseIndex(null)).toThrow("index.json");
    expect(() => parseIndex({ repositories: "bad" })).toThrow("index.json");
    expect(() => parseIndex({ repositories: [], retrieval: null })).toThrow("index.json");
    expect(() => parseRepository(null)).toThrow("repository file");
    expect(() => parseRepository({ brief: {} })).toThrow("repository file");
  });
});

describe("evidence filtering", () => {
  const repo = parseRepository(readJson("sample_repo"));
  const all = repo.brief.evidence;

  it("returns all evidence when unfiltered", () => {
    expect(filterEvidence(all, "all", "")).toHaveLength(all.length);
    expect(filterEvidence(all, "all", "   ")).toHaveLength(all.length);
  });

  it("filters by evidence kind and case-insensitive path or text query", () => {
    const rules = filterEvidence(all, "contribution_rule", "");
    expect(rules.length).toBeGreaterThan(0);
    expect(rules.every((item) => item.kind === "contribution_rule")).toBe(true);

    const byPath = filterEvidence(all, "all", "GUIDE.MD");
    expect(byPath.map((item) => item.kind)).toEqual(["directory", "todo_marker"]);

    const combined = filterEvidence(all, "setup_command", "pytest");
    expect(combined.map((item) => item.text)).toEqual(["pytest -q"]);

    expect(filterEvidence(all, "directory", "does-not-exist")).toEqual([]);
  });
});
