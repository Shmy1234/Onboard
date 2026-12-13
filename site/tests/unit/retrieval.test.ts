import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createRetriever } from "@/lib/retrieval";
import { manifest } from "@/lib/manifest";
import type { AnswerPayload, RepositoryPayload, Run } from "@/lib/types";

const dir = join(process.cwd(), "data", "runs");
const load = <P>(id: string) => JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Run<P>;
const answers = readdirSync(dir).filter((f) => f.startsWith("ask-")).map((f) => load<AnswerPayload>(f.replace(".json", "")));

describe("TypeScript retriever parity with the Python engine", () => {
  it("covers every saved answer run", () => {
    expect(answers.length).toBe(manifest.runs.filter((r) => r.kind === "answer").length);
    expect(answers.length).toBeGreaterThan(0);
  });

  for (const run of answers) {
    it(`matches ${run.id}`, () => {
      const repo = load<RepositoryPayload>(`repo-${run.repository}`);
      const retriever = createRetriever(manifest.retrieval, run.settings.mode === "intent");
      const result = retriever.answer(run.payload.question, repo.payload.brief);
      expect(result.statements.map((s) => s.text)).toEqual(run.payload.statements.map((s) => s.text));
    });
  }
});
