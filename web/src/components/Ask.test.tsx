import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseIndex, parseRepository } from "../lib/data";
import { createRetriever } from "../lib/retrieval";
import type { Brief } from "../lib/types";
import { Ask } from "./Ask";
import { BriefView } from "./BriefView";

const readJson = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}.json`, import.meta.url), "utf-8"));

const index = parseIndex(readJson("index"));
const sample = parseRepository(readJson("sample_repo"));
const summary = index.repositories[0];
const retriever = createRetriever(index.retrieval);
const noop = () => undefined;

const renderAsk = (question: string, selected: string | null = null): string => {
  if (!summary) throw new Error("missing sample summary");
  return renderToStaticMarkup(
    <Ask
      summary={summary}
      brief={sample.brief}
      excerpts={sample.excerpts}
      referenceAnswers={sample.reference_answers}
      retriever={retriever}
      question={question}
      selected={selected}
      onAsk={noop}
      onOpen={noop}
    />,
  );
};

describe("Ask view", () => {
  it("renders search semantics, suggested questions, and initial empty state", () => {
    const html = renderAsk("");
    expect(html).toContain('role="search"');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Suggested questions"');
    expect(html).toContain("No question yet");
    expect(html).toContain("disabled");
    expect(html).toContain("Cited answer");
    expect(html).toContain("Abstention");
  });

  it("starts the recorded evidence replay at the supported fixture question", () => {
    const html = renderAsk("");
    expect(html).toContain("Recorded fixture result");
    expect(html).toContain("Where is the source code?");
    expect(html).toContain('aria-current="step">Question');
    expect(html).toContain(">Play<");
    expect(html).toContain(">Step<");
    expect(html).toContain(">Reset<");
  });

  it("renders cited answers with active citation ARIA controls and Clear action", () => {
    const question = "How do I install this project?";
    const answer = retriever.answer(question, sample.brief);
    const activeId = answer.statements[0]?.evidence_ids[0] ?? null;
    const html = renderAsk(question, activeId);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("README.md:9");
    if (!sample.brief.commit) throw new Error("missing fixture digest");
    expect(html).toContain(sample.brief.commit.slice(0, 8));
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-controls="citation-panel"');
    expect(html).toContain(">Clear<");
  });

  it("renders abstention state when no evidence supports the question", () => {
    const html = renderAsk("Who maintains this project?");
    expect(html).toContain("No supporting evidence found");
    expect(html).toContain("Onboard abstains instead of guessing");
    expect(html).toContain('aria-live="polite"');
  });
});

describe("BriefView", () => {
  it("renders all four sections with labelled landmarks and citations", () => {
    const html = renderToStaticMarkup(
      <BriefView brief={sample.brief} selected={null} onOpen={noop} />,
    );
    expect(html).toContain("Setup steps");
    expect(html).toContain("Contribution rules");
    expect(html).toContain("Architecture map");
    expect(html).toContain("Good first areas");
    expect(html).toContain('aria-labelledby="brief-setup"');
    expect(html).toContain("README.md:8");
  });

  it("renders empty brief state when no statements exist", () => {
    const empty: Brief = { repository: "empty", commit: "00000000", statements: [], evidence: [] };
    const html = renderToStaticMarkup(<BriefView brief={empty} selected={null} onOpen={noop} />);
    expect(html).toContain("Empty brief");
  });
});
