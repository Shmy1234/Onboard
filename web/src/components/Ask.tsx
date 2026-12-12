import { useMemo, useRef, useState, type FormEvent, type Ref } from "react";
import type { Retriever } from "../lib/retrieval";
import type { Brief, Evidence, Excerpt, ReferenceAnswer, RepositorySummary } from "../lib/types";
import { SECTION_TITLES } from "../lib/types";
import { EvidenceReplay } from "./EvidenceReplay";
import { Badge, Citation } from "./shared";

interface AskProps {
  readonly summary: RepositorySummary;
  readonly brief: Brief;
  readonly excerpts: Readonly<Record<string, Excerpt>>;
  readonly referenceAnswers: readonly ReferenceAnswer[];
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
  const {
    summary,
    brief,
    excerpts,
    referenceAnswers,
    retriever,
    question,
    selected,
    onAsk,
    onOpen,
  } = props;
  const [draftState, setDraftState] = useState({ question, draft: question });
  const { draft } = draftState;
  const setDraft = (value: string) => setDraftState({ question, draft: value });
  const inputRef = useRef<HTMLInputElement>(null);
  if (draftState.question !== question) setDraftState({ question, draft: question });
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
    pick("");
  };
  const examples = { answers: referenceAnswers, byId, excerpts, selected, onOpen, onPick: pick };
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
        <Examples {...examples} />
      ) : (
        <Result statements={answer.statements} byId={byId} selected={selected} onOpen={onOpen} />
      )}
      <Suggestions questions={summary.questions} active={question} onPick={pick} />
    </section>
  );
}

function pickSupported(answers: readonly ReferenceAnswer[], byId: ReadonlyMap<string, Evidence>) {
  const cited = answers.filter((answer) => answer.statements.length > 0);
  return (
    cited.find((answer) => {
      const ids = answer.statements.flatMap((statement) => statement.evidence_ids);
      const paths = ids.flatMap((id) => {
        const evidence = byId.get(id);
        return evidence ? [evidence.path] : [];
      });
      return new Set(paths).size > 1;
    }) ?? cited[0]
  );
}

function Examples(props: {
  readonly answers: readonly ReferenceAnswer[];
  readonly byId: ReadonlyMap<string, Evidence>;
  readonly excerpts: Readonly<Record<string, Excerpt>>;
  readonly selected: string | null;
  readonly onPick: (question: string) => void;
  readonly onOpen: (id: string) => void;
}) {
  const { answers, byId, excerpts, selected, onPick, onOpen } = props;
  const supported = pickSupported(answers, byId);
  const abstention = answers.find((answer) => answer.statements.length === 0);
  return (
    <section className="state empty-ask" aria-labelledby="examples-title">
      <div>
        <h2 id="examples-title">No question yet</h2>
        <p className="muted">
          {supported || abstention
            ? "Try an example or ask your own question."
            : "Ask a question above."}
        </p>
      </div>
      <div className="example-trail">
        {[supported, abstention].flatMap((example, index) => {
          return example
            ? [
                <button
                  key={example.question}
                  type="button"
                  className="example"
                  onClick={() => {
                    onPick(example.question);
                  }}
                >
                  <span className={index === 0 ? "example-label cited-label" : "example-label"}>
                    {index === 0 ? "Cited answer" : "Abstention"}
                  </span>
                  <span>{example.question}</span>
                  <span className="example-arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>,
              ]
            : [];
        })}
      </div>
      {supported ? (
        <EvidenceReplay
          answer={supported}
          byId={byId}
          excerpts={excerpts}
          selected={selected}
          onOpen={onOpen}
        />
      ) : null}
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
