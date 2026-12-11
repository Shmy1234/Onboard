import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Header, Tabs } from "../App";
import { parseIndex, parseRepository } from "../lib/data";
import { CitationPanel } from "./CitationPanel";

const readJson = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}.json`, import.meta.url), "utf-8"));

const index = parseIndex(readJson("index"));
const sample = parseRepository(readJson("sample_repo"));
const noop = () => undefined;

describe("CitationPanel", () => {
  it("renders nothing when no evidence is selected", () => {
    const html = renderToStaticMarkup(
      <CitationPanel evidence={undefined} excerpt={undefined} onClose={noop} />,
    );
    expect(html).toBe("");
  });

  it("renders metadata, keyboard-scrollable excerpt, and hit line highlight", () => {
    const evidence = sample.brief.evidence[0];
    if (!evidence) throw new Error("missing evidence");
    const excerpt = sample.excerpts[evidence.id];
    const html = renderToStaticMarkup(
      <CitationPanel evidence={evidence} excerpt={excerpt} onClose={noop} />,
    );
    expect(html).toContain('id="citation-panel"');
    expect(html).toContain('aria-labelledby="citation-panel-title"');
    expect(html).toContain('aria-label="Close cited evidence panel"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('class="line hit"');
    expect(html).toContain("Copy excerpt");
    expect(html).toContain(evidence.commit);
    expect(html).toContain(evidence.id);
  });

  it("renders fallback message when excerpt is unavailable", () => {
    const evidence = sample.brief.evidence[0];
    if (!evidence) throw new Error("missing evidence");
    const html = renderToStaticMarkup(
      <CitationPanel evidence={evidence} excerpt={undefined} onClose={noop} />,
    );
    expect(html).toContain("No excerpt stored for this record.");
    expect(html).not.toContain("Copy excerpt");
  });
});

describe("Header and Tabs accessibility", () => {
  it("renders labelled repository picker, theme toggle, and current tab link", () => {
    const summary = index.repositories[0];
    const headerHtml = renderToStaticMarkup(
      <Header index={index} summary={summary} tab="evidence" navigate={noop} />,
    );
    expect(headerHtml).toContain('for="repo-picker"');
    expect(headerHtml).toContain('id="repo-picker"');
    expect(headerHtml).toContain('aria-label="Switch to light theme"');
    expect(headerHtml).toContain("Light mode");

    const tabsHtml = renderToStaticMarkup(
      <Tabs name="sample_repo" tab="evidence" navigate={noop} />,
    );
    expect(tabsHtml).toContain('aria-label="Views"');
    expect(tabsHtml).toContain('href="#/sample_repo/evidence" aria-current="page"');
    expect(tabsHtml).toContain('href="#/sample_repo/evaluation"');
  });
});
