import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseIndex } from "../lib/data";
import type { Evaluation as EvaluationData } from "../lib/types";
import { Evaluation } from "./Evaluation";

const readJson = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}.json`, import.meta.url), "utf-8"));

const index = parseIndex(readJson("index"));

const qaEval = JSON.parse(
  readFileSync(new URL("../../../docs/results/qa-eval.json", import.meta.url), "utf-8"),
) as EvaluationData;

describe("Evaluation view", () => {
  it("displays measured fixture badge, shipped vs lexical ablation scores, and limitations", () => {
    const html = renderToStaticMarkup(<Evaluation evaluation={index.evaluation} />);
    expect(html).toContain("measured on fixture");
    expect(html).toContain("Intent-aware retrieval (shipped)");
    expect(html).toContain("Lexical overlap only (ablation)");
    expect(html).toContain("sample_repo");
    expect(html).toContain("notes_repo");
    expect(html).toContain("79%");
    expect(html).toContain("65%");
    expect(html).toContain("66%");
    expect(html).toContain("29%");
    expect(html).toContain("100%");
    expect(html).toContain("Limitations");
  });

  it("displays brief gold scores when present in evaluation results", () => {
    const html = renderToStaticMarkup(<Evaluation evaluation={qaEval} />);
    expect(html).toContain("Brief gold (measured on fixture):");
    expect(html).toContain("setup precision 1.00, recall 1.00");
    expect(html).toContain("rules precision 1.00, recall 1.00");
  });

  it("renders empty state when evaluation has no repositories", () => {
    const empty: EvaluationData = {
      label: "measured on fixture",
      brief_label: "measured on fixture",
      repositories: {},
    };
    const html = renderToStaticMarkup(<Evaluation evaluation={empty} />);
    expect(html).toContain("No evaluation data");
  });
});
