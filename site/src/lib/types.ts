export type Section = "setup" | "rules" | "architecture" | "first_areas";
export type Kind = "setup_command" | "contribution_rule" | "directory" | "todo_marker";
export type RunKind = "repository" | "answer" | "evaluation";
export type Mode = "intent" | "lexical";

export interface Evidence {
  readonly id: string;
  readonly repository: string;
  readonly commit: string;
  readonly path: string;
  readonly line_start: number;
  readonly line_end: number;
  readonly kind: Kind;
  readonly text: string;
  readonly authority: string;
  readonly confidence: number;
}

export interface Statement {
  readonly section: Section;
  readonly text: string;
  readonly evidence_ids: readonly string[];
}

export interface Excerpt {
  readonly path: string;
  readonly start: number;
  readonly lines: readonly string[];
}

export interface Brief {
  readonly repository: string;
  readonly commit: string;
  readonly statements: readonly Statement[];
  readonly evidence: readonly Evidence[];
}

export interface RetrievalConfig {
  readonly stopwords: readonly string[];
  readonly intents: Readonly<Record<Kind, readonly string[]>>;
  readonly intent_weight: number;
  readonly substring_min: number;
  readonly plural_min: number;
  readonly keep_ratio: number;
  readonly min_score: number;
  readonly limit: number;
}

export interface RepositoryPayload {
  readonly brief: Brief;
  readonly excerpts: Readonly<Record<string, Excerpt>>;
  readonly questions: readonly string[];
  readonly files: readonly string[];
}

export interface AnswerPayload {
  readonly question: string;
  readonly statements: readonly Statement[];
  readonly cited: readonly Evidence[];
  readonly predicted: readonly string[];
  readonly expected: readonly string[];
}

export interface EvaluationPayload {
  readonly brief: Readonly<Record<string, { precision: number; recall: number }>> | null;
}

export type Metrics = Readonly<Record<string, number | boolean>>;

export interface RunSummary {
  readonly id: string;
  readonly kind: RunKind;
  readonly title: string;
  readonly repository: string;
  readonly commit: string;
  readonly settings: Readonly<Record<string, string | number>>;
  readonly metrics: Metrics;
}

export interface Run<P = unknown> extends RunSummary {
  readonly label: string;
  readonly payload: P;
}

export interface Manifest {
  readonly label: string;
  readonly retrieval: RetrievalConfig;
  readonly runs: readonly RunSummary[];
}

export const SECTION_TITLES: Readonly<Record<Section, string>> = {
  setup: "Setup steps",
  rules: "Contribution rules",
  architecture: "Architecture map",
  first_areas: "Good first areas",
};

export const MODE_TITLES: Readonly<Record<Mode, string>> = {
  intent: "Intent-aware",
  lexical: "Lexical-only",
};
