import type { Evidence, Statement } from "./types";

export interface LocalAnswer {
  readonly repository: string;
  readonly commit: string;
  readonly question: string;
  readonly abstained: boolean;
  readonly statements: readonly Statement[];
  readonly cited_evidence: readonly Evidence[];
}

const isString = (v: unknown, max = 2000): v is string => typeof v === "string" && v.length > 0 && v.length <= max;

function isStatement(v: unknown): v is Statement {
  const s = v as Statement;
  return Boolean(s) && isString(s.section, 40) && isString(s.text) && Array.isArray(s.evidence_ids) && s.evidence_ids.every((i) => isString(i, 64));
}

function isEvidence(v: unknown): v is Evidence {
  const e = v as Evidence;
  return Boolean(e) && isString(e.id, 64) && isString(e.path, 500) && Number.isInteger(e.line_start) && isString(e.text) && isString(e.kind, 40);
}

export function parseLocalAnswer(value: unknown): LocalAnswer | null {
  const v = value as LocalAnswer | null;
  if (!v || !isString(v.repository, 200) || !isString(v.commit, 80) || !isString(v.question, 500)) return null;
  if (typeof v.abstained !== "boolean" || !Array.isArray(v.statements) || !Array.isArray(v.cited_evidence)) return null;
  if (v.statements.length > 20 || v.cited_evidence.length > 20) return null;
  if (!v.statements.every(isStatement) || !v.cited_evidence.every(isEvidence)) return null;
  return {
    repository: v.repository,
    commit: v.commit,
    question: v.question,
    abstained: v.abstained,
    statements: v.statements.map((s) => ({ section: s.section, text: s.text, evidence_ids: [...s.evidence_ids] })),
    cited_evidence: v.cited_evidence.map((e) => ({
      id: e.id,
      repository: String(e.repository ?? v.repository),
      commit: String(e.commit ?? v.commit),
      path: e.path,
      line_start: e.line_start,
      line_end: Number.isInteger(e.line_end) ? e.line_end : e.line_start,
      kind: e.kind,
      text: e.text,
      authority: String(e.authority ?? ""),
      confidence: typeof e.confidence === "number" ? e.confidence : 0,
    })),
  };
}
