import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseRepository } from "../lib/data";
import type { Brief } from "../lib/types";
import { Checklist } from "./Checklist";
import { EmptyState, ErrorState, Loading } from "./shared";

const readJson = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}.json`, import.meta.url), "utf-8"));

const sample = parseRepository(readJson("sample_repo"));
const noop = () => undefined;

describe("Checklist", () => {
  it("renders progressbar ARIA attributes, copy labels, and reset action", () => {
    const html = renderToStaticMarkup(
      <Checklist brief={sample.brief} selected={null} onOpen={noop} />,
    );
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="0"');
    expect(html).toContain(`aria-valuemax="${String(sample.brief.statements.length)}"`);
    expect(html).toContain('aria-label="Copy command pytest -q"');
    expect(html).toContain("Reset progress");
    expect(html).toContain('aria-labelledby="check-section-setup"');
  });

  it("renders empty state when there are no checklist statements", () => {
    const empty: Brief = { repository: "empty", commit: "00000000", statements: [], evidence: [] };
    const html = renderToStaticMarkup(<Checklist brief={empty} selected={null} onOpen={noop} />);
    expect(html).toContain("Nothing to check off");
  });
});

describe("shared feedback states", () => {
  it("renders loading, error, and empty states with proper ARIA roles", () => {
    const loading = renderToStaticMarkup(<Loading label="Loading repositories" />);
    expect(loading).toContain('role="status"');
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain("Loading repositories");

    const error = renderToStaticMarkup(<ErrorState message="HTTP 404" onRetry={noop} />);
    expect(error).toContain('role="alert"');
    expect(error).toContain("HTTP 404");
    expect(error).toContain(">Retry<");

    const empty = renderToStaticMarkup(<EmptyState title="Nothing here">Try again.</EmptyState>);
    expect(empty).toContain("Nothing here");
    expect(empty).toContain("Try again.");
  });
});
