import type { Brief, Evidence, RetrievalConfig, Statement } from "./types";

const WORD = /[a-z0-9]+/g;

export interface Answer {
  readonly question: string;
  readonly statements: readonly Statement[];
}

export function createRetriever(config: RetrievalConfig) {
  const stopwords = new Set(config.stopwords);

  const stem = (word: string): string =>
    word.length >= config.plural_min && word.endsWith("s") && !word.endsWith("ss")
      ? word.slice(0, -1)
      : word;

  const tokens = (text: string): readonly string[] => {
    const words = (text.toLowerCase().match(WORD) ?? []).filter((w) => !stopwords.has(w));
    return [...new Set(words.map(stem))];
  };

  const related = (a: string, b: string): boolean =>
    a === b ||
    (Math.min(a.length, b.length) >= config.substring_min && (a.includes(b) || b.includes(a)));

  const score = (question: readonly string[], evidence: Evidence): number => {
    const document = tokens(`${evidence.text} ${evidence.path}`);
    const lexical = question.filter((q) => document.some((d) => related(q, d))).length;
    const intents = config.intents[evidence.kind];
    const intent = question.some((q) => intents.includes(q));
    return lexical + (intent ? config.intent_weight : 0);
  };

  const answer = (question: string, brief: Brief): Answer => {
    const asked = tokens(question);
    const scored = brief.evidence.map((evidence, index) => ({
      score: score(asked, evidence),
      index,
      evidence,
    }));
    const best = Math.max(0, ...scored.map((s) => s.score));
    if (best < config.min_score) return { question, statements: [] };
    const statementOf = new Map(brief.statements.map((s) => [s.evidence_ids[0], s]));
    const statements = scored
      .filter((s) => s.score >= best * config.keep_ratio)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, config.limit)
      .flatMap((s) => statementOf.get(s.evidence.id) ?? []);
    return { question, statements };
  };

  return { tokens, answer };
}

export type Retriever = ReturnType<typeof createRetriever>;
