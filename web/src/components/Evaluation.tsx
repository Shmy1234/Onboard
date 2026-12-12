import type { Evaluation as EvaluationData, RepositoryEvaluation } from "../lib/types";
import { Badge, EmptyState, shortCommit } from "./shared";

const percent = (value: number): string => `${(value * 100).toFixed(0)}%`;

function Metrics(props: { readonly result: RepositoryEvaluation }) {
  const { qa, qa_lexical_only: baseline } = props.result;
  const rows = [
    ["Recall", qa.recall, baseline.recall],
    ["Precision", qa.precision, baseline.precision],
    ["Abstains when unanswerable", qa.abstention_accuracy, baseline.abstention_accuracy],
  ] as const;
  return (
    <div className="table-wrap metric-wrap">
      <table className="metrics">
        <caption className="visually-hidden">Measured question answering scores</caption>
        <thead>
          <tr>
            <th scope="col">Metric</th>
            <th scope="col">Intent-aware retrieval (shipped)</th>
            <th scope="col">Lexical overlap only (ablation)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, shipped, ablation]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{percent(shipped)}</td>
              <td>{percent(ablation)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RepositoryCard(props: {
  readonly name: string;
  readonly result: RepositoryEvaluation;
  readonly briefLabel: string;
}) {
  const { name, result, briefLabel } = props;
  return (
    <article aria-labelledby={`eval-repo-${name}`} className="card">
      <h2 id={`eval-repo-${name}`}>
        {name} <span className="mono muted">{shortCommit(result.commit)}</span>
      </h2>
      <p className="muted mono">
        {result.qa.answerable} answerable and {result.qa.unanswerable} unanswerable questions
      </p>
      <Metrics result={result} />
      {result.brief ? (
        <p className="muted mono">
          Brief gold ({briefLabel}):{" "}
          {Object.entries(result.brief)
            .map(
              ([k, v]) => `${k} precision ${v.precision.toFixed(2)}, recall ${v.recall.toFixed(2)}`,
            )
            .join("; ")}
        </p>
      ) : null}
    </article>
  );
}

export function Evaluation(props: { readonly evaluation: EvaluationData }) {
  const { evaluation } = props;
  const entries = Object.entries(evaluation.repositories);
  return (
    <section aria-labelledby="eval-title" className="stack data-workspace">
      <div className="view-heading">
        <h1 id="eval-title">Evaluation</h1>
        <p>
          <Badge tone="measured">measured on fixture</Badge> {evaluation.label}. Produced by{" "}
          <code>python -m onboard evaluate-qa</code>; not a benchmark claim.
        </p>
        <p className="muted">
          Precision and recall are macro-averaged over answerable questions, comparing cited
          file:line locations with hand-written expected citations. Abstention is the share of
          unanswerable questions that correctly returned no answer.
        </p>
      </div>
      {entries.length === 0 ? (
        <EmptyState title="No evaluation data">
          Run the evaluation command to populate fixture metrics.
        </EmptyState>
      ) : (
        entries.map(([name, result]) => (
          <RepositoryCard
            key={name}
            name={name}
            result={result}
            briefLabel={evaluation.brief_label}
          />
        ))
      )}
      <article aria-labelledby="eval-limitations" className="card">
        <h2 id="eval-limitations">Limitations</h2>
        <ul>
          <li>The fixture questions and expected citations were written by hand.</li>
          <li>
            Retrieval settings were chosen by looking at these same questions, so scores are
            optimistic.
          </li>
          <li>No model is involved: answers are ranked extracts, not generated prose.</li>
        </ul>
      </article>
    </section>
  );
}
