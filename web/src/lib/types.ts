export type Section = "setup" | "rules" | "architecture" | "first_areas";
export type Kind = "setup_command" | "contribution_rule" | "directory" | "todo_marker";

export type Source =
  | { readonly commit: string; readonly snapshot?: never }
  | { readonly snapshot: string; readonly commit?: never };

export function sourceId(source: Source): string {
  return source.snapshot ?? source.commit;
}

export type Evidence = Source & {
  readonly id: string;
  readonly repository: string;
  readonly path: string;
  readonly line_start: number;
  readonly line_end: number;
  readonly kind: Kind;
  readonly text: string;
  readonly authority: string;
  readonly confidence: number;
};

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

export type Brief = Source & {
  readonly repository: string;
  readonly statements: readonly Statement[];
  readonly evidence: readonly Evidence[];
};

export interface ReferenceAnswer {
  readonly question: string;
  readonly statements: readonly Statement[];
}

export interface RepositoryData {
  readonly commit_kind?: string;
  readonly brief: Brief;
  readonly excerpts: Readonly<Record<string, Excerpt>>;
  readonly reference_answers: readonly ReferenceAnswer[];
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

export interface Pair {
  readonly precision: number;
  readonly recall: number;
}

export interface QaScore extends Pair {
  readonly answerable: number;
  readonly unanswerable: number;
  readonly abstention_accuracy: number;
}

export interface RepositoryEvaluation {
  readonly commit: string;
  readonly qa: QaScore;
  readonly qa_lexical_only: QaScore;
  readonly brief?: Readonly<Record<string, Pair>>;
}

export interface Evaluation {
  readonly label: string;
  readonly brief_label: string;
  readonly repositories: Readonly<Record<string, RepositoryEvaluation>>;
}

export type RepositorySummary = Source & {
  readonly name: string;
  readonly evidence: number;
  readonly questions: readonly string[];
};

export interface Index {
  readonly repositories: readonly RepositorySummary[];
  readonly retrieval: RetrievalConfig;
  readonly evaluation: Evaluation;
}

export const SECTION_TITLES: Readonly<Record<Section, string>> = {
  setup: "Setup steps",
  rules: "Contribution rules",
  architecture: "Architecture map",
  first_areas: "Good first areas",
};

export const KIND_TITLES: Readonly<Record<Kind, string>> = {
  setup_command: "Setup command",
  contribution_rule: "Contribution rule",
  directory: "Directory",
  todo_marker: "TODO marker",
};
