import OpenAI from "openai";
import { citationsFor, stubAnswer, systemPrompt, type Citation } from "@/lib/answer";
import { manifest } from "@/lib/manifest";
import { createRetriever } from "@/lib/retrieval";
import type { RepositoryPayload } from "@/lib/types";
import { getRun } from "../runs";

export const DEFAULT_MODEL = "gpt-5-nano";

export interface Grounding {
  readonly repository: string;
  readonly commit: string;
  readonly runId: string;
  readonly citations: Citation[];
}

export async function ground(repository: string, question: string): Promise<Grounding | null> {
  const run = await getRun<RepositoryPayload>(`repo-${repository}`);
  if (!run) return null;
  const answer = createRetriever(manifest.retrieval).answer(question, run.payload.brief);
  return {
    repository,
    commit: run.commit,
    runId: run.id,
    citations: citationsFor(answer.statements, run.payload.brief.evidence),
  };
}

export function aiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function* answerText(question: string, grounding: Grounding): AsyncGenerator<string> {
  if (!aiConfigured() || grounding.citations.length === 0) {
    yield stubAnswer(question, grounding.citations);
    return;
  }
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const stream = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
    stream: true,
    messages: [
      { role: "system", content: systemPrompt(grounding.repository, grounding.commit, grounding.citations) },
      { role: "user", content: question },
    ],
  });
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) yield delta;
  }
}
