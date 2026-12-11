import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseRepository } from "../lib/data";
import type { Brief } from "../lib/types";
import { EvidenceBrowser } from "./EvidenceBrowser";

const readJson = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}.json`, import.meta.url), "utf-8"));

const sample = parseRepository(readJson("sample_repo"));
const noop = () => undefined;

describe("EvidenceBrowser", () => {
  it("renders accessible table semantics, filters, and selected row controls", () => {
    const selectedId = sample.brief.evidence[0]?.id ?? null;
    const html = renderToStaticMarkup(
      <EvidenceBrowser brief={sample.brief} selected={selectedId} onOpen={noop} />,
    );
    expect(html).toContain('role="search"');
    expect(html).toContain('aria-label="Filter evidence"');
    expect(html).toContain('<caption class="visually-hidden">Extracted evidence records</caption>');
    expect(html).toContain('scope="col"');
    expect(html).toContain('class="selected"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-controls="citation-panel"');
    expect(html).toContain('role="status"');
  });

  it("renders empty state with Clear filters button when no records exist", () => {
    const empty: Brief = { repository: "empty", commit: "00000000", statements: [], evidence: [] };
    const html = renderToStaticMarkup(
      <EvidenceBrowser brief={empty} selected={null} onOpen={noop} />,
    );
    expect(html).toContain("No matching records");
    expect(html).toContain("Clear filters");
  });
});
