import { describe, expect, it } from "vitest";
import { citationsFor, stubAnswer, systemPrompt } from "@/lib/answer";
import { normalizeUserCode, userCodeFrom } from "@/lib/device";
import { breadcrumbs, canMoveFolder, cleanName } from "@/lib/library";
import { parseLocalAnswer } from "@/lib/local-run";
import { fixtureMetrics, manifest, pct, runSummary } from "@/lib/manifest";
import { dayKey, guestLimit, remaining, usageKey } from "@/lib/quota";
import type { Evidence, Statement } from "@/lib/types";

const folders = [
  { id: "a", parentId: null, name: "A" },
  { id: "b", parentId: "a", name: "B" },
  { id: "c", parentId: "b", name: "C" },
];

describe("library helpers", () => {
  it("builds breadcrumbs from root to folder", () => {
    expect(breadcrumbs(folders, "c").map((f) => f.id)).toEqual(["a", "b", "c"]);
    expect(breadcrumbs(folders, null)).toEqual([]);
  });
  it("refuses to move a folder into itself or a descendant", () => {
    expect(canMoveFolder(folders, "a", "c")).toBe(false);
    expect(canMoveFolder(folders, "a", "a")).toBe(false);
    expect(canMoveFolder(folders, "c", "a")).toBe(true);
    expect(canMoveFolder(folders, "b", null)).toBe(true);
  });
  it("cleans names", () => {
    expect(cleanName("  two   words ")).toBe("two words");
    expect(cleanName("   ")).toBeNull();
    expect(cleanName("x".repeat(81))).toBeNull();
  });
});

describe("quota", () => {
  it("keys usage by UTC day and account", () => {
    expect(dayKey(new Date("2026-03-01T23:59:00Z"))).toBe("2026-03-01");
    expect(usageKey("u1", false)).toBe("user:u1");
    expect(usageKey("guest-id", true)).toBe("guest");
  });
  it("parses the guest limit and never goes negative", () => {
    expect(guestLimit(undefined)).toBe(50);
    expect(guestLimit("3")).toBe(3);
    expect(guestLimit("-1")).toBe(50);
    expect(remaining(20, 25)).toBe(0);
  });
});

describe("device codes", () => {
  it("formats and normalises user codes", () => {
    const code = userCodeFrom(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]));
    expect(code).toMatch(/^[A-Z]{4}-[A-Z]{4}$/);
    expect(normalizeUserCode(code.toLowerCase().replace("-", " "))).toBe(code);
    expect(normalizeUserCode("AAAA-AAAA")).toBeNull();
    expect(normalizeUserCode("short")).toBeNull();
  });
});

const evidence: Evidence[] = [{ id: "e1", repository: "r", commit: "c", path: "README.md", line_start: 4, line_end: 4, kind: "setup_command", text: "make test", authority: "readme", confidence: 1 }];
const statements: Statement[] = [{ section: "setup", text: "Run make test.", evidence_ids: ["e1"] }];

describe("answers", () => {
  it("numbers citations and builds a cited stub", () => {
    const citations = citationsFor(statements, evidence);
    expect(citations).toEqual([{ n: 1, evidenceId: "e1", path: "README.md", line: 4, text: "Run make test." }]);
    expect(stubAnswer("q", citations)).toContain("[1]");
    expect(stubAnswer("q", [])).toContain("not answering");
    expect(systemPrompt("r", "c", citations)).toContain("[1] README.md:4");
  });
});

describe("local runs", () => {
  const valid = { repository: "repo", commit: "abc", question: "How?", abstained: false, statements, cited_evidence: evidence };
  it("accepts a well-formed onboard ask result", () => {
    expect(parseLocalAnswer(valid)?.question).toBe("How?");
  });
  it("rejects malformed input", () => {
    expect(parseLocalAnswer(null)).toBeNull();
    expect(parseLocalAnswer({ ...valid, abstained: "no" })).toBeNull();
    expect(parseLocalAnswer({ ...valid, statements: Array(21).fill(statements[0]) })).toBeNull();
  });
});

describe("manifest", () => {
  it("averages fixture metrics separately for each retrieval mode", () => {
    expect(fixtureMetrics("intent")).toEqual({ recall: "79%", abstention: "100%" });
    expect(fixtureMetrics("lexical")).toEqual({ recall: "29%", abstention: "100%" });
    const runs = ["sample_repo", "notes_repo"].map((name, index) => ({
      ...runSummary(`eval-${name}-intent`),
      metrics: { recall: index * 0.8, abstention_accuracy: index },
    }));
    expect(fixtureMetrics("intent", runs)).toEqual({ recall: "40%", abstention: "50%" });
  });

  it("reports unavailable aggregates for empty or incomplete results", () => {
    const run = runSummary("eval-sample_repo-intent");
    expect(fixtureMetrics("intent", [])).toEqual({ recall: "n/a", abstention: "n/a" });
    expect(fixtureMetrics("intent", [run, { ...run, metrics: { recall: NaN } }]))
      .toEqual({ recall: "n/a", abstention: "n/a" });
  });

  it("matches the published evaluation numbers", () => {
    expect(pct(runSummary("eval-sample_repo-intent").metrics.recall)).toBe("79%");
    expect(manifest.runs.length).toBe(42);
  });
});
