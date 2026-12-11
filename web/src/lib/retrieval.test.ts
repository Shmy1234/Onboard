import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseIndex, parseRepository } from "./data";
import { createRetriever } from "./retrieval";

const read = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../public/data/${name}.json`, import.meta.url), "utf-8"));

const index = parseIndex(read("index"));
const retriever = createRetriever(index.retrieval);

describe("typescript retriever", () => {
  it("tokenizes like the python implementation", () => {
    expect(retriever.tokens("How do I run the Tests?")).toEqual(["run", "test"]);
  });

  for (const summary of index.repositories) {
    it(`matches the python reference answers for ${summary.name}`, () => {
      const data = parseRepository(read(summary.name));
      expect(data.reference_answers.length).toBeGreaterThan(0);
      for (const reference of data.reference_answers) {
        expect(retriever.answer(reference.question, data.brief)).toEqual(reference);
      }
    });
  }

  it("abstains when nothing matches", () => {
    const first = index.repositories[0];
    const data = parseRepository(read(first?.name ?? "sample_repo"));
    expect(retriever.answer("Who maintains this project?", data.brief).statements).toEqual([]);
  });
});
