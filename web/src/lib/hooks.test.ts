import { describe, expect, it } from "vitest";
import { TABS, adjacentTab, formatRoute, isTab, parseRoute } from "./hooks";

describe("hash route parsing and formatting", () => {
  it("parses default, tab, and query routes", () => {
    expect(parseRoute("")).toEqual({ repo: null, tab: "ask", question: "" });
    expect(parseRoute("#/sample_repo/evidence")).toEqual({
      repo: "sample_repo",
      tab: "evidence",
      question: "",
    });
    expect(parseRoute("#/notes_repo/ask?q=How%20do%20I%20test%3F")).toEqual({
      repo: "notes_repo",
      tab: "ask",
      question: "How do I test?",
    });
  });

  it("falls back to ask for unknown tabs and tolerates malformed percent-encoding", () => {
    expect(parseRoute("#/sample_repo/unknown")).toEqual({
      repo: "sample_repo",
      tab: "ask",
      question: "",
    });
    expect(parseRoute("#/%E0%A4%A/brief")).toEqual({
      repo: "%E0%A4%A",
      tab: "brief",
      question: "",
    });
  });

  it("round-trips formatted hash routes with encoded characters", () => {
    const route = { repo: "my repo", tab: "ask" as const, question: "run & lint?" };
    const formatted = formatRoute(route);
    expect(formatted).toBe("#/my%20repo/ask?q=run%20%26%20lint%3F");
    expect(parseRoute(formatted)).toEqual(route);
    expect(formatRoute({ repo: "sample_repo", tab: "evaluation", question: "" })).toBe(
      "#/sample_repo/evaluation",
    );
  });
});

describe("tab keyboard navigation", () => {
  it("validates tabs and wraps across ArrowRight, ArrowLeft, Home, and End", () => {
    expect(isTab("checklist")).toBe(true);
    expect(isTab("settings")).toBe(false);
    expect(isTab(undefined)).toBe(false);
    expect(adjacentTab("ask", "ArrowRight")).toBe("checklist");
    expect(adjacentTab("ask", "ArrowDown")).toBe("checklist");
    expect(adjacentTab("evaluation", "ArrowRight")).toBe("ask");
    expect(adjacentTab("evaluation", "ArrowDown")).toBe("ask");
    expect(adjacentTab("ask", "ArrowLeft")).toBe("evaluation");
    expect(adjacentTab("ask", "ArrowUp")).toBe("evaluation");
    expect(adjacentTab("brief", "Home")).toBe(TABS[0]);
    expect(adjacentTab("brief", "End")).toBe(TABS[TABS.length - 1]);
    expect(adjacentTab("brief", "Enter")).toBeNull();
  });
});
