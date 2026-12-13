import type { Evidence, Statement } from "./types";

export interface Citation {
  readonly n: number;
  readonly evidenceId: string;
  readonly path: string;
  readonly line: number;
  readonly text: string;
}

export function citationsFor(statements: readonly Statement[], evidence: readonly Evidence[]): Citation[] {
  const byId = new Map(evidence.map((e) => [e.id, e]));
  return statements.flatMap((s, i) => {
    const e = byId.get(s.evidence_ids[0] ?? "");
    return e ? [{ n: i + 1, evidenceId: e.id, path: e.path, line: e.line_start, text: s.text }] : [];
  });
}

export function stubAnswer(question: string, citations: readonly Citation[]): string {
  if (citations.length === 0) {
    return `I could not find evidence for "${question}" in this repository, so I am not answering. Try one of the suggested questions, or rephrase with words the README or CONTRIBUTING file would use.`;
  }
  const lines = citations.map((c) => `- ${c.text} [${c.n}]`);
  return [`Here is what the repository says about "${question}":`, ...lines].join("\n");
}

export function systemPrompt(repository: string, commit: string, citations: readonly Citation[]): string {
  const sources = citations.map((c) => `[${c.n}] ${c.path}:${c.line} ${c.text}`).join("\n");
  return [
    `You answer questions about the repository ${repository} at commit ${commit}.`,
    "Use only the numbered evidence lines below. Cite every claim with its number in square brackets, such as [1].",
    "If the evidence does not answer the question, say so in one sentence and stop.",
    "Answer in at most 120 words, in plain sentences.",
    "Evidence:",
    sources,
  ].join("\n");
}
