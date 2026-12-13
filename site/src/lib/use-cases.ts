import tests from "@data/runs/ask-sample_repo-02-intent.json";
import rules from "@data/runs/ask-sample_repo-03-intent.json";
import rulesLexical from "@data/runs/ask-sample_repo-03-lexical.json";
import database from "@data/runs/ask-notes_repo-08-intent.json";
import evalIntent from "@data/runs/eval-sample_repo-intent.json";
import evalLexical from "@data/runs/eval-sample_repo-lexical.json";
import type { AnswerPayload, Run } from "./types";
import { pct, ratio } from "./manifest";

type AnswerRun = Run<AnswerPayload>;

const lines = (run: AnswerRun) =>
  run.payload.statements.map((s) => {
    const cited = run.payload.cited.find((e) => e.id === s.evidence_ids[0]);
    return { text: s.text, cite: cited ? `${cited.path}:${cited.line_start}` : "" };
  });

export function buildUseCases() {
  const t = tests as unknown as AnswerRun;
  const r = rules as unknown as AnswerRun;
  const rl = rulesLexical as unknown as AnswerRun;
  const d = database as unknown as AnswerRun;
  const ei = evalIntent as unknown as Run;
  const el = evalLexical as unknown as Run;
  return [
    {
      id: t.id,
      title: "Find the test command",
      outcome: `One cited line, ${lines(t)[0]?.cite}, with recall ${ratio(t.metrics.recall)} against the gold citation.`,
      question: t.payload.question,
      lines: lines(t),
      footnote: `${t.repository} at ${t.commit}. Intent-aware retrieval.`,
      next: `/app/ask-the-repo/${t.id}`,
    },
    {
      id: r.id,
      title: "List the contribution rules",
      outcome: `${r.metrics.citations} rules cited from CONTRIBUTING.md, recall ${ratio(r.metrics.recall)}. Word matching alone scores ${ratio(rl.metrics.recall)}.`,
      question: r.payload.question,
      lines: lines(r),
      footnote: `${r.repository} at ${r.commit}. Compared with the lexical-only ablation.`,
      next: `/app/ask-the-repo/${r.id}`,
    },
    {
      id: d.id,
      title: "Refuse an unsupported question",
      outcome: "Nothing in the repository names a production database, so Onboard abstains instead of guessing.",
      question: d.payload.question,
      lines: lines(d),
      footnote: `${d.repository} at ${d.commit}. Abstention is the correct result here.`,
      next: `/app/ask-the-repo/${d.id}`,
    },
    {
      id: ei.id,
      title: "Check the evaluation",
      outcome: `Citation recall ${pct(ei.metrics.recall)} with intent weights, ${pct(el.metrics.recall)} without, over ${ei.metrics.answerable} answerable questions.`,
      question: "Gold citations for sample_repo",
      lines: [
        { text: `recall ${ratio(ei.metrics.recall)}, precision ${ratio(ei.metrics.precision)}`, cite: "intent-aware" },
        { text: `recall ${ratio(el.metrics.recall)}, precision ${ratio(el.metrics.precision)}`, cite: "lexical-only" },
        { text: `abstention ${ratio(ei.metrics.abstention_accuracy)} on ${ei.metrics.unanswerable} unanswerable`, cite: "both" },
      ],
      footnote: "Tuned on these same questions, so treat as optimistic.",
      next: `/app/evaluation/${ei.id}`,
    },
  ];
}
