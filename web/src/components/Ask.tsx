import { useMemo, useRef, useState, type FormEvent, type Ref } from "react";
import type { Retriever } from "../lib/retrieval";
import type { Brief, Evidence, RepositorySummary } from "../lib/types";
import { SECTION_TITLES } from "../lib/types";
import { Badge, Citation } from "./shared";

interface AskProps {
  readonly summary: RepositorySummary;
  readonly brief: Brief;
  readonly retriever: Retriever;
  readonly question: string;
  readonly selected: string | null;
  readonly onAsk: (question: string) => void;
  readonly onOpen: (id: string) => void;
}

function AskForm(props: {
  readonly repoName: string;
  readonly draft: string;
  readonly hasActive: boolean;
  readonly onDraft: (value: string) => void;
  readonly onSubmit: (event: FormEvent) => void;
  readonly onClear: () => void;
  readonly inputRef: Ref<HTMLInputElement>;
}) {
  const { repoName, draft, hasActive, onDraft, onSubmit, onClear, inputRef } = props;
  return (
    <form
      className="ask-form"
      onSubmit={onSubmit}
      role="search"
      aria-label={`Ask a question about ${repoName}`}
    >
      <label htmlFor="question" className="eyebrow">
        Question
      </label>
      <input
        id="question"
        ref={inputRef}
        type="search"
        value={draft}
        onChange={(event) => {
          onDraft(event.target.value);
        }}
        placeholder="How do I run the tests?"
        autoComplete="off"
      />
      <button type="submit" className="button primary" disabled={!draft.trim()}>
        Ask <span aria-hidden="true">↵</span>
      </button>
      {draft || hasActive ? (
        <button type="button" className="button ghost" onClick={onClear}>
          Clear
        </button>
      ) : null}
    </form>
  );
}

export function Ask(props: AskProps) {
  const { summary, brief, retriever, question, selected, onAsk, onOpen } = props;
  const [draft, setDraft] = useState(question);
  const inputRef = useRef<HTMLInputElement>(null);
  const [previousQuestion, setPreviousQuestion] = useState(question);
  if (previousQuestion !== question) {
    setPreviousQuestion(question);
    setDraft(question);
  }
  const byId = useMemo(() => new Map(brief.evidence.map((e) => [e.id, e])), [brief]);
  const answer = useMemo(
    () => (question ? retriever.answer(question, brief) : null),
    [question, brief, retriever],
  );
  const pick = (q: string) => {
    inputRef.current?.focus({ preventScroll: true });
    setDraft(q);
    onAsk(q);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAsk(draft.trim());
  };
  const clear = () => {
    inputRef.current?.focus({ preventScroll: true });
    setDraft("");
    onAsk("");
  };
  return (
    <section aria-labelledby="ask-title" className="stack ask-workspace">
      <div className="view-heading">
        <h1 id="ask-title">Ask about {summary.name}</h1>
        <p className="muted">Get an answer from the repository and open its exact source lines.</p>
      </div>
      <AskForm
        inputRef={inputRef}
        repoName={summary.name}
        draft={draft}
        hasActive={Boolean(question)}
        onDraft={setDraft}
        onSubmit={submit}
        onClear={clear}
      />
      {answer === null ? (
        <Examples questions={summary.questions} brief={brief} retriever={retriever} onPick={pick} />
      ) : (
        <Result statements={answer.statements} byId={byId} selected={selected} onOpen={onOpen} />
      )}
      <Suggestions questions={summary.questions} active={question} onPick={pick} />
    </section>
  );
}

function Examples(props: {
  readonly questions: readonly string[];
  readonly brief: Brief;
  readonly retriever: Retriever;
  readonly onPick: (question: string) => void;
}) {
  const examples = new Map<boolean, string>();
  for (const question of props.questions) {
    const cites = props.retriever.answer(question, props.brief).statements.length > 0;
    if (!examples.has(cites)) examples.set(cites, question);
    if (examples.size === 2) break;
  }
  return (
    <section className="state empty-ask" aria-labelledby="examples-title">
      <div>
        <h2 id="examples-title">No question yet</h2>
        <p className="muted">Try an example or ask your own question above.</p>
      </div>
      <div className="example-trail">
        {[true, false].flatMap((cites) => {
          const question = examples.get(cites);
          return question
            ? [
                <button
                  key={question}
                  type="button"
                  className="example"
                  onClick={() => {
                    props.onPick(question);
                  }}
                >
                  <span className={cites ? "example-label cited-label" : "example-label"}>
                    {cites ? "Cited answer" : "Abstention"}
                  </span>
                  <span>{question}</span>
                  <span className="example-arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>,
              ]
            : [];
        })}
      </div>
    </section>
  );
}

function Suggestions(props: {
  readonly questions: readonly string[];
  readonly active: string;
  readonly onPick: (question: string) => void;
}) {
  return (
    <details className="suggestions">
      <summary>Suggested questions</summary>
      <div className="chips" role="group" aria-label="Suggested questions">
        {props.questions.map((q) => (
          <button
            key={q}
            type="button"
            className="chip"
            aria-pressed={props.active === q}
            onClick={() => {
              props.onPick(q);
            }}
          >
            {q}
          </button>
        ))}
      </div>
    </details>
  );
}

function Result(props: {
  readonly statements: readonly {
    section: keyof typeof SECTION_TITLES;
    text: string;
    evidence_ids: readonly string[];
  }[];
  readonly byId: ReadonlyMap<string, Evidence>;
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
}) {
  const { statements, byId, selected, onOpen } = props;
  if (statements.length === 0) {
    return (
      <div className="state abstention" role="status" aria-live="polite">
        <h2>No supporting evidence found</h2>
        <p className="muted">
          Onboard abstains instead of guessing. Nothing extracted from this repository matches the
          question. Try asking about setup, contribution rules, structure or TODO markers.
        </p>
      </div>
    );
  }
  return (
    <section className="answer-trail" aria-labelledby="answer-title">
      <div className="answer-heading">
        <h2 id="answer-title">Cited answer</h2>
        <p className="muted" role="status" aria-live="polite">
          <Badge tone="neutral">{statements.length} cited</Badge> from extracted evidence, ranked by
          relevance
        </p>
      </div>
      <ol className="answer">
        {statements.map((s) => (
          <li key={s.evidence_ids.join()} className="answer-node">
            <span className="eyebrow">{SECTION_TITLES[s.section]}</span>
            <p className={s.section === "setup" ? "mono command" : undefined}>{s.text}</p>
            <div className="cites">
              {s.evidence_ids.flatMap((id, i) => {
                const evidence = byId.get(id);
                return evidence
                  ? [
                      <Citation
                        key={id}
                        evidence={evidence}
                        index={i + 1}
                        active={selected === id}
                        onOpen={onOpen}
                      />,
                    ]
                  : [];
              })}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
