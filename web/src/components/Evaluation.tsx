import type { Evaluation as EvaluationData, QaScore } from "../lib/types";
import { Badge, shortCommit } from "./shared";

const percent = (value: number): string => `${(value * 100).toFixed(0)}%`;

function Bar(props: {
  readonly label: string;
  readonly value: number;
  readonly baseline: boolean;
}) {
  return (
    <div className="bar-row">
      <span>{props.label}</span>
      <div className="bar-track" aria-hidden="true">
        <div
          className={props.baseline ? "bar baseline" : "bar"}
          style={{ width: percent(props.value) }}
        />
      </div>
      <span className="mono num">{percent(props.value)}</span>
    </div>
  );
}

function Metrics(props: {
  readonly title: string;
  readonly score: QaScore;
  readonly baseline: boolean;
}) {
  const { title, score, baseline } = props;
  return (
    <div>
      <h3>{title}</h3>
      <Bar label="Recall" value={score.recall} baseline={baseline} />
      <Bar label="Precision" value={score.precision} baseline={baseline} />
      <Bar
        label="Abstains when unanswerable"
        value={score.abstention_accuracy}
        baseline={baseline}
      />
    </div>
  );
}

export function Evaluation(props: { readonly evaluation: EvaluationData }) {
  const { evaluation } = props;
  return (
    <section aria-labelledby="eval-title" className="stack">
      <div>
        <h1 id="eval-title">Evaluation</h1>
        <p>
          <Badge tone="measured">measured</Badge> {evaluation.label}. Produced by{" "}
          <code>python -m onboard evaluate-qa</code>; not a benchmark claim.
        </p>
        <p className="muted">
          Precision and recall are macro-averaged over answerable questions, comparing cited
          file:line locations with hand-written expected citations. Abstention is the share of
          unanswerable questions that correctly returned no answer.
        </p>
      </div>
      {Object.entries(evaluation.repositories).map(([name, result]) => (
        <div key={name} className="card">
          <h2>
            {name} <span className="mono muted">{shortCommit(result.commit)}</span>
          </h2>
          <p className="muted mono">
            {result.qa.answerable} answerable and {result.qa.unanswerable} unanswerable questions
          </p>
          <div className="compare">
            <Metrics title="Intent-aware retrieval (shipped)" score={result.qa} baseline={false} />
            <Metrics
              title="Lexical overlap only (ablation)"
              score={result.qa_lexical_only}
              baseline
            />
          </div>
          {result.brief ? (
            <p className="muted mono">
              Brief gold ({evaluation.brief_label}):{" "}
              {Object.entries(result.brief)
                .map(
                  ([k, v]) =>
                    `${k} precision ${v.precision.toFixed(2)}, recall ${v.recall.toFixed(2)}`,
                )
                .join("; ")}
            </p>
          ) : null}
        </div>
      ))}
      <div className="card">
        <h2>Limitations</h2>
        <ul>
          <li>Two small fixture repositories; 18 questions I wrote by hand.</li>
          <li>
            Retrieval settings were chosen by looking at these same questions, so scores are
            optimistic.
          </li>
          <li>No model is involved: answers are ranked extracts, not generated prose.</li>
        </ul>
      </div>
    </section>
  );
}
